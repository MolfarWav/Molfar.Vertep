/** Text models on this computer (#625): download, versions, the server process, the tasks of a device, what a sync and a backup
 *  carry, the routes. The server is a stub and the files are made here: nothing is downloaded. */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "bun:test";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { strToU8, unzipSync, zipSync } from "fflate";
import { defaultInstanceConfig } from "../src/config.js";
import { readTar, unpackProgram } from "../src/gen-local/archive.js";
import { catalogProblems, estimateRam, fitOf, GEN_MODELS, GEN_PROGRAMS, type GenModelDef, type GenProgram } from "../src/gen-local/catalog.js";
import { checkAnswer, GEN_FIXTURES } from "../src/gen-local/fixtures.js";
import { LocalGeneration } from "../src/gen-local/index.js";
import { explainExit, keepLoopbackDirect, serverArgs, serverEnv } from "../src/gen-local/server-process.js";
import { UserModelService } from "../src/models.js";
import { bootstrapUserDir, userPaths } from "../src/paths.js";
import { exportProfile } from "../src/profile-backup.js";
import { reservedProviderIds } from "../src/providers/custom.js";
import { buildApp } from "../src/server/app.js";
import { EventBus } from "../src/server/ws.js";
import { SessionService } from "../src/sessions.js";
import { decodeBlob } from "../src/sync/engine.js";
import { readSecretBundle } from "../src/sync/local.js";
import { UserService } from "../src/users.js";

const windows = process.platform === "win32";
const EXE = windows ? "llama-server.exe" : "llama-server";
const sha = (b: Uint8Array) => crypto.createHash("sha256").update(b).digest("hex");

/** One tar entry, the way the archives of the releases are written. */
function tarEntry(name: string, body: string | Buffer = "", type = "0", link = ""): Buffer {
  const data = Buffer.from(body);
  const h = Buffer.alloc(512);
  h.write(name, 0, 100);
  h.write("0000755\0", 100);
  h.write(`${data.length.toString(8).padStart(11, "0")}\0`, 124);
  h.write("        ", 148);
  h.write(type, 156);
  h.write(link, 157, 100);
  h.write("ustar\0" + "00", 257);
  h.write(`${h.reduce((a, b) => a + b, 0).toString(8).padStart(6, "0")}\0 `, 148);
  return Buffer.concat([h, data, Buffer.alloc((512 - (data.length % 512)) % 512)]);
}
const tar = (...entries: Buffer[]) => Buffer.concat([...entries, Buffer.alloc(1024)]);

const programBlob = (word: string): Buffer => windows
  ? Buffer.from(zipSync({ [`build/bin/${EXE}`]: strToU8(word), "build/bin/ggml.dll": strToU8("lib"), LICENSE: strToU8("MIT") }))
  : gzipSync(tar(tarEntry("llama-b1/", "", "5"), tarEntry(`llama-b1/${EXE}`, word), tarEntry("llama-b1/LICENSE", "MIT")));

const blobs: Record<string, Buffer> = {
  [windows ? "p1.zip" : "p1.tar.gz"]: programBlob("one"),
  [windows ? "p2.zip" : "p2.tar.gz"]: programBlob("two"),
  "good.gguf": Buffer.from(`GOOD ${"a".repeat(5000)}`),
  "next.gguf": Buffer.from(`GOOD ${"b".repeat(6000)}`),
  "free.gguf": Buffer.from(`FREE ${"c".repeat(100)}`),
  "nomem.gguf": Buffer.from(`NOMEM ${"d".repeat(100)}`),
  "hang.gguf": Buffer.from(`HANG ${"e".repeat(100)}`),
  "open.gguf": Buffer.from(`OPEN ${"f".repeat(100)}`),
};
const asked: { name: string; from: string }[] = [];
let hold: Promise<void> | null = null;
let gated = false;
let server: ReturnType<typeof Bun.serve>;
let host = "";
let dir = "";
let stub = "";
const open: LocalGeneration[] = [];

