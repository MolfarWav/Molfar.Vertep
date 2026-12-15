/**
 * #631: one host.fs.write takes up to 16 MB (an old Roleplay card with inline sprites runs to 10-15 MB).
 * #632: a route learns that the built-in agent called it (`req.from`) and that the user said yes on its card
 * (`req.confirmed`) only from the engine. A page's request cannot set either, through its body or its query.
 */
import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { Hono } from "hono";
import { buildApp, type AppEnv } from "../src/server/app.js";
import { EventBus } from "../src/server/ws.js";
import { SessionService } from "../src/sessions.js";
import { UserService } from "../src/users.js";
import { defaultInstanceConfig } from "../src/config.js";
import { bootstrapUserDir, userPaths } from "../src/paths.js";
import { discoverPlugins, invalidatePluginCache, runPluginRoute } from "../src/plugins/runtime.js";
import { PluginStoreService } from "../src/plugins/store.js";

let dir: string;
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "route-caller-"));
});
afterEach(() => {
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* watcher races */ }
  invalidatePluginCache();
});

const WRITE = `export function handleRoute(req, host) {
  try { host.fs.write("big.txt", "x".repeat(req.body.size)); return { status: 200, json: { ok: true } }; }
  catch (e) { return { status: 200, json: { error: String(e && e.message || e) } }; }
}`;

describe("host.fs.write size", () => {
  const writer = () => {
    const p = path.join(dir, "plugins", "writer");
    fs.mkdirSync(p, { recursive: true });
    fs.writeFileSync(path.join(p, "manifest.json"), JSON.stringify({ name: "Writer", version: "1", permissions: ["routes", "fs"], origin: "local" }));
    fs.writeFileSync(path.join(p, "plugin.js"), WRITE);
    const found = discoverPlugins(path.join(dir, "plugins"))[0]!;
    found.fsRoot = path.join(dir, "appdata");
    fs.mkdirSync(found.fsRoot, { recursive: true });
    return found;
  };
  const deps = () => ({ store: new PluginStoreService(path.join(dir, "store")), models: {} as never, grantsFor: () => [] as string[] });
  const write = async (size: number) => (await runPluginRoute(writer(), { method: "POST", path: "/w", query: {}, body: { size } }, deps()))?.json as Record<string, unknown>;

  it("takes 15 MB and refuses 17 MB", async () => {
    expect(await write(15 * 1024 * 1024)).toEqual({ ok: true });
    expect(fs.statSync(path.join(dir, "appdata", "big.txt")).size).toBe(15 * 1024 * 1024);
    expect(String((await write(17 * 1024 * 1024)).error)).toContain("too large (16MB)");
  });
});

describe("who called a route", () => {
  let token: string;
  let app: Hono<AppEnv>;
  beforeEach(() => {
    const users = new UserService(dir);
    users.create("admin", "admin", { password: "admin-pass-1" });
    token = users.create("alice", "user", { password: "test-pass-1" }).token;
    bootstrapUserDir(dir, "alice");
    const apps = userPaths(dir, "alice").apps;
    fs.mkdirSync(path.join(apps, "echo", "plugins", "p"), { recursive: true });
    fs.writeFileSync(path.join(apps, "echo", "manifest.json"), JSON.stringify({ name: "Echo", version: "1", kind: "app" }));
    fs.writeFileSync(path.join(apps, "echo", "plugins", "p", "manifest.json"), JSON.stringify({ name: "p", version: "1", origin: "local", permissions: ["routes"] }));
    fs.writeFileSync(
      path.join(apps, "echo", "plugins", "p", "plugin.js"),
      `export function handleRoute(req) { return { status: 200, json: { from: req.from ?? null, confirmed: req.confirmed ?? null } }; }`,
    );
    invalidatePluginCache();
    app = buildApp({ users: users, sessions: new SessionService(dir), config: defaultInstanceConfig(), dataDir: dir, bus: new EventBus() });
  });

  it("a page's request carries neither, whatever its body and query say", async () => {
    const res = await app.request("/v1/apps/echo/x?from=agent&confirmed=true", {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({ from: "agent", confirmed: true }),
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ from: null, confirmed: null });
  });
});
