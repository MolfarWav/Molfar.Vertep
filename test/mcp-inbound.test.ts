/**
 * #626: an external MCP client reads a few things over the local stdio bridge. Two accounts with their own
 * cards; a synthetic Roleplay app stands in for the read routes of #623.
 */
import { afterEach, beforeEach, describe, expect, it, spyOn } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import type { Hono } from "hono";
import { buildApp, type AppEnv } from "../src/server/app.js";
import { EventBus } from "../src/server/ws.js";
import { SessionService } from "../src/sessions.js";
import { UserService } from "../src/users.js";
import { defaultInstanceConfig } from "../src/config.js";
import { bootstrapUserDir, userPaths } from "../src/paths.js";
import { invalidatePluginCache } from "../src/plugins/runtime.js";
import { writeLock } from "../src/lock.js";
import { log } from "../src/logger.js";
import { createClient, grantFile, readStore, removeClient, setEnabled, type GrantFile } from "../src/mcp/inbound/grants.js";

const PLUGIN = `
const read = (host, rel) => JSON.parse(host.fs.read(rel));
export function handleRoute(req, host) {
  if (req.method !== "GET") return { status: 200, json: { wrote: true } };
  const q = req.query || {};
  if (req.path === "/characters/summaries") {
    return { status: 200, json: { pending: 0, characters: host.fs.list("characters").map((id) => {
      const c = read(host, "characters/" + id + "/card.json");
      return { id, name: c.name, tags: c.tags, avatar: "/secret-avatar", blurb: c.description };
    }) } };
  }
  if (req.path === "/card-ops/catalogue") return { status: 200, json: { fields: { core: ["name", "description"] } } };
  if (req.path === "/card-ops/outline") {
    let c;
    try { c = read(host, "characters/" + q.characterId + "/card.json"); } catch { return { status: 404, json: { error: "No such card: " + q.characterId } }; }
    return { status: 200, json: { characterId: q.characterId, name: c.name, habits: 3, pictures: { gallery: [] }, books: [{ id: "town", name: "Town" }] } };
  }
  if (req.path === "/card-ops/fields") {
    const c = read(host, "characters/" + q.characterId + "/card.json");
    const until = Date.now() + Number(c.slowMs || 0);
    while (Date.now() < until);
    return { status: 200, json: { characterId: q.characterId, fields: q.fields.split(",").map((f) => ({ field: f, value: c[f.split(".")[1]] })) } };
  }
  if (req.path === "/card-ops/lore") {
    const b = read(host, "lorebooks/" + q.bookId + ".json");
    return { status: 200, json: { bookId: q.bookId, name: b.name, chatWorldBook: b.ownerChatId ? true : undefined, usedBy: 1, alsoUsedBy: { chats: ["A secret chat"] }, entries: b.entries } };
  }
  return null;
}`;

let dir: string;
let app: Hono<AppEnv>;
let users: UserService;
let tokens: Record<string, string>;

const put = (file: string, value: unknown) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, typeof value === "string" ? value : JSON.stringify(value));
};

function workspace(user: string, cardName: string): void {
  bootstrapUserDir(dir, user);
  const rp = path.join(userPaths(dir, user).apps, "roleplay");
  put(path.join(rp, "manifest.json"), { name: "Vertep", version: "1", kind: "app" });
  put(path.join(rp, "plugins", "p", "manifest.json"), { name: "p", version: "1", origin: "local", permissions: ["routes", "fs"], limits: { executionMs: 10000 } });
  put(path.join(rp, "plugins", "p", "plugin.js"), PLUGIN);
  put(path.join(rp, "data", "characters", "c1", "card.json"), { name: cardName, tags: ["sea"], description: `${cardName} description` });
  put(path.join(rp, "data", "characters", "big", "card.json"), { name: "Big", tags: [], description: "x".repeat(40_000) });
  put(path.join(rp, "data", "characters", "slow", "card.json"), { name: "Slow", tags: [], description: "slow", slowMs: 600 });
  put(path.join(rp, "data", "lorebooks", "town.json"), { name: "Town", entries: [{ uid: 1, title: "Harbour" }] });
  put(path.join(rp, "data", "lorebooks", "chatbook.json"), { name: "Chat world", ownerChatId: "ch1", entries: [] });
}

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "mcp-inbound-"));
  users = new UserService(dir);
  tokens = {
    alice: users.create("alice", "admin", { password: "test-pass-1" }).token,
    bob: users.create("bob", "admin", { password: "test-pass-1" }).token,
    carol: users.create("carol", "user", { password: "test-pass-1" }).token,
  };
  workspace("alice", "Mira");
  workspace("bob", "Ostap");
  invalidatePluginCache();
  app = buildApp({ users, sessions: new SessionService(dir), config: defaultInstanceConfig(), dataDir: dir, bus: new EventBus(), instance: "test-instance" });
});
afterEach(() => {
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* watcher races */ }
  invalidatePluginCache();
});

