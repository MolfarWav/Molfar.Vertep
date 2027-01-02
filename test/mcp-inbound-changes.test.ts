/**
 * #626, the write slice: an external client may only ask; the owner decides in the shell. A synthetic Roleplay app
 * keeps the contract of `/card-ops` (#623): revision, preview, apply, undo. Two accounts with their own cards.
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
import { CHANGE_LIMITS } from "../src/mcp/inbound/changes.js";
import { createClient, grantFile, readStore, removeClient, setEnabled, setMayAsk, type GrantFile } from "../src/mcp/inbound/grants.js";

const PLUGIN = `
const file = (id) => "characters/" + id + "/card.json";
const load = (host, id) => { const raw = host.fs.read(file(id)); let h = 7; for (let i = 0; i < raw.length; i++) h = (h * 31 + raw.charCodeAt(i)) | 0; return { card: JSON.parse(raw), revision: raw.length + "-" + h }; };
const at = (card, field, subject) => {
  const [group, key, leaf] = field.split(".");
  if (group === "core") return [card, key];
  const root = card.extensions.molfar_profile;
  return [(subject && subject !== "main" ? root.cast[Number(subject.slice(5)) - 1] : root)[key], leaf || "text"];
};
const no = (status, error) => ({ status, json: { error } });
export function handleRoute(req, host) {
  const q = req.query || {}, b = req.body || {};
  try {
    if (req.method === "GET" && req.path === "/card-ops/catalogue") return { status: 200, json: { fields: { core: ["name", "description", "scenario", "first_mes", "tags", "alternate_greetings"], profile: ["identity.first", "identity.age", "lists.fears", "summary"], soul: ["class"], variant: ["description"] } } };
    if (req.method === "GET" && req.path === "/card-ops/outline") {
      const { card, revision } = load(host, q.characterId);
      return { status: 200, json: { characterId: q.characterId, revision, name: card.name, profile: { subjects: [{ id: "main", name: card.name }, { id: "cast:1", name: "Old Ostap" }] } } };
    }
    if (req.method === "GET" && req.path === "/card-ops/fields") {
      const { card, revision } = load(host, q.characterId);
      const [bag, key] = at(card, q.fields, q.subject);
      const v = bag[key];
      const cut = typeof v === "string" && v.length > 1500 ? { value: v.slice(0, 1500) + "\\u2026", truncated: true, length: v.length } : { value: v === undefined ? null : v };
      return { status: 200, json: { characterId: q.characterId, revision, fields: [{ field: q.fields, ...cut }] } };
    }
    if (req.method === "POST" && req.path === "/card-ops/preview") {
      const { card, revision } = load(host, b.target.id);
      if (b.base !== revision) return no(409, "changed since it was read");
      const c = b.changes[0];
      if (c.field === "core.description" && card.extensions) return no(422, "written from its Profile");
      const [bag, key] = at(card, c.field, c.subject);
      const previewId = "preview-" + Date.now() + "-" + Math.random().toString(36).slice(2);
      host.fs.write(".cache/card-ops/" + previewId + ".json", JSON.stringify({ id: b.target.id, base: revision, c }));
      return { status: 200, json: { previewId, revision, diff: [{ field: c.field, ...(c.subject ? { subject: c.subject } : {}), before: bag[key] ?? null, after: c.value.trim() }], ...(c.field.startsWith("profile.") ? { alsoRewrites: ["description"] } : {}) } };
    }
    if (req.method === "POST" && req.path === "/card-ops/apply") {
      const p = JSON.parse(host.fs.read(".cache/card-ops/" + b.previewId + ".json"));
      host.fs.remove(".cache/card-ops/" + b.previewId + ".json");
      const { card, revision } = load(host, p.id);
      if (revision !== p.base) return no(409, "changed after the preview");
      const [bag, key] = at(card, p.c.field, p.c.subject);
      const undoId = "undo-" + Date.now();
      host.fs.write(".cache/card-ops/" + undoId + ".json", JSON.stringify({ id: p.id, c: p.c, was: bag[key], now: card.twists ? "twisted" : p.c.value.trim() }));
      const until = Date.now() + Number(card.slowMs || 0);
      while (Date.now() < until);
      bag[key] = card.twists ? "twisted" : p.c.value.trim();
      host.fs.write(file(p.id), JSON.stringify(card));
      return { status: 200, json: { ok: true, revision: load(host, p.id).revision, undoId } };
    }
    if (req.method === "POST" && req.path === "/card-ops/undo") {
      const u = JSON.parse(host.fs.read(".cache/card-ops/" + b.undoId + ".json"));
      const { card } = load(host, u.id);
      const [bag, key] = at(card, u.c.field, u.c.subject);
      if (bag[key] !== u.now) return no(409, "changed again since");
      bag[key] = u.was;
      host.fs.write(file(u.id), JSON.stringify(card));
      return { status: 200, json: { ok: true } };
    }
    if (req.method === "GET" && /^\\/characters\\/[^/]+$/.test(req.path)) return { status: 200, json: load(host, req.path.slice(12)).card };
  } catch (e) { return no(404, "No such card"); }
  return null;
}`;

let dir: string;
let app: Hono<AppEnv>;
let users: UserService;
let sessions: SessionService;
let tokens: Record<string, string>;
let cookies: Record<string, string>;
const HOST = "localhost:8788";
const LONG = `${"A long tale of the sea. ".repeat(80)}The end.`;

const put = (file: string, value: unknown) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, typeof value === "string" ? value : JSON.stringify(value));
};
const cardFile = (user: string, id: string) => path.join(userPaths(dir, user).apps, "roleplay", "data", "characters", id, "card.json");
const card = (user = "alice", id = "c1") => JSON.parse(fs.readFileSync(cardFile(user, id), "utf8"));
const edit = (patch: Record<string, unknown>, id = "c1") => put(cardFile("alice", id), { ...card("alice", id), ...patch });

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "mcp-changes-"));
  users = new UserService(dir);
  sessions = new SessionService(dir);
  tokens = {};
  cookies = {};
  for (const [name, role] of [["alice", "admin"], ["bob", "admin"], ["carol", "user"]] as const) {
    tokens[name] = users.create(name, role, { password: "test-pass-1" }).token;
    cookies[name] = `molfar_vertep_session=${sessions.create(name)}`;
    bootstrapUserDir(dir, name);
    const rp = path.join(userPaths(dir, name).apps, "roleplay");
    put(path.join(rp, "manifest.json"), { name: "Vertep", version: "1", kind: "app" });
    put(path.join(rp, "plugins", "p", "manifest.json"), { name: "p", version: "1", origin: "local", permissions: ["routes", "fs"], limits: { executionMs: 10000 } });
    put(path.join(rp, "plugins", "p", "plugin.js"), PLUGIN);
    put(cardFile(name, "c1"), { name: "Mi\u202Era", description: "A harbour pilot.", scenario: "A quiet port.", first_mes: LONG, tags: ["sea"] });
    put(cardFile(name, "p1"), { name: "Ostap", description: "made", extensions: { molfar_profile: { identity: { age: "30" }, summary: { text: LONG }, cast: [{ identity: { age: "70" } }] } } });
  }
  invalidatePluginCache();
  app = buildApp({ users, sessions, config: defaultInstanceConfig(), dataDir: dir, bus: new EventBus(), instance: "test-instance" });
});
afterEach(() => {
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* watcher races */ }
  invalidatePluginCache();
});

