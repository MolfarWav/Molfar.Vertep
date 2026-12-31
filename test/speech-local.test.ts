/** The speech model on this computer: the download, the voices, what it refuses, and the routes. The library is a fake. */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "bun:test";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { strToU8, zipSync } from "fflate";
import type { Hono } from "hono";
import { defaultInstanceConfig } from "../src/config.js";
import { EventBus } from "../src/server/ws.js";
import { bootstrapUserDir, userPaths } from "../src/paths.js";
import { buildApp, type AppEnv } from "../src/server/app.js";
import { SPEECH_MODEL, type SpeechFile, type SpeechModelDef, type SpeechProgram } from "../src/speech-local/catalog.js";
import { LocalSpeech } from "../src/speech-local/index.js";
import { partsOf, scriptOf } from "../src/speech-local/text.js";
import { readWav, wavOf } from "../src/speech-local/wav.js";
import { SessionService } from "../src/sessions.js";
import { UserService } from "../src/users.js";

const wheel = Buffer.from(zipSync({
  "neutts/fake.lib": strToU8("library"),
  "neutts/neutts.py": strToU8("print('python')"),
  "neutts/neutts-data/base/acronyms.txt": strToU8("AI"),
  "neutts/voices/nora.mtv": strToU8("nora"),
  "neutts/voices/voices.json": strToU8(JSON.stringify({
    nora: { language: "en", transcript: "The cell" }, lena: { language: "de", transcript: "Partikeln" },
    haruka: { language: "ja", transcript: "x" }, amelia: { language: "en", transcript: "It is", replaced_by: "nora" },
  })),
  "neutts-2.1.0.dist-info/licenses/LICENSE": strToU8("the licence"),
}));
const blobs: Record<string, Buffer> = { "p.whl": wheel, "b.gguf": Buffer.alloc(3000, 1), "d.gguf": Buffer.alloc(2000, 2), "e.gguf": Buffer.alloc(1000, 3) };
const ranges: string[] = [];
let server: ReturnType<typeof Bun.serve>;
let dir = "";
let sent: Record<string, unknown>[] = [];
let model: SpeechModelDef;
let program: SpeechProgram;

beforeAll(() => {
  server = Bun.serve({
    port: 0,
    fetch(req) {
      const body = blobs[new URL(req.url).pathname.slice(1)];
      if (!body) return new Response("", { status: 404 });
      const from = /^bytes=(\d+)-$/.exec(req.headers.get("range") ?? "")?.[1];
      if (from) { ranges.push(from); return new Response(new Uint8Array(body.subarray(Number(from))), { status: 206 }); }
      return new Response(new Uint8Array(body));
    },
  });
  const f = (name: string): SpeechFile => ({ name, url: `http://localhost:${server.port}/${name}`, size: blobs[name]!.length, sha256: crypto.createHash("sha256").update(blobs[name]!).digest("hex") });
  model = { ...SPEECH_MODEL, backbone: f("b.gguf"), decoder: f("d.gguf"), encoder: f("e.gguf") };
  program = { ...f("p.whl"), lib: "fake.lib" };
});
afterAll(() => { void server.stop(true); });
beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), "speech-local-")); sent = []; ranges.length = 0; });
afterEach(() => { fs.rmSync(dir, { recursive: true, force: true }); });

let starts = 0;
let dead = false;
const fakeProcess = () => {
  starts++;
  dead = false;
  return {
    async call(m: Record<string, unknown>) {
      sent.push(m);
      if (m.type === "clone") {
        if (m.transcript === "fail") throw new Error("too noisy");
        fs.writeFileSync(m.out as string, "voice");
        return { warnings: 0b100001 };
      }
      return m.type === "speak" ? { pcm: Buffer.alloc(4800).toString("base64"), words: [{ text: "Hi", start: 0, end: 90 }], cut: false } : {};
    },
    alive: () => !dead,
    async close() { dead = true; },
  };
};
const mk = (extra: Partial<ConstructorParameters<typeof LocalSpeech>[0]> = {}) => new LocalSpeech({ dir: path.join(dir, "speech-local"), model, program, createProcess: fakeProcess, ...extra });
const finished = async (s: LocalSpeech) => { while (s.status().job) await Bun.sleep(5); };
const ready = async (s: LocalSpeech) => { s.download(); await finished(s); expect(s.status().lastError).toBeNull(); expect(s.isReady()).toBe(true); return s; };
const voicesDir = () => path.join(dir, "voices");
const recording = (sec: number, rate = 16000) => wavOf(Buffer.alloc(sec * rate * 2), rate).toString("base64");

