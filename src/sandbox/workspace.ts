/**
 * Workspace file operations for the browser sandbox: the engine is the only
 * thing that touches disk. The sandbox host asks for a tree (paths + sizes +
 * mtimes), reads file bytes to mount them, and sends changed files back as it
 * works. Everything is path-guarded and denylisted here, not in the browser.
 */
import fs from "node:fs";
import path from "node:path";
import { agentReadDenied, agentWriteDenied } from "../paths.js";

/** Directories never mounted into the sandbox (derived artifacts, runtime
 *  state, git internals, agent transcripts). Matched on any path segment. */
const MOUNT_SKIP_DIRS = new Set([".git", "node_modules", "dist", "agent", "assets-store", "store", ".staging"]);
/** Files above this are not mounted (the VFS is in-memory). */
export const MAX_MOUNT_FILE = 8 * 1024 * 1024;
/** Total mounted bytes unless agent.shellDiskMb says otherwise. The limit is ours: the
 *  wasm file system takes more, but it lives in the memory of the user's browser tab, and
 *  the first command waits for all of it (128 MB took over 25 s on a laptop). */
export const DEFAULT_MOUNT_TOTAL = 64 * 1024 * 1024;
/** A single synced-back file cap: whatever was mounted can be written back. */
export const MAX_WRITE_FILE = MAX_MOUNT_FILE;
/** Pictures, sound, archives: past the size cap they give way to files a command reads. */
const MEDIA = /\.(png|jpe?g|webp|gif|avif|bmp|ico|mp3|wav|ogg|flac|m4a|mp4|webm|mov|zip|gz|7z|rar|pdf|woff2?|ttf|otf|onnx|safetensors)$/i;
/** A single fs request cap. */
export const MAX_BATCH = 500;
/** Total bytes accepted in one write batch. */
export const MAX_WRITE_TOTAL = 16 * 1024 * 1024;

export interface WorkspaceFileInfo {
  path: string;
  size: number;
  mtime: number;
}

export interface WorkspaceTree {
  files: WorkspaceFileInfo[];
  /** Files that did not fit in the total. */
  cut: WorkspaceFileInfo[];
  /** Files over MAX_MOUNT_FILE. */
  tooBig: WorkspaceFileInfo[];
}

/** Path guard for files that leave/enter the workspace: a symlink planted in
 *  the workspace must not turn a sandbox sync into a read/write handle on the
 *  rest of the machine. */
export function makePathGuard(root: string) {
  // Compared with the root's own real path: a root reached through a link (on
  // Android /data/user/0/<app> is a link to /data/data/<app>) made every file
  // look outside it, so read_file refused everything and the sandbox mounted
  // an empty workspace.
  let realRoot = root;
  try {
    realRoot = fs.realpathSync(root);
  } catch {
    /* not created yet: compared as given */
  }
  const under = (real: string, base: string): boolean => real === base || real.startsWith(base + path.sep);
  const inside = (real: string): boolean => under(real, realRoot) || under(real, root);
  return {
    /** read/list guard: the resolved target must stay inside the workspace */
    assertReadable(abs: string, rel: string): void {
      let real: string;
      try {
        real = fs.realpathSync(abs);
      } catch {
        return; // missing — the caller's existsSync reports "not found"
      }
      if (!inside(real)) throw new Error(`Refused: ${rel} resolves outside the workspace (symlink?).`);
    },
    /** write guard: never write through a symlink, and the NEAREST EXISTING
     *  ancestor must resolve inside the workspace (blocks dangling links and
     *  symlinked parent dirs alike) */
    assertWritable(abs: string, rel: string): void {
      if (abs === root) throw new Error("Refused: the workspace root itself is not a file.");
      try {
        if (fs.lstatSync(abs).isSymbolicLink()) throw new Error(`Refused: ${rel} is a symlink.`);
      } catch (e) {
        if ((e as Error).message.startsWith("Refused:")) throw e;
        /* doesn't exist yet — the ancestor walk below decides */
      }
      let dir = path.dirname(abs);
      for (;;) {
        try {
          const real = fs.realpathSync(dir);
          if (!inside(real)) throw new Error(`Refused: ${rel} resolves outside the workspace (symlink?).`);
          return; // nearest existing ancestor is inside — creating below it is safe
        } catch (e) {
          if ((e as Error).message.startsWith("Refused:")) throw e;
          const parent = path.dirname(dir);
          if (parent === dir) throw new Error(`Refused: cannot resolve a parent directory of ${rel}.`);
          dir = parent;
        }
      }
    },
  };
}

