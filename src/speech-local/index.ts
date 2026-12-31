/**
 * Speech made on this computer: the model is downloaded on a click, runs in a process of its own, starts when a call
 * comes and is let go after ten idle minutes. The files are the machine's (`<data>/speech-local/`):
 *   program/   the library, its data, the built-in voices and the licences
 *   model/     the model's files
 * The voices a user makes are the user's (`voices/` of the workspace): `<id>.mtv` with `<id>.json` beside it.
 * Nothing downloads before the click, and the library's usage counts are off.
 */
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { unzipSync } from "fflate";
import { INSTALL_KIND } from "../install.js";
import { bytesHere, dirBytes, etaOf, fetchFile, JobAborted, sha256Of, sizeOf, type DownloadProgress } from "../local-download.js";
import { modelProcess, type ModelProcess } from "../local-process.js";
import { SPEECH_MODEL, SPEECH_PROGRAMS, type SpeechFile, type SpeechModelDef, type SpeechProgram } from "./catalog.js";
import { partsOf, scriptOf } from "./text.js";
import { readWav, wavOf } from "./wav.js";
import { SPEECH_CHILD_SOURCE } from "./worker-source.js";

export interface LocalVoice {
  id: string;
  name: string;
  language: string;
  /** Made by the user from a recording. */
  own: boolean;
}
interface VoiceFile extends LocalVoice { path: string; transcript: string }

export interface SpeechWord { text: string; /** ms */ start: number; end: number }
export interface SpokenClip { wav: Buffer; words: SpeechWord[]; voice: string; /** a sentence ran into the 30 s limit */ cut: boolean }

/** What may be wrong with a recording a voice was made from; the bits of neutts.h, in order. */
export const VOICE_WARNINGS = ["short", "long", "edge-noise", "timing", "transcript", "noisy", "phone", "echo"] as const;
export type VoiceWarning = (typeof VOICE_WARNINGS)[number];

export interface LocalSpeechStatus {
  supported: boolean;
  title: string;
  license: string;
  licenseUrl: string;
  languages: readonly string[];
  ramMb: number;
  diskBytes: number;
  state: "absent" | "partial" | "ready";
  downloadedBytes: number;
  job: { phase: "download" | "verify"; doneBytes: number; totalBytes: number; etaSec: number | null } | null;
  lastError: string | null;
}

/** An error the caller can act on; `status` is the HTTP one. */
export class LocalSpeechError extends Error {
  constructor(message: string, readonly status: 400 | 404 | 409 | 422, readonly code: string) { super(message); }
}

type Answer = { pcm?: string; words?: SpeechWord[]; cut?: boolean; warnings?: number };

export interface LocalSpeechOptions {
  /** `<data>/speech-local`. */
  dir: string;
  model?: SpeechModelDef;
  /** null: this system has none. */
  program?: SpeechProgram | null;
  fetch?: typeof fetch;
  createProcess?: () => ModelProcess<Answer>;
  idleMs?: number;
}

const READY_MARK = ".ready";
const RATE = 24000;
const MAX_VOICES = 100;
const VOICE_ID = /^my-[a-z0-9]{10}$/;

export class LocalSpeech {
  private readonly dir: string;
  private readonly model: SpeechModelDef;
  private readonly program: SpeechProgram | null;
  private readonly doFetch: typeof fetch;
  private readonly createProcess: () => ModelProcess<Answer>;
  private readonly idleMs: number;

  private job: (DownloadProgress & { phase: "download" | "verify"; abort: AbortController }) | null = null;
  private lastError: string | null = null;
  private running: { proc: ModelProcess<Answer>; loaded: Promise<unknown> } | null = null;
  private busy = 0;
  private idleTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(opts: LocalSpeechOptions) {
    this.dir = path.resolve(opts.dir);
    this.model = opts.model ?? SPEECH_MODEL;
    // the phone runs no downloaded program: there it has to come inside the app
    this.program = opts.program !== undefined ? opts.program : INSTALL_KIND === "android" ? null : (SPEECH_PROGRAMS[`${process.platform}-${process.arch}`] ?? null);
    this.doFetch = opts.fetch ?? fetch;
    // BUN_BE_BUN: a compiled build of the engine runs the script as Bun itself does
    this.createProcess = opts.createProcess ?? (() => modelProcess<Answer>({ dir: this.dir, file: "speech-process.mjs", source: SPEECH_CHILD_SOURCE, env: { BUN_BE_BUN: "1", NEUTTS_TELEMETRY: "0" } }));
    this.idleMs = opts.idleMs ?? 10 * 60_000;
  }

