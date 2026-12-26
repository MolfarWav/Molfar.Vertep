/**
 * A plugin that names its paths in its manifest (`routes`) is not run for the other requests of its app: each run
 * evaluates its whole source, and an app with 20 plugins waited for all the ones that only said "not mine".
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
import { invalidatePluginCache } from "../src/plugins/runtime.js";
import { clearPluginLog, readPluginLog } from "../src/plugins/plugin-log.js";
import { routePaths, wantsRoute } from "../src/plugins/route-paths.js";

describe("the paths a manifest names", () => {
  it("covers whole segments only", () => {
    const own = ["/chat", "/settings/"];
    for (const p of ["/chat", "/chat/", "/chat/a/b", "/settings", "/settings/reset"]) expect(wantsRoute(own, p), p).toBe(true);
    for (const p of ["/", "/chats", "/chat-x", "/other/chat", "/settingsx"]) expect(wantsRoute(own, p), p).toBe(false);
  });

  it('"/" covers every path', () => {
    expect(wantsRoute(["/"], "/")).toBe(true);
    expect(wantsRoute(["/"], "/anything/at/all")).toBe(true);
  });

  it("no list, an empty one or one with an entry that is no path: asked about everything", () => {
    for (const raw of [undefined, null, "/chat", {}, [], ["chat"], ["/chat", 5], ["/chat/*"], ["/chat?id=1"], ["/chat", ""]]) {
      expect(routePaths(raw), JSON.stringify(raw)).toBeNull();
      expect(wantsRoute(raw, "/other"), JSON.stringify(raw)).toBe(true);
    }
  });
});

describe("a request of an app", () => {
  let dir: string;
  let token: string;
  let app: Hono<AppEnv>;
  let plugins: string;

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "route-paths-"));
    const users = new UserService(dir);
    users.create("admin", "admin", { password: "admin-pass-1" });
    token = users.create("alice", "user", { password: "test-pass-1" }).token;
    bootstrapUserDir(dir, "alice");
    const appDir = path.join(userPaths(dir, "alice").apps, "demo");
    plugins = path.join(appDir, "plugins");
    fs.mkdirSync(plugins, { recursive: true });
    fs.writeFileSync(path.join(appDir, "manifest.json"), JSON.stringify({ name: "Demo", version: "1", kind: "app" }));
    app = buildApp({ config: defaultInstanceConfig(), dataDir: dir, users, sessions: new SessionService(dir), bus: new EventBus() });
  });
  afterEach(() => {
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* watcher races */ }
    invalidatePluginCache();
    clearPluginLog();
  });

  /** Says in the log that it was run, and answers paths that start with `answers`. */
  const plugin = (id: string, answers: string, manifest: Record<string, unknown>) => {
    fs.mkdirSync(path.join(plugins, id), { recursive: true });
    fs.writeFileSync(path.join(plugins, id, "manifest.json"), JSON.stringify({ name: id, version: "1", origin: "local", permissions: ["routes"], ...manifest }));
    fs.writeFileSync(
      path.join(plugins, id, "plugin.js"),
      `export function handleRoute(req, host) { host.log("ran " + req.path); return req.path.startsWith(${JSON.stringify(answers)}) ? { status: 200, json: { by: ${JSON.stringify(id)} } } : null; }`,
    );
  };
  const get = async (p: string, method = "GET") => {
    const r = await app.request(`/v1/apps/demo${p}`, { method, headers: { authorization: `Bearer ${token}` } });
    return { status: r.status, body: (await r.json()) as { by?: string; error?: string } };
  };
  const ran = () => readPluginLog("alice").filter((l) => l.text.includes("ran ")).map((l) => l.plugin.replace(/^demo__/, ""));

  // asked in the order of their folder names: a, old, z
  it("runs only the plugin whose path it is, and the ones that name none", async () => {
    plugin("a", "/a", { routes: ["/a"] });
    plugin("old", "/old", {});
    plugin("z", "/b", { routes: ["/b"] });
    expect(await get("/b/x")).toEqual({ status: 200, body: { by: "z" } });
    expect(ran()).toEqual(["old", "z"]);
    expect(await get("/b", "POST")).toEqual({ status: 200, body: { by: "z" } });
    expect(await get("/a")).toEqual({ status: 200, body: { by: "a" } });
    expect(await get("/old/x")).toEqual({ status: 200, body: { by: "old" } });
  });

  it("a query is not part of the path", async () => {
    plugin("a", "/a", { routes: ["/a"] });
    expect((await get("/a?id=1")).body).toEqual({ by: "a" });
  });

  it("the 404 names the plugins that were not asked", async () => {
    plugin("a", "/", { routes: ["/a"] });
    const r = await get("/new-route");
    expect(r.status).toBe(404);
    expect(r.body.error).toBe('no route: not asked, because "routes" in their manifest.json does not cover this path: a');
    expect(ran()).toEqual([]);
  });
});
