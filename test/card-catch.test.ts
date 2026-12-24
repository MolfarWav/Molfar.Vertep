/** The import address for chat sites (src/card-catch.ts): a real local listener, a stand-in for the tunnel program. */
import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { CATCH_REPLY, CardCatcher, quickTunnelUrl, readPrompt, type OpenTunnel } from "../src/card-catch.js";
import { defaultInstanceConfig } from "../src/config.js";
import { bootstrapUserDir, userPaths } from "../src/paths.js";
import { buildApp } from "../src/server/app.js";
import { EventBus } from "../src/server/ws.js";
import { SessionService } from "../src/sessions.js";
import { UserService } from "../src/users.js";

const MESSAGES = [
  { role: "system", content: "<Mira's Persona>A harbour pilot.</Mira's Persona>" },
  { role: "assistant", content: "The tide is late." },
  { role: "user", content: "." },
];

/** A tunnel whose public address is the listener itself. */
function fakeTunnel() {
  const seen = { stopped: 0, die: () => {} };
  const open: OpenTunnel = (port) => {
    const exited = new Promise<void>((r) => { seen.die = r; });
    return { ready: Promise.resolve(`http://127.0.0.1:${port}`), exited, stop: () => { seen.stopped++; } };
  };
  return { seen, open };
}
const tick = () => new Promise((r) => setTimeout(r, 10));
const send = (url: string, key: string, body: unknown = { model: "vertep", messages: MESSAGES }) =>
  fetch(url, { method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "application/json" }, body: JSON.stringify(body) });

let catcher: CardCatcher | null = null;
afterEach(() => catcher?.stopAll());

describe("the import address", () => {
  it("takes a character with the key and answers like a model", async () => {
    const t = fakeTunnel();
    catcher = new CardCatcher(t.open);
    catcher.start("ann");
    await tick();
    const { url, key, status } = catcher.state("ann");
    expect(status).toBe("waiting");
    const res = await send(url!, key!);
    expect(res.status).toBe(200);
    expect(((await res.json()) as { choices: { message: { content: string } }[] }).choices[0]!.message.content).toBe(CATCH_REPLY);
    expect(catcher.state("ann").caught).toMatchObject({ seq: 1, messages: MESSAGES });
    // the next character replaces it under a new number, on the same address
    const streamed = await send(url!, key!, { stream: true, messages: [{ role: "system", content: "Second" }] });
    expect(streamed.headers.get("content-type")).toContain("text/event-stream");
    const text = await streamed.text();
    expect(text).toContain(CATCH_REPLY);
    expect(text.trimEnd().endsWith("data: [DONE]")).toBe(true);
    expect(catcher.state("ann").caught).toMatchObject({ seq: 2, messages: [{ role: "system", content: "Second" }] });
  });

  it("lets a page on another site ask first, send, and read even a refusal", async () => {
    catcher = new CardCatcher(fakeTunnel().open);
    catcher.start("ann");
    await tick();
    const { url, key } = catcher.state("ann");
    const asked = await fetch(url!, {
      method: "OPTIONS",
      headers: { origin: "https://chat.example", "access-control-request-method": "POST", "access-control-request-headers": "authorization,content-type" },
    });
    expect(asked.status).toBe(204);
    expect(asked.headers.get("access-control-allow-headers")).toBe("authorization,content-type");
    expect(asked.headers.get("access-control-allow-methods")).toContain("POST");
    for (const res of [asked, await send(url!, key!), await send(url!, key!, { stream: true, messages: MESSAGES }), await send(url!, "wrong")]) {
      expect(res.headers.get("access-control-allow-origin")).toBe("*");
    }
    expect(catcher.state("ann").caught?.seq).toBe(2);
  });

  it("keeps out a wrong key, another path and a body that is no chat", async () => {
    catcher = new CardCatcher(fakeTunnel().open);
    catcher.start("ann");
    await tick();
    const { url, key } = catcher.state("ann");
    expect((await send(url!, "wrong")).status).toBe(401);
    expect((await fetch(url!)).status).toBe(404);
    expect((await send(new URL("/v1/me", url).href, key!)).status).toBe(404);
    expect((await send(url!, key!, { messages: [] })).status).toBe(400);
    expect((await send(url!, key!, "x")).status).toBe(400);
    expect(catcher.state("ann").caught).toBeUndefined();
  });

  it("belongs to one user, reopens as it was, and closes with its tunnel", async () => {
    const t = fakeTunnel();
    catcher = new CardCatcher(t.open);
    const first = catcher.start("ann").key;
    await tick();
    expect(catcher.start("ann").key).toBe(first!);
    expect(catcher.state("bob")).toEqual({ status: "off" });
    const { url, key } = catcher.state("ann");
    catcher.stop("ann");
    expect(t.seen.stopped).toBe(1);
    expect(catcher.state("ann")).toEqual({ status: "off" });
    await expect(send(url!, key!)).rejects.toThrow();
  });

  it("opens on this computer without a tunnel, and changes to one on request", async () => {
    const t = fakeTunnel();
    let opened = 0;
    catcher = new CardCatcher((port) => { opened++; return t.open(port); });
    const { status, url, key, local } = catcher.start("ann", true);
    expect([status, local, opened]).toEqual(["waiting", true, 0]);
    expect(url).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/v1\/chat\/completions$/);
    expect((await send(url!, key!)).status).toBe(200);
    expect(catcher.start("ann", true).key).toBe(key!);
    const asked = await fetch(url!, { method: "OPTIONS", headers: { "access-control-request-private-network": "true" } });
    expect(asked.headers.get("access-control-allow-private-network")).toBe("true");
    const other = catcher.start("ann");
    expect([other.key === key, other.local, other.caught, opened]).toEqual([false, undefined, undefined, 1]);
    await expect(send(url!, key!)).rejects.toThrow();
  });

  it("closes by itself when the time is up", async () => {
    const t = fakeTunnel();
    catcher = new CardCatcher(t.open, 40);
    catcher.start("ann");
    await new Promise((r) => setTimeout(r, 120));
    expect(catcher.state("ann")).toEqual({ status: "off" });
    expect(t.seen.stopped).toBe(1);
  });

  it("says when the tunnel program is missing, silent or gone, and keeps what arrived", async () => {
    catcher = new CardCatcher(() => null);
    expect(catcher.start("ann")).toEqual({ status: "no-tunnel" });

    catcher = new CardCatcher(() => ({ ready: new Promise(() => {}), exited: new Promise(() => {}), stop: () => {} }), 60_000, 20);
    catcher.start("ann");
    await new Promise((r) => setTimeout(r, 60));
    expect(catcher.state("ann").status).toBe("failed");

    const t = fakeTunnel();
    catcher = new CardCatcher(t.open);
    catcher.start("ann");
    await tick();
    const { url, key } = catcher.state("ann");
    await send(url!, key!);
    t.seen.die();
    await tick();
    expect(catcher.state("ann")).toMatchObject({ status: "failed", caught: { seq: 1 } });
    expect(catcher.start("ann").key).not.toBe(key);
  });
});