  private get programDir(): string { return path.join(this.dir, "program"); }
  private get modelDir(): string { return path.join(this.dir, "model"); }
  private get files(): { file: SpeechFile; dest: string }[] {
    const m = this.model;
    return [
      ...(this.program ? [{ file: this.program, dest: path.join(this.dir, this.program.name) }] : []),
      ...[m.backbone, m.decoder, m.encoder].map((file) => ({ file, dest: path.join(this.modelDir, file.name) })),
    ];
  }
  /** The program is unpacked and its archive gone: the mark holds the archive's hash. */
  private programReady(): boolean {
    try { return !!this.program && fs.readFileSync(path.join(this.programDir, READY_MARK), "utf8") === this.program.sha256; } catch { return false; }
  }
  private here(f: { file: SpeechFile; dest: string }): number {
    return f.file === this.program && this.programReady() ? f.file.size : bytesHere(f.dest, f.file.size);
  }

  isReady(): boolean {
    return this.programReady() && fs.existsSync(path.join(this.modelDir, READY_MARK)) && this.files.every((f) => f.file === this.program || sizeOf(f.dest) === f.file.size);
  }

  status(): LocalSpeechStatus {
    const m = this.model;
    const have = this.files.reduce((a, f) => a + this.here(f), 0);
    const ready = this.isReady();
    const j = this.job;
    return {
      supported: this.program !== null, title: m.title, license: m.license, licenseUrl: m.licenseUrl, languages: m.languages, ramMb: m.ramMb,
      diskBytes: ready ? dirBytes(this.dir) : this.files.reduce((a, f) => a + f.file.size, 0),
      state: ready ? "ready" : have > 0 ? "partial" : "absent",
      downloadedBytes: have,
      job: j && { phase: j.phase, doneBytes: j.doneBytes, totalBytes: j.totalBytes, etaSec: j.phase === "download" ? etaOf(j) : null },
      lastError: this.lastError,
    };
  }

  /** Starts the download in the background. */
  download(): void {
    if (!this.program) throw new LocalSpeechError("this system cannot run the speech model", 409, "unsupported");
    if (this.job) throw new LocalSpeechError("a download is running", 409, "busy");
    this.lastError = null;
    if (this.isReady()) return;
    this.job = { phase: "download", samples: [], abort: new AbortController(), doneBytes: this.files.reduce((a, f) => a + this.here(f), 0), totalBytes: this.files.reduce((a, f) => a + f.file.size, 0) };
    void this.run(this.job);
  }

  cancel(): boolean {
    this.job?.abort.abort();
    return this.job !== null;
  }

  private async run(job: NonNullable<LocalSpeech["job"]>): Promise<void> {
    const { signal } = job.abort;
    try {
      const wanted = this.files.filter((f) => !(f.file === this.program && this.programReady()));
      for (const f of wanted) await fetchFile({ url: f.file.url, dest: f.dest, name: f.file.name, size: f.file.size, progress: job, signal, fetch: this.doFetch });
      job.phase = "verify";
      for (const f of wanted) {
        if ((await sha256Of(f.dest, signal)) === f.file.sha256) continue;
        fs.rmSync(f.dest, { force: true });
        throw new Error(`${f.file.name}: the checksum does not match, download again`);
      }
      if (!this.programReady()) this.unpack();
      fs.writeFileSync(path.join(this.modelDir, READY_MARK), "");
    } catch (e) {
      this.lastError = signal.aborted || e instanceof JobAborted ? null : e instanceof Error ? e.message : String(e);
    } finally {
      this.job = null;
    }
  }

  /** Keeps the library, its data, the built-in voices and the licences of the package; the Python code stays out. */
  private unpack(): void {
    const program = this.program as SpeechProgram;
    const archive = path.join(this.dir, program.name);
    const wanted = (name: string): string | null => {
      if (name === `neutts/${program.lib}` || /^neutts\/(neutts-data|voices)\/[\w./-]+$/.test(name)) return name.slice("neutts/".length);
      const licence = /\.dist-info\/(licenses\/[\w./-]+)$/.exec(name);
      return licence?.[1] ?? null;
    };
    const entries = unzipSync(new Uint8Array(fs.readFileSync(archive)), { filter: (f) => wanted(f.name) !== null });
    fs.rmSync(this.programDir, { recursive: true, force: true });
    for (const [name, bytes] of Object.entries(entries)) {
      const to = path.resolve(this.programDir, wanted(name) as string);
      if (!to.startsWith(this.programDir + path.sep)) throw new Error("the program's archive has a file outside its folder");
      fs.mkdirSync(path.dirname(to), { recursive: true });
      fs.writeFileSync(to, bytes);
    }
    if (!fs.existsSync(path.join(this.programDir, program.lib))) throw new Error("the program's archive has no library in it");
    fs.writeFileSync(path.join(this.programDir, READY_MARK), program.sha256);
    fs.rmSync(archive, { force: true });
  }