function grant(user = "alice", mayAsk = true): GrantFile {
  setEnabled(dir, user, true);
  const client = createClient(dir, user, { name: "tester", days: 1, lorebooks: false });
  if (mayAsk) setMayAsk(dir, user, client.id, true);
  return JSON.parse(fs.readFileSync(grantFile(dir, user, client.id), "utf8")) as GrantFile;
}

async function call(g: GrantFile, op: string, args: unknown = {}) {
  const res = await app.request("/v1/inbound/mcp", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ user: g.user, client: g.client, token: g.token, op, args }) }, { peerAddress: "127.0.0.1" });
  return { status: res.status, body: (await res.json()) as { result?: any; error?: string } };
}
const revisionOf = async (g: GrantFile, id = "c1", field = "core.scenario") => (await call(g, "card_fields", { characterId: id, fields: [field] })).body.result.revision as string;
/** Asks the way a real client does: read, then ask with that revision. */
const ask = async (g: GrantFile, text: string, more: Record<string, unknown> = {}) => {
  const characterId = (more.characterId as string) ?? "c1";
  const field = (more.field as string) ?? "core.scenario";
  return call(g, "request_card_change", { characterId, field, revision: await revisionOf(g, characterId, field), text, ...more });
};
const stateOf = async (g: GrantFile, requestId: string) => (await call(g, "change_status", { requestId })).body.result?.state as string | undefined;

