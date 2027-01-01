/**
 * "Show my saved keys": the user's own switch, off by default. Keys are write-only everywhere else: they go into
 * auth.json and no answer carries them back. With the switch on, the signed-in user may ask for ONE saved key at a time.
 *
 * The switch lives next to the credentials (`UserPaths.keyView`): the agent, an app or a plugin cannot write it, and it
 * does not travel with a sync or a backup. Turning it on takes the account's password (the route checks it), so a
 * browser left signed in is not enough to read keys.
 *
 * A subscription sign-in (OAuth) is never shown: its tokens are not something a person typed or can use elsewhere.
 */
import fs from "node:fs";
import path from "node:path";
import { authTarget, readAuth, readConnections } from "./connections.js";
import { imageEndpointAuthId } from "./images.js";
import { speechEndpointAuthId } from "./speech.js";
import type { UserPaths } from "./paths.js";

export const KEY_KINDS = ["connection", "speech", "image", "provider"] as const;
export type KeyKind = (typeof KEY_KINDS)[number];

export function keyViewOn(file: string): boolean {
  try {
    return (JSON.parse(fs.readFileSync(file, "utf8")) as { enabled?: unknown } | null)?.enabled === true;
  } catch {
    return false;
  }
}

export function setKeyView(file: string, enabled: boolean): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify({ enabled }) + "\n", { mode: 0o600 });
  fs.renameSync(tmp, file);
}

/** The auth.json entry behind what Settings shows, or null when there is no such thing. */
function authId(p: UserPaths, kind: KeyKind, id: string): string | null {
  if (kind === "connection") {
    const { connections } = readConnections(p);
    const def = Object.hasOwn(connections, id) ? connections[id] : undefined;
    return def ? authTarget(def, id) : null;
  }
  if (kind === "speech") return speechEndpointAuthId(p, id);
  if (kind === "image") return imageEndpointAuthId(p, id);
  return /^[a-z0-9][a-z0-9._-]*$/i.test(id) ? id : null;
}

/** One saved API key of this account; null when there is none (or it is a subscription sign-in). */
export function savedKey(p: UserPaths, kind: KeyKind, id: string): string | null {
  const target = authId(p, kind, id);
  const auth = readAuth(p);
  const cred = target !== null && Object.hasOwn(auth, target) ? auth[target] : undefined;
  return cred?.type === "api_key" && typeof cred.key === "string" && cred.key ? cred.key : null;
}