describe("reading", () => {
  it("finds the address in the tunnel's log, not its API host", () => {
    expect(quickTunnelUrl('failed: Post "https://api.trycloudflare.com/tunnel"')).toBeNull();
    expect(quickTunnelUrl("INF |  https://calm-sea-two.trycloudflare.com  |")).toBe("https://calm-sea-two.trycloudflare.com");
  });
  it("keeps the text of known roles only", () => {
    expect(readPrompt({ messages: [{ role: "developer", content: [{ type: "text", text: "a" }, { type: "image_url" }] }, { role: "tool", content: "x" }, { role: "user", content: " " }] }))
      .toEqual([{ role: "system", content: "a" }]);
    expect(readPrompt(null)).toBeNull();
  });
});

describe("who may open it", () => {
  let dir: string;
  beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), "card-catch-")); });
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

  it("an admin from the shell; not another account, not an app that is not official, not a stranger", async () => {
    const users = new UserService(dir);
    const ann = users.create("ann", "admin", { password: "test-pass-1" }).token;
    const bob = users.create("bob", "user", { password: "test-pass-2" }).token;
    for (const u of ["ann", "bob"]) bootstrapUserDir(dir, u);
    const rp = path.join(userPaths(dir, "ann").apps, "roleplay");
    fs.mkdirSync(rp, { recursive: true });
    fs.writeFileSync(path.join(rp, "manifest.json"), JSON.stringify({ name: "Vertep", version: "1", kind: "app" }));
    catcher = new CardCatcher(fakeTunnel().open);
    const app = buildApp({ users, sessions: new SessionService(dir), config: defaultInstanceConfig(), dataDir: dir, bus: new EventBus(), cardCatcher: catcher });
    const call = (method: string, headers: Record<string, string>) => app.request("/v1/apps/roleplay/card-catch", { method, headers });
    expect((await call("POST", {})).status).toBe(401);
    expect((await call("POST", { authorization: `Bearer ${bob}` })).status).toBe(403);
    expect((await call("POST", { authorization: `Bearer ${ann}`, "x-molfar-app": "roleplay" })).status).toBe(403);
    expect(catcher.state("ann").status).toBe("off");
    expect((await call("POST", { authorization: `Bearer ${ann}` })).status).toBe(200);
    await tick();
    expect(await (await call("GET", { authorization: `Bearer ${ann}` })).json()).toMatchObject({ status: "waiting" });
    expect(await (await call("DELETE", { authorization: `Bearer ${ann}` })).json()).toEqual({ status: "off" });
    expect(catcher.state("ann").status).toBe("off");
  });
});