describe("text and sound", () => {
  it("tells the language by the script and leaves the Latin one open", () => {
    expect(["Hello there", "Привіт, як ти?", "你好，今天好吗", "こんにちは、元気ですか", "안녕하세요", "She said «так» and left"].map(scriptOf)).toEqual([null, "ru", "zh", "ja", "ko", null]);
  });
  it("cuts a long text at sentences and loses nothing", () => {
    const long = "One short sentence here. ".repeat(200);
    const parts = partsOf(long);
    expect(parts.length).toBeGreaterThan(2);
    expect(parts.every((p) => p.length <= 1500 && p.endsWith("."))).toBe(true);
    expect(parts.join(" ")).toBe(long.trim());
    expect(partsOf("a".repeat(4000)).join("")).toBe("a".repeat(4000));
    expect(partsOf(" \n ")).toEqual([]);
  });
  it("reads back its own WAV, averages two channels, refuses the rest", () => {
    const pcm = Buffer.from(new Int16Array([100, 300, -100, -300]).buffer);
    expect(readWav(wavOf(pcm, 24000))).toMatchObject({ rate: 24000, pcm });
    const stereo = wavOf(pcm, 24000);
    stereo.writeUInt16LE(2, 22);
    expect([...new Int16Array(new Uint8Array(readWav(stereo)!.pcm).buffer)]).toEqual([200, -200]);
    expect(readWav(Buffer.from("not a wav"))).toBeNull();
  });
});

describe("download", () => {
  it("keeps the library, the data, the voices and the licence, not the Python code", async () => {
    const s = mk();
    expect(s.status().state).toBe("absent");
    await ready(s);
    const at = (p: string) => fs.existsSync(path.join(dir, "speech-local", "program", p));
    expect([at("fake.lib"), at("neutts-data/base/acronyms.txt"), at("licenses/LICENSE"), at("neutts.py")]).toEqual([true, true, true, false]);
    expect(fs.existsSync(path.join(dir, "speech-local", "p.whl"))).toBe(false);
  });
  it("goes on from where it stopped", async () => {
    const part = path.join(dir, "speech-local", "model", "b.gguf.part");
    fs.mkdirSync(path.dirname(part), { recursive: true });
    fs.writeFileSync(part, blobs["b.gguf"]!.subarray(0, 1000));
    const s = mk();
    expect(s.status()).toMatchObject({ state: "partial", downloadedBytes: 1000 });
    await ready(s);
    expect(ranges).toEqual(["1000"]);
  });
  it("throws away a file with a wrong checksum and says so", async () => {
    const s = mk({ model: { ...model, decoder: { ...model.decoder, sha256: "0".repeat(64) } } });
    s.download();
    await finished(s);
    expect(s.isReady()).toBe(false);
    expect(s.status().lastError).toContain("checksum");
    expect(fs.existsSync(path.join(dir, "speech-local", "model", "d.gguf"))).toBe(false);
  });
  it("is off where the system has no program", () => {
    const s = mk({ program: null });
    expect(s.status().supported).toBe(false);
    expect(() => s.download()).toThrow();
  });
  it("remove frees the files and leaves the user's voices", async () => {
    const s = await ready(mk());
    await s.addVoice(voicesDir(), { name: "Me", transcript: "Every word", audio: recording(5) });
    expect(await s.remove()).toBeGreaterThan(6000);
    expect(s.status().state).toBe("absent");
    expect(fs.readdirSync(voicesDir()).length).toBe(2);
    expect(s.voices(voicesDir())).toEqual([]);
  });
});

describe("speaking", () => {
  it("lists voices it can speak with, the user's first", async () => {
    const s = await ready(mk());
    await s.addVoice(voicesDir(), { name: "Me", transcript: "Every word", audio: recording(5) });
    expect(s.voices(voicesDir()).map((v) => [v.name, v.language, v.own])).toEqual([["Me", "en", true], ["Nora", "en", false], ["Lena", "de", false]]);
  });
  it("speaks in the voice, starts the model once, and again after it died", async () => {
    starts = 0;
    const s = await ready(mk());
    const clip = await s.speak(voicesDir(), { text: "Hi" });
    expect(clip).toMatchObject({ voice: "nora", words: [{ text: "Hi", start: 0, end: 90 }] });
    expect(readWav(clip.wav)?.seconds).toBeCloseTo(0.1);
    await s.speak(voicesDir(), { text: "Hallo", voice: "lena" });
    expect(sent.at(-1)).toMatchObject({ voiceLanguage: "de", language: "de" });
    expect(starts).toBe(1);
    dead = true;
    await s.speak(voicesDir(), { text: "Hi" });
    expect(starts).toBe(2);
  });
  it("refuses Cyrillic, a language it does not know, and a voice that is gone", async () => {
    const s = await ready(mk());
    const code = (input: { text: string; voice?: string; language?: string }) => s.speak(voicesDir(), input).then(() => "spoke", (e) => e.code);
    expect(await code({ text: "Привіт, як справи?", voice: "nora" })).toBe("language");
    expect(await code({ text: "Hello", language: "uk" })).toBe("language");
    expect(await code({ text: "Hello", voice: "my-0123456789" })).toBe("voice");
  });
});