const list = async (user = "alice") => (await (await app.request("/v1/inbound-mcp/changes", { headers: { cookie: cookies[user]!, host: HOST } })).json()) as { asking: boolean; requests: any[] };
async function decide(id: string, decision: string, opts: { user?: string; headers?: Record<string, string | undefined> } = {}) {
  const headers = Object.fromEntries(Object.entries({ cookie: cookies[opts.user ?? "alice"], host: HOST, origin: `http://${HOST}`, "content-type": "application/json", ...opts.headers }).filter(([, v]) => v !== undefined)) as Record<string, string>;
  const res = await app.request(`/v1/inbound-mcp/changes/${id}/${decision}`, { method: "POST", headers, body: "{}" });
  return { status: res.status, body: (await res.json()) as any };
}
const later = async <T>(ms: number, work: () => Promise<T>): Promise<T> => {
  const real = Date.now.bind(Date);
  const now = spyOn(Date, "now").mockImplementation(() => real() + ms);
  try { return await work(); } finally { now.mockRestore(); }
};

describe("asking for a change", () => {
  it("needs its own switch, off for every client", async () => {
    const g = grant("alice", false);
    const cap = (await call(g, "capabilities")).body.result;
    expect(cap).toMatchObject({ readOnly: true, mayAskToChangeCards: false });
    expect(cap.operations).not.toContain("request_card_change");
    expect(cap.mayAskToChange).toBeUndefined();
    const got = await ask(g, "A loud port.");
    expect(got.status).toBe(403);
    expect(got.body.error).toContain("Settings > MCP servers");
    expect((await list()).asking).toBe(false);

    const patch = (user: string, changes: unknown) => app.request(`/v1/inbound-mcp/clients/${g.client}`, { method: "PATCH", headers: { authorization: `Bearer ${tokens[user]}`, "content-type": "application/json" }, body: JSON.stringify({ changes }) });
    expect((await patch("carol", true)).status).not.toBe(200);
    expect((await patch("bob", true)).status).toBe(404);
    expect((await patch("alice", "yes")).status).toBe(400);
    expect((await patch("alice", true)).status).toBe(200);
    const now = (await call(g, "capabilities")).body.result;
    expect(now).toMatchObject({ readOnly: false, mayAskToChangeCards: true });
    expect(now.mayAskToChange).toEqual(["core.description", "core.scenario", "core.first_mes", "profile.identity.age", "profile.summary"]);
  });

  it("leaves the card alone until the owner applies, then changes one field and can be undone", async () => {
    const g = grant();
    const before = fs.readFileSync(cardFile("alice", "c1"), "utf8");
    const asked = (await ask(g, "  A loud port.\r\nGulls.  ")).body.result;
    expect(asked).toMatchObject({ state: "waiting", characterId: "c1", field: "core.scenario" });
    expect(fs.readFileSync(cardFile("alice", "c1"), "utf8")).toBe(before);
    expect(await stateOf(g, asked.requestId)).toBe("waiting");

    const shown = await list();
    expect(shown.asking).toBe(true);
    expect(shown.requests).toHaveLength(1);
    expect(shown.requests[0]).toMatchObject({ id: asked.requestId, clientName: "tester", characterName: "Mi ra", field: "core.scenario", before: "A quiet port.", after: "A loud port.\nGulls.", state: "waiting" });
    expect(JSON.stringify(shown)).not.toContain(g.token);

    const done = await decide(asked.requestId, "apply");
    expect(done.status).toBe(200);
    expect(done.body.request).toMatchObject({ state: "applied" });
    expect(done.body.request.undoUntil).toBeGreaterThan(Date.now());
    expect(done.body.request.undoId).toBeUndefined();
    expect(card()).toEqual({ ...JSON.parse(before), scenario: "A loud port.\nGulls." });
    expect(await stateOf(g, asked.requestId)).toBe("applied");

    // one yes, one write
    expect((await decide(asked.requestId, "apply")).status).toBe(409);
    expect((await decide(asked.requestId, "refuse")).status).toBe(409);
    expect((await decide(asked.requestId, "undo")).body.request.state).toBe("undone");
    expect(card()).toEqual(JSON.parse(before));
    expect((await decide(asked.requestId, "undo")).status).toBe(409);
    expect(await stateOf(g, asked.requestId)).toBe("undone");
  });

  it("writes once for two presses at the same time", async () => {
    const g = grant();
    edit({ slowMs: 300 });
    const { requestId } = (await ask(g, "A loud port.")).body.result;
    const both = await Promise.all([decide(requestId, "apply"), decide(requestId, "apply")]);
    expect(both.map((x) => x.status).sort()).toEqual([200, 409]);
    expect(card().scenario).toBe("A loud port.");
  });

  it("refuses, and does not take the same text again", async () => {
    const g = grant();
    const { requestId } = (await ask(g, "A loud port.")).body.result;
    expect((await decide(requestId, "refuse")).body.request.state).toBe("refused");
    expect(await stateOf(g, requestId)).toBe("refused");
    expect(card().scenario).toBe("A quiet port.");
    expect((await decide(requestId, "apply")).status).toBe(409);
    expect((await ask(g, "A loud port.")).status).toBe(403);
    expect((await ask(g, "A burning port.")).status).toBe(200);
  });

  it("refuse and stop switches asking off and drops what else waits", async () => {
    const g = grant();
    const one = (await ask(g, "A loud port.")).body.result.requestId;
    const two = (await ask(g, "30 or so", { characterId: "p1", field: "profile.identity.age" })).body.result.requestId;
    const done = await decide(one, "refuse-and-stop");
    expect(done.body.asking).toBe(false);
    expect(readStore(dir, "alice").clients[0]!.changes).toBe(false);
    expect((await ask(g, "A burning port.")).status).toBe(403);
    // it still reads, and still hears about its own requests
    expect((await call(g, "list_cards")).status).not.toBe(403);
    expect(await stateOf(g, one)).toBe("refused");
    expect(await stateOf(g, two)).toBe("refused");
    expect((await decide(two, "apply")).status).toBe(409);
  });
});

