/**
 * What a plugin could not do or could not learn: headers on a route's answer (#728), bytes in a file (#729),
 * why an entry of `networkHosts` never works (#730).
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

let dir: string;
let token: string;
let app: Hono<AppEnv>;
let appDir: string;

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "host-gaps-"));
  const users = new UserService(dir);
  users.create("admin", "admin", { password: "admin-pass-1" });
  token = users.create("alice", "user", { password: "test-pass-1" }).token;
  bootstrapUserDir(dir, "alice");
  appDir = path.join(userPaths(dir, "alice").apps, "demo");
  app = buildApp({ config: defaultInstanceConfig(), dataDir: dir, users, sessions: new SessionService(dir), bus: new EventBus() });
});
afterEach(() => {
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* watcher races */ }
  invalidatePluginCache();
  clearPluginLog();
});

function plugin(code: string, manifest: Record<string, unknown> = {}): void {
  const p = path.join(appDir, "plugins", "p");
  fs.mkdirSync(p, { recursive: true });
  fs.mkdirSync(path.join(appDir, "data"), { recursive: true });
  fs.writeFileSync(path.join(appDir, "manifest.json"), JSON.stringify({ name: "Demo", version: "1", kind: "app" }));
  fs.writeFileSync(path.join(p, "manifest.json"), JSON.stringify({ name: "p", version: "1", origin: "local", permissions: ["routes", "fs", "network"], ...manifest }));
  fs.writeFileSync(path.join(p, "plugin.js"), code);
}
const call = (method = "GET", body?: unknown) =>
  app.request("http://localhost/v1/apps/demo/x", {
    method,
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });

describe("headers on a route's answer (#728)", () => {
  const answer = (out: string) => plugin(`export function handleRoute() { return ${out}; }`);

  it("a text and a JSON answer carry the file name and the cache rule", async () => {
    for (const body of [`text: "a,b"`, `json: { a: 1 }`]) {
      answer(`{ status: 200, ${body}, headers: { "Content-Disposition": 'attachment; filename="export.csv"', "Cache-Control": "private, max-age=60" } }`);
      invalidatePluginCache();
      const r = await call();
      expect(r.status).toBe(200);
      expect(r.headers.get("content-disposition")).toStartWith('attachment; filename="export.csv"');
      expect(r.headers.get("cache-control")).toBe("private, max-age=60");
    }
  });

  it("a file name outside Latin-1 does not break the answer", async () => {
    answer(`{ text: "x", headers: { "content-disposition": 'attachment; filename="Звіт — 1.txt"' } }`);
    const r = await call();
    expect(r.status).toBe(200);
    expect(r.headers.get("content-disposition")).toContain(`filename*=UTF-8''${encodeURIComponent("Звіт — 1.txt")}`);
  });

  it("nothing that guards the engine can be set or replaced, and the plugin log names what was left out", async () => {
    answer(`{ text: "<script>1</script>", contentType: "text/html", headers: {
      "Set-Cookie": "sid=1", "Content-Security-Policy": "default-src *", "X-Content-Type-Options": "off",
      "Access-Control-Allow-Origin": "*", "Location": "https://example.com", "Clear-Site-Data": "*", "Content-Type": "text/plain" } }`);
    const r = await call();
    expect(r.status).toBe(200);
    expect(r.headers.get("content-security-policy")).toStartWith("sandbox;");
    expect(r.headers.get("x-content-type-options")).toBe("nosniff");
    expect(r.headers.get("content-type")).toBe("text/html");
    for (const h of ["set-cookie", "access-control-allow-origin", "location", "clear-site-data"]) expect(r.headers.get(h)).toBeNull();
    const log = readPluginLog("alice").map((e) => e.text).join("\n");
    expect(log).toContain("set-cookie");
    expect(log).toContain("content-security-policy");
  });

  it("a shared cache never keeps a user's answer; a broken value is left out, not a 500", async () => {
    answer(`{ text: "x", headers: { "cache-control": "public, max-age=60" } }`);
    expect((await call()).headers.get("cache-control")).toBe("no-store");
    invalidatePluginCache();
    answer(`{ text: "x", headers: { "cache-control": "max-age=60" } }`);
    expect((await call()).headers.get("cache-control")).toBe("private, max-age=60");
    invalidatePluginCache();
    answer(`{ text: "x", headers: { "cache-control": "no-cache\\r\\nset-cookie: a=1", "content-disposition": 5 } }`);
    const r = await call();
    expect(r.status).toBe(200);
    expect(r.headers.get("set-cookie")).toBeNull();
    expect(r.headers.get("cache-control")).toBe("no-store");
    invalidatePluginCache();
    answer(`{ text: "x", headers: "nope" }`);
    expect((await call()).status).toBe(200);
  });
});

