/**
 * The frame seed (#755): an app's storage snapshot too big for the frame URL
 * (Firefox refuses a URL over 1 MB) is handed to the engine by the shell, and
 * the frame's page loads it with a script before the bridge. The copy is the
 * app's data: only the shell writes it, and only its token reads it.
 */
import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { Hono } from "hono";
import type { AppEnv } from "../src/server/app.js";
import { buildApp } from "../src/server/app.js";
import { EventBus } from "../src/server/ws.js";
import { SessionService } from "../src/sessions.js";
import { UserService } from "../src/users.js";
import { defaultInstanceConfig } from "../src/config.js";
import { bootstrapUserDir, userPaths } from "../src/paths.js";
import { createAppSkeleton } from "../src/apps/manager.js";

let dataDir: string;
let token: string;
let bobToken: string;
let app: Hono<AppEnv>;

beforeEach(() => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "frame-seed-"));
  const users = new UserService(dataDir);
  users.create("admin", "admin", { password: "admin-pass-1" });
  token = users.create("alice", "user", { password: "test-pass-1" }).token;
  bobToken = users.create("bob", "user", { password: "test-pass-2" }).token;
  bootstrapUserDir(dataDir, "alice");
  bootstrapUserDir(dataDir, "bob");
  app = buildApp({ users, sessions: new SessionService(dataDir), config: defaultInstanceConfig(), dataDir, bus: new EventBus() });
  for (const u of ["alice", "bob"]) {
    const dir = createAppSkeleton(userPaths(dataDir, u).apps, { id: "demo", name: "Demo", kind: "web" }).dir;
    fs.mkdirSync(path.join(dir, "dist"), { recursive: true });
    fs.writeFileSync(path.join(dir, "dist", "index.html"), '<!doctype html><html><head><script type="module" src="./app.js"></script></head><body></body></html>');
  }
});
afterEach(() => {
  try { fs.rmSync(dataDir, { recursive: true, force: true }); } catch { /* watcher races */ }
});

const put = (body: string, bearer = token, extra: Record<string, string> = {}) =>
  app.request("/v1/apps/demo/frame-seed", { method: "PUT", headers: { authorization: `Bearer ${bearer}`, "content-type": "application/json", ...extra }, body });

describe("frame seed", () => {
  it("the shell's PUT answers a token that stays; the seed script gives the copy only for it", async () => {
    const first = await put(JSON.stringify({ local: { big: "x".repeat(900 * 1024) }, session: {} }));
    expect(first.status).toBe(200);
    const { token: t } = (await first.json()) as { token: string };
    expect(t.length).toBeGreaterThan(20);
    const again = await put(JSON.stringify({ local: { draft: "newer" }, session: {} }));
    expect(((await again.json()) as { token: string }).token).toBe(t);

    const res = await app.request(`/app/alice/demo/.molfar-seed.js?t=${encodeURIComponent(t)}`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("javascript");
    expect(res.headers.get("cache-control")).toBe("no-store");
    const text = await res.text();
    expect(text).toBe('window.__molfarSeed = {"local":{"draft":"newer"},"session":{}};\n');

    for (const wrong of ["", "nope", `${t}x`]) {
      const r = await app.request(`/app/alice/demo/.molfar-seed.js?t=${encodeURIComponent(wrong)}`);
      expect(await r.text()).toBe("window.__molfarSeed = null;\n");
    }
    // another user's path with the same token reads nothing
    expect(await (await app.request(`/app/bob/demo/.molfar-seed.js?t=${encodeURIComponent(t)}`)).text()).toBe("window.__molfarSeed = null;\n");
  });

  it("the page with ?__seed= loads the seed script before the bridge, and sends no Referer on", async () => {
    const res = await app.request("/app/alice/demo/?__seed=abc");
    const html = await res.text();
    const seedAt = html.indexOf('<script src="/app/alice/demo/.molfar-seed.js?t=abc"></script>');
    const bridgeAt = html.indexOf('<script src="/client/app-bridge.js"></script>');
    expect(seedAt).toBeGreaterThan(0);
    expect(seedAt).toBeLessThan(bridgeAt);
    expect(bridgeAt).toBeLessThan(html.indexOf("./app.js"));
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
    const plain = await (await app.request("/app/alice/demo/")).text();
    expect(plain).not.toContain("molfar-seed");
  });

  it("only the shell writes it: an app frame's relayed request, bad JSON, a non-object and an unknown app are refused", async () => {
    expect((await put("{}", token, { "x-molfar-app": "demo" })).status).toBe(403);
    expect((await put("{nope")).status).toBe(400);
    expect((await put("[1,2]")).status).toBe(400);
    expect((await put('"text"')).status).toBe(400);
    const none = await app.request("/v1/apps/missing/frame-seed", { method: "PUT", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: "{}" });
    expect(none.status).toBe(404);
    // each user has their own copy and token
    const a = ((await (await put("{}")).json()) as { token: string }).token;
    const b = ((await (await put("{}", bobToken)).json()) as { token: string }).token;
    expect(a).not.toBe(b);
  });

  it("a seed over 8 MB is refused", async () => {
    const res = await put(JSON.stringify({ local: { big: "x".repeat(8 * 1024 * 1024) }, session: {} }));
    expect(res.status).toBe(413);
  });
});
