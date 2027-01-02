/**
 * The whole surface an external MCP client can reach (#626): five read operations, each one a fixed GET
 * route of the Roleplay app (the read contract of #623) with checked arguments and a trimmed answer, and
 * two about a change the owner decides (./changes.ts). Nothing here takes a route, a path or a file name
 * from the caller, and nothing writes.
 */
import type { InboundClient } from "./grants.js";

export const INBOUND_APP = "roleplay";

export const INBOUND_OPERATIONS = ["capabilities", "list_cards", "card_outline", "card_fields", "lore_entries", "request_card_change", "change_status"] as const;
export type InboundOperation = (typeof INBOUND_OPERATIONS)[number];

export const operationsOf = (client: Pick<InboundClient, "lorebooks" | "changes">): InboundOperation[] =>
  INBOUND_OPERATIONS.filter((op) => (op === "lore_entries" ? client.lorebooks : op === "request_card_change" || op === "change_status" ? client.changes === true : true));

/** A GET of the Roleplay app, run as the grant's account. */
export type InboundRead = (route: string, query: Record<string, string>) => Promise<{ status: number; payload: unknown } | null>;

/** What a client may do about a change: ask for one, and hear what became of it. Neither can decide. */
export interface InboundChanges {
  limits: Bag;
  writable: (catalogue: Bag) => string[];
  ask: (args: unknown) => Promise<Bag>;
  status: (args: unknown) => Bag;
}

export type InboundStatus = 400 | 403 | 404 | 409 | 413 | 422 | 429 | 502;
export type InboundResult = { ok: true; result: unknown } | { ok: false; status: InboundStatus; error: string };

export class Refused extends Error {
  constructor(message: string, readonly status: InboundStatus = 400) {
    super(message);
  }
}

const MAX_RESULT = 32_000;
const ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,99}$/;
const FIELD = /^[a-z_]+(\.[A-Za-z0-9_]+){1,2}$/;
export type Bag = Record<string, unknown>;
export const isBag = (v: unknown): v is Bag => !!v && typeof v === "object" && !Array.isArray(v);

export function args(value: unknown, allowed: string[]): Bag {
  const bag = value === undefined ? {} : value;
  if (!isBag(bag)) throw new Refused("arguments must be an object");
  const extra = Object.keys(bag).find((k) => !allowed.includes(k));
  if (extra !== undefined) throw new Refused(`unknown argument "${extra.slice(0, 40)}"`);
  return bag;
}
export const id = (value: unknown, what: string): string => {
  if (typeof value !== "string" || !ID.test(value)) throw new Refused(`${what} is missing or not an id`);
  return value;
};
export const text = (value: unknown, what: string, max: number): string | undefined => {
  if (value === undefined) return undefined;
  if (typeof value !== "string" || value.length > max) throw new Refused(`${what} is a text of up to ${max} characters`);
  return value;
};
const whole = (value: unknown, what: string, min: number, max: number, fallback: number): number => {
  if (value === undefined) return fallback;
  if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > max) throw new Refused(`${what} is a number from ${min} to ${max}`);
  return value;
};

export const get = async (read: InboundRead, route: string, query: Record<string, string>): Promise<Bag> => answerOf(await read(route, query));

/** The app's answer, or its refusal in a shape that may leave. */
export function answerOf(got: { status: number; payload: unknown } | null): Bag {
  if (!got) throw new Refused("The Roleplay app does not offer this. Install it, or update it.", 404);
  if (got.status >= 400) {
    const message = isBag(got.payload) && typeof got.payload.error === "string" ? got.payload.error.slice(0, 300) : "the Roleplay app refused it";
    const status = got.status === 404 ? 404 : got.status === 409 ? 409 : got.status === 413 ? 413 : got.status === 422 ? 422 : got.status < 500 ? 400 : 502;
    throw new Refused(message, status);
  }
  if (!isBag(got.payload)) throw new Refused("The Roleplay app gave no data.", 502);
  return got.payload;
}

async function listCards(read: InboundRead, raw: unknown): Promise<Bag> {
  const a = args(raw, ["query", "limit", "offset"]);
  const query = (text(a.query, "query", 100) ?? "").trim().toLowerCase();
  const limit = whole(a.limit, "limit", 1, 100, 50);
  const offset = whole(a.offset, "offset", 0, 100_000, 0);
  const got = await get(read, "/characters/summaries", {});
  const all = (Array.isArray(got.characters) ? got.characters : [])
    .filter(isBag)
    .map((c) => {
      const type = isBag(c.extensions) && typeof c.extensions.molfar_card_type === "string" ? c.extensions.molfar_card_type : "";
      return {
        id: String(c.id ?? ""),
        name: String(c.name ?? "").slice(0, 96),
        tags: (Array.isArray(c.tags) ? c.tags : []).slice(0, 10).map((t) => String(t).slice(0, 40)),
        ...(type ? { type } : {}),
      };
    })
    .filter((c) => !query || c.name.toLowerCase().includes(query) || c.tags.some((t) => t.toLowerCase().includes(query)))
    .sort((x, y) => x.name.localeCompare(y.name));
  const pending = typeof got.pending === "number" && got.pending > 0 ? got.pending : 0;
  return { total: all.length, offset, cards: all.slice(offset, offset + limit), ...(pending ? { stillIndexing: pending } : {}) };
}

