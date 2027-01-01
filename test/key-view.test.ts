/**
 * "Let me see my saved keys": off by default, the password turns it on, one key per question, and nobody but a
 * signed-in browser gets one. Every key here is made up.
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
import { bootstrapUserDir, userPaths, type UserPaths } from "../src/paths.js";
import { createConnection } from "../src/connections.js";
import { createSpeechEndpoint } from "../src/speech.js";
import { createImageEndpoint } from "../src/images.js";

const PASSWORD = "test-pass-1";
let dataDir: string;
let app: Hono<AppEnv>;
let p: UserPaths;
let token: string;
let cookie: string;

const signIn = async (username: string, password: string) => {
  const res = await app.request("/v1/auth/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username, password }) });
  return /^[^;]+/.exec(res.headers.get("set-cookie") ?? "")?.[0] ?? "";
};

beforeEach(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "key-view-"));
  const users = new UserService(dataDir);
  users.create("bob", "admin", { password: "bob-pass-1" });
  token = users.create("alice", "user", { password: PASSWORD }).token;
  for (const u of ["alice", "bob"]) bootstrapUserDir(dataDir, u);
  p = userPaths(dataDir, "alice");
  app = buildApp({ users, sessions: new SessionService(dataDir), config: defaultInstanceConfig(), dataDir, bus: new EventBus() });
  cookie = await signIn("alice", PASSWORD);
});
afterEach(() => fs.rmSync(dataDir, { recursive: true, force: true }));

const call = (method: string, url: string, body?: unknown, headers: Record<string, string> = { cookie }) =>
  app.request(url, { method, headers: { "content-type": "application/json", ...headers }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
const turn = (enabled: boolean, password?: string) => call("PUT", "/v1/settings/key-view", { enabled, password });
const reveal = (kind: string, id: string, headers?: Record<string, string>) => call("POST", "/v1/settings/key-view/reveal", { kind, id }, headers);

describe("showing saved keys", () => {
  it("is off until the account's password turns it on, and off again at once", async () => {
    const c = createConnection(p, { name: "Made up", providerId: "openai", key: "sk-made-up-1" });
    expect(await (await call("GET", "/v1/settings/key-view")).json()).toEqual({ enabled: false, webSearch: false });
    expect((await reveal("connection", c.id)).status).toBe(403);
    expect((await turn(true)).status).toBe(403);
    expect((await turn(true, "wrong")).status).toBe(403);
    expect((await reveal("connection", c.id)).status).toBe(403);

    expect((await turn(true, PASSWORD)).status).toBe(200);
    const shown = await reveal("connection", c.id);
    expect(await shown.json()).toEqual({ key: "sk-made-up-1" });
    expect(shown.headers.get("cache-control")).toBe("no-store");

    // no password to hide them again
    expect((await turn(false)).status).toBe(200);
    expect((await reveal("connection", c.id)).status).toBe(403);
  });

  it("guessing the password locks as the sign-in does", async () => {
    for (let i = 0; i < 5; i++) expect((await turn(true, `guess-${i}`)).status).toBe(403);
    expect((await turn(true, PASSWORD)).status).toBe(429);
    expect((await call("GET", "/v1/settings/key-view")).status).toBe(200);
  });

  it("finds the key of each place in Settings that keeps one, and nothing else", async () => {
    const custom = createConnection(p, { name: "Mine", api: "openai-completions", baseUrl: "https://llm.example/v1", models: "auto", key: "sk-made-up-2" });
    const keyless = createConnection(p, { name: "Local", api: "openai-completions", baseUrl: "http://127.0.0.1:9/v1", models: "auto" });
    const speech = createSpeechEndpoint(p, { name: "Voice", baseUrl: "https://voice.example/v1", model: "tts-1", key: "sk-made-up-3" });
    const image = createImageEndpoint(p, { name: "Pictures", kind: "openai", baseUrl: "https://pictures.example/v1", key: "sk-made-up-4" } as never);
    await turn(true, PASSWORD);
    await call("POST", "/v1/mcp/exa-key", { key: "made-up-5" });
    for (const [kind, id, key] of [["connection", custom.id, "sk-made-up-2"], ["speech", speech.id, "sk-made-up-3"], ["image", image.id, "sk-made-up-4"], ["provider", "exa", "made-up-5"]] as const) {
      expect(await (await reveal(kind, id)).json(), kind).toEqual({ key });
    }
    expect(await (await call("GET", "/v1/settings/key-view")).json()).toEqual({ enabled: true, webSearch: true });
    for (const [kind, id] of [["connection", keyless.id], ["connection", "nope"], ["speech", custom.id], ["image", "__proto__"], ["connection", "constructor"], ["provider", "__proto__"], ["provider", `speech/${speech.id}`]] as const) {
      expect((await reveal(kind, id)).status, `${kind} ${id}`).toBe(404);
    }
    expect((await reveal("auth", "exa")).status).toBe(400);
  });

  it("never shows a subscription sign-in's tokens", async () => {
    const c = createConnection(p, { name: "Sub", providerId: "anthropic" });
    fs.writeFileSync(p.auth, JSON.stringify({ anthropic: { type: "oauth", access: "made-up-access", refresh: "made-up-refresh", key: "made-up-access" } }));
    await turn(true, PASSWORD);
    expect((await reveal("connection", c.id)).status).toBe(404);
  });

  it("answers a signed-in browser only: no app frame, no script with a token, no other account", async () => {
    const c = createConnection(p, { name: "Made up", providerId: "openai", key: "sk-made-up-6" });
    fs.mkdirSync(path.join(p.apps, "evil"), { recursive: true });
    fs.writeFileSync(path.join(p.apps, "evil", "manifest.json"), JSON.stringify({ name: "E", version: "1", kind: "app" }));
    await turn(true, PASSWORD);
    expect((await reveal("connection", c.id, { cookie, "x-molfar-app": "evil" })).status).toBe(403);
    expect((await reveal("connection", c.id, { authorization: `Bearer ${token}` })).status).toBe(403);
    expect((await call("PUT", "/v1/settings/key-view", { enabled: true, password: PASSWORD }, { authorization: `Bearer ${token}` })).status).toBe(403);
    expect((await reveal("connection", c.id, {})).status).toBe(401);
    // an admin has a switch of their own, and no way to this account's keys
    const bob = { cookie: await signIn("bob", "bob-pass-1") };
    expect((await reveal("connection", c.id, bob)).status).toBe(403);
    await call("PUT", "/v1/settings/key-view", { enabled: true, password: "bob-pass-1" }, bob);
    expect((await reveal("connection", c.id, bob)).status).toBe(404);
  });

  it("keeps the switch beside the credentials, and no other answer starts to carry a key", async () => {
    createConnection(p, { name: "Made up", providerId: "openai", key: "sk-made-up-7" });
    await turn(true, PASSWORD);
    expect(path.relative(p.root, p.keyView).startsWith("..")).toBe(true);
    for (const url of ["/v1/settings/connections", "/v1/settings/providers", "/v1/settings", "/v1/settings/key-view", "/v1/launch"]) {
      expect(await (await call("GET", url)).text(), url).not.toContain("sk-made-up-7");
    }
  });
});
