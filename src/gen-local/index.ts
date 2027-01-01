/**
 * Text models on this computer (#625): a click downloads the program and a model, then the model is one more model of
 * the engine (`this-computer/<id>`, provider.ts). It starts when a request comes, answers one request at a time and is
 * let go after ten idle minutes. Everything lives under `<data>/gen-local/`, the machine's folder: never in a user's
 * workspace, so a sync and a backup cannot carry it.
 *   program/<version>/        the unpacked server with its libraries and licences
 *   models/<id>/<version>/    one model file
 *   state.json                which version of each is in use, and the one before it
 *   settings.json, tests.json this computer's own choices and measurements
 *
 * A version folder counts only with its `installed.json`, written after the checksum. A newer pinned version gets a
 * folder of its own, and the one in use stays in use until the newer one has answered a test question.
 * Nothing here falls back to another model: a model that is missing or fails is an error.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { INSTALL_KIND } from "../install.js";
import { bytesHere, dirBytes, etaOf, fetchFile, JobAborted, sha256Of, sizeOf, type DownloadProgress } from "../local-download.js";
import { unpackProgram } from "./archive.js";
import { estimateRam, fitOf, GEN_CONTEXTS, GEN_DEFAULT_CONTEXT, GEN_MODELS, GEN_PROGRAM_LICENSE, GEN_PROGRAMS, modelUrl, sourceUrl, type GenFit, type GenModelDef, type GenProgram, type GenRole, type GenTier } from "./catalog.js";
import { checkAnswer, SELF_TEST, type GenFixture } from "./fixtures.js";
import { endLeftover, startServer, type GenGpu, type GenServer } from "./server-process.js";

export type { GenGpu } from "./server-process.js";

/** An error the caller can act on; `status` is the HTTP one. */
export class LocalGenError extends Error {
  constructor(message: string, readonly status: 400 | 404 | 409 | 507, readonly code: string) { super(message); }
}

export interface GenSettings { gpu: GenGpu; context: number }

/** What a test on this computer found: a measurement, kept with what it was measured on. */
export interface GenTestResult {
  at: number;
  version: string;
  program: string;
  gpu: GenGpu;
  context: number;
  validJson: boolean;
  fieldsRight: number;
  fieldsTotal: number;
  cases: { id: string; lang: string; valid: boolean; right: number; total: number }[];
  /** Loading plus the first answer's first word; null when the model was already loaded. */
  coldFirstMs: number | null;
  /** The next answer's first word, ms. */
  warmFirstMs: number;
  tokensPerSec: number | null;
  peakBytes: number | null;
}

export interface GenModelStatus {
  id: string;
  tier: GenTier;
  title: string;
  quantization: string;
  license: string;
  licenseUrl: string;
  sourceUrl: string;
  revision: string;
  roles: readonly GenRole[];
  publisher: GenModelDef["publisher"];
  /** The download, bytes: the model's file (the program comes on top once). */
  sizeBytes: number;
  /** Our arithmetic at the chosen context, never a measurement. */
  estimatedRam: number;
  fit: GenFit;
  state: "absent" | "partial" | "ready";
  downloadedBytes: number;
  diskBytes: number;
  /** A newer pinned version than the one in use. */
  update: boolean;
  /** The version before, kept so one can go back; its bytes on disk. */
  previousBytes: number | null;
  loaded: boolean;
  answering: boolean;
  test: GenTestResult | null;
  /** The test was made with other settings or another version. */
  testStale: boolean;
}

export interface GenStatus {
  supported: boolean;
  program: { title: string; license: string; licenseUrl: string; version: string; downloadBytes: number; installed: boolean; diskBytes: number; update: boolean; previousBytes: number | null; gpu: GenProgram["gpu"] };
  models: GenModelStatus[];
  /** `model` is "program" when only the program is being changed. */
  job: { model: string; phase: "download" | "verify" | "check"; doneBytes: number; totalBytes: number; etaSec: number | null } | null;
  lastError: { model: string; message: string } | null;
  settings: GenSettings;
  contexts: readonly number[];
  computer: { ramBytes: number; freeDiskBytes: number | null; cpu: string; cores: number; system: string };
  /** Answers given by models on this computer since the engine started; they cost nothing and are counted apart. */
  usage: { answers: number; input: number; output: number };
}

