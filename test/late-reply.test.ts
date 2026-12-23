/**
 * Replies to requests that take minutes (src/server/late-reply.ts) and how
 * the shell reads them (client/src/late-reply.ts).
 */
import { describe, expect, it } from "bun:test";
import { unwrapLateReply } from "../client/src/late-reply.js";
import { LATE_REPLY, lateReply } from "../src/server/late-reply.js";

const fail = (e: unknown) => { throw e; };
const after = (ms: number, res: () => Response) => new Promise<Response>((resolve) => setTimeout(() => resolve(res()), ms));

describe("lateReply", () => {
  it("hands back a quick answer untouched", async () => {
    const quick = Response.json({ error: "no" }, { status: 409 });
    expect(await lateReply(Promise.resolve(quick), fail, 50, 50)).toBe(quick);
  });

  it("lets a quick failure reach the route's own error handling", async () => {
    await expect(lateReply(Promise.reject(new Error("boom")), fail, 50, 50)).rejects.toThrow("boom");
  });

  it("starts the reply while the work runs, and carries the real status in the body", async () => {
    const res = await lateReply(after(200, () => Response.json({ error: "clone failed" }, { status: 502 })), fail, 20, 20);
    expect(res.status).toBe(200);
    expect(res.headers.get(LATE_REPLY)).toBe("1");
    expect(res.headers.get("cache-control")).toContain("no-transform");
    const text = await res.text();
    expect(text).toMatch(/^ {3,}\{/);
    expect(unwrapLateReply(res, JSON.parse(text))).toEqual({ status: 502, json: { error: "clone failed" } });
  });

  it("reports a late failure as an internal error, with the detail only for the log", async () => {
    const seen: unknown[] = [];
    const broken = new Promise<Response>((_, reject) => setTimeout(() => reject(new Error("/home/x secret")), 60));
    const res = await lateReply(broken, (e) => seen.push(e), 20, 20);
    const text = await res.text();
    expect(text).not.toContain("secret");
    expect(unwrapLateReply(res, JSON.parse(text)).status).toBe(500);
    expect((seen[0] as Error).message).toBe("/home/x secret");
  });

  it("outlives a socket that closes silent connections", async () => {
    const server = Bun.serve({ port: 0, hostname: "127.0.0.1", idleTimeout: 8, fetch: () => lateReply(after(10_000, () => Response.json({ ok: true })), fail, 1000, 1000) });
    try {
      const res = await fetch(`http://127.0.0.1:${server.port}/`);
      expect(unwrapLateReply(res, await res.json())).toEqual({ status: 200, json: { ok: true } });
    } finally {
      await server.stop(true);
    }
  }, 20_000);

  it("keeps working when the page goes away", async () => {
    let done = false;
    const res = await lateReply(after(100, () => { done = true; return Response.json({}); }), fail, 10, 10);
    await res.body!.cancel();
    await Bun.sleep(200);
    expect(done).toBe(true);
  });
});

describe("unwrapLateReply", () => {
  it("leaves every other reply alone", () => {
    expect(unwrapLateReply(new Response(null, { status: 404 }), { status: 1, body: 2 })).toEqual({ status: 404, json: { status: 1, body: 2 } });
  });

  it("treats a reply that ended without an answer as a failure", () => {
    expect(unwrapLateReply(new Response("  ", { headers: { [LATE_REPLY]: "1" } }), null)).toEqual({ status: 502, json: null });
  });
});
