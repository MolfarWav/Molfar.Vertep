/**
 * Moving chats into the desktop app (desktop/move.cjs). What matters: at no
 * moment, whatever is cut off, is a chat in neither place.
 */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
// @ts-expect-error: plain CommonJS for Electron, no types
import * as mover from "../desktop/move.cjs";

const { applyRenames, clearEmpty, clearOld, fingerprint, listChats, moveChats, undoMove, NOTE, OLD } = mover;

let base: string;
let from: string;
let to: string;
let plan: any;
const write = (p: any) => (plan = p && structuredClone(p));
const put = (home: string, rel: string, text: string) => {
  fs.mkdirSync(path.dirname(path.join(home, rel)), { recursive: true });
  fs.writeFileSync(path.join(home, rel), text);
};
const tree = (home: string): Record<string, string> => {
  const out: Record<string, string> = {};
  if (!fs.existsSync(home)) return out;
  for (const e of fs.readdirSync(home, { withFileTypes: true, recursive: true })) {
    const file = path.join(e.parentPath, e.name);
    if (e.isFile()) out[path.relative(home, file).replaceAll("\\", "/")] = fs.readFileSync(file, "utf8");
  }
  return out;
};
const CHATS = { "config.yaml": "port: 1", "data/users.json": "old account", "data/users/я/чат.jsonl": "hello", "data/users/я/.git/HEAD": "ref", "certs/cert.pem": "c" };
const bin = async (dir: string) => fs.renameSync(dir, path.join(base, "bin"));

beforeEach(() => {
  base = fs.mkdtempSync(path.join(os.tmpdir(), "mv-move-"));
  from = path.join(base, "old copy");
  to = path.join(base, "app");
  plan = null;
  for (const [rel, text] of Object.entries(CHATS)) put(from, rel, text);
  put(from, "Molfar-Vertep.bat", "program");
  fs.mkdirSync(path.join(from, "data/users/я/.git/refs"));
  put(from, "data/engine.lock", "{}");
  put(to, "config.yaml", "port: 2");
  put(to, "data/logs/a.log", "empty start");
});
afterEach(() => fs.rmSync(base, { recursive: true, force: true }));

for (const copy of [false, true]) {
  describe(copy ? "to another disk" : "on one disk", () => {
    test("everything arrives, the old place is cleared, the launcher is told", async () => {
      await moveChats({ from, to, write, copy });
      expect(tree(to)).toMatchObject(CHATS);
      expect(fs.existsSync(path.join(to, "data/users/я/.git/refs"))).toBe(true);
      expect(fs.existsSync(path.join(from, "data/users.json"))).toBe(copy); // the copy stays until the engine opened it
      expect(await clearOld(plan, bin)).toBe("gone");
      expect(tree(from)).toEqual({ "Molfar-Vertep.bat": "program", [`data/${NOTE}`]: `${to}\r\n` });
      expect(fs.readdirSync(to).sort()).toEqual(["certs", "config.yaml", "data"]);
      if (copy) expect(tree(path.join(base, "bin"))).toMatchObject(CHATS);
    });

    test("an account the app already had is put aside whole", async () => {
      put(to, "data/users.json", "new account");
      await moveChats({ from, to, write, copy });
      await clearOld(plan, bin);
      expect(tree(to)).toMatchObject(CHATS);
      expect(tree(plan.aside)).toEqual({ "config.yaml": "port: 2", "data/users.json": "new account", "data/logs/a.log": "empty start" });
      // and it can be taken back the same way
      const aside = plan.aside;
      await moveChats({ from: aside, to, write, copy: false });
      await clearOld(plan, bin);
      expect(tree(path.join(to, "data"))).toEqual({ "users.json": "new account", "logs/a.log": "empty start" });
      expect(tree(plan.aside)).toMatchObject(CHATS);
      expect(fs.existsSync(aside)).toBe(false);
    });

    test("chats without users.json (a damaged one was renamed) count as chats", async () => {
      put(to, "data/users/b/chat", "x");
      await moveChats({ from, to, write, copy });
      await clearOld(plan, bin);
      expect(tree(plan.aside)["data/users/b/chat"]).toBe("x");
    });

    test("an engine that cannot open them: everything goes back", async () => {
      const [a, b] = [tree(from), tree(to)];
      await moveChats({ from, to, write, copy });
      await undoMove(plan);
      expect(tree(from)).toEqual(a);
      expect(tree(to)).toEqual(b);
    });
  });
}

