/**
 * A one-purpose inbox for a character sent by a chat site that lets its users set "a proxy" (JanitorAI).
 *
 * The prompt goes to the address and key the user typed into the site's settings. The site has two ways to
 * send it: from its server, or from the chat page in the user's browser (then every answer needs CORS headers,
 * and the browser asks with OPTIONS first). Here that address is a tiny listener of its own on this computer,
 * open while the import window is. A browser on the same computer reaches it directly; for one elsewhere it is
 * published through a Cloudflare quick tunnel. The engine itself is never behind that tunnel: the listener knows one path, one
 * random key, and answers with a fixed sentence instead of a model. What arrives stays in memory, for the
 * user who opened the window, until the window closes or the time is up.
 *
 * Nothing here reads the site or signs in to it. A character whose author blocks proxies is refused by the
 * site and never arrives.
 */
import { randomBytes, timingSafeEqual } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { log } from "./logger.js";

export const CATCH_MINUTES = 30;
const BODY_CAP = 4 * 1024 * 1024;
const MAX_MESSAGES = 400;
const TUNNEL_WAIT_MS = 45_000;
/** Shown as the bot's reply on the site. */
export const CATCH_REPLY = "Molfar Vertep has received this character. Go back to Molfar Vertep to finish the import.";

export interface CaughtMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface CatchState {
  /** off: no window; no-tunnel: the tunnel program is not on this computer. */
  status: "off" | "starting" | "waiting" | "no-tunnel" | "failed";
  /** The address works on this computer only, with no tunnel. */
  local?: true;
  url?: string;
  key?: string;
  expiresAt?: number;
  error?: string;
  /** The last character that arrived; `seq` grows with each one. */
  caught?: { seq: number; at: number; messages: CaughtMessage[] };
}

export interface TunnelHandle {
  /** The public https origin, once requests can reach it. */
  ready: Promise<string>;
  /** Settles when the tunnel program is gone. */
  exited: Promise<unknown>;
  stop(): void;
}

export type OpenTunnel = (port: number) => TunnelHandle | null;

interface Session {
  state: CatchState;
  server: { port?: number; stop(force?: boolean): unknown };
  tunnel: TunnelHandle | null;
  timer: ReturnType<typeof setTimeout>;
}

/** The program on PATH, or where its installers put it: a running engine does not see a PATH changed after it started. */
export function findCloudflared(): string | null {
  const found = Bun.which("cloudflared");
  if (found) return found;
  const env = process.env;
  const places =
    process.platform === "win32"
      ? [
          env.LOCALAPPDATA && path.join(env.LOCALAPPDATA, "Microsoft", "WinGet", "Links", "cloudflared.exe"),
          env["ProgramFiles(x86)"] && path.join(env["ProgramFiles(x86)"], "cloudflared", "cloudflared.exe"),
          env.ProgramFiles && path.join(env.ProgramFiles, "cloudflared", "cloudflared.exe"),
        ]
      : ["/opt/homebrew/bin/cloudflared", "/usr/local/bin/cloudflared", "/usr/bin/cloudflared"];
  return places.find((p): p is string => !!p && fs.existsSync(p)) ?? null;
}

/** The address in cloudflared's log. Its own API host appears there too, in error lines. */
export const quickTunnelUrl = (text: string): string | null =>
  /https:\/\/(?!api\.)[a-z0-9-]+\.trycloudflare\.com/i.exec(text)?.[0] ?? null;

export const openQuickTunnel: OpenTunnel = (port) => {
  const bin = findCloudflared();
  if (!bin) return null;
  const child = Bun.spawn([bin, "tunnel", "--no-autoupdate", "--url", `http://127.0.0.1:${port}`], {
    stdin: "ignore",
    stdout: "ignore",
    stderr: "pipe",
    windowsHide: true,
  });
  const ready = (async () => {
    let text = "";
    let url: string | null = null;
    let told = false;
    const decoder = new TextDecoder();
    return await new Promise<string>((resolve, reject) => {
      void (async () => {
        // read to the end even after the address is known: a full pipe would stall the program
        for await (const chunk of child.stderr) {
          if (told) continue;
          text = (text + decoder.decode(chunk, { stream: true })).slice(-20_000);
          url ??= quickTunnelUrl(text);
          if (url && /Registered tunnel connection/i.test(text)) {
            told = true;
            resolve(url);
          }
        }
        reject(new Error("The tunnel program stopped before it gave an address."));
      })().catch(reject);
    });
  })();
  return { ready, exited: child.exited, stop: () => child.kill() };
};