interface InstalledModel { def: GenModelDef; version: string; file: string }
interface InstalledProgram { version: string; exe: string; gpu: GenProgram["gpu"]; release: string }
interface Slots { current: string | null; previous: string | null }
interface State { program: Slots; models: Record<string, Slots> }

/** One request's turn with a loaded model. */
export interface GenLease {
  baseUrl: string;
  secret: string;
  /** The model was loaded for this request. */
  cold: boolean;
  /** Waits a moment for the process to end, then says why it did; null when it is alive. */
  failure(): Promise<string | null>;
  release(): void;
}

export interface LocalGenerationOptions {
  /** `<data>/gen-local`. */
  dir: string;
  models?: readonly GenModelDef[];
  /** null: this system has none. */
  program?: GenProgram | null;
  /** Where model files come from (tests). */
  modelHost?: string;
  fetch?: typeof fetch;
  /** How the server's file is run (a test puts an interpreter before it). */
  command?: (exe: string) => readonly string[];
  idleMs?: number;
  readyMs?: number;
  freeBytes?: (dir: string) => number | null;
  totalRam?: number;
}

const NONE: Slots = { current: null, previous: null };
const MARK = "installed.json";
/** Starts that failed or models that died, within this time: after the third we stop trying by ourselves. */
const CRASH_WINDOW = 10 * 60_000;
const CRASH_MAX = 3;
/** Left free on the disk after a download. */
const SPARE = 300_000_000;
const GB = (n: number) => `${(n / 1e9).toFixed(1)} GB`;

const readJson = <T>(file: string): T | null => {
  try { return JSON.parse(fs.readFileSync(file, "utf8")) as T; } catch { return null; }
};
function writeJson(file: string, v: unknown): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, `${JSON.stringify(v, null, 2)}\n`);
  fs.renameSync(tmp, file);
}
function freeBytesOf(dir: string): number | null {
  for (let d = dir; ; d = path.dirname(d)) {
    try { const s = fs.statfsSync(d); return s.bavail * s.bsize; } catch { /* not made yet */ }
    if (path.dirname(d) === d) return null;
  }
}
const abortError = () => Object.assign(new Error("Request was aborted"), { name: "AbortError" });
function orAbort<T>(p: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return p;
  if (signal.aborted) { p.catch(() => undefined); return Promise.reject(abortError()); }
  return new Promise<T>((ok, fail) => {
    const stop = () => fail(abortError());
    signal.addEventListener("abort", stop, { once: true });
    p.then(ok, fail).finally(() => signal.removeEventListener("abort", stop));
  });
}

type Job = DownloadProgress & { model: string; phase: "download" | "verify" | "check"; abort: AbortController };
interface Running { server: GenServer; model: InstalledModel; program: InstalledProgram; settings: GenSettings }

export class LocalGeneration {
  private readonly dir: string;
  private readonly models: readonly GenModelDef[];
  private readonly program: GenProgram | null;
  private readonly modelHost: string | undefined;
  private readonly doFetch: typeof fetch;
  private readonly command: (exe: string) => readonly string[];
  private readonly idleMs: number;
  private readonly readyMs: number | undefined;
  private readonly freeBytes: (dir: string) => number | null;
  private readonly totalRam: number;

  private job: Job | null = null;
  private lastError: GenStatus["lastError"] = null;
  private running: Running | null = null;
  private starting: { model: string; abort: AbortController; done: Promise<unknown> } | null = null;
  /** The model whose request has its turn now. */
  private answering: string | null = null;
  private tail: Promise<void> = Promise.resolve();
  private waiting = 0;
  private idleTimer: ReturnType<typeof setTimeout> | null = null;
  private crashes: { at: number; why: string }[] = [];
  private used = { answers: 0, input: 0, output: 0 };
  private swept = false;
  /** Called when the list of models that can answer may have changed (the app tells open pages). */
  onChange: (() => void) | null = null;

  constructor(o: LocalGenerationOptions) {
    this.dir = path.resolve(o.dir);
    this.models = o.models ?? GEN_MODELS;
    // the phone runs no downloaded program
    this.program = o.program !== undefined ? o.program : INSTALL_KIND === "android" ? null : (GEN_PROGRAMS[`${process.platform}-${process.arch}`] ?? null);
    this.modelHost = o.modelHost;
    this.doFetch = o.fetch ?? fetch;
    this.command = o.command ?? ((exe) => [exe]);
    this.idleMs = o.idleMs ?? 10 * 60_000;
    this.readyMs = o.readyMs;
    this.freeBytes = o.freeBytes ?? freeBytesOf;
    this.totalRam = o.totalRam ?? os.totalmem();
  }