describe("host.fs.writeBase64 (#729)", () => {
  const WRITE = `export function handleRoute(req, host) {
    try { host.fs.writeBase64(req.body.path, req.body.size ? "A".repeat(req.body.size) : req.body.data); return { json: { back: req.body.size ? "" : host.fs.readBase64(req.body.path) } }; }
    catch (e) { return { json: { error: String(e && e.message || e) } }; }
  }`;
  const write = async (body: unknown) => (await (await call("POST", body)).json()) as { back?: string; error?: string };

  it("writes the bytes as they are and reads them back", async () => {
    plugin(WRITE);
    const bytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 255, 254, 128, 10]);
    expect(await write({ path: "art/a.png", data: bytes.toString("base64") })).toEqual({ back: bytes.toString("base64") });
    expect(fs.readFileSync(path.join(appDir, "data", "art", "a.png")).equals(bytes)).toBe(true);
    expect(await write({ path: "empty.bin", data: "" })).toEqual({ back: "" });
  });

  it("refuses what is not base64, instead of saving a part of it", async () => {
    plugin(WRITE);
    for (const data of ["data:image/png;base64,AAAA", "a", "AA=A", "ab*d", 5, null]) {
      expect((await write({ path: "bad.bin", data })).error).toContain("base64");
    }
    expect(fs.existsSync(path.join(appDir, "data", "bad.bin"))).toBe(false);
  });

  it("the first write of an app makes its data folder", async () => {
    plugin(WRITE);
    fs.rmSync(path.join(appDir, "data"), { recursive: true });
    expect(await write({ path: "a/b.bin", data: "AAAA" })).toEqual({ back: "AAAA" });
    expect(fs.existsSync(path.join(appDir, "data", "a", "b.bin"))).toBe(true);
    fs.rmSync(path.join(appDir, "data"), { recursive: true });
    expect((await write({ path: "../out.bin", data: "AAAA" })).error).toContain("escapes");
    expect(fs.existsSync(path.join(appDir, "out.bin"))).toBe(false);
  });

  it("keeps the jail and the size limit of write", async () => {
    plugin(WRITE);
    expect((await write({ path: "../manifest.json", data: "AAAA" })).error).toContain("escapes");
    expect((await write({ path: "big.bin", size: 24 * 1024 * 1024 })).error).toContain("too large (16MB)");
    plugin(WRITE, { permissions: ["routes"] });
    invalidatePluginCache();
    expect((await write({ path: "a.bin", data: "AAAA" })).error).toContain('"fs" permission');
  });
});

describe("networkHosts says what it takes (#730)", () => {
  const NET = `export function handleRoute(req, host) {
    if (host.net.results.a) return { json: host.net.results.a };
    host.net.request("a", { url: req.body.url }); return { __llmPending: true };
  }`;
  const ask = async (url: string) => (await (await call("POST", { url })).json()) as { ok: boolean; error?: string };

  it("the refusal names the host, the rule and the entries that can never match", async () => {
    plugin(NET, { networkHosts: ["*", "https://api.example.com/v1", "cdn.example.com"] });
    const r = await ask("https://api.example.com/v1/x");
    expect(r.ok).toBe(false);
    expect(r.error).toContain("api.example.com");
    expect(r.error).toContain("*.example.com");
    expect(r.error).toContain('"*"');
    expect(r.error).toContain('"https://api.example.com/v1"');
    expect(r.error).not.toContain('"cdn.example.com"');
  });

  it("an entry that is no host name does not reach the frame's own network rule", async () => {
    plugin(NET, { networkHosts: ["*", 'a.example.com" "https://b.example.com', "*.cdn.example.com", "Api.Example.com"] });
    fs.mkdirSync(path.join(appDir, "dist"), { recursive: true });
    fs.writeFileSync(path.join(appDir, "dist", "index.html"), "<html><head></head><body></body></html>");
    const r = await app.request("http://localhost/app/alice/demo/index.html");
    expect(r.headers.get("connection-allowlist")).toBe('(response-origin "https://*.cdn.example.com" "https://api.example.com"); webrtc=block');
  });
});
