/**
 * How long an app's download may take, with git and without it (src/apps/git.ts): a
 * slow one is given time, a dead one is noticed early, and both say so in
 * words a user can act on.
 */
import { afterAll, afterEach, describe, expect, it } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { CLONE_LIMITS, gitClone } from "../src/apps/git.js";

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "clone-limits-"));
afterAll(() => fs.rmSync(tmp, { recursive: true, force: true }));

/** A server that answers with `bytesPerTick` ten times a second, for ever. */
function drip(bytesPerTick: number): { url: string; stop: () => void } {
  const server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    idleTimeout: 0,
    fetch: () => {
      let timer: ReturnType<typeof setInterval>;
      const body = new ReadableStream<Uint8Array>({
        start(controller) {
          // one long pkt-line that never ends
          controller.enqueue(new TextEncoder().encode("ffff"));
          timer = setInterval(() => { if (bytesPerTick) controller.enqueue(new Uint8Array(bytesPerTick).fill(97)); }, 100);
        },
        cancel() { clearInterval(timer); },
      });
      return new Response(body, { headers: { "content-type": "application/x-git-upload-pack-advertisement" } });
    },
  });
  return { url: `http://127.0.0.1:${server.port}/app.git`, stop: () => void server.stop(true) };
}

describe("clone limits", () => {
  it("leave room for the largest Store app on a 1.5 Mbit/s connection", () => {
    const freemarchBits = 247_000_000 * 8;
    expect(CLONE_LIMITS.totalMs / 1000).toBeGreaterThan(freemarchBits / 1_500_000);
    // and a dead connection does not wait that long
    expect(CLONE_LIMITS.stallSeconds).toBeLessThanOrEqual(120);
  });

  afterEach(() => { delete process.env.MOLFAR_VERTEP_NO_SYSTEM_GIT; });

  for (const program of ["git", "no git"]) it(`give up on a connection that went silent (${program})`, async () => {
    if (program === "no git") process.env.MOLFAR_VERTEP_NO_SYSTEM_GIT = "1";
    const server = drip(0);
    try {
      await expect(gitClone(server.url, path.join(tmp, `silent-${program}`), undefined, { totalMs: 15_000, stallSeconds: 1 })).rejects.toThrow("the download stopped: almost no data came for 1 seconds");
    } finally {
      server.stop();
    }
  }, 20_000);

  for (const program of ["git", "no git"]) it(`stop a download that is still moving only when the whole time is up (${program})`, async () => {
    if (program === "no git") process.env.MOLFAR_VERTEP_NO_SYSTEM_GIT = "1";
    const server = drip(400);
    try {
      const started = Date.now();
      await expect(gitClone(server.url, path.join(tmp, `slow-${program}`), undefined, { totalMs: 3000, stallSeconds: 1 })).rejects.toThrow("the download did not finish in 3 seconds");
      expect(Date.now() - started).toBeGreaterThan(2500);
    } finally {
      server.stop();
    }
  }, 20_000);
});
