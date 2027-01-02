/**
 * One llama-server of our own: started with fixed arguments on the loopback address, guarded by a secret made for this
 * start, checked before the first request and ended for good when it is no longer needed.
 *
 * The program can do much more than answer (built-in tools, an MCP proxy, downloads, a web page), each switched by an
 * argument or by an `LLAMA_*` variable, so the child gets neither: the arguments are only the ones below and every such
 * variable is taken out of its environment. The secret goes in through the environment, never through the arguments,
 * which every program on the computer can read.
 */
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { execFileSync, spawn, type ChildProcessByStdio } from "node:child_process";
import type { Readable } from "node:stream";
import { cleanEnv } from "../local-process.js";

export type GenGpu = "cpu" | "auto";

export interface GenServerOptions {
  /** The program: our own unpacked file. A test puts an interpreter in front of it. */
  command: readonly string[];
  modelFile: string;
  modelId: string;
  title: string;
  context: number;
  gpu: GenGpu;
  /** Loading from a slow disk takes minutes. */
  readyMs?: number;
  /** Stops a start that is not wanted any more. */
  signal?: AbortSignal;
}

export interface GenServer {
  readonly baseUrl: string;
  readonly secret: string;
  readonly pid: number;
  /** From the start to the first "ready", ms. */
  readonly loadMs: number;
  alive(): boolean;
  /** Why it ended, in plain words; null while it runs or when we ended it. */
  failure(): string | null;
  /** Resolves once it has ended. */
  ended: Promise<void>;
  /** The most memory it has held, bytes; null where the system does not say. */
  peakMemory(): number | null;
  close(): Promise<void>;
  /** Ends it at once; for the engine's own exit. */
  kill(): void;
}

const CONTEXT_MAX = 262144;

/** Only values we chose: a number in range, one of two words, a path we built. Anything else throws. */
export function serverArgs(o: { modelFile: string; modelId: string; context: number; gpu: GenGpu; port: number }): string[] {
  if (!path.isAbsolute(o.modelFile) || !o.modelFile.endsWith(".gguf")) throw new Error("bad model file");
  if (!/^[a-z0-9][a-z0-9.-]{0,40}$/.test(o.modelId)) throw new Error("bad model id");
  if (!Number.isInteger(o.context) || o.context < 256 || o.context > CONTEXT_MAX) throw new Error("bad context size");
  if (!Number.isInteger(o.port) || o.port < 1 || o.port > 65535) throw new Error("bad port");
  if (o.gpu !== "cpu" && o.gpu !== "auto") throw new Error("bad gpu choice");
  return [
    "--model", o.modelFile, "--alias", o.modelId,
    "--host", "127.0.0.1", "--port", String(o.port),
    // one request at a time: a second slot would split the context
    "--ctx-size", String(o.context), "--parallel", "1",
    // no web page, no downloads, no list of what is being written
    "--no-ui", "--offline", "--no-slots", "--jinja",
    // the prompt store would take up to 8 GB more; the slot keeps the last prompt anyway
    "--cache-ram", "0", "--ctx-checkpoints", "4",
    // automatic: the program puts in the graphics card what fits there. Processor only: no device at all, not just no layers
    ...(o.gpu === "auto" ? ["--n-gpu-layers", "auto", "--fit", "on"] : ["--device", "none", "--n-gpu-layers", "0", "--fit", "off"]),
  ];
}

/** The child's environment: clean, without any of the program's own switches, plus the secret. */
export function serverEnv(secret: string): NodeJS.ProcessEnv {
  const env = cleanEnv();
  for (const k of Object.keys(env)) if (/^(LLAMA|MTMD|GGML|HF|HUGGING)_/i.test(k) || /^LLAMA/i.test(k)) delete env[k];
  env.LLAMA_API_KEY = secret;
  return env;
}

/**
 * Keeps our own requests to the loopback address off a proxy. With HTTP_PROXY set and no exception, Bun hands even
 * http://127.0.0.1 to the proxy: the text and the secret would leave the computer.
 */
