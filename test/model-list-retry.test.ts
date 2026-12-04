/**
 * The model list of an "auto" connection (NanoGPT, OpenRouter, a custom endpoint) comes from the provider's own /models. It used to be asked
 * once per engine run and kept only in memory: a start with no network, or one /models that timed out, left the connection without models
 * until a restart, and every call named "its connection is missing, offline, or has no usable key" with the key fine.
 *
 * Now: a call that needs a model the lists do not hold asks them (a plugin call right after start), a failed list is asked again (at most
 * once in 30 s), the last good list is kept in a file outside the workspace, and the error says that the list did not load.
 */
import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { defaultInstanceConfig } from "../src/config.js";
import { UserModelService } from "../src/models.js";
import { bootstrapUserDir, type UserPaths } from "../src/paths.js";
import { buildProvider } from "../src/providers/custom.js";

let dataDir: string;
let paths: UserPaths;
let server: ReturnType<typeof Bun.serve>;
let up = true;
let asks = 0;

beforeEach(() => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "modellist-"));
  paths = bootstrapUserDir(dataDir, "mia");
  up = true;
  asks = 0;
  server = Bun.serve({
    port: 0,
    fetch(req) {
      if (!new URL(req.url).pathname.endsWith("/models")) return new Response("not found", { status: 404 });
      asks++;
      if (!up) return new Response("busy", { status: 503 });
      return Response.json({ object: "list", data: [{ id: "flaky/alpha", object: "model" }, { id: "flaky/beta", object: "model" }] });
    },
  });
});
afterEach(() => {
  server.stop(true);
  try { fs.rmSync(dataDir, { recursive: true, force: true }); } catch { /* watcher races */ }
});

/** A service with one "auto" connection on the fake server, as the engine builds one from connections.json. */
function service() {
  const svc = new UserModelService("mia", paths, defaultInstanceConfig());
  const provider = buildProvider("c_flaky", { name: "Flaky", api: "openai-completions", baseUrl: `http://127.0.0.1:${server.port}/v1`, models: "auto" }, { keyless: true });
  svc.models.setProvider(provider);
  return svc;
}
const resolve = (svc: UserModelService, ref: string) => (svc as unknown as { resolveModel: (r: string) => Promise<{ id: string }> }).resolveModel(ref);
const later = (svc: UserModelService) => { (svc as unknown as { listFailedAt: number }).listFailedAt = 0; };

describe("the model list of a connection", () => {
  it("a call right after start asks the list itself, before anyone opened a picker", async () => {
    const svc = service();
    expect((await resolve(svc, "c_flaky/flaky/alpha")).id).toBe("flaky/alpha");
    expect(asks).toBe(1);
    // a model that is held is never made to wait for another ask
    expect((await resolve(svc, "c_flaky/flaky/beta")).id).toBe("flaky/beta");
    expect(asks).toBe(1);
  });

  it("a failed list is asked again, and the error says the list did not load, not that the key is missing", async () => {
    up = false;
    const svc = service();
    const err = await resolve(svc, "c_flaky/flaky/alpha").catch((e: Error) => e);
    expect(err).toBeInstanceOf(Error);
    expect((err as Error).message).toContain('"c_flaky/flaky/alpha" is not available');
    expect((err as Error).message).toContain("model list of its connection could not be loaded");
    expect((err as Error).message).not.toContain("no usable key");
    // within the pause it is not asked again (a burst of calls is not a burst of requests)
    const before = asks;
    await resolve(svc, "c_flaky/flaky/alpha").catch(() => {});
    expect(asks).toBe(before);
    // the pause is over and the server is back: the same engine run has the models, no restart
    up = true;
    later(svc);
    expect((await resolve(svc, "c_flaky/flaky/alpha")).id).toBe("flaky/alpha");
  });

  it("opening a picker asks a failed list again too", async () => {
    up = false;
    const svc = service();
    await svc.available();
    up = true;
    later(svc);
    expect((await svc.available()).some((m) => m.provider === "c_flaky" && m.modelId === "flaky/alpha")).toBe(true);
  });

  it("the last good list is kept in a file outside the workspace and serves a start with no network", async () => {
    await resolve(service(), "c_flaky/flaky/alpha");
    const file = path.join(path.dirname(paths.auth), "model-lists.json");
    expect(fs.existsSync(file)).toBe(true);
    expect(file.startsWith(paths.root)).toBe(false);
    up = false;
    const restarted = service();
    expect((await resolve(restarted, "c_flaky/flaky/beta")).id).toBe("flaky/beta");
  });

  it("a model the list does not have is still an error, never swapped for another", async () => {
    const svc = service();
    const err = await resolve(svc, "c_flaky/flaky/gamma").catch((e: Error) => e);
    expect((err as Error).message).toContain("its connection is missing, offline, or has no usable key");
  });
});