  // ---------- what is here ----------

  private state(): State {
    const s = readJson<Partial<State>>(path.join(this.dir, "state.json"));
    return { program: { ...NONE, ...s?.program }, models: s?.models ?? {} };
  }
  private saveState(s: State): void {
    writeJson(path.join(this.dir, "state.json"), s);
    this.onChange?.();
  }
  private programDir(version: string): string { return path.join(this.dir, "program", version); }
  private modelDir(id: string, version?: string | null): string { return path.join(this.dir, "models", id, ...(version ? [version] : [])); }

  private programVersion(): string { return this.program ? `${this.program.version}-${this.program.sha256.slice(0, 8)}` : ""; }
  private static versionOf(d: GenModelDef): string { return `${d.revision.slice(0, 10)}-${d.sha256.slice(0, 8)}`; }

  private installedProgram(version: string | null): InstalledProgram | null {
    if (!version) return null;
    const m = readJson<InstalledProgram>(path.join(this.programDir(version), MARK));
    return m && fs.existsSync(path.join(this.programDir(version), m.exe)) ? m : null;
  }
  private installedModel(id: string, version: string | null | undefined): InstalledModel | null {
    if (!version) return null;
    const def = readJson<GenModelDef>(path.join(this.modelDir(id, version), MARK));
    if (!def) return null;
    const file = path.join(this.modelDir(id, version), def.file);
    return sizeOf(file) === def.size ? { def, version, file } : null;
  }
  private current(id: string): InstalledModel | null { return this.installedModel(id, this.state().models[id]?.current); }

  /** The catalog, and after it what is installed but no longer listed: it keeps working. */
  private known(): GenModelDef[] {
    const extra = Object.keys(this.state().models).filter((id) => !this.models.some((m) => m.id === id)).map((id) => this.current(id)?.def).filter((d): d is GenModelDef => !!d);
    return [...this.models, ...extra];
  }

  /** Models that can answer now, with the context they answer in. */
  installed(): (GenModelDef & { context: number })[] {
    if (!this.installedProgram(this.state().program.current)) return [];
    const { context } = this.settings();
    return this.known().map((d) => this.current(d.id)?.def).filter((d): d is GenModelDef => !!d).map((d) => ({ ...d, context }));
  }
  isReady(id: string): boolean { return this.installed().some((m) => m.id === id); }

  settings(): GenSettings {
    const s = readJson<Partial<GenSettings>>(path.join(this.dir, "settings.json"));
    return { gpu: s?.gpu === "auto" ? "auto" : "cpu", context: (GEN_CONTEXTS as readonly number[]).includes(s?.context ?? 0) ? (s?.context as number) : GEN_DEFAULT_CONTEXT };
  }
  /** A change takes effect with the next request: the model is loaded again. */
  setSettings(patch: { gpu?: unknown; context?: unknown }): GenSettings {
    if (patch.gpu !== undefined && patch.gpu !== "cpu" && patch.gpu !== "auto") throw new LocalGenError("gpu must be cpu or auto", 400, "gpu");
    if (patch.context !== undefined && !(GEN_CONTEXTS as readonly unknown[]).includes(patch.context)) throw new LocalGenError(`context must be one of ${GEN_CONTEXTS.join(", ")}`, 400, "context");
    const next = { ...this.settings(), ...(patch.gpu !== undefined ? { gpu: patch.gpu as GenGpu } : {}), ...(patch.context !== undefined ? { context: patch.context as number } : {}) };
    writeJson(path.join(this.dir, "settings.json"), next);
    this.crashes = [];
    this.onChange?.();
    return next;
  }

  private tests(): Record<string, GenTestResult> { return readJson<Record<string, GenTestResult>>(path.join(this.dir, "tests.json")) ?? {}; }