const grantOf = (user: string, id: string): GrantFile => JSON.parse(fs.readFileSync(grantFile(dir, user, id), "utf8")) as GrantFile;
function grant(user = "alice", opts: { lorebooks?: boolean; days?: number } = {}): GrantFile {
  setEnabled(dir, user, true);
  const client = createClient(dir, user, { name: "tester", days: opts.days ?? 7, lorebooks: opts.lorebooks ?? true });
  return grantOf(user, client.id);
}

async function call(g: GrantFile, op: string, args: unknown = {}, extra: { headers?: Record<string, string>; peer?: string; over?: Record<string, unknown> } = {}) {
  const res = await app.request(
    "/v1/inbound/mcp",
    { method: "POST", headers: { "content-type": "application/json", ...extra.headers }, body: JSON.stringify({ user: g.user, client: g.client, token: g.token, op, args, ...extra.over }) },
    { peerAddress: extra.peer ?? "127.0.0.1" },
  );
  return { status: res.status, body: (await res.json()) as { result?: any; error?: string } };
}

/** Every file of both workspaces but the plugin's cache, to show a read changes nothing. */
function snapshot(): Record<string, string> {
  const out: Record<string, string> = {};
  const walk = (folder: string) => {
    for (const e of fs.readdirSync(folder, { withFileTypes: true })) {
      if (e.name === ".git" || e.name === ".cache") continue;
      const full = path.join(folder, e.name);
      if (e.isDirectory()) walk(full);
      else out[full] = fs.readFileSync(full, "base64");
    }
  };
  walk(path.join(dir, "users"));
  return out;
}