async function cardOutline(read: InboundRead, raw: unknown, client: InboundClient): Promise<Bag> {
  const a = args(raw, ["characterId"]);
  const got = await get(read, "/card-ops/outline", { characterId: id(a.characterId, "characterId") });
  // habits come from the card's memory and pictures are no use outside the app: neither leaves
  const { habits: _habits, pictures: _pictures, books, ...outline } = got;
  return client.lorebooks ? { ...outline, books } : outline;
}

async function cardFields(read: InboundRead, raw: unknown): Promise<Bag> {
  const a = args(raw, ["characterId", "fields", "subject", "from", "to"]);
  const characterId = id(a.characterId, "characterId");
  const fields = a.fields;
  if (!Array.isArray(fields) || !fields.length || fields.length > 8 || !fields.every((f) => typeof f === "string" && f.length <= 80 && (FIELD.test(f) || f === "name" || f === "tags"))) {
    throw new Refused("fields is a list of 1 to 8 field ids, as capabilities and card_outline name them");
  }
  const query: Record<string, string> = { characterId, fields: fields.join(",") };
  for (const key of ["subject", "from", "to"] as const) {
    const value = text(a[key], key, 100);
    if (value !== undefined) query[key] = value;
  }
  return get(read, "/card-ops/fields", query);
}

async function loreEntries(read: InboundRead, raw: unknown): Promise<Bag> {
  const a = args(raw, ["bookId", "query", "uids", "limit"]);
  const query: Record<string, string> = { bookId: id(a.bookId, "bookId") };
  if (a.uids !== undefined) {
    if (!Array.isArray(a.uids) || !a.uids.length || a.uids.length > 8 || !a.uids.every((u) => Number.isInteger(u))) throw new Refused("uids is a list of 1 to 8 entry numbers");
    query.uids = a.uids.join(",");
  } else {
    const q = text(a.query, "query", 200);
    if (q) query.q = q;
    query.limit = String(whole(a.limit, "limit", 1, 20, 8));
  }
  const got = await get(read, "/card-ops/lore", query);
  // a chat's world book holds what happened in that chat, and chats are not shared
  if (got.chatWorldBook) throw new Refused("This book belongs to a chat, and chats are not shared.", 403);
  // names of chats and personas that use the book stay inside
  const { alsoUsedBy: _also, ...book } = got;
  return book;
}

export async function runInbound(op: unknown, raw: unknown, client: InboundClient, read: InboundRead, changes: InboundChanges): Promise<InboundResult> {
  try {
    if (!INBOUND_OPERATIONS.includes(op as InboundOperation)) throw new Refused("unknown operation");
    const operation = op as InboundOperation;
    // a client that may no longer ask can still hear what became of its own requests
    if (!operationsOf(client).includes(operation) && operation !== "change_status") {
      throw new Refused(operation === "lore_entries" ? "This client was not given access to lorebooks." : "This client may not ask to change cards. The owner can allow it in Molfar Vertep: Settings > MCP servers.", 403);
    }
    let result: Bag;
    if (operation === "capabilities") {
      args(raw, []);
      const got = await read("/card-ops/catalogue", {});
      const fields = got && got.status < 400 && isBag(got.payload) ? got.payload.fields : undefined;
      result = {
        operations: operationsOf(client),
        readOnly: client.changes !== true,
        mayAskToChangeCards: client.changes === true,
        lorebooks: client.lorebooks,
        expiresAt: new Date(client.expiresAt).toISOString(),
        // an older Roleplay has no list; the outline still names the card's own fields
        ...(isBag(fields) ? { fields } : {}),
        ...(client.changes === true && isBag(fields) ? { mayAskToChange: changes.writable(fields), changeLimits: changes.limits } : {}),
      };
    } else if (operation === "list_cards") result = await listCards(read, raw);
    else if (operation === "card_outline") result = await cardOutline(read, raw, client);
    else if (operation === "card_fields") result = await cardFields(read, raw);
    else if (operation === "lore_entries") result = await loreEntries(read, raw);
    else if (operation === "request_card_change") result = await changes.ask(raw);
    else result = changes.status(raw);
    if (JSON.stringify(result).length > MAX_RESULT) throw new Refused("The answer is too large: ask for fewer fields, entries or cards.", 413);
    return { ok: true, result };
  } catch (e) {
    if (e instanceof Refused) return { ok: false, status: e.status, error: e.message };
    throw e;
  }
}