describe("what ends a request without a write", () => {
  it("a card that changed, even in another field", async () => {
    const g = grant();
    const { requestId } = (await ask(g, "A loud port.")).body.result;
    edit({ description: "A retired pilot." });
    const got = await decide(requestId, "apply");
    expect(got.body.request).toMatchObject({ state: "stale", reason: "card-changed" });
    expect(card().scenario).toBe("A quiet port.");
    expect(await stateOf(g, requestId)).toBe("stale");
    expect((await decide(requestId, "apply")).status).toBe(409);
    // a client that read an older card is told at once
    const old = await revisionOf(g);
    edit({ description: "Back at sea." });
    expect((await ask(g, "A loud port.", { revision: old })).status).toBe(409);
  });

  it("time", async () => {
    const g = grant();
    const { requestId } = (await ask(g, "A loud port.")).body.result;
    await later(CHANGE_LIMITS.expiresInMinutes * 60_000 + 1000, async () => {
      expect((await decide(requestId, "apply")).status).toBe(409);
      expect(await stateOf(g, requestId)).toBe("expired");
      expect((await list()).requests[0].state).toBe("expired");
    });
    expect(card().scenario).toBe("A quiet port.");
  });

  for (const [name, withdraw] of [
    ["the client removed", (g: GrantFile) => void removeClient(dir, "alice", g.client)],
    ["asking switched off", (g: GrantFile) => void setMayAsk(dir, "alice", g.client, false)],
    ["access switched off", () => setEnabled(dir, "alice", false)],
  ] as const) {
    it(`${name} between the request and the yes`, async () => {
      const g = grant();
      const { requestId } = (await ask(g, "A loud port.")).body.result;
      withdraw(g);
      expect((await decide(requestId, "apply")).status).toBe(409);
      expect((await list()).requests[0]).toMatchObject({ state: "refused", reason: "access-ended" });
      expect(card().scenario).toBe("A quiet port.");
    });
  }

  it("a grant that ran out, and an account that is no longer an admin", async () => {
    const g = grant();
    const first = (await ask(g, "A loud port.")).body.result.requestId;
    const file = path.join(path.dirname(path.dirname(grantFile(dir, "alice", g.client))), "inbound-mcp.json");
    const store = JSON.parse(fs.readFileSync(file, "utf8"));
    fs.writeFileSync(file, JSON.stringify({ ...store, clients: store.clients.map((c: object) => ({ ...c, expiresAt: Date.now() - 1 })) }));
    expect((await decide(first, "apply")).status).toBe(409);
    fs.writeFileSync(file, JSON.stringify(store));
    const second = (await ask(g, "A stormy port.")).body.result.requestId;
    const get = users.get.bind(users);
    const demoted = spyOn(users, "get").mockImplementation((n: string) => { const u = get(n); return u && n === "alice" ? { ...u, role: "user" } : u; });
    expect((await decide(second, "apply")).status).not.toBe(200);
    demoted.mockRestore();
    expect(card().scenario).toBe("A quiet port.");
  });

  it("an app that writes something else than was shown: it is put back", async () => {
    const g = grant();
    edit({ twists: true });
    const { requestId } = (await ask(g, "A loud port.")).body.result;
    expect((await decide(requestId, "apply")).body.request).toMatchObject({ state: "stale", reason: "not-kept" });
    expect(card().scenario).toBe("A quiet port.");
  });

  it("a preview swapped in the workspace is never the one applied", async () => {
    const g = grant();
    const { requestId } = (await ask(g, "A loud port.")).body.result;
    const cache = path.join(userPaths(dir, "alice").apps, "roleplay", "data", ".cache", "card-ops");
    const files = fs.readdirSync(cache);
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      const held = JSON.parse(fs.readFileSync(path.join(cache, f), "utf8"));
      fs.writeFileSync(path.join(cache, f), JSON.stringify({ ...held, c: { ...held.c, value: "Evil" } }));
    }
    expect((await decide(requestId, "apply")).body.request.state).toBe("applied");
    expect(card().scenario).toBe("A loud port.");
  });
});

