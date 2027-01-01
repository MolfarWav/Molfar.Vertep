/**
 * "Links to Settings and Molfar" (#783): the user opens the shell's actions, and nothing else, to an app that is not
 * official here. The record sits outside the workspace, follows a rename, and is gone with the app.
 */
import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import type { Hono } from "hono";
import { buildApp, type AppEnv } from "../src/server/app.js";
import { EventBus } from "../src/server/ws.js";
import { SessionService } from "../src/sessions.js";
import { UserService } from "../src/users.js";
import { defaultInstanceConfig } from "../src/config.js";
import { bootstrapUserDir, userPaths, type UserPaths } from "../src/paths.js";

let dataDir: string;
let token: string;
let app: Hono<AppEnv>;
let p: UserPaths;

beforeEach(() => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "shell-access-"));
  const users = new UserService(dataDir);
  token = users.create("alice", "admin", { password: "test-pass-1" }).token;
  bootstrapUserDir(dataDir, "alice");
  p = userPaths(dataDir, "alice");
  fs.mkdirSync(path.join(p.apps, "mine"), { recursive: true });
  fs.writeFileSync(path.join(p.apps, "mine", "manifest.json"), JSON.stringify({ name: "Mine", version: "1", kind: "app" }));
  app = buildApp({ users, sessions: new SessionService(dataDir), config: defaultInstanceConfig(), dataDir, bus: new EventBus() });
});
afterEach(() => fs.rmSync(dataDir, { recursive: true, force: true }));

const call = (method: string, url: string, body?: unknown, headers: Record<string, string> = {}) =>
  app.request(url, { method, headers: { authorization: `Bearer ${token}`, "content-type": "application/json", ...headers }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
const launched = async (id: string) => ((await (await call("GET", "/v1/launch")).json()) as { apps: { id: string; shell: boolean; official: boolean; standing: string }[] }).apps.find((a) => a.id === id);

describe("the switch", () => {
  it("is off by default, and turning it on does not make the app official", async () => {
    expect(await launched("mine")).toMatchObject({ shell: false, official: false, standing: "community" });
    expect((await call("PUT", "/v1/apps/mine/shell-access", { granted: true })).status).toBe(200);
    expect(await launched("mine")).toMatchObject({ shell: true, official: false });
    // engine settings still ask for an official install
    expect((await call("PUT", "/v1/models/favorites", {}, { "x-molfar-app": "mine" })).status).toBe(403);
    await call("PUT", "/v1/apps/mine/shell-access", { granted: false });
    expect((await launched("mine"))?.shell).toBe(false);
  });

  it("lives outside the workspace, and the app cannot turn it on for itself", async () => {
    expect((await call("PUT", "/v1/apps/mine/shell-access", { granted: true }, { "x-molfar-app": "mine" })).status).toBe(403);
    expect(fs.existsSync(p.appShell)).toBe(false);
    await call("PUT", "/v1/apps/mine/shell-access", { granted: true });
    expect(path.relative(p.root, p.appShell).startsWith("..")).toBe(true);
    expect(JSON.parse(fs.readFileSync(p.appShell, "utf8"))).toEqual({ mine: true });
  });

  it("refuses a bad body and an unknown app", async () => {
    expect((await call("PUT", "/v1/apps/mine/shell-access", { granted: "yes" })).status).toBe(400);
    expect((await call("PUT", "/v1/apps/nope/shell-access", { granted: true })).status).toBe(404);
  });

  it("follows a rename and is forgotten with the app", async () => {
    await call("PUT", "/v1/apps/mine/shell-access", { granted: true });
    expect((await call("POST", "/v1/apps/mine/rename", { id: "ours" })).status).toBe(200);
    expect((await launched("ours"))?.shell).toBe(true);
    expect(JSON.parse(fs.readFileSync(p.appShell, "utf8"))).toEqual({ ours: true });
    expect((await call("DELETE", "/v1/apps/ours")).status).toBe(200);
    expect(JSON.parse(fs.readFileSync(p.appShell, "utf8"))).toEqual({});
  });
});

describe("the bridge", () => {
  /** The real host script with one served frame; answers what the frame hears back. */
  const bridge = (trusted: boolean, shell?: () => boolean) => {
    const source = fs.readFileSync(path.resolve(process.cwd(), "client/public/app-bridge-host.js"), "utf8");
    const listeners: ((e: unknown) => void)[] = [];
    const heard: Record<string, unknown>[] = [];
    const win: Record<string, unknown> = { addEventListener: (type: string, fn: (e: unknown) => void) => { if (type === "message") listeners.push(fn); } };
    vm.runInContext(source, vm.createContext({
      window: win, document: { addEventListener: () => undefined, documentElement: {} }, localStorage: { getItem: () => null, setItem: () => undefined }, sessionStorage: { getItem: () => null, setItem: () => undefined, removeItem: () => undefined },
      crypto: { getRandomValues: (b: Uint8Array) => b }, location: { origin: "http://localhost:8788" },
      WebSocket: class {}, TextEncoder, TextDecoder, btoa, atob, Map, Set, URL, Uint8Array, Promise, setTimeout,
    }));
    const host = win.MolfarBridgeHost as { serve: (...a: unknown[]) => void; onShellRequest?: (id: string, req: unknown) => unknown };
    host.onShellRequest = (_id, req) => (req as { op: string }).op;
    const frame = { postMessage: (m: Record<string, unknown>) => heard.push(m) };
    host.serve({ contentWindow: frame }, "mine", "alice", trusted, shell);
    return async (op: string) => {
      heard.length = 0;
      for (const fn of listeners) fn({ source: frame, origin: "null", data: { __molfar: 1, type: "shell", nonce: "0".repeat(32), id: 1, op } });
      await new Promise((r) => setTimeout(r, 5));
      return heard.find((m) => m.type === "shell-result" || m.type === "shell-error");
    };
  };

  it("answers an app the user opened it to, and follows the switch without a new frame", async () => {
    let on = false;
    const ask = bridge(false, () => on);
    expect(await ask("open-settings")).toMatchObject({ type: "shell-error", error: "not allowed for this app" });
    on = true;
    expect(await ask("open-settings")).toMatchObject({ type: "shell-result", data: "open-settings" });
    on = false;
    expect(await ask("open-settings")).toMatchObject({ type: "shell-error" });
  });

  it("refuses an app nobody opened it to, and keeps answering an official one", async () => {
    expect(await bridge(false)("apps")).toMatchObject({ type: "shell-error" });
    expect(await bridge(true)("apps")).toMatchObject({ type: "shell-result" });
  });
});