const sameKey = (given: string, kept: string): boolean => {
  const a = Buffer.from(given);
  const b = Buffer.from(kept);
  return a.length === b.length && timingSafeEqual(a, b);
};

/** The text of a chat completion request's messages; null when it is not one. */
export function readPrompt(body: unknown): CaughtMessage[] | null {
  const list = (body as { messages?: unknown } | null)?.messages;
  if (!Array.isArray(list) || !list.length || list.length > MAX_MESSAGES) return null;
  const out: CaughtMessage[] = [];
  for (const m of list as { role?: unknown; content?: unknown }[]) {
    const role = m?.role === "developer" ? "system" : m?.role;
    if (role !== "system" && role !== "user" && role !== "assistant") continue;
    const content =
      typeof m.content === "string"
        ? m.content
        : Array.isArray(m.content)
          ? (m.content as { text?: unknown }[]).map((p) => (typeof p?.text === "string" ? p.text : "")).join("")
          : "";
    if (content.trim()) out.push({ role, content });
  }
  return out.length ? out : null;
}

const json = (value: unknown, status = 200): Response =>
  new Response(JSON.stringify(value), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const refuse = (status: number, message: string): Response => json({ error: { message, type: "molfar_vertep" } }, status);

function reply(stream: boolean): Response {
  const base = { id: "vertep-import", created: Math.floor(Date.now() / 1000), model: "vertep" };
  if (!stream) {
    return json({
      ...base,
      object: "chat.completion",
      choices: [{ index: 0, message: { role: "assistant", content: CATCH_REPLY }, finish_reason: "stop" }],
      usage: { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 },
    });
  }
  const chunk = (delta: object, finish: string | null) =>
    `data: ${JSON.stringify({ ...base, object: "chat.completion.chunk", choices: [{ index: 0, delta, finish_reason: finish }] })}\n\n`;
  return new Response(`${chunk({ role: "assistant", content: CATCH_REPLY }, null)}${chunk({}, "stop")}data: [DONE]\n\n`, {
    headers: { "content-type": "text/event-stream", "cache-control": "no-store" },
  });
}

/**
 * What the published address answers: one path, one key, no way further in. Any page may read the answer
 * (the site has several domains); the key is what keeps others out, and no cookie is involved.
 */
export async function answerCatch(req: Request, key: string, onPrompt: (messages: CaughtMessage[]) => void): Promise<Response> {
  const res = await answer(req, key, onPrompt);
  res.headers.set("access-control-allow-origin", "*");
  return res;
}

async function answer(req: Request, key: string, onPrompt: (messages: CaughtMessage[]) => void): Promise<Response> {
  if (new URL(req.url).pathname !== "/v1/chat/completions") return refuse(404, "Nothing here.");
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "access-control-allow-methods": "POST, OPTIONS",
        // named one by one: "*" does not cover authorization
        "access-control-allow-headers": req.headers.get("access-control-request-headers") ?? "authorization, content-type",
        "access-control-max-age": "600",
        // some browsers ask apart before a public page may reach this computer
        ...(req.headers.get("access-control-request-private-network") ? { "access-control-allow-private-network": "true" } : {}),
      },
    });
  }
  if (req.method !== "POST") return refuse(404, "Nothing here.");
  const auth = req.headers.get("authorization") ?? "";
  if (!sameKey(auth.replace(/^Bearer\s+/i, "").trim(), key)) {
    return refuse(401, "This key is not the current one. Copy the key from the import window in Molfar Vertep.");
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return refuse(400, "This is not a chat request.");
  }
  const messages = readPrompt(body);
  if (!messages) return refuse(400, "This chat request has no messages.");
  onPrompt(messages);
  return reply((body as { stream?: unknown }).stream === true);
}