beforeAll(() => {
  server = Bun.serve({
    port: 0,
    async fetch(req) {
      const name = new URL(req.url).pathname.split("/").pop() ?? "";
      const body = blobs[name];
      if (gated) return new Response("", { status: 403 });
      if (!body) return new Response("", { status: 404 });
      const from = /^bytes=(\d+)-$/.exec(req.headers.get("range") ?? "")?.[1] ?? "";
      asked.push({ name, from });
      if (hold) await hold;
      return from ? new Response(new Uint8Array(body.subarray(Number(from))), { status: 206 }) : new Response(new Uint8Array(body));
    },
  });
  host = `http://localhost:${server.port}/`;
});
afterAll(() => { void server.stop(true); });
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "gen-local-"));
  stub = path.join(dir, "stub", "llama-stub.ts");
  fs.mkdirSync(path.dirname(stub));
  fs.copyFileSync(path.join(import.meta.dir, "fixtures", "llama-stub.ts"), stub);
  asked.length = 0;
  hold = null;
  gated = false;
});
afterEach(async () => {
  for (const g of open.splice(0)) await g.close();
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

const model = (id: string, file: string, over: Partial<GenModelDef> = {}): GenModelDef => ({ ...(GEN_MODELS[0] as GenModelDef), id, title: `Model ${id}`, file, size: (blobs[file] as Buffer).length, sha256: sha(blobs[file] as Buffer), ...over });
const program = (n: 1 | 2 = 1): GenProgram => {
  const name = `p${n}${windows ? ".zip" : ".tar.gz"}`;
  return { version: `b${n}`, name, url: host + name, size: (blobs[name] as Buffer).length, sha256: sha(blobs[name] as Buffer), gpu: null };
};
const mk = (models: GenModelDef[], extra: Partial<ConstructorParameters<typeof LocalGeneration>[0]> = {}) => {
  const g = new LocalGeneration({ dir: path.join(dir, "gen-local"), models, program: program(), modelHost: host, command: () => [process.execPath, stub], ...extra });
  open.push(g);
  return g;
};
const finished = async (g: LocalGeneration) => { while (g.status().job) await Bun.sleep(5); };
const get = async (g: LocalGeneration, id: string) => { g.download(id); await finished(g); expect(g.status().lastError).toBeNull(); return g; };
const seen = () => fs.readFileSync(path.join(path.dirname(stub), "seen.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l) as { argv?: string[]; key?: string; pid?: number; env?: string[]; body?: Record<string, any>; dropped?: boolean });
const starts = () => seen().filter((s) => s.argv);
const gone = (pid: number) => { try { process.kill(pid, 0); return false; } catch { return true; } };
const service = (g: LocalGeneration, who = "alice") => {
  bootstrapUserDir(dir, who);
  const s = new UserModelService(who, userPaths(dir, who), defaultInstanceConfig());
  s.useLocalGeneration(g);
  return s;
};
const say = (content: string) => ({ model: "this-computer/m", messages: [{ role: "user" as const, content }] });
const failed = (p: Promise<unknown>) => p.then(() => "no error", (e: Error) => e.message);

describe("the catalog", () => {
  it("is pinned, complete and free of typos", () => {
    expect(catalogProblems()).toEqual([]);
    expect(GEN_MODELS.map((m) => m.tier)).toEqual(["light", "light", "medium", "medium", "powerful"]);
    expect(GEN_MODELS.every((m) => m.measured === null)).toBe(true);
    expect(GEN_PROGRAMS["darwin-x64"]).toBeUndefined();
    expect(catalogProblems([{ ...(GEN_MODELS[0] as GenModelDef), revision: "main", sha256: "x" }])).toHaveLength(2);
  });
  it("estimates more than the file, and warns before the memory is gone", () => {
    const big = GEN_MODELS.find((m) => m.tier === "powerful") as GenModelDef;
    const need = estimateRam(big.size, big.kvBytesPerToken, 8192);
    expect(need).toBeGreaterThan(big.size + 1e9);
    expect([8e9, 10e9, 16e9].map((ram) => fitOf(need, ram))).toEqual(["no", "tight", "fits"]);
    expect(fitOf(need, 11e9, 1.1e9)).toBe("tight");
  });
});

describe("the archive", () => {
  const into = () => path.join(dir, "out");
  const write = (name: string, b: Uint8Array) => { const f = path.join(dir, name); fs.writeFileSync(f, b); return f; };
  it("keeps the server, its libraries and the licences, wherever they are in a zip", () => {
    const f = write("a.zip", zipSync({ "build/bin/llama-server.exe": strToU8("s"), "build/bin/ggml.dll": strToU8("l"), "build/bin/llama-cli.exe": strToU8("c"), "other/x.dll": strToU8("x"), "LICENSE-httplib": strToU8("mit") }));
    expect(unpackProgram(f, into(), true)).toBe("llama-server.exe");
    expect(fs.readdirSync(into()).sort()).toEqual(["LICENSE-httplib", "ggml.dll", "llama-server.exe"]);
  });
  it.skipIf(windows)("keeps the short names of libraries in a tar, and long paths", () => {
    const long = `llama-b1/${"n".repeat(120)}.so`;
    const f = write("a.tar.gz", gzipSync(tar(
      tarEntry("./", "", "5"), tarEntry("llama-b1/llama-server", "s"), tarEntry("llama-b1/libllama.so.0.1", "l"), tarEntry("llama-b1/libllama.so", "", "2", "libllama.so.0.1"),
      tarEntry("././@LongLink", `${long}\0`, "L"), tarEntry("cut", "long"), tarEntry("llama-b1/rpc-server", "r"),
    )));
    unpackProgram(f, into(), false);
    expect(fs.readdirSync(into()).sort()).toEqual(["libllama.so", "libllama.so.0.1", "llama-server", path.basename(long)]);
    expect(fs.readlinkSync(path.join(into(), "libllama.so"))).toBe("libllama.so.0.1");
    expect(fs.statSync(path.join(into(), "llama-server")).mode & 0o100).toBe(0o100);
  });
  it("refuses a path or a link that leaves the folder, and writes nothing", () => {
    const srv = tarEntry("a/llama-server", "s");
    for (const bad of [
      tarEntry("../evil.so", "x"), tarEntry("/etc/evil.so", "x"), tarEntry("a/../../evil.so", "x"), tarEntry("C:/evil.dll", "x"), tarEntry("a\\..\\..\\evil.dll", "x"),
      tarEntry("a/lib.so", "", "2", "/etc/passwd"), tarEntry("a/lib.so", "", "2", "../../x"), tarEntry("a/hard.so", "", "1", "a/llama-server"), tarEntry("a/dev", "", "3"),
      Buffer.concat([tarEntry("PaxHeader", "22 path=../../evil.so\n", "x"), tarEntry("a/ok.so", "x")]),
    ]) {
      const f = write("bad.tar.gz", gzipSync(tar(srv, bad)));
      expect(() => unpackProgram(f, into(), false)).toThrow(/archive/);
    }
    for (const name of ["../evil.dll", "/evil.dll", "a/../../evil.dll", "C:\\evil.dll"]) {
      const f = write("bad.zip", zipSync({ "a/llama-server.exe": strToU8("s"), [name]: strToU8("x") }));
      expect(() => unpackProgram(f, into(), true)).toThrow(/archive/);
    }
    expect(fs.existsSync(into())).toBe(false);
  });
  it("refuses a damaged tar and one without the server", () => {
    const t = tar(tarEntry("a/llama-server", "s"));
    t[0] = 0x7a;
    expect(() => readTar(t)).toThrow("damaged");
    expect(() => unpackProgram(write("n.tar.gz", gzipSync(tar(tarEntry("a/readme", "s")))), into(), false)).toThrow("no server");
  });
});

describe("how the server is started", () => {
  const base = { modelFile: path.resolve("/m/a.gguf"), modelId: "m", context: 8192, gpu: "cpu" as const, port: 5000 };
  it("takes only our own values", () => {
    const args = serverArgs(base);
    expect(args.join(" ")).toContain("--host 127.0.0.1 --port 5000");
    for (const a of ["--no-ui", "--offline"]) expect(args).toContain(a);
    expect(args.join(" ")).toContain("--device none");
    expect(serverArgs({ ...base, gpu: "auto" }).join(" ")).toContain("--n-gpu-layers auto");
    for (const bad of [{ modelFile: "a.gguf" }, { modelFile: path.resolve("/m/a.sh") }, { modelId: "--tools" }, { context: 1.5 }, { context: 1e9 }, { port: 0 }, { gpu: "all" }]) {
      expect(() => serverArgs({ ...base, ...bad } as never)).toThrow("bad");
    }
  });
  it("gives the process a secret and none of the program's own switches or our keys", () => {
    Object.assign(process.env, { LLAMA_ARG_TOOLS: "all", LLAMA_ARG_HOST: "0.0.0.0", HF_TOKEN: "t", MY_API_KEY: "k" });
    try {
      const env = serverEnv("s3cret");
      expect(Object.keys(env).filter((k) => /LLAMA|HF_|API_KEY/.test(k))).toEqual(["LLAMA_API_KEY"]);
      expect(env.LLAMA_API_KEY).toBe("s3cret");
    } finally {
      for (const k of ["LLAMA_ARG_TOOLS", "LLAMA_ARG_HOST", "HF_TOKEN", "MY_API_KEY"]) delete process.env[k];
    }
  });
  it("keeps the loopback address off a proxy: text never leaves the computer", async () => {
    const env = { NO_PROXY: "corp.example", no_proxy: "*" };
    keepLoopbackDirect(env);
    keepLoopbackDirect(env);
    expect(env).toEqual({ NO_PROXY: "corp.example,127.0.0.1", no_proxy: "*" });
    const script = `const m = await import(${JSON.stringify(path.resolve("src/gen-local/server-process.ts"))});
      const at = (body) => Bun.serve({ port: 0, hostname: "127.0.0.1", fetch: () => new Response(body) });
      const own = at("own"); const proxy = at("proxy");
      process.env.HTTP_PROXY = process.env.http_proxy = "http://127.0.0.1:" + proxy.port;
      m.keepLoopbackDirect();
      console.log(await (await fetch("http://127.0.0.1:" + own.port)).text()); process.exit(0);`;
    const { NO_PROXY: _a, no_proxy: _b, ...clean } = process.env;
    const r = Bun.spawnSync([process.execPath, "-e", script], { env: clean as Record<string, string> });
    expect(r.stdout.toString().trim()).toBe("own");
  });
  it("says in plain words why it ended", () => {
    expect(explainExit("M", 1, null, "ggml_aligned_malloc: failed to allocate 9 MB")).toContain("not enough memory");
    expect(explainExit("M", null, "SIGKILL", "")).toContain("memory ran out");
    expect(explainExit("M", 0xc0000135, null, "")).toContain("Visual C++");
    expect(explainExit("M", 3, null, "a\nb\nc\nd")).toContain("exit code 3). Its last words: b | c | d");
  });
});

describe("download", () => {
  it("fetches the program once and the model, and keeps no archive", async () => {
    const g = mk([model("m", "good.gguf"), model("n", "next.gguf")]);
    expect(g.status()).toMatchObject({ supported: true, program: { installed: false }, models: [{ state: "absent" }, { state: "absent" }] });
    await get(g, "m");
    await get(g, "n");
    expect(asked.map((a) => a.name)).toEqual([program().name, "good.gguf", "next.gguf"]);
    expect(g.installed().map((m) => m.id)).toEqual(["m", "n"]);
    expect(fs.existsSync(path.join(dir, "gen-local", "program", program().name))).toBe(false);
  });
  it("goes on from where it stopped", async () => {
    const d = model("m", "good.gguf");
    const g = mk([d]);
    const at = path.join(dir, "gen-local", "models", "m", `${d.revision.slice(0, 10)}-${d.sha256.slice(0, 8)}`);
    fs.mkdirSync(at, { recursive: true });
    fs.writeFileSync(path.join(at, "good.gguf.part"), (blobs["good.gguf"] as Buffer).subarray(0, 2000));
    expect(g.status().models[0]).toMatchObject({ state: "partial", downloadedBytes: 2000 });
    await get(g, "m");
    expect(asked.at(-1)).toEqual({ name: "good.gguf", from: "2000" });
  });
  it("deletes a file with a wrong checksum and never uses it", async () => {
    const g = mk([model("m", "good.gguf", { sha256: "0".repeat(64) })]);
    g.download("m");
    await finished(g);
    expect(g.status().lastError).toMatchObject({ model: "m", message: expect.stringContaining("checksum") });
    expect(g.isReady("m")).toBe(false);
    expect(g.status().models[0]?.downloadedBytes).toBe(0);
  });
  it("one download at a time; a cancelled one is no error", async () => {
    let go: () => void = () => undefined;
    hold = new Promise((r) => { go = r; });
    const g = mk([model("m", "good.gguf"), model("n", "next.gguf")]);
    g.download("m");
    expect(() => g.download("n")).toThrow("another download");
    expect(() => g.download("m")).toThrow("another download");
    expect(g.cancel()).toBe(true);
    go();
    await finished(g);
    expect(g.status().lastError).toBeNull();
    expect(g.isReady("m")).toBe(false);
  });
  it("checks the room on the disk first, and names a publisher's gate", async () => {
    expect(() => mk([model("m", "good.gguf")], { freeBytes: () => 1000 }).download("m")).toThrow("not enough room");
    gated = true;
    const g = mk([model("m", "good.gguf")]);
    g.download("m");
    await finished(g);
    expect(g.status().lastError?.message).toContain("sign-in");
  });
  it("is off where the system has no program", () => {
    const g = mk([model("m", "good.gguf")], { program: null });
    expect(g.status().supported).toBe(false);
    expect(() => g.download("m")).toThrow("cannot run");
  });
});

describe("a newer version", () => {
  const newer = { revision: "b".repeat(40) };
  it("takes over only after it answered, and one can go back", async () => {
    await get(mk([model("m", "good.gguf")]), "m");
    const g = mk([model("m", "next.gguf", newer)], { program: program(2) });
    expect(g.isReady("m")).toBe(true);
    expect(g.status()).toMatchObject({ program: { update: true, version: "b1" }, models: [{ state: "ready", update: true }] });
    await get(g, "m");
    expect(g.status()).toMatchObject({ program: { update: false, version: "b2", previousBytes: expect.any(Number) }, models: [{ update: false, previousBytes: blobs["good.gguf"]!.length }] });
    await g.rollback("m");
    expect(g.status().models[0]).toMatchObject({ update: true, previousBytes: blobs["next.gguf"]!.length });
    await service(g).generate(say("hi"));
    expect(starts().at(-1)?.argv?.[1]).toContain("good.gguf");
    expect(g.dropPrevious("m")).toBeGreaterThan(6000);
    expect(g.status().models[0]?.previousBytes).toBeNull();
  });
  it("one that fails its check changes nothing", async () => {
    await get(mk([model("m", "good.gguf")]), "m");
    for (const file of ["free.gguf", "nomem.gguf"]) {
      const g = mk([model("m", file, newer)]);
      g.download("m");
      await finished(g);
      expect(g.status().lastError?.message).toContain("the one before stays in use");
      expect(g.status().models[0]).toMatchObject({ state: "ready", update: true });
      expect((await service(g).generate(say("hi"))).text).toBe("one two three");
    }
  });
  it("a model the catalog dropped keeps working", async () => {
    await get(mk([model("old", "good.gguf")]), "old");
    const g = mk([model("m", "next.gguf")]);
    expect(g.installed().map((m) => m.id)).toEqual(["old"]);
    await g.remove("old");
    expect(g.status().models.map((m) => m.id)).toEqual(["m"]);
  });
});

describe("answering through the model service", () => {
  it("is a free local model with this device's context, listed only while it is here", async () => {
    const g = mk([model("m", "good.gguf")]);
    const s = service(g);
    expect((await s.available()).some((m) => m.provider === "this-computer")).toBe(false);
    await get(g, "m");
    s.setContextOverride("this-computer/m", 999);
    expect((await s.available()).find((m) => m.provider === "this-computer")).toMatchObject({ modelId: "m", location: "local", contextWindow: 8192, pricing: { input: 0, output: 0 }, costChecks: false });
    const r = await s.generate(say("hi"));
    expect(r).toMatchObject({ text: "one two three", model: "this-computer/m", usage: { costTotal: 0, priced: true } });
    expect(g.status().usage).toEqual({ answers: 1, input: 7, output: 5 });
  });
  it("sends a schema as a schema, thinking off, and reads the answer as JSON", async () => {
    const s = service(await get(mk([model("m", "good.gguf")]), "m"));
    const schema = { type: "object", properties: { age: { type: "integer" }, mood: { type: "string", enum: ["calm"] } }, required: ["age", "mood"] };
    expect((await s.generate({ ...say("x"), schema })).json).toEqual({ age: 34, mood: "calm" });
    const body = seen().at(-1)?.body ?? {};
    expect(body.response_format.json_schema.schema).toEqual(schema);
    expect(body.tools).toBeUndefined();
    expect(body.chat_template_kwargs).toEqual({ enable_thinking: false });
    expect(body.max_tokens).toBeGreaterThan(0);
  });
  it("one process for all requests, one request at a time, a new secret each start and never in the arguments or a log", async () => {
    const g = await get(mk([model("m", "good.gguf")]), "m");
    const s = service(g);
    const lines: string[] = [];
    const log = console.log;
    console.log = (...a: unknown[]) => { lines.push(a.join(" ")); };
    try {
      await Promise.all([1, 2, 3].map((i) => s.generate(say(`hi ${i}`))));
      await g.unload();
      await s.generate(say("again"));
    } finally {
      console.log = log;
    }
    const all = starts();
    expect(all).toHaveLength(2);
    const keys = all.map((x) => x.key as string);
    expect(keys.every((k) => /^[0-9a-f]{64}$/.test(k))).toBe(true);
    expect(keys[0]).not.toBe(keys[1]);
    for (const k of keys) {
      expect(JSON.stringify(all.map((x) => x.argv))).not.toContain(k);
      expect(lines.join("\n")).not.toContain(k);
      expect(JSON.stringify(g.status())).not.toContain(k);
    }
    expect(gone(all[0]?.pid as number)).toBe(true);
  });
  it("a process that dies fails that request in words, and the next one starts it again", async () => {
    const s = service(await get(mk([model("m", "good.gguf")]), "m"));
    let got = "";
    const why = await failed(s.generate(say("CRASH"), (d) => { got += d; }));
    expect(got).not.toBe("");
    expect(why).toContain("exit code 3");
    expect(why).toContain("the last words");
    expect((await s.generate(say("hi"))).text).toBe("one two three");
    expect(starts()).toHaveLength(2);
  });
  it("stops starting it after three deaths; a test tries again", async () => {
    const g = await get(mk([model("m", "good.gguf")]), "m");
    const s = service(g);
    for (let i = 0; i < 3; i++) expect(await failed(s.generate(say("CRASH")))).toContain("exit code 3");
    expect(await failed(s.generate(say("hi")))).toContain("stopped 3 times");
    expect(starts()).toHaveLength(3);
    expect((await g.test("m")).validJson).toBe(true);
    expect((await s.generate(say("hi"))).text).toBe("one two three");
  });
  it("a cancel stops the writing and leaves the model ready", async () => {
    const g = await get(mk([model("m", "good.gguf")]), "m");
    const s = service(g);
    const stop = new AbortController();
    let n = 0;
    const r = await s.generate({ ...say("SLOW"), signal: stop.signal }, () => { if (++n === 3) stop.abort(); });
    expect(r.text).toStartWith("w0 w1");
    expect((await s.generate(say("hi"))).text).toBe("one two three");
    expect(starts()).toHaveLength(1);
    expect(seen().some((x) => x.dropped)).toBe(true);
  });
  it("a request given up while it waits does not hold the line", async () => {
    const s = service(await get(mk([model("m", "good.gguf")]), "m"));
    const first = new AbortController();
    const slow = s.generate({ ...say("SLOW"), signal: first.signal }, () => undefined).catch(() => undefined);
    await Bun.sleep(150);
    const second = new AbortController();
    const waiting = s.generate({ ...say("hi"), signal: second.signal });
    second.abort();
    expect((await waiting).text).toBe("");
    first.abort();
    await slow;
    expect((await s.generate(say("hi"))).text).toBe("one two three");
  });
  it("lets go when idle, and says so when memory ran out, it hangs, or somebody else answers", async () => {
    const g = await get(mk([model("m", "good.gguf")], { idleMs: 60 }), "m");
    await service(g).generate(say("hi"));
    const pid = starts().at(-1)?.pid as number;
    for (let i = 0; i < 100 && !gone(pid); i++) await Bun.sleep(20);
    expect(gone(pid)).toBe(true);
    expect(g.status().models[0]?.loaded).toBe(false);
    const g2 = mk([model("x", "nomem.gguf"), model("y", "hang.gguf"), model("z", "open.gguf")], { readyMs: 1000 });
    for (const id of ["x", "y", "z"]) await get(g2, id);
    const s2 = service(g2);
    expect(await failed(s2.generate({ ...say("hi"), model: "this-computer/x" }))).toContain("not enough memory");
    expect(await failed(s2.generate({ ...say("hi"), model: "this-computer/y" }))).toContain("did not get ready");
    expect(await failed(s2.generate({ ...say("hi"), model: "this-computer/z" }))).toContain("nothing was sent");
  });
  it("a text longer than the context points at the setting", async () => {
    const s = service(await get(mk([model("m", "good.gguf")]), "m"));
    expect(await failed(s.generate(say("x".repeat(30_000))))).toContain("longer than this model's context (8192 tokens)");
  });
  it("never goes to another model when it is missing, by name, as the default or as a task's choice", async () => {
    const calls: string[] = [];
    const cloud = Bun.serve({ port: 0, fetch(req) { calls.push(new URL(req.url).pathname); return Response.json({ data: [{ id: "big" }] }); } });
    try {
      const p = bootstrapUserDir(dir, "alice");
      fs.writeFileSync(p.connections, JSON.stringify({ version: 1, connections: { c_cloud: { name: "Cloud", api: "openai-completions", baseUrl: `http://127.0.0.1:${cloud.port}/v1`, models: [{ id: "big" }] } } }));
      const g = mk([model("m", "good.gguf")]);
      const s = service(g);
      expect((await s.available()).map((m) => m.modelId)).toContain("big");
      expect(await failed(s.generate(say("hi")))).toContain("not on this device");
      fs.writeFileSync(p.settings, JSON.stringify({ model: "this-computer/m" }));
      expect(await failed(s.generate({ messages: [{ role: "user", content: "hi" }] }))).toContain("not on this device");
      fs.writeFileSync(p.settings, JSON.stringify({ model: "c_cloud/big" }));
      s.setLocalRoles({ background: "m" });
      expect(await failed(s.generate({ messages: [{ role: "user", content: "hi" }], source: "app:roleplay/memory", paramsKey: "note" }))).toContain("not on this device");
      expect(calls.filter((c) => c.includes("completions"))).toEqual([]);
      // installed, it does the background task, but not a chat's reply that names no model
      await get(g, "m");
      expect((await s.generate({ messages: [{ role: "user", content: "hi" }], source: "app:roleplay/memory", paramsKey: "note" })).model).toBe("this-computer/m");
      await failed(s.generate({ messages: [{ role: "user", content: "hi" }], source: "app:roleplay/engine", paramsKey: "reply" }));
      expect(calls.filter((c) => c.includes("completions"))).toHaveLength(1);
    } finally {
      void cloud.stop(true);
    }
  });
  it("no file can take the provider's name", () => {
    expect(reservedProviderIds().has("this-computer")).toBe(true);
  });
});

describe("delete, settings, test", () => {
  it("does not delete a model that is answering; a loaded one is let go first; the last takes the program along", async () => {
    const g = await get(mk([model("m", "good.gguf"), model("n", "next.gguf")]), "m");
    await get(g, "n");
    const lease = await g.acquire("m");
    expect(await failed(g.remove("m"))).toContain("answering now");
    lease.release();
    const pid = starts().at(-1)?.pid as number;
    expect(await g.remove("m")).toBeGreaterThan(5000);
    expect(gone(pid)).toBe(true);
    expect(g.status().program.installed).toBe(true);
    await g.remove("n");
    expect(g.status()).toMatchObject({ program: { installed: false }, models: [{ state: "absent" }, { state: "absent" }] });
    expect(await failed(g.remove("../../x"))).toBe("unknown model");
  });
  it("keeps its settings, refuses odd ones, and loads the model again with new ones", async () => {
    const g = await get(mk([model("m", "good.gguf")]), "m");
    expect(g.settings()).toEqual({ gpu: "cpu", context: 8192 });
    for (const bad of [{ gpu: "all" }, { context: 5000 }, { context: "8192" }]) expect(() => g.setSettings(bad)).toThrow();
    const s = service(g);
    await s.generate(say("hi"));
    g.setSettings({ gpu: "auto", context: 16384 });
    await s.generate(say("hi"));
    expect(starts().at(-1)?.argv?.join(" ")).toMatch(/--ctx-size 16384 .*--n-gpu-layers auto/);
  });
  it("the test measures on this computer and marks itself old after a change", async () => {
    const g = await get(mk([model("m", "good.gguf")]), "m");
    const t = await g.test("m");
    expect(t).toMatchObject({ validJson: true, fieldsTotal: 8, fieldsRight: 1, tokensPerSec: 20, gpu: "cpu", context: 8192 });
    expect(t.coldFirstMs).toBeGreaterThan(0);
    expect(g.status().models[0]).toMatchObject({ test: { at: t.at }, testStale: false });
    g.setSettings({ context: 4096 });
    expect(g.status().models[0]?.testStale).toBe(true);
  });
  it("the answers are checked in code", () => {
    const [f] = GEN_FIXTURES;
    expect(checkAnswer(f!, '{"name":"mara voss","age":34,"city":"Porto","job":"Clockmaker"}')).toEqual({ valid: true, right: 3, total: 4 });
    expect(checkAnswer(f!, '{"name":"Mara Voss","age":"34","city":"Lisbon","job":"x"}')).toMatchObject({ valid: false });
    expect(checkAnswer(f!, "Mara, 34")).toEqual({ valid: false, right: 0, total: 4 });
    expect(new Set(GEN_FIXTURES.map((x) => `${x.kind}-${x.lang}`)).size).toBe(6);
  });
});

describe("the device and its workspace", () => {
  async function engine(name: string, models: GenModelDef[]) {
    const dataDir = path.join(dir, name);
    fs.mkdirSync(dataDir, { recursive: true });
    const users = new UserService(dataDir);
    const { token } = users.create("mia", "admin", { password: "admin-pass-1" });
    const p = bootstrapUserDir(dataDir, "mia");
    const gen = mk(models, { dir: path.join(dataDir, "gen-local") });
    const config = { ...defaultInstanceConfig(), apps: { ...defaultInstanceConfig().apps, packageDownloads: false } };
    const app = buildApp({ users, sessions: new SessionService(dataDir), config, dataDir, bus: new EventBus() as never, localGeneration: gen });
    const call = async (method: string, route: string, body?: unknown) => {
      const r = await app.request(route, { method, headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
      return { status: r.status, body: (await r.json()) as any };
    };
    const job = async (route: string) => {
      await call("POST", route, {});
      for (;;) { const { job: j } = (await call("GET", "/v1/sync/job")).body; if (!j.running) return j; await Bun.sleep(20); }
    };
    return { dataDir, p, gen, call, job };
  }
  const ID = "sentinel-model-7";

  it("a sync and a backup carry what the model wrote, never the model, its settings or the choice of tasks", async () => {
    const store = path.join(dir, "shared");
    const desk = await engine("desk", [model(ID, "good.gguf")]);
    const phone = await engine("phone", [model("other", "next.gguf")]);
    for (const e of [desk, phone]) expect((await e.call("POST", "/v1/sync/folder", { path: store })).status).toBe(200);
    await get(desk.gen, ID);
    await get(phone.gen, "other");
    await desk.gen.test(ID);
    expect((await desk.call("PUT", "/v1/generation/local/roles", { quick: ID, background: ID })).body.roles).toEqual({ quick: ID, assistant: null, background: ID });
    await desk.call("PUT", "/v1/generation/local/settings", { gpu: "auto", context: 16384 });
    await phone.call("PUT", "/v1/generation/local/roles", { quick: "other" });
    const card = path.join("apps", "roleplay", "data", "characters", "c1", "card.json");
    fs.mkdirSync(path.dirname(path.join(desk.p.root, card)), { recursive: true });
    fs.writeFileSync(path.join(desk.p.root, card), JSON.stringify({ name: "Made on the desk" }));
    await desk.call("PUT", "/v1/sync/settings", { passphrase: "long enough", scope: { secrets: true } });
    expect((await desk.job("/v1/sync/push")).error).toBeUndefined();

    // every byte of the sync, unpacked
    const manifest = fs.readdirSync(store, { recursive: true }).map(String).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(fs.readFileSync(path.join(store, f), "utf8"))).find((m) => m.files);
    expect(Object.keys(manifest.files)).toContain(`w/${card.split(path.sep).join("/")}`);
    const bytes: string[] = [JSON.stringify(manifest)];
    for (const f of fs.readdirSync(store, { recursive: true }).map(String)) {
      const at = path.join(store, f);
      const e = Object.values(manifest.files as Record<string, { h: string; s: number }>).find((x) => path.basename(f).startsWith(x.h));
      if (e && fs.statSync(at).isFile()) bytes.push(decodeBlob(fs.readFileSync(at), e).toString("latin1"));
    }
    expect(bytes.length).toBeGreaterThan(3);
    const zip = unzipSync(new Uint8Array(await exportProfile(desk.dataDir, "mia", { engine: "1.0.0" })));
    expect(Object.keys(zip).length).toBeGreaterThan(3);
    const packed = Object.entries(zip).map(([n, b]) => n + Buffer.from(b).toString("latin1"));
    for (const text of [...bytes, ...packed]) {
      for (const mark of [ID, "gen-local", "this-computer", "GOOD aaaa"]) expect(text).not.toContain(mark);
    }

    // the sealed keys cannot be read here: what goes into them can
    expect(JSON.stringify(Object.entries(readSecretBundle(desk.p) ?? {}).map(([k, v]) => k + v.toString()))).not.toContain(ID);

    // the phone gets the card, keeps its own choices and downloads nothing
    const before = asked.length;
    expect((await phone.job("/v1/sync/pull")).error).toBeUndefined();
    expect(JSON.parse(fs.readFileSync(path.join(phone.p.root, card), "utf8")).name).toBe("Made on the desk");
    expect((await phone.call("GET", "/v1/generation/local")).body).toMatchObject({ roles: { quick: "other", background: null }, settings: { gpu: "cpu", context: 8192 }, job: null });
    expect(asked.length).toBe(before);
    // and back: an edit on the phone returns, the desk keeps its own
    fs.writeFileSync(path.join(phone.p.root, card), JSON.stringify({ name: "Edited on the phone" }));
    expect((await phone.job("/v1/sync/push")).error).toBeUndefined();
    expect((await desk.job("/v1/sync/pull")).error).toBeUndefined();
    expect(JSON.parse(fs.readFileSync(path.join(desk.p.root, card), "utf8")).name).toBe("Edited on the phone");
    expect((await desk.call("GET", "/v1/generation/local")).body).toMatchObject({ roles: { quick: ID, background: ID }, settings: { gpu: "auto", context: 16384 } });
  });

  it("the routes: download, test, tasks, a quick answer by the chosen model, delete", async () => {
    const e = await engine("one", [model("m", "good.gguf")]);
    expect((await e.call("POST", "/v1/generation/local/download", { model: "nope" })).status).toBe(404);
    expect((await e.call("PUT", "/v1/generation/local/roles", { quick: "m" })).status).toBe(400);
    expect((await e.call("POST", "/v1/generation/local/test", { model: "m" })).status).toBe(409);
    expect((await e.call("POST", "/v1/generation/local/download", { model: "m" })).body.job).not.toBeNull();
    await finished(e.gen);
    expect((await e.call("GET", "/v1/models")).body.models.at(-1)).toMatchObject({ provider: "this-computer", modelId: "m", location: "local" });
    // ticking a model shortens the pickers; the one on this computer stays in them
    fs.writeFileSync(e.p.connections, JSON.stringify({ version: 1, connections: { c_x: { name: "X", api: "openai-completions", baseUrl: "http://127.0.0.1:1/v1", models: [{ id: "a" }, { id: "b" }] } } }));
    await e.call("PUT", "/v1/models/shown", { refs: [(await e.call("GET", "/v1/models?all=1")).body.models.map((m: any) => `${m.provider}/${m.modelId}`).find((r: string) => r !== "this-computer/m") ?? "c_x/a"], shown: true });
    expect((await e.call("GET", "/v1/models")).body.models.at(-1).modelId).toBe("m");
    expect((await e.call("POST", "/v1/generation/local/test", { model: "m" })).body.models[0].test.validJson).toBe(true);
    expect((await e.call("PUT", "/v1/generation/local/roles", { quick: "m", assistant: "m" })).body.roles.quick).toBe("m");
    expect((await e.call("PUT", "/v1/generation/local/roles", { cook: "m" })).status).toBe(400);
    const answer = await e.call("POST", "/v1/agent", { message: "How do I change the theme?", runMode: "quick", model: "missing/model" });
    expect(answer.body).toMatchObject({ runMode: "quick", finalText: "one two three" });
    const sent = seen().filter((x) => x.body).at(-1)?.body as { messages: { content: string }[] };
    expect(JSON.stringify(sent.messages).length).toBeLessThan(20_000);
    // a synced default or a per-model number cannot point at this computer
    expect((await e.call("PUT", "/v1/settings", { model: "this-computer/m" })).status).toBe(400);
    expect((await e.call("PUT", "/v1/models/context", { ref: "this-computer/m", contextWindow: 5 })).status).toBe(400);
    expect((await e.call("PUT", "/v1/models/pricing", { ref: "this-computer/m", pricing: { input: 1 } })).status).toBe(400);
    expect((await e.call("POST", "/v1/generation/local/unload")).body.models[0].loaded).toBe(false);
    const del = await e.call("DELETE", "/v1/generation/local/m");
    expect(del.body).toMatchObject({ roles: { quick: null, assistant: null }, models: [{ state: "absent" }] });
    expect(del.body.freed).toBeGreaterThan(5000);
  });
});