  /** Deletes the model and the program (the users' own voices stay). Returns the bytes freed. */
  async remove(): Promise<number> {
    if (this.job) throw new LocalSpeechError("a download is running", 409, "busy");
    await this.release();
    const freed = dirBytes(this.dir);
    // the library may stay locked for a moment after its process has ended
    fs.rmSync(this.dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    return freed;
  }

  // ---------- voices ----------

  private builtIn(): VoiceFile[] {
    try {
      const list = JSON.parse(fs.readFileSync(path.join(this.programDir, "voices", "voices.json"), "utf8")) as Record<string, { language: string; transcript: string; replaced_by?: string }>;
      return Object.entries(list)
        .filter(([, v]) => !v.replaced_by && this.model.languages.includes(v.language))
        .map(([id, v]) => ({ id, name: id.charAt(0).toUpperCase() + id.slice(1), language: v.language, transcript: v.transcript, own: false, path: path.join(this.programDir, "voices", id + ".mtv") }));
    } catch {
      return [];
    }
  }

  private own(voicesDir: string): VoiceFile[] {
    let names: string[] = [];
    try { names = fs.readdirSync(voicesDir); } catch { /* none yet */ }
    const out: VoiceFile[] = [];
    for (const n of names) {
      const id = n.replace(/\.json$/, "");
      if (id === n || !VOICE_ID.test(id)) continue;
      try {
        const v = JSON.parse(fs.readFileSync(path.join(voicesDir, n), "utf8")) as { name?: unknown; language?: unknown; transcript?: unknown };
        const file = path.join(voicesDir, id + ".mtv");
        if (typeof v.name === "string" && typeof v.language === "string" && typeof v.transcript === "string" && fs.existsSync(file)) out.push({ id, name: v.name, language: v.language, transcript: v.transcript, own: true, path: file });
      } catch { /* a broken file is no voice */ }
    }
    return out.sort((a, b) => a.name.localeCompare(b.name));
  }

  /** What can speak now: the user's own voices first. Empty until the model is here. */
  voices(voicesDir: string): LocalVoice[] {
    if (!this.isReady()) return [];
    return [...this.own(voicesDir), ...this.builtIn()].map(({ id, name, language, own }) => ({ id, name, language, own }));
  }

  /** Makes a voice from a recording (16-bit WAV) and every word said in it. */
  async addVoice(voicesDir: string, input: { name?: unknown; language?: unknown; transcript?: unknown; audio?: unknown }): Promise<{ voice: LocalVoice; warnings: VoiceWarning[] }> {
    const bad = (m: string, code: string) => new LocalSpeechError(m, 400, code);
    const name = typeof input.name === "string" ? input.name.trim() : "";
    if (!name || name.length > 60) throw bad("name must be 1-60 characters", "name");
    const transcript = typeof input.transcript === "string" ? input.transcript.replace(/\s+/g, " ").trim() : "";
    if (!transcript || transcript.length > 1000) throw bad("transcript must hold every word said in the recording", "transcript");
    const language = typeof input.language === "string" ? input.language : "en";
    const heard = scriptOf(transcript);
    if (!this.model.languages.includes(language) || (heard !== null && heard !== language)) throw new LocalSpeechError("the model does not speak the language of this recording", 422, "language");
    const recording = typeof input.audio === "string" ? readWav(Buffer.from(input.audio, "base64")) : null;
    if (!recording) throw bad("audio must be a 16-bit WAV", "audio");
    if (recording.seconds < 1 || recording.seconds > 30) throw bad("the recording must be 1 to 30 seconds long", "length");
    if (this.own(voicesDir).length >= MAX_VOICES) throw new LocalSpeechError("there are too many voices", 409, "many");
    let id = "";
    while (id.length !== 13) id = "my-" + randomBytes(8).toString("hex").slice(0, 10);
    fs.mkdirSync(voicesDir, { recursive: true });
    const file = path.join(voicesDir, id + ".mtv");
    let bits = 0;
    try {
      const r = await this.call({ type: "clone", encoder: path.join(this.modelDir, this.model.encoder.name), pcm: recording.pcm.toString("base64"), rate: recording.rate, transcript, language, out: file });
      bits = r.warnings ?? 0;
      fs.writeFileSync(path.join(voicesDir, id + ".json"), JSON.stringify({ name, language, transcript, model: this.model.id }, null, 2) + "\n");
    } catch (e) {
      fs.rmSync(file, { force: true });
      throw e;
    }
    return { voice: { id, name, language, own: true }, warnings: VOICE_WARNINGS.filter((_, i) => bits & (1 << i)) };
  }

  removeVoice(voicesDir: string, id: string): boolean {
    if (!VOICE_ID.test(id) || !fs.existsSync(path.join(voicesDir, id + ".json"))) return false;
    for (const ext of [".json", ".mtv"]) fs.rmSync(path.join(voicesDir, id + ext), { force: true });
    return true;
  }

  // ---------- speaking ----------

  /** The text in a voice. With no voice named: the first one of the text's language. A voice that is gone is an error,
   *  so a character never starts to talk in somebody else's. */
  async speak(voicesDir: string, input: { text: string; voice?: string; language?: string }): Promise<SpokenClip> {
    if (!this.isReady()) throw new LocalSpeechError("the speech model is not downloaded", 409, "absent");
    const all = [...this.own(voicesDir), ...this.builtIn()];
    const heard = scriptOf(input.text);
    const asked = input.language && this.model.languages.includes(input.language) ? input.language : null;
    if ((heard !== null && !this.model.languages.includes(heard)) || (input.language && !asked)) throw new LocalSpeechError(`${this.model.title} does not speak the language of this text`, 422, "language");
    const voice = input.voice
      ? all.find((v) => v.id === input.voice)
      : all.find((v) => !v.own && v.language === (heard ?? asked?.slice(0, 2) ?? "en"));
    if (!voice) throw new LocalSpeechError("no such voice", 404, "voice");
    const parts = partsOf(input.text);
    if (!parts.length) throw new LocalSpeechError("text required", 400, "text");
    const r = await this.call({ type: "speak", voice: voice.path, transcript: voice.transcript, voiceLanguage: voice.language, language: heard ?? asked ?? voice.language, parts });
    return { wav: wavOf(Buffer.from(r.pcm ?? "", "base64"), RATE), words: r.words ?? [], cut: r.cut === true, voice: voice.id };
  }

  private async call(msg: Record<string, unknown>): Promise<Answer> {
    if (!this.isReady()) throw new LocalSpeechError("the speech model is not downloaded", 409, "absent");
    this.busy++;
    if (this.idleTimer) clearTimeout(this.idleTimer);
    try {
      if (!this.running?.proc.alive()) {
        const proc = this.createProcess();
        const m = this.model;
        const loaded = proc.call({ type: "load", lib: path.join(this.programDir, (this.program as SpeechProgram).lib), data: path.join(this.programDir, "neutts-data"), backbone: path.join(this.modelDir, m.backbone.name), decoder: path.join(this.modelDir, m.decoder.name) });
        this.running = { proc, loaded };
      }
      const { proc, loaded } = this.running;
      try {
        await loaded;
      } catch (e) {
        if (this.running?.proc === proc) this.running = null;
        void proc.close();
        throw e;
      }
      return await proc.call(msg);
    } finally {
      this.busy--;
      if (!this.busy) {
        if (this.idleTimer) clearTimeout(this.idleTimer);
        this.idleTimer = setTimeout(() => { if (!this.busy) void this.release(); }, this.idleMs);
        (this.idleTimer as { unref?: () => void }).unref?.();
      }
    }
  }

  private async release(): Promise<void> {
    if (this.idleTimer) clearTimeout(this.idleTimer);
    this.idleTimer = null;
    const r = this.running;
    this.running = null;
    await r?.proc.close();
  }

  /** Lets go of the loaded model (shutdown, tests). */
  close(): Promise<void> { return this.release(); }
}

const shared = new Map<string, LocalSpeech>();
/** The one of a data folder: every user of this engine shares the downloaded files. */
export function sharedLocalSpeech(dataDir: string): LocalSpeech {
  const dir = path.join(path.resolve(dataDir), "speech-local");
  let s = shared.get(dir);
  if (!s) shared.set(dir, (s = new LocalSpeech({ dir })));
  return s;
}