export function keepLoopbackDirect(env: NodeJS.ProcessEnv = process.env): void {
  for (const k of ["NO_PROXY", "no_proxy"]) {
    const now = (env[k] ?? "").split(",").map((x) => x.trim()).filter(Boolean);
    if (now.includes("127.0.0.1") || now.includes("*")) continue;
    env[k] = [...now, "127.0.0.1"].join(",");
  }
}

const freePort = (): Promise<number> =>
  new Promise((ok, fail) => {
    const s = net.createServer();
    s.once("error", fail);
    s.listen(0, "127.0.0.1", () => {
      const { port } = s.address() as net.AddressInfo;
      s.close(() => ok(port));
    });
  });

/** What an ended process most likely died of, in words for the person; then its own last lines. */
export function explainExit(title: string, code: number | null, signal: string | null, log: string): string {
  const last = log.trim().split(/\r?\n/).filter((l) => l.trim()).slice(-3).join(" | ").slice(-500);
  const memory = /failed to allocate|unable to allocate|cannot allocate|bad_alloc|out of memory|OutOfDeviceMemory|OutOfHostMemory|insufficient memory/i.test(log);
  const why =
    memory ? `There was not enough memory for ${title}. Close other programs, choose a shorter context or a lighter model.`
    : signal === "SIGKILL" ? `The system stopped ${title}, most often because memory ran out. Close other programs, choose a shorter context or a lighter model.`
    : signal === "SIGILL" || code === 0xc000001d ? `This processor is too old for the program that runs ${title}.`
    : code === 0xc0000135 ? `The program that runs ${title} needs a part of Windows that is missing (Microsoft Visual C++ Redistributable).`
    : `The program that runs ${title} stopped (${signal ? `signal ${signal}` : `exit code ${code}`}).`;
  // a process killed from outside had no last words about it
  return last && (memory || signal !== "SIGKILL") ? `${why} Its last words: ${last}` : why;
}

/** Asks the system about a process; only our own numbers go into the command. */
const run = (cmd: string, args: string[]): string => execFileSync(cmd, args, { encoding: "utf8", timeout: 5000, windowsHide: true, stdio: ["ignore", "pipe", "ignore"] }).trim();
const onWindows = (pid: number, what: "PeakWorkingSet64" | "Path"): string => run("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", `(Get-Process -Id ${pid}).${what}`]);

