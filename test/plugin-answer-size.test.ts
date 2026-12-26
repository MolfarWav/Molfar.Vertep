/**
 * How big a plugin route's answer may be (#727). There is no cap of its own: an answer lives in the plugin's
 * 64 MB. The app-authoring skill promises 10 million characters of JSON whatever they are made of; this holds
 * the engine to it, and to an error that says what happened past that.
 */
import { afterAll, beforeAll, describe, expect, it } from "bun:test";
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

const PROMISED = 10_000_000;
let dir: string;
let token: string;
let app: Hono<AppEnv>;

beforeAll(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "answer-size-"));
  const users = new UserService(dir);
  users.create("admin", "admin", { password: "admin-pass-1" });
  token = users.create("alice", "user", { password: "test-pass-1" }).token;
  bootstrapUserDir(dir, "alice");
  const appDir = path.join(userPaths(dir, "alice").apps, "demo");
  const p = path.join(appDir, "plugins", "p");
  fs.mkdirSync(p, { recursive: true });
  fs.mkdirSync(path.join(appDir, "data"), { recursive: true });
  fs.writeFileSync(path.join(appDir, "data", "picture"), Buffer.alloc((PROMISED * 3) / 4, 7));
  fs.writeFileSync(path.join(appDir, "manifest.json"), JSON.stringify({ name: "Demo", version: "1", kind: "app" }));
  fs.writeFileSync(path.join(p, "manifest.json"), JSON.stringify({ name: "p", version: "1", origin: "local", permissions: ["routes", "fs"] }));
  fs.writeFileSync(path.join(p, "plugin.js"), `export function handleRoute(req, host) {
  const n = Number(req.query.n);
  const list = (one, size) => { const a = []; for (let i = 0; i < n / size; i++) a.push(one(i)); return a; };
  const json =
    req.path === "/picture" ? host.fs.readBase64("picture") :
    req.path === "/latin" ? "x".repeat(n) :
    req.path === "/cyrillic" ? "я".repeat(n) :
    req.path === "/numbers" ? list((i) => i % 10, 2) :
    req.path === "/rows" ? list((i) => ({ id: 100000 + (i % 900000), name: "row", tags: ["a", "b"] }), 44) : null;
  return json === null ? null : { status: 200, json: { json } };
}`);
  app = buildApp({ config: defaultInstanceConfig(), dataDir: dir, users, sessions: new SessionService(dir), bus: new EventBus() });
});
afterAll(() => {
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* watcher races */ }
  invalidatePluginCache();
  clearPluginLog();
});

const get = (what: string, n = PROMISED) =>
  app.request(`http://localhost/v1/apps/demo/${what}?n=${n}`, { headers: { authorization: `Bearer ${token}` } });

describe("the size of a plugin route's answer (#727)", () => {
  for (const what of ["picture", "latin", "cyrillic", "numbers", "rows"]) {
    it(`10 million characters arrive whole: ${what}`, async () => {
      const res = await get(what);
      const text = await res.text();
      expect(res.status).toBe(200);
      expect(text.length).toBeGreaterThanOrEqual(PROMISED);
      expect(text.endsWith(what === "numbers" || what === "rows" ? "]}" : `"}`)).toBe(true);
    }, 60_000);
  }

  it("an answer past the plugin's memory is a JSON error that says so, and the next request works", async () => {
    clearPluginLog();
    const res = await get("latin", 80_000_000);
    expect(res.status).toBe(500);
    const { error } = (await res.json()) as { error: string };
    expect(error).toContain("route GET /latin failed: out of memory");
    expect(error).toContain("64 MB");
    expect(error).toContain("in pieces");
    expect(JSON.stringify(readPluginLog("alice", { app: "demo" }))).toContain("64 MB");
    expect((await get("latin", 5)).status).toBe(200);
  }, 60_000);
});