/** A path the sandbox may see. Rejects absolute paths, traversal, dotfiles
 *  outside the workspace, credential-shaped names and skipped trees. */
export function sandboxPathAllowed(rel: string): string | null {
  const norm = rel.replace(/\\/g, "/").replace(/^\.\//, "");
  if (!norm || norm.startsWith("/") || norm.split("/").includes("..")) return "path escapes the workspace";
  if (/^auth\.json$/i.test(norm) || /(^|\/)auth\.json$/i.test(norm)) return "credentials are not sandbox-visible";
  const denied = agentReadDenied(norm);
  if (denied) return denied;
  const segs = norm.split("/");
  for (const s of segs) if (MOUNT_SKIP_DIRS.has(s)) return `${s}/ is not mounted into the sandbox`;
  return null;
}

/** All mountable files under `root`, up to `maxTotal` bytes, and what was left out.
 *  Symlinks are skipped outright so nothing can point outside the tree. */
export function listWorkspaceFiles(root: string, maxTotal = DEFAULT_MOUNT_TOTAL): WorkspaceTree {
  const found: WorkspaceFileInfo[] = [];
  const tooBig: WorkspaceFileInfo[] = [];
  const walk = (dir: string, rel: string): void => {
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) {
        if (MOUNT_SKIP_DIRS.has(e.name)) continue;
        walk(path.join(dir, e.name), r);
      } else if (e.isFile()) {
        if (/^auth\.json$/i.test(e.name)) continue;
        if (agentReadDenied(r)) continue;
        let st: fs.Stats;
        try {
          st = fs.statSync(path.join(dir, e.name));
        } catch {
          continue;
        }
        (st.size > MAX_MOUNT_FILE ? tooBig : found).push({ path: r, size: st.size, mtime: st.mtimeMs });
      }
    }
  };
  walk(root, "");
  if (found.reduce((n, f) => n + f.size, 0) <= maxTotal) return { files: found, cut: [], tooBig };
  // Cloned repositories give way first, then media. Sorted by path within a class: a folder's
  // own order differs between systems, and the cut must fall in the same place every time.
  const rank = (p: string): number => (p.startsWith("repos/") ? 2 : MEDIA.test(p) ? 1 : 0);
  found.sort((a, b) => rank(a.path) - rank(b.path) || (a.path < b.path ? -1 : 1));
  const files: WorkspaceFileInfo[] = [];
  const cut: WorkspaceFileInfo[] = [];
  let total = 0;
  for (const f of found) {
    if (total + f.size > maxTotal) cut.push(f);
    else {
      total += f.size;
      files.push(f);
    }
  }
  return { files, cut, tooBig };
}

const mb = (bytes: number): string => `${Math.max(1, Math.round(bytes / 1024 / 1024))} MB`;
/** The folder a left out file is named by: an app, or a top folder. */
const areaOf = (p: string): string => {
  const segs = p.split("/");
  return segs.length === 1 ? "the root" : segs.slice(0, /^(apps|repos|projects)$/.test(segs[0] ?? "") && segs.length > 2 ? 2 : 1).join("/");
};

/** What the shell does not see, said with every command while it holds: without it the agent
 *  took files that were not mounted for deleted ones (#723). Null when everything is there. */
export function mountNotice(tree: WorkspaceTree, maxTotal: number): string | null {
  const parts: string[] = [];
  if (tree.cut.length) {
    const areas = new Map<string, number>();
    for (const f of tree.cut) areas.set(areaOf(f.path), (areas.get(areaOf(f.path)) ?? 0) + 1);
    const top = [...areas].sort((a, b) => b[1] - a[1]);
    const named = top.slice(0, 5).map(([a, n]) => `${a} (${n})`).join(", ");
    parts.push(`${tree.cut.length} files (${mb(tree.cut.reduce((n, f) => n + f.size, 0))}) did not fit in the shell's ${mb(maxTotal)} disk: ${named}${top.length > 5 ? ` and ${top.length - 5} more folders` : ""}; agent.shellDiskMb in config.yaml sets its size`);
  }
  if (tree.tooBig.length) {
    const named = tree.tooBig.slice(0, 3).map((f) => `${f.path} (${mb(f.size)})`).join(", ");
    parts.push(`${tree.tooBig.length} over ${mb(MAX_MOUNT_FILE)} each: ${named}${tree.tooBig.length > 3 ? ` and ${tree.tooBig.length - 3} more` : ""}`);
  }
  return parts.length ? `This shell does not see the whole workspace. Left out: ${parts.join("; ")}. These files exist: use read_file, grep or the git tool for them, and do not report them as missing.` : null;
}