  /** `beside`: bytes another model on this computer holds when both work (the embeddings one). */
  status(beside = 0): GenStatus {
    const st = this.state();
    const set = this.settings();
    const tests = this.tests();
    const p = this.program;
    const prog = this.installedProgram(st.program.current);
    const j = this.job;
    return {
      supported: p !== null,
      program: {
        title: GEN_PROGRAM_LICENSE.title, license: GEN_PROGRAM_LICENSE.license, licenseUrl: GEN_PROGRAM_LICENSE.url,
        version: prog?.release ?? p?.version ?? "", downloadBytes: p?.size ?? 0, installed: !!prog,
        diskBytes: prog ? dirBytes(this.programDir(st.program.current as string)) : 0,
        update: !!prog && !!p && st.program.current !== this.programVersion(),
        previousBytes: this.installedProgram(st.program.previous) ? dirBytes(this.programDir(st.program.previous as string)) : null,
        gpu: prog?.gpu ?? p?.gpu ?? null,
      },
      models: this.known().map((d) => {
        const slots = st.models[d.id] ?? NONE;
        const now = this.installedModel(d.id, slots.current);
        const shown = now?.def ?? d;
        const version = LocalGeneration.versionOf(d);
        const listed = this.models.includes(d);
        const have = now ? now.def.size : bytesHere(path.join(this.modelDir(d.id, version), d.file), d.size);
        const need = estimateRam(shown.size, shown.kvBytesPerToken, set.context);
        const test = tests[d.id] ?? null;
        const before = this.installedModel(d.id, slots.previous);
        return {
          id: d.id, tier: d.tier, title: d.title, quantization: shown.quantization, license: shown.license, licenseUrl: shown.licenseUrl, sourceUrl: sourceUrl(shown), revision: shown.revision, roles: d.roles, publisher: d.publisher,
          sizeBytes: d.size, estimatedRam: need, fit: fitOf(need, this.totalRam, beside),
          state: now && prog ? "ready" : have > 0 ? "partial" : "absent",
          downloadedBytes: have, diskBytes: now ? now.def.size : 0,
          update: !!now && listed && slots.current !== version,
          previousBytes: before ? before.def.size : null,
          loaded: this.running?.model.def.id === d.id && this.running.server.alive(),
          answering: this.answering === d.id,
          test, testStale: !!test && (test.version !== slots.current || test.program !== st.program.current || test.gpu !== set.gpu || test.context !== set.context),
        } satisfies GenModelStatus;
      }),
      job: j && { model: j.model, phase: j.phase, doneBytes: j.doneBytes, totalBytes: j.totalBytes, etaSec: j.phase === "download" ? etaOf(j) : null },
      lastError: this.lastError,
      settings: set, contexts: GEN_CONTEXTS,
      computer: { ramBytes: this.totalRam, freeDiskBytes: this.freeBytes(this.dir), cpu: os.cpus()[0]?.model?.trim() ?? "", cores: os.cpus().length, system: `${process.platform} ${process.arch}` },
      usage: { ...this.used },
    };
  }

  // ---------- download, update, go back, delete ----------

  /**
   * Starts a download in the background: what is missing or older than the catalog of the model and the program
   * (`id` "program": the program alone). One at a time, for everybody.
   */
  download(id: string): void {
    const def = this.models.find((m) => m.id === id);
    if (!def && id !== "program") throw new LocalGenError("unknown model", 404, "unknown");
    const program = this.program;
    if (!program) throw new LocalGenError("this system cannot run a text model of its own", 409, "unsupported");
    if (this.job) throw new LocalGenError("another download is running", 409, "busy");
    const st = this.state();
    const wanted: { kind: "program" | "model"; url: string; dest: string; name: string; size: number; sha256: string }[] = [];
    if (st.program.current !== this.programVersion() || !this.installedProgram(st.program.current)) {
      const ready = this.installedProgram(this.programVersion());
      if (!ready) wanted.push({ kind: "program", url: program.url, dest: path.join(this.dir, "program", program.name), name: program.name, size: program.size, sha256: program.sha256 });
    }
    if (def) {
      const version = LocalGeneration.versionOf(def);
      if (!this.installedModel(def.id, version)) wanted.push({ kind: "model", url: modelUrl(def, this.modelHost), dest: path.join(this.modelDir(def.id, version), def.file), name: def.file, size: def.size, sha256: def.sha256 });
    }
    const total = wanted.reduce((a, f) => a + f.size, 0);
    const have = wanted.reduce((a, f) => a + bytesHere(f.dest, f.size), 0);
    // the program unpacks to several times its archive
    const need = total - have + (wanted.some((f) => f.kind === "program") ? program.size * 5 : 0) + SPARE;
    const free = this.freeBytes(this.dir);
    if (wanted.length && free !== null && free < need) throw new LocalGenError(`There is not enough room on the disk: ${GB(need)} needed, ${GB(free)} free.`, 507, "disk");
    this.lastError = null;
    const job: Job = { model: id, phase: "download", samples: [], abort: new AbortController(), doneBytes: have, totalBytes: total };
    this.job = job;
    void this.run(job, def ?? null, wanted);
  }