test("a move cut off after any step is finished by the next start", async () => {
  put(to, "data/users.json", "new account");
  await expect(moveChats({ from, to, write: (p: any) => { if (p) { write(p); throw new Error("cut"); } } })).rejects.toThrow("cut");
  expect(plan.renames.length).toBe(5);
  const kept = path.join(base, "kept");
  for (let steps = 0; steps <= plan.renames.length; steps++) {
    fs.rmSync(kept, { recursive: true, force: true });
    for (const d of ["old copy", "app"]) fs.cpSync(path.join(base, d), path.join(kept, d), { recursive: true });
    const renames = plan.renames.map((p: string[]) => p.map((x) => x.replace(base, kept)));
    await applyRenames(renames.slice(0, steps));
    await applyRenames(renames);
    await applyRenames(renames); // and once more, nothing moves
    expect(tree(path.join(kept, "app"))).toMatchObject(CHATS);
    expect(tree(plan.aside.replace(base, kept))["data/users.json"]).toBe("new account");
  }
});

test("a second run never takes the chats that have just arrived", async () => {
  fs.rmSync(to, { recursive: true });
  await moveChats({ from, to, write });
  await applyRenames(plan.renames);
  expect(tree(to)).toMatchObject(CHATS);
});

test("every step is told, the copy up to the end", async () => {
  const steps: any[] = [];
  await moveChats({ from, to, write, copy: true, onStep: (x: any) => steps.push(x) });
  expect([...new Set(steps.map((x) => x.step))]).toEqual(["count", "copy", "check"]);
  const last = steps.findLast((x) => x.step === "copy");
  expect(last).toMatchObject({ part: 1, files: last.allFiles, bytes: last.allBytes });
});

test("a try that did not work leaves no empty folder", async () => {
  // a folder without a file is in the way of nothing, one with a file is
  const kept = path.join(to, "before-move-2026-01-01-00-00-00");
  put(kept, "data/users.json", "somebody's");
  fs.mkdirSync(path.join(to, "before-move-2026-01-02-00-00-00"));
  await clearEmpty(to);
  expect(fs.readdirSync(to).filter((x) => x.startsWith("before-move"))).toEqual([path.basename(kept)]);
  await expect(moveChats({ from, to, write, copy: true, onStep: ({ step }: { step: string }) => step === "copy" && put(from, "data/users/я/new.jsonl", "late") })).rejects.toThrow();
  expect(fs.readdirSync(to).filter((x) => x.startsWith("before-move"))).toEqual([path.basename(kept)]);
});

test("a rename that fails puts the others back", async () => {
  const blocked = path.join(base, "file", "x");
  put(base, "file", "not a folder");
  await expect(applyRenames([[path.join(from, "data"), path.join(to, "d")], [path.join(from, "config.yaml"), blocked]])).rejects.toThrow();
  expect(tree(from)).toMatchObject(CHATS);
});

test("an old copy that somebody used after the move is left alone", async () => {
  await moveChats({ from, to, write, copy: true });
  put(from, "data/users/я/чат.jsonl", "hello and more");
  let binned = false;
  expect(await clearOld(plan, async () => { binned = true; })).toBe("changed");
  expect(binned).toBe(false);
  expect(tree(from)).toMatchObject({ "data/users/я/чат.jsonl": "hello and more", "config.yaml": "port: 1" });
});

test("a bin that refuses leaves the folder and names it", async () => {
  await moveChats({ from, to, write, copy: true });
  expect(await clearOld(plan, async () => { throw new Error("no bin"); })).toBe(path.join(from, OLD));
  expect(tree(path.join(from, OLD))).toMatchObject(CHATS);
  // the next try, after a restart, ends it
  expect(await clearOld(plan, bin)).toBe("gone");
});

test("a chat written while files are copied stops the move", async () => {
  const before = tree(to);
  await expect(moveChats({ from, to, write, copy: true, onStep: ({ step }: { step: string }) => step === "copy" && put(from, "data/users/я/new.jsonl", "late") })).rejects.toMatchObject({ code: "changed" });
  expect(plan).toBeNull();
  expect(tree(to)).toEqual(before);
  expect(fs.readdirSync(to).sort()).toEqual(["config.yaml", "data"]);
});

test("links are carried, and one into the old folder points into the new", async () => {
  fs.symlinkSync(path.join(from, "data/users"), path.join(from, "data/link"), "junction");
  await moveChats({ from, to, write, copy: true });
  fs.rmSync(from, { recursive: true });
  expect(fs.readFileSync(path.join(to, "data/link/я/чат.jsonl"), "utf8")).toBe("hello");
});

test("the lock of the last run does not count as a change", async () => {
  const a = fingerprint(await listChats(from));
  fs.rmSync(path.join(from, "data/engine.lock"));
  expect(fingerprint(await listChats(from))).toBe(a);
});