export type FsOp =
  | { op: "tree" }
  | { op: "read"; paths: string[] }
  /** `isNew`: the sandbox was never given a file of this name. */
  | { op: "write"; files: { path: string; b64: string; isNew?: boolean }[] }
  | { op: "delete"; paths: string[] }
  /** Folders a command removed; one that still holds something stays. */
  | { op: "rmdir"; paths: string[] };

export interface FsOpResult {
  tree?: { files: WorkspaceFileInfo[] };
  files?: { path: string; b64: string }[];
  ok?: boolean;
  /** Files not written: the workspace has one the sandbox did not know of. */
  refused?: string[];
  error?: string;
}

export interface FsOpOptions {
  /** Total bytes the sandbox takes. */
  maxTotal?: number;
  /** Told what each tree left out (null: nothing). */
  onNotice?: (notice: string | null) => void;
}

/** Run one workspace fs op. Throws on policy violations (the route turns
 *  those into a 400); individual missing files are simply skipped. */
export function workspaceFs(root: string, op: FsOp, writeRefused: (rel: string) => string | null = () => null, opts: FsOpOptions = {}): FsOpResult {
  const guard = makePathGuard(root);
  if (op.op === "tree") {
    const maxTotal = opts.maxTotal ?? DEFAULT_MOUNT_TOTAL;
    const tree = listWorkspaceFiles(root, maxTotal);
    opts.onNotice?.(mountNotice(tree, maxTotal));
    return { tree: { files: tree.files } };
  }
  // refused, not cut to size: what a cut dropped was lost without a word
  const count = op.op === "write" ? op.files.length : op.paths.length;
  if (count > MAX_BATCH) throw new Error(`Refused: ${count} files in one request (at most ${MAX_BATCH})`);
  if (op.op === "read") {
    const files: { path: string; b64: string }[] = [];
    for (const rel of op.paths) {
      const bad = sandboxPathAllowed(rel);
      if (bad) throw new Error(`Refused: ${bad}`);
      const abs = path.resolve(root, rel);
      guard.assertReadable(abs, rel);
      try {
        const buf = fs.readFileSync(abs);
        files.push({ path: rel, b64: buf.toString("base64") });
      } catch {
        /* vanished between tree and read — the syncer treats it as absent */
      }
    }
    return { files };
  }
  if (op.op === "write") {
    let total = 0;
    const refused: string[] = [];
    for (const f of op.files) {
      const bad = sandboxPathAllowed(f.path) ?? agentWriteDenied(f.path) ?? writeRefused(f.path);
      if (bad) throw new Error(`Refused: ${f.path}: ${bad}`);
      const buf = Buffer.from(f.b64, "base64");
      if (buf.length > MAX_WRITE_FILE) throw new Error(`Refused: ${f.path} is too large for the sandbox to write`);
      total += buf.length;
      if (total > MAX_WRITE_TOTAL) throw new Error("Refused: write batch too large");
      const abs = path.resolve(root, f.path);
      guard.assertWritable(abs, f.path);
      // a command that made "its own" file where one it could not see already is (over the
      // size cap, or made by someone else meanwhile) must not replace that one
      if (f.isNew && fs.existsSync(abs)) {
        refused.push(f.path);
        continue;
      }
      fs.mkdirSync(path.dirname(abs), { recursive: true });
      fs.writeFileSync(abs, buf);
    }
    return { ok: true, ...(refused.length ? { refused } : {}) };
  }
  if (op.op === "rmdir") {
    for (const rel of op.paths) {
      if (sandboxPathAllowed(rel) ?? agentWriteDenied(rel) ?? writeRefused(rel)) continue;
      const abs = path.resolve(root, rel);
      guard.assertWritable(abs, rel);
      try {
        fs.rmdirSync(abs);
      } catch {
        /* not empty (files the sandbox never saw), or gone already */
      }
    }
    return { ok: true };
  }
  for (const rel of op.paths) {
    const bad = sandboxPathAllowed(rel) ?? agentWriteDenied(rel) ?? writeRefused(rel);
    if (bad) throw new Error(`Refused: ${bad}`);
    const abs = path.resolve(root, rel);
    guard.assertWritable(abs, rel);
    try {
      fs.rmSync(abs, { force: true });
    } catch {
      /* already gone */
    }
  }
  return { ok: true };
}