  cancel(): boolean {
    this.job?.abort.abort();
    return this.job !== null;
  }

  private async run(job: Job, def: GenModelDef | null, wanted: { kind: "program" | "model"; url: string; dest: string; name: string; size: number; sha256: string }[]): Promise<void> {
    const { signal } = job.abort;
    try {
      for (const f of wanted) await fetchFile({ url: f.url, dest: f.dest, name: f.name, size: f.size, progress: job, signal, fetch: this.doFetch });
      job.phase = "verify";
      for (const f of wanted) {
        if ((await sha256Of(f.dest, signal)) !== f.sha256) {
          fs.rmSync(f.dest, { force: true });
          throw new Error(`${f.name}: the checksum does not match, so the file was deleted. Download it again.`);
        }
        if (f.kind === "program") {
          const dir = this.programDir(this.programVersion());
          const exe = unpackProgram(f.dest, dir);
          writeJson(path.join(dir, MARK), { version: this.programVersion(), exe, gpu: this.program?.gpu ?? null, release: this.program?.version ?? "" } satisfies InstalledProgram);
          fs.rmSync(f.dest, { force: true });
        } else if (def) {
          writeJson(path.join(path.dirname(f.dest), MARK), def);
        }
      }
      await this.activate(job, def);
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      if (!(signal.aborted || e instanceof JobAborted)) {
        this.lastError = { model: job.model, message: /the server answered 40[13]/.test(message) ? `${message}. The publisher may now ask for a sign-in for this file, so it cannot be downloaded from here.` : message };
      }
    } finally {
      this.job = null;
    }
  }

  /** Puts the new versions in use. What replaces a working version first has to answer a test question. */
  private async activate(job: Job, def: GenModelDef | null): Promise<void> {
    const st = this.state();
    const nextProgram = this.programVersion();
    const nextModel = def ? LocalGeneration.versionOf(def) : null;
    const replaces = (this.installedProgram(st.program.current) && st.program.current !== nextProgram) || (def && this.current(def.id) && st.models[def.id]?.current !== nextModel);
    if (replaces) {
      const model = def ? this.installedModel(def.id, nextModel) : this.known().map((d) => this.current(d.id)).filter((m): m is InstalledModel => !!m).sort((a, b) => a.def.size - b.def.size)[0];
      const program = this.installedProgram(nextProgram);
      if (model && program) {
        job.phase = "check";
        const free = await this.turn(job.abort.signal);
        try {
          await this.stop();
          const server = await this.start(model, program, this.settings(), job.abort.signal);
          try {
            const r = await ask(server, model.def.id, SELF_TEST[0] as GenFixture, job.abort.signal);
            if (!checkAnswer(SELF_TEST[0] as GenFixture, r.text).valid) throw new Error("its answer was not in the asked form");
          } finally {
            await server.close();
          }
        } catch (e) {
          if (job.abort.signal.aborted) throw new JobAborted("cancelled");
          throw new Error(`The new version did not pass its check, so the one before stays in use. ${(e as Error).message}`);
        } finally {
          free();
        }
      }
    }
    const s = this.state();
    const move = (slots: Slots, next: string, works: boolean): Slots => slots.current === next ? slots : { current: next, previous: works ? slots.current : null };
    s.program = move(s.program, nextProgram, !!this.installedProgram(s.program.current));
    if (def && nextModel) s.models[def.id] = move(s.models[def.id] ?? NONE, nextModel, !!this.current(def.id));
    this.saveState(s);
    this.crashes = [];
    this.tidy(s, def?.id ?? null);
  }

  /** Deletes version folders that are neither in use nor the one before. */
  private tidy(s: State, id: string | null): void {
    const sweep = (dir: string, keep: Slots) => {
      let names: string[] = [];
      try { names = fs.readdirSync(dir); } catch { return; }
      for (const n of names) if (n !== keep.current && n !== keep.previous) fs.rmSync(path.join(dir, n), { recursive: true, force: true });
    };
    sweep(path.join(this.dir, "program"), s.program);
    if (id) sweep(this.modelDir(id), s.models[id] ?? NONE);
  }