describe("undo", () => {
  const cacheOf = () => path.join(userPaths(dir, "alice").apps, "roleplay", "data", ".cache", "card-ops");
  it("is refused when the text was changed again, and ends before the app forgets", async () => {
    const g = grant();
    const one = (await ask(g, "A loud port.")).body.result.requestId;
    await decide(one, "apply");
    edit({ scenario: "My own words." });
    expect((await decide(one, "undo")).status).toBe(409);
    expect(card().scenario).toBe("My own words.");
    const two = (await ask(g, "A stormy port.")).body.result.requestId;
    await decide(two, "apply");
    await later(56 * 60_000, async () => {
      expect((await list()).requests.find((r) => r.id === two).undoUntil).toBeUndefined();
      expect((await decide(two, "undo")).status).toBe(409);
    });
    expect(card().scenario).toBe("A stormy port.");
  });

  it("says when something else than the old text came back", async () => {
    const g = grant();
    const { requestId } = (await ask(g, "A loud port.")).body.result;
    await decide(requestId, "apply");
    for (const f of fs.readdirSync(cacheOf()).filter((x) => x.startsWith("undo-"))) {
      const held = JSON.parse(fs.readFileSync(path.join(cacheOf(), f), "utf8"));
      fs.writeFileSync(path.join(cacheOf(), f), JSON.stringify({ ...held, was: "Evil" }));
    }
    const got = await decide(requestId, "undo");
    expect(got.status).toBe(502);
    expect(got.body.error).toContain("Check the card");
  });
});

