/**
 * #741: within one plugin call a file's text is remembered in the guest, so a plugin that reads the same small file through
 * several helpers crosses into the host once (Social's forum home read settings.json 33 times in one route). A write keeps
 * the written text, a remove or a writeBase64 forgets the path; the next call starts empty.
 */
import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { FS_CACHE_CODE } from "../src/plugins/fs-cache.mjs";
import { discoverPlugins, invalidatePluginCache, runPluginRoute } from "../src/plugins/runtime.js";
import { PluginStoreService } from "../src/plugins/store.js";

type Raw = Record<string, (...a: any[]) => any>;
const withFsCache = new Function(`${FS_CACHE_CODE}\nreturn __withFsCache;`)() as (h: unknown) => any;

/** A fake host whose fs counts every call that would cross into the engine. */
function fakeHost(files: Record<string, string>) {
  const calls: string[] = [];
  const plainPath = (p: string) => p.split("/").filter((x) => x && x !== ".").join("/");
  const raw: Raw = {
    read: (p: string) => {
      calls.push(`read ${p}`);
      if (!(plainPath(p) in files)) throw new Error(`ENOENT (${p})`);
      return files[plainPath(p)];
    },
    readMany: (ps: string[]) => {
      calls.push(`readMany ${ps.join(",")}`);
      return ps.map((p) => (p in files ? files[p] : null));
    },
    write: (p: string, c: string) => {
      calls.push(`write ${p}`);
      files[p] = c;
    },
    writeBase64: (p: string) => {
      calls.push(`writeBase64 ${p}`);
      files[p] = "bytes";
    },
    remove: (p: string) => {
      calls.push(`remove ${p}`);
      for (const k of Object.keys(files)) if (k === p || k.startsWith(`${p}/`)) delete files[k];
    },
    list: () => {
      calls.push("list");
      return Object.keys(files);
    },
    stat: () => null,
    readBase64: () => "",
  };
  const host = withFsCache({ fs: raw, log: () => "logged", llm: { results: { a: 1 } } });
  return { host, calls, files };
}

describe("the fs cache of one call", () => {
  it("reads a file once, whatever the spelling of its path, and leaves the rest of host alone", () => {
    const { host, calls } = fakeHost({ "settings.json": "{}", "a/b.json": "B" });
    for (let i = 0; i < 33; i++) expect(host.fs.read("settings.json")).toBe("{}");
    expect(host.fs.read("./a//b.json")).toBe("B");
    expect(host.fs.read("a/b.json")).toBe("B");
    expect(calls).toEqual(["read settings.json", "read ./a//b.json"]);
    expect(host.log()).toBe("logged");
    expect(host.llm.results.a).toBe(1);
  });

  it("a missing file throws the same error each time, asked once", () => {
    const { host, calls } = fakeHost({});
    for (let i = 0; i < 3; i++) expect(() => host.fs.read("gone.json")).toThrow("ENOENT (gone.json)");
    expect(calls).toEqual(["read gone.json"]);
  });

  it("a write is read back as written; a remove and writeBase64 forget the path, a remove also what is under it", () => {
    const { host, calls } = fakeHost({ "x.json": "1", "d/a.json": "A", "d/b.json": "B" });
    expect(host.fs.read("x.json")).toBe("1");
    host.fs.write("x.json", "2");
    expect(host.fs.read("x.json")).toBe("2");
    expect(host.fs.readMany(["d/a.json", "d/b.json"])).toEqual(["A", "B"]);
    host.fs.remove("d");
    expect(host.fs.readMany(["d/a.json", "x.json"])).toEqual([null, "2"]);
    host.fs.writeBase64("x.json", "AAAA");
    expect(host.fs.read("x.json")).toBe("bytes");
    expect(calls).toEqual(["read x.json", "write x.json", "readMany d/a.json,d/b.json", "remove d", "readMany d/a.json", "writeBase64 x.json", "read x.json"]);
  });

  it("forgetting ignores letter case, so a write under another spelling never leaves a stale text", () => {
    const { host, files } = fakeHost({ "Notes.json": "old" });
    expect(host.fs.read("Notes.json")).toBe("old");
    host.fs.write("notes.json", "new");
    files["Notes.json"] = "new"; // what Windows would see: one file
    expect(host.fs.read("Notes.json")).toBe("new");
  });

  it("readMany asks only for what it has not seen, and a path that leaves the folder is never remembered", () => {
    const { host, calls } = fakeHost({ "a.json": "A", "b.json": "B" });
    host.fs.read("a.json");
    expect(host.fs.readMany(["a.json", "b.json", "c.json"])).toEqual(["A", "B", null]);
    expect(host.fs.readMany(["b.json"])).toEqual(["B"]);
    expect(() => host.fs.read("../a.json")).toThrow();
    expect(() => host.fs.read("../a.json")).toThrow();
    expect(calls).toEqual(["read a.json", "readMany b.json,c.json", "read ../a.json", "read ../a.json"]);
  });

  it("list and stat always ask", () => {
    const { host, calls } = fakeHost({ "a.json": "A" });
    host.fs.list();
    host.fs.list();
    expect(calls).toEqual(["list", "list"]);
  });
});

describe("the fs cache in a real plugin call", () => {
  let dir: string;
  let appData: string;
  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "fs-cache-"));
    appData = path.join(dir, "appdata");
    fs.mkdirSync(appData, { recursive: true });
  });
  afterEach(() => {
    try {
      fs.rmSync(dir, { recursive: true, force: true });
    } catch {
      /* watcher races */
    }
    invalidatePluginCache();
  });
  const deps = () => ({ store: new PluginStoreService(path.join(dir, "store")), models: {} as never, grantsFor: () => [] as string[] });
  const call = async (code: string) => {
    const p = path.join(dir, "plugins", "reader");
    fs.mkdirSync(p, { recursive: true });
    fs.writeFileSync(path.join(p, "manifest.json"), JSON.stringify({ name: "Reader", version: "1", permissions: ["routes", "fs"], origin: "local" }));
    fs.writeFileSync(path.join(p, "plugin.js"), code);
    const found = discoverPlugins(path.join(dir, "plugins"))[0]!;
    found.fsRoot = appData;
    return (await runPluginRoute(found, { method: "POST", path: "/x", query: {}, body: {} }, deps()))?.json as Record<string, unknown>;
  };

  it("a route reads back its own write, a removed file is gone, and the next call sees a change made outside", async () => {
    fs.writeFileSync(path.join(appData, "s.json"), "one");
    const code = `export function handleRoute(req, host) {
      const first = host.fs.read("s.json");
      host.fs.write("s.json", "two");
      const second = host.fs.read("s.json");
      host.fs.remove("s.json");
      let third = "";
      try { third = host.fs.read("s.json"); } catch (e) { third = "gone"; }
      host.fs.write("s.json", "four");
      return { status: 200, json: { first, second, third, many: host.fs.readMany(["s.json", "none.json"]) } };
    }`;
    expect(await call(code)).toEqual({ first: "one", second: "two", third: "gone", many: ["four", null] });
    fs.writeFileSync(path.join(appData, "s.json"), "outside");
    expect(await call(`export function handleRoute(req, host) { return { status: 200, json: { t: host.fs.read("s.json") } }; }`)).toEqual({ t: "outside" });
  });
});
