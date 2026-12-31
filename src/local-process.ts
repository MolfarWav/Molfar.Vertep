/**
 * A model in a Bun process of its own: a native library that crashes takes only that process down, and ending it
 * really frees the memory (#352). Messages are one JSON object per line; an answer stands behind a \u0001 mark, since
 * a library may print to stdout too. If the process dies, every waiting call fails with its last words and `alive()`
 * turns false, so the owner starts a fresh one.
 */
import fs from "node:fs";
import path from "node:path";
import { spawn, type ChildProcessByStdio } from "node:child_process";
import type { Readable, Writable } from "node:stream";

type Piped = ChildProcessByStdio<Writable, Readable, Readable>;
const NL = String.fromCharCode(10);
const MARK = String.fromCharCode(1);

/** The environment a helper process gets: ours without anything that looks like a secret. */
export function cleanEnv(): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {};
  for (const [k, v] of Object.entries(process.env)) if (typeof v === "string" && !/(KEY|TOKEN|SECRET|PASSWORD|CREDENTIAL|AUTH)/i.test(k)) env[k] = v;
  return env;
}

export interface ModelProcess<A> {
  call(msg: Record<string, unknown>): Promise<A>;
  alive(): boolean;
  /** Ends the process; resolves once it is gone (its files can be deleted then). */
  close(): Promise<void>;
}

/** `source` is written to `dir/file` and run there; `env` is added to the clean environment. */
export function modelProcess<A extends object>(opts: { dir: string; file: string; source: string; env?: Record<string, string> }): ModelProcess<A> {
  let child: Piped | null = null;
  let seq = 0;
  const waiting = new Map<number, { ok: (v: A) => void; fail: (e: Error) => void }>();
  const failAll = (msg: string) => {
    for (const p of waiting.values()) p.fail(new Error(msg));
    waiting.clear();
  };
  const ensure = (): Piped => {
    if (child) return child;
    fs.mkdirSync(opts.dir, { recursive: true });
    const file = path.join(opts.dir, opts.file);
    if (!fs.existsSync(file) || fs.readFileSync(file, "utf8") !== opts.source) fs.writeFileSync(file, opts.source);
    const c = spawn(process.execPath, [file], { cwd: opts.dir, env: { ...cleanEnv(), ...opts.env }, stdio: ["pipe", "pipe", "pipe"] as const, windowsHide: true });
    let out = "";
    let err = "";
    c.stdout.setEncoding("utf8");
    c.stdout.on("data", (d: string) => {
      out += d;
      let i: number;
      while ((i = out.indexOf(NL)) >= 0) {
        const line = out.slice(0, i);
        out = out.slice(i + 1);
        const at = line.indexOf(MARK);
        if (at < 0) continue;
        let m: { id: number; ok: boolean; error?: string } & A;
        try { m = JSON.parse(line.slice(at + 1)); } catch { continue; }
        const p = waiting.get(m.id);
        if (!p) continue;
        waiting.delete(m.id);
        if (m.ok) p.ok(m); else p.fail(new Error(m.error ?? "the model failed"));
      }
    });
    c.stderr.setEncoding("utf8");
    c.stderr.on("data", (d: string) => { err = (err + d).slice(-600); });
    c.stdin.on("error", () => { /* the exit handler says what happened */ });
    const gone = (why: string) => {
      if (child !== c) return;
      child = null;
      const last = err.trim().split(NL).slice(-3).join(" | ");
      failAll(last ? `the model process stopped (${why}): ${last}` : `the model process stopped (${why})`);
    };
    c.on("error", (e) => gone(e.message));
    c.on("exit", (code, signal) => gone(signal ? "signal " + signal : "exit code " + code));
    child = c;
    return c;
  };
  return {
    call: (msg) =>
      new Promise((ok, fail) => {
        const id = ++seq;
        waiting.set(id, { ok, fail });
        try {
          ensure().stdin.write(JSON.stringify({ id, ...msg }) + NL);
        } catch (e) {
          waiting.delete(id);
          fail(e instanceof Error ? e : new Error(String(e)));
        }
      }),
    alive: () => child !== null,
    async close() {
      const c = child;
      child = null;
      failAll("the model was closed");
      if (!c || c.exitCode !== null || c.signalCode !== null) return;
      const ended = new Promise<void>((r) => { c.once("exit", () => r()); setTimeout(r, 3000).unref?.(); });
      try { c.kill(); } catch { /* already gone */ }
      await ended;
    },
  };
}