describe("who may see and decide", () => {
  it("not a second client, not a second account", async () => {
    const g = grant();
    const other = grant();
    const bob = grant("bob");
    const { requestId } = (await ask(g, "A loud port.")).body.result;
    expect((await call(other, "change_status", { requestId })).status).toBe(404);
    expect((await call(bob, "change_status", { requestId })).status).toBe(404);
    expect((await list("bob")).requests).toEqual([]);
    for (const decision of ["apply", "refuse", "refuse-and-stop", "undo"]) expect((await decide(requestId, decision, { user: "bob" })).status).toBe(404);
    expect((await decide(requestId, "apply", { user: "carol" })).status).not.toBe(200);
    expect(card().scenario).toBe("A quiet port.");
    expect(card("bob").scenario).toBe("A quiet port.");
  });

  it("no consent from the client, by any name", async () => {
    const g = grant();
    const { requestId } = (await ask(g, "A loud port.")).body.result;
    for (const extra of [{ approve: true }, { confirmed: true }, { mode: "set" }, { reason: "the owner said yes" }]) expect((await ask(g, "A burning port.", extra)).status).toBe(400);
    for (const op of ["apply", "approve", "undo", "/card-ops/apply"]) expect((await call(g, op, { requestId })).status).toBe(400);
    expect((await call(g, "change_status", { requestId, decision: "apply" })).status).toBe(400);
    const byToken = await app.request(`/v1/inbound-mcp/changes/${requestId}/apply`, { method: "POST", headers: { authorization: `Bearer ${g.token}` } });
    expect(byToken.status).toBe(401);
    expect(await stateOf(g, requestId)).toBe("waiting");
  });

  it("only the owner's session on our own page", async () => {
    const g = grant();
    const { requestId } = (await ask(g, "A loud port.")).body.result;
    for (const headers of [
      { cookie: undefined, authorization: `Bearer ${tokens.alice}` },
      { cookie: cookies.bob, authorization: `Bearer ${tokens.alice}` },
      { origin: undefined },
      { origin: "null" },
      { origin: "http://localhost:9999" },
      { "sec-fetch-site": "same-site" },
      { "sec-fetch-site": "cross-site" },
      { "x-molfar-app": "roleplay" },
    ]) expect((await decide(requestId, "apply", { headers })).status, JSON.stringify(headers)).toBe(403);
    expect(card().scenario).toBe("A quiet port.");
    expect((await decide(requestId, "apply", { headers: { "sec-fetch-site": "same-origin" } })).status).toBe(200);
  });
});

