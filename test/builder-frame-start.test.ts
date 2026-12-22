/**
 * A builder frame that never starts (src/builder/browser/host.ts). The host is
 * browser code with page globals, so each case runs in its own process with a
 * small fake page: an iframe that never answers and a 30 s limit cut to 30 ms.
 */
import { describe, expect, test } from "bun:test";
import path from "node:path";

const HOST = path.resolve(import.meta.dir, "../src/builder/browser/host.ts").replaceAll("\\", "/");

interface Out {
  unhandled: string[];
  statuses: { phase: string; message?: string }[];
  reports: string[];
  frames: number;
}

/** `needsBuild`: a build waits for the frame; else the frame only warms up. */
async function run(opts: { needsBuild: boolean; closeEarly: boolean; editAfter?: boolean }): Promise<Out> {
  const script = `
    const opts = ${JSON.stringify(opts)};
    const out = { unhandled: [], statuses: [], reports: [], frames: 0 };
    process.on("unhandledRejection", (e) => out.unhandled.push(String(e?.message ?? e)));
    const realTimeout = globalThis.setTimeout;
    globalThis.setTimeout = (fn, ms, ...a) => realTimeout(fn, ms === 30000 ? 30 : ms, ...a);
    const sockets = [];
    Object.assign(globalThis, {
      window: globalThis,
      location: { protocol: "http:", host: "test" },
      addEventListener() {}, removeEventListener() {},
      WebSocket: class { constructor() { sockets.push(this); } },
      document: {
        visibilityState: "visible",
        addEventListener() {}, removeEventListener() {},
        body: { appendChild() { out.frames++; } },
        createElement: () => ({ setAttribute() {}, style: {}, remove() {}, contentWindow: { postMessage() {} } }),
      },
      fetch: async (url, init) => {
        const u = String(url);
        if (u.includes("esbuild.wasm")) return new Response(new Uint8Array(8));
        if (u.endsWith("/report")) out.reports.push(JSON.parse(init.body).message);
        if (u.endsWith("/lease")) return Response.json({ granted: true });
        // files changed since the saved graph: the warm-up stops before it builds
        if (u.includes("/resume")) return Response.json(opts.needsBuild ? { ok: false } : { ok: true, graph: {}, changed: ["src/a.ts"] });
        return Response.json({ rev: "r1", needsBuild: opts.needsBuild, buildable: true, built: true, status: null, dev: null });
      },
    });
    await import(${JSON.stringify(HOST)});
    const w = window.MolfarBuilder.watch("demo", (s) => out.statuses.push(s), () => {});
    await Bun.sleep(10);
    if (opts.closeEarly) w.dispose();
    await Bun.sleep(150);
    if (opts.editAfter) {
      sockets[0].onmessage({ data: JSON.stringify({ type: "build_needed", payload: { app: "demo", paths: ["src/a.ts"] } }) });
      await Bun.sleep(10);
    }
    console.log("OUT" + JSON.stringify(out));
    process.exit(0);
  `;
  const p = Bun.spawn([process.execPath, "-e", script], { stdout: "pipe", stderr: "pipe" });
  const [stdout, stderr] = await Promise.all([new Response(p.stdout).text(), new Response(p.stderr).text()]);
  const line = stdout.split("\n").find((l) => l.startsWith("OUT"));
  if (!line) throw new Error(`no result: ${stderr}`);
  return JSON.parse(line.slice(3)) as Out;
}

describe("a builder frame that never starts", () => {
  test("while it only warms up: no unhandled error, the app stays ready", async () => {
    const out = await run({ needsBuild: false, closeEarly: false });
    expect(out.frames).toBe(1);
    expect(out.unhandled).toEqual([]);
    expect(out.statuses.at(-1)?.phase).toBe("ready");
  });

  test("the next edit gets a new frame, not the old error", async () => {
    const out = await run({ needsBuild: false, closeEarly: false, editAfter: true });
    expect(out.frames).toBe(2);
    expect(out.statuses.some((s) => s.phase === "error")).toBe(false);
  });

  test("while a build waits for it: the build still ends in the error", async () => {
    const out = await run({ needsBuild: true, closeEarly: false });
    expect(out.unhandled).toEqual([]);
    expect(out.statuses.at(-1)?.phase).toBe("error");
    expect(out.statuses.at(-1)?.message).toContain("never answered");
    expect(out.reports).toHaveLength(1);
  });

  test("closed before it started: nothing is reported", async () => {
    for (const needsBuild of [true, false]) {
      const out = await run({ needsBuild, closeEarly: true });
      expect(out.frames).toBe(1);
      expect(out.unhandled).toEqual([]);
      expect(out.reports).toEqual([]);
      expect(out.statuses.some((s) => s.phase === "error")).toBe(false);
    }
  });
});
