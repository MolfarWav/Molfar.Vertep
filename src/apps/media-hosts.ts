/**
 * The picture hosts the user lets an app's pages load through the engine (issue #758). An app page ships under a
 * locked-down CSP, so a remote picture comes through `GET /v1/apps/:appId/img` (and a big pack through `/file`).
 * The hosts those routes fetch from are the granted plugins' `networkHosts` PLUS this policy, which the user owns:
 *
 * - `allowlist` (the default, with no hosts): the plugins' hosts and the hosts the user added here;
 * - `closed`: no remote picture at all for this app, whatever the manifests say.
 *
 * There is no "open" mode on purpose: a picture URL that is unique per card is a tracking pixel, so every host the
 * engine fetches from on the app's behalf is one somebody chose. What the engine refused is kept as a short list
 * (host, count, last time), so the shell can offer "Allow" on a picture that did not load.
 *
 * Only the shell's routes change it, and the record lives next to the credentials (`UserPaths.mediaHosts`), not in
 * the workspace: the workspace is writable by the agent and the apps, and an app must not widen its own gate. The
 * frame's connection rule and a plugin's own `host.net` keep reading manifests only.
 */
import fs from "node:fs";
import path from "node:path";
import { cleanHost } from "../plugins/network-hosts.js";

export type MediaMode = "allowlist" | "closed";
export interface MediaPolicy {
  mode: MediaMode;
  hosts: string[];
}
export interface RefusedHost {
  host: string;
  count: number;
  lastAt: number;
}

export const MEDIA_HOSTS_MAX = 200;
export const REFUSED_MAX = 30;

interface AppRecord {
  mode?: MediaMode;
  hosts?: string[];
  refused?: RefusedHost[];
}
type Record_ = Record<string, AppRecord>;

function readAll(file: string): Record_ {
  try {
    const raw = JSON.parse(fs.readFileSync(file, "utf8")) as unknown;
    return raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record_) : {};
  } catch {
    return {};
  }
}

function writeAll(file: string, all: Record_): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(all, null, 2), { mode: 0o600 });
  fs.renameSync(tmp, file);
}

/** One host the user may add: an exact name or "*." and a name of two labels or more (no "*.com": that is no list). */
export function mediaHost(entry: unknown): string | null {
  const h = cleanHost(typeof entry === "string" ? entry.trim().toLowerCase() : entry);
  if (!h) return null;
  if (h.startsWith("*.") && !h.slice(2).includes(".")) return null;
  return h;
}

/** The policy for one app, as the routes use it. */
export function mediaPolicy(file: string, appId: string): MediaPolicy {
  const rec = readAll(file)[appId] ?? {};
  const hosts = Array.isArray(rec.hosts) ? [...new Set(rec.hosts.map(mediaHost).filter((h): h is string => h !== null))] : [];
  return { mode: rec.mode === "closed" ? "closed" : "allowlist", hosts };
}

/** Sets the mode and the list; an entry that can never match is an error, so the user sees which one. */
export function setMediaPolicy(file: string, appId: string, input: { mode?: unknown; hosts?: unknown }): MediaPolicy | { error: string } {
  const mode = input.mode === undefined ? mediaPolicy(file, appId).mode : input.mode;
  if (mode !== "allowlist" && mode !== "closed") return { error: 'mode must be "allowlist" or "closed"' };
  let hosts = mediaPolicy(file, appId).hosts;
  if (input.hosts !== undefined) {
    if (!Array.isArray(input.hosts)) return { error: "hosts must be a list of host names" };
    const clean: string[] = [];
    for (const e of input.hosts) {
      if (typeof e === "string" && !e.trim()) continue;
      const h = mediaHost(e);
      if (!h) return { error: `not a host name: ${JSON.stringify(e)}. Use a name like "i.example.com", or "*.example.com" for its subdomains.` };
      clean.push(h);
    }
    hosts = [...new Set(clean)];
  }
  if (hosts.length > MEDIA_HOSTS_MAX) return { error: `at most ${MEDIA_HOSTS_MAX} hosts` };
  const all = readAll(file);
  all[appId] = { ...all[appId], mode, hosts };
  writeAll(file, all);
  return { mode, hosts };
}

/** "Allow" on a refused picture: the host joins the list, the mode becomes allowlist, the host leaves the refused list. */
export function allowMediaHost(file: string, appId: string, entry: unknown): MediaPolicy | { error: string } {
  const h = mediaHost(entry);
  if (!h) return { error: `not a host name: ${JSON.stringify(entry)}` };
  const cur = mediaPolicy(file, appId);
  const out = setMediaPolicy(file, appId, { mode: "allowlist", hosts: [...cur.hosts, h] });
  if ("error" in out) return out;
  const all = readAll(file);
  const rec = all[appId];
  if (rec?.refused) {
    rec.refused = rec.refused.filter((r) => r.host !== h);
    writeAll(file, all);
  }
  return out;
}

/** The hosts the engine refused for this app, the newest first. */
export function refusedHosts(file: string, appId: string): RefusedHost[] {
  const list = readAll(file)[appId]?.refused;
  if (!Array.isArray(list)) return [];
  return list
    .filter((r) => r && typeof r.host === "string" && Number.isFinite(r.count) && Number.isFinite(r.lastAt))
    .sort((a, b) => b.lastAt - a.lastAt)
    .slice(0, REFUSED_MAX);
}

/** Counts one refusal; the list keeps the REFUSED_MAX most recent hosts. */
export function noteRefused(file: string, appId: string, hostname: string, now = Date.now()): void {
  const host = cleanHost(hostname);
  if (!host) return;
  const all = readAll(file);
  const rec: AppRecord = all[appId] ?? {};
  all[appId] = rec;
  const list = refusedHosts(file, appId);
  const hit = list.find((r) => r.host === host);
  if (hit) {
    hit.count += 1;
    hit.lastAt = now;
  } else {
    list.push({ host, count: 1, lastAt: now });
  }
  rec.refused = list.sort((a, b) => b.lastAt - a.lastAt).slice(0, REFUSED_MAX);
  writeAll(file, all);
}

export function clearRefused(file: string, appId: string): void {
  const all = readAll(file);
  const rec = all[appId];
  if (!rec?.refused) return;
  delete rec.refused;
  writeAll(file, all);
}

/** An app was removed: a new app of that name starts with the default. */
export function forgetMediaPolicy(file: string, appId: string): void {
  const all = readAll(file);
  if (!all[appId]) return;
  delete all[appId];
  writeAll(file, all);
}

/** An app was renamed: its policy follows it. */
export function moveMediaPolicy(file: string, from: string, to: string): void {
  const all = readAll(file);
  const rec = all[from];
  if (!rec) return;
  all[to] = rec;
  delete all[from];
  writeAll(file, all);
}