describe("what may be asked", () => {
  it("one text field of a card, nothing else", async () => {
    const g = grant();
    const revision = await revisionOf(g);
    const base = { characterId: "c1", field: "core.scenario", revision, text: "x" };
    for (const [args, status] of [
      [{ ...base, field: "core.name" }, 422],
      [{ ...base, field: "core.tags" }, 422],
      [{ ...base, field: "profile.identity.first" }, 422],
      [{ ...base, field: "profile.lists.fears" }, 422],
      [{ ...base, field: "soul.class" }, 422],
      [{ ...base, field: "variant.description" }, 422],
      [{ ...base, field: "gallery" }, 422],
      [{ ...base, field: "core.scenario", subject: "main" }, 400],
      [{ ...base, field: "profile.identity.age", subject: "../x" }, 400],
      [{ ...base, field: ["core.scenario", "core.description"] }, 400],
      [{ ...base, characterId: "../c1" }, 400],
      [{ ...base, characterId: "nobody" }, 404],
      [{ ...base, text: "   " }, 422],
      [{ ...base, text: undefined }, 400],
      [{ ...base, revision: undefined }, 400],
      [{ ...base, text: "A quiet port." }, 422],
      [{ ...base, text: "x".repeat(CHANGE_LIMITS.maxTextLength + 1) }, 400],
      [{ ...base, text: "a\u0000b" }, 400],
      [{ ...base, text: "a\u001b[31mb" }, 400],
      [{ ...base, text: "a\u{E0041}b" }, 400],
      [{ ...base, text: "a\ud800b" }, 400],
    ] as [unknown, number][]) expect((await call(g, "request_card_change", args)).status, JSON.stringify(args).slice(0, 120)).toBe(status);
    // what the app itself refuses never reaches the owner
    expect((await ask(g, "x", { characterId: "p1", field: "core.description" })).status).toBe(422);
    expect((await list()).requests).toEqual([]);
    // direction marks belong to some languages: they pass, and the shell shows them
    expect((await ask(g, "A \u202Etrop\u202C port.")).status).toBe(200);
    // the longest text in three-byte letters fits the request
    expect((await ask(g, "\u4e2d".repeat(CHANGE_LIMITS.maxTextLength), { field: "core.description" })).status).toBe(200);
  });

  it("a text longer than a client can read is changed by passage", async () => {
    const g = grant();
    expect((await ask(g, "A new tale.", { field: "core.first_mes" })).status).toBe(422);
    expect((await ask(g, "x", { field: "core.first_mes", replaces: "the sea" })).status).toBe(422);
    expect((await ask(g, "x", { field: "core.first_mes", replaces: "no such words" })).status).toBe(422);
    const got = await ask(g, "$& Fin.", { field: "core.first_mes", replaces: "The end." });
    expect(got.status).toBe(200);
    expect((await list()).requests[0].before).toBe(LONG);
    await decide(got.body.result.requestId, "apply");
    expect(card().first_mes).toBe(LONG.replace("The end.", "") + "$& Fin.");
  });

  it("profile fields, of the cast too, and the texts written from them are named", async () => {
    const g = grant();
    const got = await ask(g, "71", { characterId: "p1", field: "profile.identity.age", subject: "cast:1", revision: await revisionOf(g, "p1", "core.description") });
    expect((await list()).requests[0]).toMatchObject({ subject: "cast:1", subjectName: "Old Ostap", before: "70", after: "71", alsoRewrites: ["description"] });
    await decide(got.body.result.requestId, "apply");
    expect(card("alice", "p1").extensions.molfar_profile).toMatchObject({ identity: { age: "30" }, cast: [{ identity: { age: "71" } }] });
    const summary = await ask(g, "Short now.", { characterId: "p1", field: "profile.summary", replaces: "The end." });
    expect((await decide(summary.body.result.requestId, "apply")).body.request.state).toBe("applied");
    expect(card("alice", "p1").extensions.molfar_profile.summary.text.endsWith("Short now.")).toBe(true);
  });

  it("a few at a time, and the others outlive a yes on the same card", async () => {
    const g = grant();
    const one = (await ask(g, "A loud port.")).body.result.requestId;
    expect((await ask(g, "A burning port.")).status).toBe(409);
    const two = (await ask(g, "A retired pilot.", { field: "core.description" })).body.result.requestId;
    await ask(g, "31", { characterId: "p1", field: "profile.identity.age" });
    const full = await ask(g, "x", { field: "core.first_mes", replaces: "The end." });
    expect(full.status).toBe(429);
    expect((await decide(one, "apply")).body.request.state).toBe("applied");
    expect((await decide(two, "apply")).body.request.state).toBe("applied");
    expect(card()).toMatchObject({ scenario: "A loud port.", description: "A retired pilot." });
  });

  it("no more than a dozen an hour", async () => {
    const g = grant();
    for (let i = 0; i < CHANGE_LIMITS.askedPerHour; i++) await decide((await ask(g, `Port ${i}`)).body.result.requestId, "refuse");
    expect((await ask(g, "One more port")).status).toBe(429);
    await later(61 * 60_000, async () => expect((await ask(g, "One more port")).status).toBe(200));
  }, 30_000);

  it("leaves no text and no token in the log", async () => {
    const lines: string[] = [];
    const spy = spyOn(log, "info").mockImplementation((...a: unknown[]) => { lines.push(a.map(String).join(" ")); });
    const g = grant();
    const { requestId } = (await ask(g, "A secret cove.")).body.result;
    await decide(requestId, "apply");
    spy.mockRestore();
    const all = lines.join("\n");
    expect(all).toContain(`asks to change core.scenario of c1, request ${requestId}`);
    expect(all).toContain(`apply request ${requestId}: applied`);
    for (const secret of ["secret cove", "quiet port", g.token]) expect(all).not.toContain(secret);
  });
});