export class CardCatcher {
  private sessions = new Map<string, Session>();

  constructor(
    private openTunnel: OpenTunnel = openQuickTunnel,
    private lifeMs = CATCH_MINUTES * 60_000,
    private tunnelWaitMs = TUNNEL_WAIT_MS,
  ) {}

  state(user: string): CatchState {
    return this.sessions.get(user)?.state ?? { status: "off" };
  }

  /** Opens the window, or returns the one already open (a second click, a reloaded page). `local`: no tunnel. */
  start(user: string, local = false): CatchState {
    const now = this.sessions.get(user);
    if (now && !!now.state.local === local && (now.state.status === "starting" || now.state.status === "waiting")) return now.state;
    this.stop(user);
    const key = `mv-${randomBytes(24).toString("base64url")}`;
    const state: CatchState = { status: "starting", key, expiresAt: Date.now() + this.lifeMs };
    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      maxRequestBodySize: BODY_CAP,
      fetch: async (req) => {
        const res = await answerCatch(req, key, (messages) => {
          state.caught = { seq: (state.caught?.seq ?? 0) + 1, at: Date.now(), messages };
          log.info(`[card-catch] ${user}: a character arrived (${messages.length} messages)`);
        });
        // who asked and how it ended, never what was sent: the only trace when a site cannot get through
        const from = req.headers.get("origin") ?? "no origin";
        log.info(`[card-catch] ${user}: ${req.method} ${new URL(req.url).pathname.slice(0, 80)} from ${from.slice(0, 80)}, ${res.status}`);
        return res;
      },
      error: () => refuse(500, "Molfar Vertep could not read this request."),
    });
    const timer = setTimeout(() => this.stop(user), this.lifeMs);
    timer.unref?.();
    if (local) {
      Object.assign(state, { status: "waiting", local: true, url: `http://127.0.0.1:${server.port}/v1/chat/completions` });
      this.sessions.set(user, { state, server, tunnel: null, timer });
      log.info(`[card-catch] ${user}: the import address is open on this computer`);
      return state;
    }
    let tunnel: TunnelHandle | null;
    try {
      tunnel = this.openTunnel(server.port ?? 0);
    } catch (e) {
      clearTimeout(timer);
      void server.stop(true);
      return { status: "failed", error: `The tunnel program did not start: ${(e as Error).message}` };
    }
    if (!tunnel) {
      clearTimeout(timer);
      void server.stop(true);
      return { status: "no-tunnel" };
    }
    const session: Session = { state, server, tunnel, timer };
    this.sessions.set(user, session);
    void this.follow(user, session, tunnel);
    return state;
  }

  private async follow(user: string, session: Session, tunnel: TunnelHandle): Promise<void> {
    const fail = (error: string) => {
      if (this.sessions.get(user) !== session) return;
      this.stop(user);
      // kept so the window can say why; what already arrived stays readable
      this.sessions.set(user, { ...session, tunnel: null, state: { status: "failed", error, ...(session.state.caught ? { caught: session.state.caught } : {}) } });
    };
    let wait: ReturnType<typeof setTimeout> | undefined;
    try {
      const origin = await Promise.race([
        tunnel.ready,
        new Promise<never>((_, reject) => {
          wait = setTimeout(() => reject(new Error("The tunnel gave no address in time. Check the internet connection and try again.")), this.tunnelWaitMs);
        }),
      ]);
      session.state.url = `${origin}/v1/chat/completions`;
      session.state.status = "waiting";
      log.info(`[card-catch] ${user}: the import address is open`);
    } catch (e) {
      fail((e as Error).message);
      return;
    } finally {
      clearTimeout(wait);
    }
    await tunnel.exited;
    fail("The tunnel closed. Get a new address to go on.");
  }

  stop(user: string): void {
    const s = this.sessions.get(user);
    if (!s) return;
    this.sessions.delete(user);
    clearTimeout(s.timer);
    s.tunnel?.stop();
    void s.server.stop(true);
  }

  stopAll(): void {
    for (const user of [...this.sessions.keys()]) this.stop(user);
  }
}