  /** Back to the version before (of a model or of the program); the newer one stays and can be taken again. */
  async rollback(id: string): Promise<void> {
    this.free(id);
    const s = this.state();
    const slots = id === "program" ? s.program : s.models[id];
    const ok = slots?.previous && (id === "program" ? this.installedProgram(slots.previous) : this.installedModel(id, slots.previous));
    if (!slots || !ok) throw new LocalGenError("there is no earlier version", 409, "previous");
    await this.unload();
    const next = { current: slots.previous, previous: slots.current };
    if (id === "program") s.program = next; else s.models[id] = next;
    this.saveState(s);
  }

  /** Deletes the version before. Returns the bytes freed. */
  dropPrevious(id: string): number {
    this.free(id);
    const s = this.state();
    const slots = id === "program" ? s.program : s.models[id];
    if (!slots?.previous) return 0;
    const dir = id === "program" ? this.programDir(slots.previous) : this.modelDir(id, slots.previous);
    const freed = dirBytes(dir);
    slots.previous = null;
    this.saveState(s);
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    return freed;
  }

  /** Nothing is being downloaded and this model is not answering. */
  private free(id: string): void {
    if (this.job) throw new LocalGenError("a download is running", 409, "busy");
    if (this.answering && (id === "program" || this.answering === id)) throw new LocalGenError("the model is answering now: wait for the answer or stop it", 409, "answering");
  }

