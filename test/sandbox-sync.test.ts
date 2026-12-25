/**
 * The sandbox sync against a real folder and a real wasmsh session: what a command does to
 * the files reaches the disk, and what it only seems to do (a broken python3, a restarted
 * sandbox) deletes nothing. The session stands where the browser frame stands in the app.
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createNodeSession, type WasmshSession } from "@mayflowergmbh/wasmsh-pyodide";
import { existingPaths } from "../src/sandbox/browser/existing.js";
import { MANIFEST_PY, parseManifest } from "../src/sandbox/browser/manifest.js";
import { type FsApi, type SandboxSide, Workspace } from "../src/sandbox/browser/sync.js";
import { MAX_BATCH, MAX_MOUNT_FILE, listWorkspaceFiles, mountNotice, workspaceFs, type FsOp } from "../src/sandbox/workspace.js";

let root: string;
let session: WasmshSession;
let boot = 0;
let notice: string | null = null;
let maxTotal: number | undefined;

const put = (rel: string, body: string | Buffer = `${rel}\n`): void => {
  fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
  fs.writeFileSync(path.join(root, rel), body);
};
const text = (rel: string): string => fs.readFileSync(path.join(root, rel), "utf8");
const has = (rel: string): boolean => fs.existsSync(path.join(root, rel));
const abs = (rel: string): string => `/workspace/${rel}`;

const api: FsApi = async (op) => workspaceFs(root, op as unknown as FsOp, () => null, { ...(maxTotal ? { maxTotal } : {}), onNotice: (n) => (notice = n) });
// as frame.ts answers
const box: SandboxSide = {
  mount: async (files) => {
    for (const f of files) await session.writeFile(abs(f.path), new Uint8Array(Buffer.from(f.b64, "base64")));
  },
  list: async () => ({ ...parseManifest(await session.run(MANIFEST_PY)), boot }),
  read: async (paths) => {
    const out = [];
    for (const p of paths) out.push({ path: p, b64: Buffer.from((await session.readFile(abs(p))).content).toString("base64") });
    return out;
  },
  remove: (paths) => session.run(`cd /workspace\nrm -rf -- ${paths.map((p) => `'${p}'`).join(" ")}`),
  existing: (paths) => existingPaths(session, paths.map((p) => [p, abs(p)])),
};
const start = async (): Promise<void> => {
  session = await createNodeSession({ stepBudget: 500_000_000, timeoutMs: 0 });
  boot++;
};
const run = (command: string) => session.run(`cd /workspace\n${command}`);
const mounted = async (): Promise<Workspace> => {
  const ws = new Workspace(api, box);
  await ws.mountAll();
  await ws.pull();
  return ws;
};

/** Why a promise failed. Not expect().rejects: under bun it blocks the loop the session's process answers on. */
const failure = (p: Promise<unknown>): Promise<string> => p.then(() => "it did not fail", (e: Error) => e.message);

beforeAll(start, 60_000);
afterAll(async () => {
  await session?.close();
});
beforeEach(async () => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "sbx-sync-"));
  notice = null;
  maxTotal = undefined;
  await session.run("rm -rf /workspace; mkdir -p /workspace");
});
afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