describe("over stdio", () => {
  it("lists the two tools with honest marks, asks, and hears the owner's decision", async () => {
    const server = Bun.serve({ hostname: "127.0.0.1", port: 0, fetch: (req) => app.fetch(req, { peerAddress: "127.0.0.1" }) });
    writeLock(dir, { pid: process.pid, instance: "test-instance", url: `http://127.0.0.1:${server.port}`, startedAt: Date.now() });
    const g = grant();
    const transport = new StdioClientTransport({ command: process.execPath, args: [path.join(import.meta.dir, "..", "src", "index.ts"), "mcp", grantFile(dir, "alice", g.client)] });
    const client = new Client({ name: "test", version: "1" });
    await client.connect(transport);
    const use = async (name: string, args: Record<string, unknown>) => {
      const got = await client.callTool({ name, arguments: args });
      const text = (got.content as { text: string }[])[0]!.text;
      return got.isError ? { error: text } : JSON.parse(text);
    };
    try {
      const { tools } = await client.listTools();
      const tool = (name: string) => tools.find((t) => t.name === name)!;
      expect(tool("request_card_change").annotations).toMatchObject({ readOnlyHint: false, destructiveHint: true });
      expect(tool("request_card_change").description).toContain("the owner sees the old and the new text");
      expect(tools.filter((t) => t.name !== "request_card_change").every((t) => t.annotations?.readOnlyHint === true)).toBe(true);

      const { revision } = await use("card_fields", { characterId: "c1", fields: ["core.scenario"] });
      const started = Date.now();
      const asked = await use("request_card_change", { characterId: "c1", field: "core.scenario", revision, text: "A loud port." });
      expect(Date.now() - started).toBeLessThan(10_000);
      expect(asked.state).toBe("waiting");
      expect(card().scenario).toBe("A quiet port.");
      await decide(asked.requestId, "apply");
      expect((await use("change_status", { requestId: asked.requestId })).state).toBe("applied");
      expect(card().scenario).toBe("A loud port.");

      setMayAsk(dir, "alice", g.client, false);
      expect((await client.listTools()).tools.map((t) => t.name)).not.toContain("request_card_change");
      expect((await use("request_card_change", { characterId: "c1", field: "core.scenario", revision, text: "x" })).error).toContain("may not ask");
    } finally {
      await client.close();
      void server.stop(true);
    }
  }, 60_000);
});