  /** Deletes a model; with the last one gone the program goes too. Returns the bytes freed. */
  async remove(id: string): Promise<number> {
    if (!/^[a-z0-9][a-z0-9.-]{0,40}$/.test(id) || !this.known().some((m) => m.id === id)) throw new LocalGenError("unknown model", 404, "unknown");
    this.free(id);
    if (this.running?.model.def.id === id || this.starting?.model === id) await this.unload();
    let freed = dirBytes(this.modelDir(id));
    // the file may stay locked for a moment after its process has ended
    fs.rmSync(this.modelDir(id), { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    const s = this.state();
    delete s.models[id];
    const tests = this.tests();
    delete tests[id];
    writeJson(path.join(this.dir, "tests.json"), tests);
    if (!this.models.some((m) => dirBytes(this.modelDir(m.id)) > 0) && !Object.keys(s.models).length) {
      await this.unload();
      const dir = path.join(this.dir, "program");
      freed += dirBytes(dir);
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
      s.program = { ...NONE };
    }
    this.saveState(s);
    return freed;
  }

  // ---------- running ----------

  /** Waits for the requests before this one. The returned function gives the turn on. */
  private async turn(signal?: AbortSignal): Promise<() => void> {
    let give: () => void = () => undefined;
    const mine = new Promise<void>((r) => { give = r; });
    const before = this.tail;
    this.tail = before.then(() => mine);
    this.waiting++;
    try {
      await orAbort(before, signal);
    } catch (e) {
      give();
      throw e;
    } finally {
      this.waiting--;
    }
    return give;
  }

  private note(why: string): void {
    const now = Date.now();
    this.crashes = [...this.crashes.filter((c) => now - c.at < CRASH_WINDOW), { at: now, why }];
  }

  private async start(model: InstalledModel, program: InstalledProgram, settings: GenSettings, signal?: AbortSignal): Promise<GenServer> {
    const dir = this.programDir(program.version);
    const pidFile = path.join(this.dir, "server.json");
    if (!this.swept) {
      this.swept = true;
      const left = readJson<{ pid?: unknown }>(pidFile)?.pid;
      if (Number.isInteger(left)) endLeftover(left as number, path.join(this.dir, "program"));
    }
    const server = await startServer({
      command: this.command(path.join(dir, program.exe)), modelFile: model.file, modelId: model.def.id, title: model.def.title, context: settings.context, gpu: settings.gpu,
      ...(this.readyMs ? { readyMs: this.readyMs } : {}), ...(signal ? { signal } : {}),
    }, (pid) => { try { writeJson(pidFile, { pid }); } catch { /* only for a cleanup */ } });
    // an engine that exits takes the model with it
    process.on("exit", server.kill);
    void server.ended.then(() => {
      process.off("exit", server.kill);
      fs.rmSync(pidFile, { force: true });
    });
    return server;
  }

  private async ensure(model: InstalledModel, program: InstalledProgram): Promise<{ server: GenServer; cold: boolean }> {
    const settings = this.settings();
    const r = this.running;
    if (r?.server.alive() && r.model.file === model.file && r.program.version === program.version && r.settings.gpu === settings.gpu && r.settings.context === settings.context) return { server: r.server, cold: false };
    await this.stop();
    const recent = this.crashes.filter((c) => Date.now() - c.at < CRASH_WINDOW);
    if (recent.length >= CRASH_MAX) throw new LocalGenError(`${model.def.title} stopped ${recent.length} times in the last ten minutes, so it is not started again by itself. Press Test in Settings to try once more. ${recent.at(-1)?.why ?? ""}`.trim(), 409, "crashing");
    const abort = new AbortController();
    const done = this.start(model, program, settings, abort.signal);
    this.starting = { model: model.def.id, abort, done: done.catch(() => undefined) };
    try {
      const server = await done;
      this.running = { server, model, program, settings };
      void server.ended.then(() => {
        const why = server.failure();
        if (why) this.note(why);
        if (this.running?.server === server) this.running = null;
      });
      return { server, cold: true };
    } catch (e) {
      if (!abort.signal.aborted) this.note((e as Error).message);
      throw e;
    } finally {
      this.starting = null;
    }
  }

  /** The model, loaded, for one request. Waits for its turn; an abort while waiting or loading gives up at once. */
  async acquire(id: string, signal?: AbortSignal): Promise<GenLease> {
    const give = await this.turn(signal);
    if (this.idleTimer) clearTimeout(this.idleTimer);
    this.idleTimer = null;
    let free = false;
    let settled = Promise.resolve();
    const release = () => {
      if (free) return;
      free = true;
      this.answering = null;
      give();
      this.rest();
    };
    try {
      const program = this.installedProgram(this.state().program.current);
      const model = this.current(id);
      if (!program || !model) throw new LocalGenError(`The model "${this.known().find((m) => m.id === id)?.title ?? id}" is not on this computer. Download it in Settings > Connections and models, or pick another model; nothing was sent anywhere else.`, 409, "absent");
      this.answering = id;
      const loading = this.ensure(model, program);
      const got = await orAbort(loading, signal).catch((e: unknown) => {
        // a given-up request: the model goes on loading for the next one, which waits for it
        settled = loading.then(() => undefined, () => undefined);
        throw e;
      });
      const { server, cold } = got;
      return {
        baseUrl: server.baseUrl, secret: server.secret, cold, release,
        failure: async () => {
          if (server.alive()) await Promise.race([server.ended, new Promise((r) => setTimeout(r, 500))]);
          return server.alive() ? null : (server.failure() ?? `${model.def.title} was unloaded.`);
        },
      };
    } catch (e) {
      void settled.then(release);
      throw e;
    }
  }

  /** Counts an answer of a model on this computer. */
  count(usage: { input: number; output: number }): void {
    this.used = { answers: this.used.answers + 1, input: this.used.input + usage.input, output: this.used.output + usage.output };
  }

  private rest(): void {
    if (this.idleTimer) clearTimeout(this.idleTimer);
    this.idleTimer = setTimeout(() => { if (!this.answering && !this.waiting) void this.stop(); }, this.idleMs);
    (this.idleTimer as { unref?: () => void }).unref?.();
  }

  private async stop(): Promise<void> {
    const r = this.running;
    this.running = null;
    await r?.server.close();
  }

  /** Lets go of the loaded model now; an answer it is writing ends with an error. Clears the record of crashes. */
  async unload(): Promise<void> {
    if (this.idleTimer) clearTimeout(this.idleTimer);
    this.idleTimer = null;
    this.crashes = [];
    const s = this.starting;
    s?.abort.abort();
    await s?.done;
    await this.stop();
  }

  /** Shutdown and tests. */
  async close(): Promise<void> {
    this.job?.abort.abort();
    await this.unload();
  }

  // ---------- the test ----------

  /** Two short questions with known answers, no network: does it answer in the asked form, how right, how fast. */
  async test(id: string, fixtures: readonly GenFixture[] = SELF_TEST, signal?: AbortSignal): Promise<GenTestResult> {
    if (this.job) throw new LocalGenError("a download is running", 409, "busy");
    if (!this.isReady(id)) throw new LocalGenError("the model is not downloaded", 409, "absent");
    this.crashes = [];
    const began = Date.now();
    const lease = await this.acquire(id, signal);
    try {
      const server = this.running?.server;
      const st = this.state();
      const set = this.settings();
      const cases: GenTestResult["cases"] = [];
      let coldFirstMs: number | null = null;
      const warm: number[] = [];
      const speed: number[] = [];
      for (const [i, f] of fixtures.entries()) {
        const from = Date.now();
        const r = await ask(lease, id, f, signal).catch(async (e: unknown) => {
          if (signal?.aborted) throw e;
          throw new Error((await lease.failure()) ?? (e as Error).message);
        });
        if (i === 0 && lease.cold) coldFirstMs = from - began + r.firstMs; else warm.push(r.firstMs);
        if (r.tokensPerSec) speed.push(r.tokensPerSec);
        this.count({ input: r.input, output: r.output });
        cases.push({ id: f.id, lang: f.lang, ...checkAnswer(f, r.text) });
      }
      const mean = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length;
      const result: GenTestResult = {
        at: Date.now(), version: st.models[id]?.current ?? "", program: st.program.current ?? "", gpu: set.gpu, context: set.context,
        validJson: cases.every((c) => c.valid), fieldsRight: cases.reduce((a, c) => a + c.right, 0), fieldsTotal: cases.reduce((a, c) => a + c.total, 0), cases,
        coldFirstMs, warmFirstMs: Math.round(warm.length ? mean(warm) : (coldFirstMs ?? 0)), tokensPerSec: speed.length ? Math.round(mean(speed) * 10) / 10 : null,
        peakBytes: server?.peakMemory() ?? null,
      };
      if (fixtures === SELF_TEST) writeJson(path.join(this.dir, "tests.json"), { ...this.tests(), [id]: result });
      return result;
    } finally {
      lease.release();
    }
  }
}

/** One question to a loaded server, streamed, so the wait for the first word can be timed. */
async function ask(s: { baseUrl: string; secret: string }, model: string, f: GenFixture, signal?: AbortSignal): Promise<{ text: string; firstMs: number; tokensPerSec: number | null; input: number; output: number }> {
  const from = Date.now();
  const res = await fetch(`${s.baseUrl}/chat/completions`, {
    method: "POST",
    headers: { authorization: `Bearer ${s.secret}`, "content-type": "application/json" },
    body: JSON.stringify({
      model, stream: true, temperature: 0, max_tokens: 300, chat_template_kwargs: { enable_thinking: false },
      response_format: { type: "json_schema", json_schema: { name: "answer", strict: true, schema: f.schema } },
      messages: [{ role: "system", content: f.system }, { role: "user", content: f.user }],
      stream_options: { include_usage: true },
    }),
    ...(signal ? { signal } : {}),
  });
  if (!res.ok || !res.body) throw new Error(`the model answered ${res.status}: ${(await res.text()).slice(0, 300)}`);
  let text = "";
  let firstMs = 0;
  let speed: number | null = null;
  let usage = { prompt_tokens: 0, completion_tokens: 0 };
  let rest = "";
  const dec = new TextDecoder();
  for await (const chunk of res.body as unknown as AsyncIterable<Uint8Array>) {
    rest += dec.decode(chunk, { stream: true });
    const lines = rest.split("\n");
    rest = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.startsWith("data: ") || line.startsWith("data: [DONE]")) continue;
      const m = JSON.parse(line.slice(6)) as { choices?: { delta?: { content?: string | null } }[]; usage?: typeof usage; timings?: { predicted_per_second?: number }; error?: { message?: string } };
      if (m.error) throw new Error(m.error.message ?? "the model failed");
      const t = m.choices?.[0]?.delta?.content;
      if (t) { if (!firstMs) firstMs = Date.now() - from; text += t; }
      if (m.usage) usage = m.usage;
      if (m.timings?.predicted_per_second) speed = m.timings.predicted_per_second;
    }
  }
  return { text, firstMs: firstMs || Date.now() - from, tokensPerSec: speed, input: usage.prompt_tokens, output: usage.completion_tokens };
}

const shared = new Map<string, LocalGeneration>();
/** The one of a data folder: every user of this engine shares the files and the one loaded model. */
export function sharedLocalGeneration(dataDir: string): LocalGeneration {
  const dir = path.join(path.resolve(dataDir), "gen-local");
  let g = shared.get(dir);
  if (!g) {
    g = new LocalGeneration({ dir });
    shared.set(dir, g);
  }
  return g;
}
