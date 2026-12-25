/**
 * The two-way sync between the workspace on disk (reached through the engine) and the
 * sandbox's in-memory files. Kept apart from host.ts, which runs on load, so tests can
 * drive it with a real sandbox session and a real folder.
 *
 * A file is deleted on disk only when all of this holds: the list after the command is
 * complete, it comes from the same sandbox boot as the list before it, and the sandbox's
 * file system, asked directly, does not have the file either.
 */
import type { SandboxListing } from "./manifest.js";

export const READ_BATCH_BYTES = 4 * 1024 * 1024;
export const READ_BATCH_FILES = 200;

export interface MountFile {
  path: string;
  b64: string;
}

/** The engine's workspace route (/v1/sandbox/fs). */
export type FsApi = (op: Record<string, unknown>) => Promise<{
  tree?: { files: { path: string; size: number; mtime: number }[] };
  files?: MountFile[];
  refused?: string[];
}>;

/** What the sandbox side answers. `boot` counts its restarts: a new one starts empty. */
export interface SandboxSide {
  mount(files: MountFile[]): Promise<unknown>;
  list(): Promise<SandboxListing & { boot: number }>;
  read(paths: string[]): Promise<MountFile[]>;
  remove(paths: string[]): Promise<unknown>;
  /** Which of these files the file system itself still has (no shell, no python). */
  existing(paths: string[]): Promise<string[]>;
}

type Stamps = Map<string, [number, number]>;

const chunks = <T>(list: T[], size: number): T[][] => {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
};
const changedIn = (next: Stamps, before: Stamps): string[] => {
  const out: string[] = [];
  for (const [rel, v] of next) {
    const cur = before.get(rel);
    if (!cur || cur[0] !== v[0] || cur[1] !== v[1]) out.push(rel);
  }
  return out;
};

export class Workspace {
  /** The engine's tree as of the last pull: what the sandbox was given. */
  private host: Stamps = new Map();
  private vfs: Stamps = new Map();
  private dirs = new Set<string>();
  private boot = -1;
  ready = false;

  constructor(
    private api: FsApi,
    private box: SandboxSide,
  ) {}

  /** Bring the sandbox in line with the engine's tree. Reads only what
   *  changed since the last sync, so the steady-state cost is one tree call. */
  async pull(): Promise<void> {
    const { tree } = await this.api({ op: "tree" });
    const next: Stamps = new Map((tree?.files ?? []).map((f) => [f.path, [f.size, f.mtime]]));
    const changed = changedIn(next, this.host);
    const removed = [...this.host.keys()].filter((rel) => !next.has(rel));
    this.host = next;
    if (changed.length) await this.readAndMount(changed);
    if (removed.length) await this.box.remove(removed);
    await this.refresh();
  }

  /** Initial mount, and the one after a restart: everything the engine last listed. */
  async mountAll(): Promise<void> {
    await this.readAndMount([...this.host.keys()]);
    await this.refresh();
    this.ready = true;
  }

  private async readAndMount(paths: string[]): Promise<void> {
    let batch: string[] = [];
    let bytes = 0;
    const flush = async (): Promise<void> => {
      if (!batch.length) return;
      const got = await this.api({ op: "read", paths: batch });
      if (got.files?.length) await this.box.mount(got.files);
      batch = [];
      bytes = 0;
    };
    for (const p of paths) {
      const size = this.host.get(p)?.[0] ?? 0;
      if (batch.length && (bytes + size > READ_BATCH_BYTES || batch.length >= READ_BATCH_FILES)) await flush();
      batch.push(p);
      bytes += size;
    }
    await flush();
  }

  private async refresh(): Promise<void> {
    const r = await this.box.list();
    this.vfs = new Map(Object.entries(r.files));
    this.dirs = new Set<string>(r.dirs);
    this.boot = r.boot;
  }

  /** Write what the last command changed back to disk. Returns the files that were
   *  not saved because the workspace has one of that name the sandbox was never given. */
  async push(): Promise<string[]> {
    const r = await this.box.list();
    if (r.boot !== this.boot) throw new Error("the sandbox restarted while the command ran");
    const next: Stamps = new Map(Object.entries(r.files));
    const nextDirs = new Set<string>(r.dirs);
    const changed = changedIn(next, this.vfs);
    const removed = [...this.vfs.keys()].filter((rel) => !next.has(rel));
    const removedDirs = [...this.dirs].filter((rel) => !nextDirs.has(rel));
    if (removed.length) {
      const still = await this.box.existing(removed);
      if (still.length) throw new Error(`the sandbox's file list left out files that are there (${still.slice(0, 3).join(", ")})`);
    }
    this.vfs = next;
    this.dirs = nextDirs;
    const refused = await this.writeBack(changed);
    for (const paths of chunks(removed, READ_BATCH_FILES)) await this.api({ op: "delete", paths });
    // deepest first, so a parent is empty by the time it is its turn
    removedDirs.sort((a, b) => b.split("/").length - a.split("/").length);
    for (const paths of chunks(removedDirs, READ_BATCH_FILES)) await this.api({ op: "rmdir", paths });
    if (refused.length) {
      // the shell must not go on reading its own file as if it were the workspace's
      await this.box.remove(refused);
      for (const rel of refused) this.vfs.delete(rel);
    }
    return refused;
  }

  private async writeBack(changed: string[]): Promise<string[]> {
    const refused: string[] = [];
    let files: (MountFile & { isNew: boolean })[] = [];
    let bytes = 0;
    const flush = async (): Promise<void> => {
      if (!files.length) return;
      refused.push(...((await this.api({ op: "write", files })).refused ?? []));
      files = [];
      bytes = 0;
    };
    for (const slice of chunks(changed, READ_BATCH_FILES)) {
      for (const f of await this.box.read(slice)) {
        const size = f.b64.length;
        if (files.length && (bytes + size > READ_BATCH_BYTES || files.length >= READ_BATCH_FILES)) await flush();
        files.push({ ...f, isNew: !this.host.has(f.path) });
        bytes += size;
      }
    }
    await flush();
    return refused;
  }
}