/** The most memory a process has held so far, bytes. Linux and Windows keep the peak; a Mac only says what it holds now. */
export function peakMemoryOf(pid: number): number | null {
  try {
    const n = process.platform === "linux" ? Number(/^VmHWM:\s+(\d+) kB/m.exec(fs.readFileSync(`/proc/${pid}/status`, "utf8"))?.[1]) * 1024
      : process.platform === "win32" ? Number(onWindows(pid, "PeakWorkingSet64"))
      : Number(run("/bin/ps", ["-o", "rss=", "-p", String(pid)])) * 1024;
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}

/** The file a process runs from, or null. */
function exeOf(pid: number): string | null {
  try {
    if (process.platform === "linux") return fs.readlinkSync(`/proc/${pid}/exe`);
    return (process.platform === "win32" ? onWindows(pid, "Path") : run("/bin/ps", ["-o", "comm=", "-p", String(pid)])) || null;
  } catch {
    return null;
  }
}

/** Ends a server left behind by an engine that was killed. Only when the process runs a file of ours: ids are reused. */
export function endLeftover(pid: number, programDir: string): boolean {
  const exe = exeOf(pid);
  let home = programDir;
  try { home = fs.realpathSync(programDir); } catch { /* as given */ }
  if (!exe || ![programDir, home].some((d) => exe.startsWith(d + path.sep))) return false;
  try { process.kill(pid, "SIGKILL"); return true; } catch { return false; }
}

type Child = ChildProcessByStdio<null, Readable, Readable>;

/** Starts the server and waits until it answers with our secret. Throws in plain words when it does not. */
export async function startServer(o: GenServerOptions, onSpawn?: (pid: number) => void): Promise<GenServer> {
  keepLoopbackDirect();
  const secret = randomBytes(32).toString("hex");
  const port = await freePort();
  const [cmd, ...before] = o.command;
  if (!cmd) throw new Error("no program");
  const began = Date.now();
  const child: Child = spawn(cmd, [...before, ...serverArgs({ modelFile: o.modelFile, modelId: o.modelId, context: o.context, gpu: o.gpu, port })], {
    cwd: path.dirname(o.command.at(-1) as string), env: serverEnv(secret), stdio: ["ignore", "pipe", "pipe"], windowsHide: true,
  });
  let log = "";
  const keep = (d: string) => { log = (log + d).slice(-6000); };
  for (const s of [child.stdout, child.stderr]) { s.setEncoding("utf8"); s.on("data", keep); }
  let gone = false;
  let closing = false;
  let why: string | null = null;
  const ended = new Promise<void>((done) => {
    const end = (text: string) => {
      if (gone) return;
      gone = true;
      why = closing ? null : text.split(secret).join("…");
      done();
    };
    child.once("error", (e) => end(`The program that runs ${o.title} could not start: ${e.message}`));
    // "close" comes after the last words were read, "exit" may come before them
    child.once("close", (code, signal) => end(explainExit(o.title, code, signal, log)));
  });
  const pid = child.pid ?? 0;
  if (pid) {
    onSpawn?.(pid);
    // the engine and the page stay quick while the model works
    try { os.setPriority(pid, os.constants.priority.PRIORITY_BELOW_NORMAL); } catch { /* not allowed here */ }
  }
  const kill = () => { closing = true; try { child.kill("SIGKILL"); } catch { /* gone */ } };
  const close = async () => {
    closing = true;
    if (gone) return;
    try { child.kill(); } catch { /* gone */ }
    const force = setTimeout(() => { try { child.kill("SIGKILL"); } catch { /* gone */ } }, 3000);
    await ended;
    clearTimeout(force);
  };

  const root = `http://127.0.0.1:${port}`;
  const ask = async (p: string, key?: string): Promise<number> => {
    try {
      const r = await fetch(root + p, { headers: key ? { authorization: `Bearer ${key}` } : {}, signal: AbortSignal.timeout(5000) });
      await r.arrayBuffer();
      return r.status;
    } catch {
      return 0;
    }
  };
  const limit = began + (o.readyMs ?? 5 * 60_000);
  const unwanted = () => { void close(); };
  if (o.signal?.aborted) unwanted();
  o.signal?.addEventListener("abort", unwanted, { once: true });
  void ended.then(() => o.signal?.removeEventListener("abort", unwanted));
  while (!gone && (await ask("/health")) !== 200) {
    if (Date.now() > limit) {
      await close();
      throw new Error(`${o.title} did not get ready in time. A lighter model or a faster disk may help.`);
    }
    await Promise.race([ended, new Promise((r) => setTimeout(r, 100))]);
  }
  if (gone) throw new Error(why ?? `${o.title} was unloaded while it was loading.`);
  // ours and nobody else's: it turns a wrong key away and takes the right one
  const wrong = await ask("/props", "0".repeat(64));
  const right = wrong === 401 ? await ask("/props", secret) : 0;
  if (gone) throw new Error(why ?? `${o.title} was unloaded while it was loading.`);
  if (wrong !== 401 || right !== 200) {
    await close();
    throw new Error(`The program that runs ${o.title} did not accept our key, so nothing was sent to it.`);
  }
  o.signal?.removeEventListener("abort", unwanted);
  return { baseUrl: `${root}/v1`, secret, pid, loadMs: Date.now() - began, alive: () => !gone, failure: () => why, ended, peakMemory: () => peakMemoryOf(pid), close, kill };
}