describe("inbound MCP: what a grant reads", () => {
  it("is off until switched on", async () => {
    const client = createClient(dir, "alice", { name: "tester", days: 1, lorebooks: false });
    const got = await call(grantOf("alice", client.id), "list_cards");
    expect(got.status).toBe(403);
    expect(got.body.error).toContain("switched off");
  });

  it("lists, outlines and reads, with trimmed answers and no write", async () => {
    const g = grant();
    const before = snapshot();
    expect((await call(g, "capabilities")).body.result).toMatchObject({ readOnly: true, lorebooks: true, fields: { core: ["name", "description"] } });

    const list = (await call(g, "list_cards", { query: "mir" })).body.result;
    expect(list).toEqual({ total: 1, offset: 0, cards: [{ id: "c1", name: "Mira", tags: ["sea"] }] });

    const outline = (await call(g, "card_outline", { characterId: "c1" })).body.result;
    expect(outline).toEqual({ characterId: "c1", name: "Mira", books: [{ id: "town", name: "Town" }] });

    const read = (await call(g, "card_fields", { characterId: "c1", fields: ["core.description"] })).body.result;
    expect(read.fields).toEqual([{ field: "core.description", value: "Mira description" }]);

    const lore = (await call(g, "lore_entries", { bookId: "town" })).body.result;
    expect(lore.entries).toEqual([{ uid: 1, title: "Harbour" }]);
    expect(JSON.stringify(lore)).not.toContain("secret chat");
    expect(snapshot()).toEqual(before);
    expect(readStore(dir, "alice").clients[0]!.lastUsedAt).toBeGreaterThan(0);
  });

  it("keeps lorebooks from a client that was not given them, and chat books from everyone", async () => {
    const g = grant("alice", { lorebooks: false });
    expect((await call(g, "capabilities")).body.result.operations).not.toContain("lore_entries");
    expect((await call(g, "card_outline", { characterId: "c1" })).body.result.books).toBeUndefined();
    expect((await call(g, "lore_entries", { bookId: "town" })).status).toBe(403);
    const full = grant();
    const chat = await call(full, "lore_entries", { bookId: "chatbook" });
    expect(chat.status).toBe(403);
    expect(chat.body.error).toContain("chat");
  });

  it("refuses unknown operations, extra arguments, paths and oversized answers", async () => {
    const g = grant();
    for (const [op, args] of [
      ["apply", {}],
      ["/card-ops/apply", {}],
      ["card_fields", { characterId: "c1", fields: ["core.description"], path: "../card.json" }],
      ["card_fields", { characterId: "../../bob", fields: ["core.description"] }],
      ["card_fields", { characterId: "c1", fields: ["../x"] }],
      ["card_outline", { characterId: "c1", app: "social" }],
      ["list_cards", { limit: 1000 }],
    ] as [string, unknown][]) {
      expect((await call(g, op, args)).status).toBe(400);
    }
    expect((await call(g, "card_outline", { characterId: "nobody" })).status).toBe(404);
    const big = await call(g, "card_fields", { characterId: "big", fields: ["core.description"] });
    expect(big.status).toBe(413);
    expect(JSON.stringify(big.body)).not.toContain("xxxx");
  });

  it("never crosses accounts and never takes a forged grant", async () => {
    const alice = grant("alice");
    const bob = grant("bob");
    expect((await call(bob, "list_cards", { query: "ostap" })).body.result.total).toBe(1);
    expect((await call(alice, "list_cards", { query: "ostap" })).body.result.total).toBe(0);
    for (const over of [{ user: "bob" }, { user: "../alice" }, { client: bob.client }, { token: bob.token }, { token: "" }, { client: "0000000000000000" }]) {
      const got = await call(alice, "list_cards", {}, { over });
      expect(got.status).toBe(403);
      expect(got.body.result).toBeUndefined();
    }
  });

  it("answers only this computer, directly", async () => {
    const g = grant();
    expect((await call(g, "list_cards", {}, { peer: "192.168.1.20" })).status).toBe(403);
    expect((await call(g, "list_cards", {}, { headers: { "x-forwarded-for": "203.0.113.5" } })).status).toBe(403);
    expect((await call(g, "list_cards", {}, { headers: { origin: "http://localhost:8000" } })).status).toBe(403);
    expect((await call(g, "list_cards", {}, { peer: "" })).status).toBe(403);
    expect((await call(g, "list_cards", {}, { peer: "::1" })).status).toBe(200);
  });

  it("stops at expiry, removal and a demoted or disabled account", async () => {
    const g = grant("alice", { days: 1 });
    const now = spyOn(Date, "now").mockReturnValue(Date.now() + 2 * 24 * 3600_000);
    const late = await call(g, "list_cards");
    now.mockRestore();
    expect(late.status).toBe(403);
    expect(late.body.error).toContain("expired");

    expect((await call(g, "list_cards")).status).toBe(200);
    expect(removeClient(dir, "alice", g.client)).toBe(true);
    expect((await call(g, "list_cards")).status).toBe(403);
    expect(fs.existsSync(grantFile(dir, "alice", g.client))).toBe(false);

    const other = grant("bob");
    expect((await call(other, "list_cards")).status).toBe(200);
    expect(users.setEnabled("bob", false)).toBe(true);
    expect((await call(other, "list_cards")).status).toBe(403);
  });

  it("holds back an answer whose grant was removed while it was read", async () => {
    const g = grant();
    const pending = call(g, "card_fields", { characterId: "slow", fields: ["core.description"] });
    const timer = setTimeout(() => removeClient(dir, "alice", g.client), 250);
    const got = await pending;
    clearTimeout(timer);
    expect(got.status).toBe(403);
    expect(got.body.result).toBeUndefined();
  }, 20_000);

  it("writes no token to the log or to what Settings reads", async () => {
    const lines: string[] = [];
    const spy = spyOn(log, "info").mockImplementation((...a: unknown[]) => { lines.push(a.map(String).join(" ")); });
    const g = grant();
    await call(g, "list_cards");
    const res = await app.request("/v1/inbound-mcp", { headers: { authorization: `Bearer ${tokens.alice}` } });
    const state = await res.text();
    spy.mockRestore();
    expect(lines.join("\n")).toContain("list_cards ok");
    expect(lines.join("\n")).not.toContain(g.token);
    expect(state).not.toContain(g.token);
    expect(state).not.toContain("tokenHash");
    expect(state).toContain(g.client);
  });
});

