/**
 * Who may read this account from outside, over the local MCP bridge (#626).
 *
 * One record per external client, beside the credentials: outside the workspace (no agent, app or shell
 * can write itself access), outside sync and backups (those carry an explicit list of credential files).
 * The record keeps only a hash of the token. The token itself sits in the client's grant file, which the
 * bridge reads: an MCP client config holds that file's path, never a secret.
 */
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { userPaths } from "../../paths.js";

export interface InboundClient {
  id: string;
  name: string;
  tokenHash: string;
  createdAt: number;
  expiresAt: number;
  /** May read the lorebooks of the cards too. */
  lorebooks: boolean;
  /** May ask the owner for a change of a card (./changes.ts). Absent on clients made before this existed: no. */
  changes?: boolean;
  lastUsedAt?: number;
}

interface Store {
  /** Off until the user turns it on; grants stay but answer nothing while off. */
  enabled: boolean;
  clients: InboundClient[];
}

/** What a grant file holds. */
export interface GrantFile {
  v: 1;
  dataDir: string;
  user: string;
  client: string;
  token: string;
}

export const GRANT_DAYS = [1, 7, 30, 90] as const;
export const MAX_CLIENTS = 20;
const DAY = 24 * 60 * 60 * 1000;
const CLIENT_ID = /^[a-f0-9]{16}$/;

const homeOf = (dataDir: string, username: string): string => path.dirname(userPaths(dataDir, username).auth);
const storeFile = (dataDir: string, username: string): string => path.join(homeOf(dataDir, username), "inbound-mcp.json");
export const grantFile = (dataDir: string, username: string, id: string): string =>
  path.join(homeOf(dataDir, username), "inbound-mcp", `${id}.json`);

const hashOf = (token: string): string => createHash("sha256").update(token).digest("hex");

export function readStore(dataDir: string, username: string): Store {
  try {
    const raw = JSON.parse(fs.readFileSync(storeFile(dataDir, username), "utf8")) as Partial<Store>;
    const clients = Array.isArray(raw.clients)
      ? raw.clients.filter((c): c is InboundClient => !!c && typeof c.id === "string" && typeof c.tokenHash === "string" && typeof c.expiresAt === "number")
      : [];
    return { enabled: raw.enabled === true, clients };
  } catch {
    // no file, or one that cannot be read: nobody gets in
    return { enabled: false, clients: [] };
  }
}

function writeStore(dataDir: string, username: string, store: Store): void {
  const file = storeFile(dataDir, username);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(`${file}.tmp`, `${JSON.stringify(store, null, 2)}\n`, { mode: 0o600 });
  fs.renameSync(`${file}.tmp`, file);
}

export function setEnabled(dataDir: string, username: string, enabled: boolean): void {
  writeStore(dataDir, username, { ...readStore(dataDir, username), enabled });
}

/** A client name is shown in the UI and written to the log: one short line. */
export const cleanName = (value: unknown): string =>
  typeof value === "string" ? value.replace(/[\p{Cc}\p{Cf}]+/gu, " ").trim().slice(0, 60) : "";

export function createClient(
  dataDir: string,
  username: string,
  input: { name: string; days: number; lorebooks: boolean },
): InboundClient {
  const store = readStore(dataDir, username);
  if (store.clients.length >= MAX_CLIENTS) throw new Error(`no more than ${MAX_CLIENTS} clients: remove one first`);
  const id = randomBytes(8).toString("hex");
  const token = randomBytes(32).toString("base64url");
  const now = Date.now();
  const client: InboundClient = {
    id,
    name: input.name,
    tokenHash: hashOf(token),
    createdAt: now,
    expiresAt: now + input.days * DAY,
    lorebooks: input.lorebooks,
  };
  const file = grantFile(dataDir, username, id);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const grant: GrantFile = { v: 1, dataDir: path.resolve(dataDir), user: username, client: id, token };
  fs.writeFileSync(file, `${JSON.stringify(grant, null, 2)}\n`, { mode: 0o600 });
  writeStore(dataDir, username, { ...store, clients: [...store.clients, client] });
  return client;
}

/** The separate switch for asking; off until the owner turns it on for this client. */
export function setMayAsk(dataDir: string, username: string, id: string, changes: boolean): boolean {
  const store = readStore(dataDir, username);
  const client = store.clients.find((c) => c.id === id);
  if (!client) return false;
  client.changes = changes;
  writeStore(dataDir, username, store);
  return true;
}

/** Does this client's permission to ask still stand? For a decision made later, when its token is not at hand. */
export function mayAskNow(dataDir: string, username: string, id: string): boolean {
  const store = readStore(dataDir, username);
  const client = store.clients.find((c) => c.id === id);
  return store.enabled && !!client && client.changes === true && Date.now() < client.expiresAt;
}

/** Revoke: the record and the grant file both go. */
export function removeClient(dataDir: string, username: string, id: string): boolean {
  const store = readStore(dataDir, username);
  if (!CLIENT_ID.test(id) || !store.clients.some((c) => c.id === id)) return false;
  writeStore(dataDir, username, { ...store, clients: store.clients.filter((c) => c.id !== id) });
  fs.rmSync(grantFile(dataDir, username, id), { force: true });
  return true;
}

export type GrantCheck = { ok: true; client: InboundClient } | { ok: false; error: string };

/**
 * Is this call allowed right now? Read from disk every time, so a revoked or expired grant stops at once.
 * The reason ("switched off", "expired") is told only to a caller that holds the right token.
 */
export function checkGrant(dataDir: string, username: string, id: unknown, token: unknown): GrantCheck {
  const denied: GrantCheck = { ok: false, error: "This client has no access. It was removed, or it belongs to another account." };
  if (typeof id !== "string" || !CLIENT_ID.test(id) || typeof token !== "string" || !token) return denied;
  const store = readStore(dataDir, username);
  const client = store.clients.find((c) => c.id === id);
  if (!client) return denied;
  const given = Buffer.from(hashOf(token));
  const kept = Buffer.from(client.tokenHash);
  if (given.length !== kept.length || !timingSafeEqual(given, kept)) return denied;
  if (!store.enabled) return { ok: false, error: "Access for external apps is switched off in Molfar Vertep." };
  if (Date.now() >= client.expiresAt) return { ok: false, error: "This access has expired. Add the client again in Molfar Vertep." };
  return { ok: true, client };
}

export function touchClient(dataDir: string, username: string, id: string): void {
  const store = readStore(dataDir, username);
  const client = store.clients.find((c) => c.id === id);
  if (!client) return;
  client.lastUsedAt = Date.now();
  writeStore(dataDir, username, store);
}