describe("sandbox sync", () => {
  it("brings edits, new files, deletions and removed folders to the disk", async () => {
    for (const f of ["notes/a.md", "notes/deep/b.md", "apps/demo/src/x.ts", "apps/demo/src/y.ts", "apps/old/src/z.ts", "apps/old/dist/built.js"]) put(f);
    const ws = await mounted();
    await run("echo changed > apps/demo/src/x.ts; echo new > apps/demo/src/n.ts; rm apps/demo/src/y.ts; rm -rf notes apps/old");
    expect(await ws.push()).toEqual([]);
    expect(text("apps/demo/src/x.ts")).toBe("changed\n");
    expect(text("apps/demo/src/n.ts")).toBe("new\n");
    expect(has("apps/demo/src/y.ts")).toBe(false);
    expect(has("notes")).toBe(false);
    expect(has("apps/old/src")).toBe(false);
    // the sandbox never saw dist/, so the folder that holds it stays
    expect(has("apps/old/dist/built.js")).toBe(true);
  }, 60_000);

  it("saves what a command did even when it left a shell function named python3", async () => {
    put("notes/a.md");
    const ws = await mounted();
    await run("python3() { false; }; echo new > notes/b.md");
    const refused = await ws.push();
    // the function cannot be taken back in this shell
    await session.close();
    await start();
    expect(refused).toEqual([]);
    expect(fs.readdirSync(path.join(root, "notes")).sort()).toEqual(["a.md", "b.md"]);
  }, 30_000);

  // what a command broke, and how the test puts it back for the next one
  const broken: [string, string, string][] = [
    ["print is gone", "python3 -c 'import builtins as b; b.kept = b.print; b.print = lambda *a, **k: None'", "python3 -c 'import builtins as b; b.print = b.kept'"],
    ["os.stat is broken", "python3 -c 'import os; os.kept = os.stat; os.stat = None'", "python3 -c 'import os; os.stat = os.kept'"],
    ["os.walk finds nothing", "python3 -c 'import os; os.kept = os.walk; os.walk = lambda *a: []'", "python3 -c 'import os; os.walk = os.kept'"],
  ];
  for (const [name, command, undo] of broken) {
    it(`deletes nothing when ${name}`, async () => {
      put("notes/a.md");
      put("apps/demo/data/chat.json");
      const ws = await mounted();
      await run(command);
      const why = await failure(ws.push());
      await run(undo);
      expect(why).toMatch(/list/);
      expect(text("notes/a.md")).toBe("notes/a.md\n");
      expect(text("apps/demo/data/chat.json")).toBe("apps/demo/data/chat.json\n");
    }, 30_000);
  }

  it("deletes nothing when the sandbox restarted under the command, and mounts again after", async () => {
    put("notes/a.md");
    const ws = await mounted();
    await session.close();
    await start();
    await session.run("mkdir -p /workspace");
    expect(await failure(ws.push())).toMatch(/restarted/);
    expect(has("notes/a.md")).toBe(true);
    put("notes/later.md");
    await ws.mountAll();
    await ws.pull();
    expect((await run("cat notes/a.md notes/later.md")).stdout).toBe("notes/a.md\nnotes/later.md\n");
  }, 60_000);

  it("saves and deletes every file of a big batch", async () => {
    const n = MAX_BATCH * 2 + 50;
    const ws = await mounted();
    await run(`python3 - <<'PY'\nimport os\nos.makedirs('/workspace/many')\nfor i in range(${n}):\n    open('/workspace/many/%d.txt' % i, 'w').write(str(i))\nPY`);
    await ws.push();
    expect(fs.readdirSync(path.join(root, "many")).length).toBe(n);
    await ws.pull();
    await run("rm -rf many");
    await ws.push();
    expect(has("many")).toBe(false);
  }, 60_000);

  it("does not overwrite a file it never loaded, saves the rest, and says which", async () => {
    const big = Buffer.alloc(MAX_MOUNT_FILE + 1, 65);
    put("apps/demo/data/chat.jsonl", big);
    const ws = await mounted();
    expect(notice).toContain("apps/demo/data/chat.jsonl (8 MB)");
    await run("echo line >> apps/demo/data/chat.jsonl; mkdir -p notes; echo ok > notes/n.md");
    expect(await ws.push()).toEqual(["apps/demo/data/chat.jsonl"]);
    expect(fs.statSync(path.join(root, "apps/demo/data/chat.jsonl")).size).toBe(big.length);
    expect(text("notes/n.md")).toBe("ok\n");
    expect((await run("ls apps/demo/data")).stdout.trim()).toBe("");
    expect(await ws.push()).toEqual([]);
    expect(has("apps/demo/data/chat.jsonl")).toBe(true);
  }, 60_000);
});

describe("what the shell does not see", () => {
  it("cuts repositories and media before text, and names what was cut", () => {
    const kb = Buffer.alloc(1000, 65);
    for (const f of ["apps/demo/art/a.png", "apps/demo/art/b.png", "repos/lib/index.ts", "apps/demo/src/x.ts", "notes/z.md"]) put(f, kb);
    const tree = listWorkspaceFiles(root, 3000);
    expect(tree.files.map((f) => f.path).sort()).toEqual(["apps/demo/art/a.png", "apps/demo/src/x.ts", "notes/z.md"]);
    const said = mountNotice(tree, 3000) ?? "";
    expect(said).toContain("2 files");
    expect(said).toContain("apps/demo (1)");
    expect(said).toContain("repos/lib (1)");
    expect(said).toContain("agent.shellDiskMb");
  });

  it("says nothing when everything is there", () => {
    put("notes/z.md");
    expect(mountNotice(listWorkspaceFiles(root), 1000)).toBeNull();
  });

  it("refuses an oversized batch instead of dropping its tail", () => {
    const paths = Array.from({ length: MAX_BATCH + 1 }, (_, i) => `f${i}`);
    for (const op of ["read", "delete", "rmdir"] as const) expect(() => workspaceFs(root, { op, paths })).toThrow(/at most/);
  });

  it("removes only empty folders, and never one the agent may not write", () => {
    put("notes/keep/a.md");
    fs.mkdirSync(path.join(root, "notes", "empty"));
    fs.mkdirSync(path.join(root, ".git"));
    workspaceFs(root, { op: "rmdir", paths: ["notes/empty", "notes/keep", ".git", "gone"] });
    expect(has("notes/empty")).toBe(false);
    expect(has("notes/keep/a.md")).toBe(true);
    expect(has(".git")).toBe(true);
  });
});