describe("inbound MCP: managing access", () => {
  const manage = (user: string, method: string, url: string, body?: unknown) =>
    app.request(url, {
      method,
      headers: { authorization: `Bearer ${tokens[user]}`, "content-type": "application/json" },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });

  it("is for admins, and each sees only their own", async () => {
    expect((await manage("carol", "GET", "/v1/inbound-mcp")).status).not.toBe(200);
    expect((await manage("carol", "POST", "/v1/inbound-mcp/clients", { name: "x", days: 7 })).status).not.toBe(200);
    expect((await app.request("/v1/inbound-mcp")).status).toBe(401);

    const added = await (await manage("alice", "POST", "/v1/inbound-mcp/clients", { name: " Claude\nDesktop ", days: 30, lorebooks: true })).json() as any;
    expect(added.clients).toHaveLength(1);
    expect(added.clients[0]).toMatchObject({ name: "Claude Desktop", lorebooks: true });
    expect(added.clients[0].args.slice(-2)).toEqual(["mcp", grantFile(dir, "alice", added.added)]);
    expect(added.enabled).toBe(false);
    expect((await (await manage("bob", "GET", "/v1/inbound-mcp")).json() as any).clients).toEqual([]);
    expect((await manage("bob", "DELETE", `/v1/inbound-mcp/clients/${added.added}`)).status).toBe(404);
    expect((await manage("alice", "POST", "/v1/inbound-mcp/clients", { name: "x", days: 3 })).status).toBe(400);
    expect((await manage("alice", "PUT", "/v1/inbound-mcp", { enabled: true })).status).toBe(200);
    expect((await manage("alice", "DELETE", `/v1/inbound-mcp/clients/${added.added}`)).status).toBe(200);
    expect(readStore(dir, "alice").clients).toEqual([]);
  });
});

describe("inbound MCP over stdio", () => {
  let server: ReturnType<typeof Bun.serve>;
  beforeEach(() => {
    server = Bun.serve({ hostname: "127.0.0.1", port: 0, fetch: (req) => app.fetch(req, { peerAddress: "127.0.0.1" }) });
    writeLock(dir, { pid: process.pid, instance: "test-instance", url: `http://127.0.0.1:${server.port}`, startedAt: Date.now() });
  });
  afterEach(() => { void server.stop(true); });

  const entry = path.join(import.meta.dir, "..", "src", "index.ts");

  it("discovers, reads, and is refused after removal", async () => {
    const g = grant("alice", { lorebooks: false });
    const transport = new StdioClientTransport({ command: process.execPath, args: [entry, "mcp", grantFile(dir, "alice", g.client)] });
    const client = new Client({ name: "test", version: "1" });
    await client.connect(transport);
    try {
      const { tools } = await client.listTools();
      expect(tools.map((t) => t.name)).toEqual(["capabilities", "list_cards", "card_outline", "card_fields"]);
      expect(tools.every((t) => t.annotations?.readOnlyHint === true)).toBe(true);
      const read = await client.callTool({ name: "card_fields", arguments: { characterId: "c1", fields: ["core.description"] } });
      expect(read.isError).toBeFalsy();
      expect(JSON.stringify(read.content)).toContain("Mira description");
      removeClient(dir, "alice", g.client);
      const denied = await client.callTool({ name: "list_cards", arguments: {} });
      expect(denied.isError).toBe(true);
      expect(JSON.stringify(denied.content)).toContain("removed");
    } finally {
      await client.close();
    }
  }, 60_000);

  it("puts only protocol messages on stdout and ends when the client closes the pipe", async () => {
    const g = grant();
    const child = Bun.spawn([process.execPath, entry, "mcp", grantFile(dir, "alice", g.client)], { stdin: "pipe", stdout: "pipe", stderr: "pipe" });
    child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "raw", version: "1" } } })}\n`);
    child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" })}\n`);
    child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" })}\n`);
    await child.stdin.flush();
    await Bun.sleep(4000);
    child.stdin.end();
    const out = await new Response(child.stdout).text();
    expect(await child.exited).toBe(0);
    const messages = out.trim().split("\n").map((line) => JSON.parse(line) as { id?: number });
    expect(messages.map((m) => m.id)).toEqual([1, 2]);
    expect(out + (await new Response(child.stderr).text())).not.toContain(g.token);
  }, 60_000);
});