describe("a voice from a recording", () => {
  it("names what may be wrong with the recording", async () => {
    const s = await ready(mk());
    const r = await s.addVoice(voicesDir(), { name: "Me", transcript: "Every word", audio: recording(5) });
    expect(r.warnings).toEqual(["short", "noisy"]);
    await s.speak(voicesDir(), { text: "Hi", voice: r.voice.id });
    expect(sent.at(-1)).toMatchObject({ transcript: "Every word", voice: path.join(voicesDir(), r.voice.id + ".mtv") });
    expect(s.removeVoice(voicesDir(), "../" + r.voice.id)).toBe(false);
    expect(s.removeVoice(voicesDir(), r.voice.id)).toBe(true);
    expect(fs.readdirSync(voicesDir())).toEqual([]);
  });
  it("refuses a bad recording and leaves nothing behind", async () => {
    const s = await ready(mk());
    const code = (input: Record<string, unknown>) => s.addVoice(voicesDir(), { name: "Me", transcript: "Every word", audio: recording(5), ...input }).then(() => "made", (e) => e.code ?? e.message);
    expect(await code({ name: " " })).toBe("name");
    expect(await code({ transcript: "" })).toBe("transcript");
    expect(await code({ transcript: "Каждое слово" })).toBe("language");
    expect(await code({ audio: "bm90IHdhdg==" })).toBe("audio");
    expect(await code({ audio: recording(31) })).toBe("length");
    expect(await code({ transcript: "fail" })).toBe("too noisy");
    expect(fs.readdirSync(voicesDir())).toEqual([]);
  });
});

describe("routes", () => {
  it("download, list, speak, make a voice for its owner only, delete", async () => {
    const users = new UserService(dir);
    users.create("admin", "admin", { password: "admin-pass-1" });
    const tokens = ["alice", "bob"].map((n) => { const t = users.create(n, "user", { password: "test-pass-1" }).token; bootstrapUserDir(dir, n); return t; });
    const speech = mk();
    const app: Hono<AppEnv> = buildApp({ users, sessions: new SessionService(dir), config: defaultInstanceConfig(), dataDir: dir, bus: new EventBus(), localSpeech: speech });
    const call = async (method: string, p: string, body?: unknown, who = 0) => {
      const r = await app.request(p, { method, headers: { authorization: `Bearer ${tokens[who]}`, "content-type": "application/json" }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
      return { status: r.status, body: (await r.json()) as any };
    };
    expect((await call("POST", "/v1/audio/speech", { text: "Hi", provider: "local" })).status).toBe(409);
    expect((await call("GET", "/v1/audio/voices")).body.local).toEqual([]);
    expect((await call("POST", "/v1/audio/local/download")).body.job).not.toBeNull();
    await finished(speech);
    expect((await call("GET", "/v1/audio/local")).body.state).toBe("ready");
    const made = await call("POST", "/v1/audio/local/voices", { name: "Me", language: "en", transcript: "Every word", audio: recording(5) });
    expect(made.status).toBe(201);
    expect(fs.existsSync(path.join(userPaths(dir, "alice").voices, made.body.voice.id + ".mtv"))).toBe(true);
    expect((await call("GET", "/v1/audio/voices")).body.local[0].name).toBe("Me");
    expect((await call("GET", "/v1/audio/voices", undefined, 1)).body.local[0].name).toBe("Nora");
    const said = await call("POST", "/v1/audio/speech", { text: "Hi", provider: "local", voice: made.body.voice.id });
    expect(said.body.dataUrl).toStartWith("data:audio/wav;base64,");
    expect(said.body.words).toHaveLength(1);
    expect((await call("POST", "/v1/audio/speech", { text: "Hi", provider: "local", voice: made.body.voice.id }, 1)).status).toBe(404);
    expect((await call("POST", "/v1/audio/speech", { text: "Привіт", provider: "local" })).body.code).toBe("language");
    expect((await call("DELETE", `/v1/audio/local/voices/${made.body.voice.id}`)).status).toBe(200);
    expect((await call("DELETE", "/v1/audio/local")).body.state).toBe("absent");
  });
});
