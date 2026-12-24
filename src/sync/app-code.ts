/**
 * An app's code in a sync is one thing (GitHub #682). Merged file by file, two
 * devices that each updated the app to another version leave a mix of both that
 * was never released: new screens over an old dictionary. So once the code
 * changed on both sides, every code file that differs goes with one choice.
 * Two untouched installs of the same app need no question: the newer version wins.
 */
import fs from "node:fs";
import path from "node:path";
import { baselineFiles, compareVersions, manifestVersion, outsideCode, readInstallSource } from "../apps/update.js";
import { normalizeGitUrl } from "../apps/store.js";
import type { UserPaths } from "../paths.js";
import { sha256 } from "./local.js";
import { type AppSource, type Files, type Plan, syncPathOk } from "./manifest.js";
import type { Choice } from "./settle.js";

/** What the two sides hold of one app; `choice` when it needs no question. */
export interface CodeSides {
  /** the versions in the two manifests, null when one cannot be read */
  mine: string | null;
  theirs: string | null;
  choice?: Choice;
}

/** The app whose code a key is, or null. The skills an app ships are part of
 *  its version; the agent's notes on the app (`.memory`) are not. */
export function codeAppOf(key: string): string | null {
  const m = /^w\/apps\/([^/]+)\/(.+)$/.exec(key);
  if (!m) return null;
  const rel = m[2]!;
  if (rel === "manifest.json") return m[1]!;
  return rel.startsWith(".memory/") || outsideCode(rel) ? null : m[1]!;
}

/** The apps whose code changed on both sides, with every code file that
 *  differs. Code changed on one side only is whole already and is not here. */
export function splitCode(plan: Plan): Map<string, string[]> {
  const seen = new Map<string, { files: string[]; here: boolean; there: boolean }>();
  for (const [keys, here, there] of [[plan.up, true, false], [plan.down, false, true], [plan.conflicts, true, true]] as const) {
    for (const key of keys) {
      const app = codeAppOf(key);
      if (!app) continue;
      let s = seen.get(app);
      if (!s) {
        s = { files: [], here: false, there: false };
        seen.set(app, s);
      }
      s.files.push(key);
      s.here ||= here;
      s.there ||= there;
    }
  }
  return new Map([...seen].filter(([, s]) => s.here && s.there).map(([app, s]) => [app, s.files.sort()]));
}

/** Whether the app here is exactly what was installed: its code matches the
 *  baseline the install or the last update left, file for file. Names and sizes
 *  are compared first; the reads do not hold the engine up (an app can have
 *  thousands of files). */
export async function codeIntact(p: UserPaths, app: string, local: Files): Promise<boolean> {
  try {
    const base = baselineFiles(p.appUpstream, app);
    if (!base || base.version !== manifestVersion(path.join(p.apps, app))) return false;
    const left = new Set(Object.keys(local).filter((k) => local[k] && codeAppOf(k) === app));
    left.delete(`w/apps/${app}/manifest.json`); // holds the install's own marks, never in the baseline
    const read: [abs: string, hash: string][] = [];
    for (const [rel, abs] of base.files) {
      const key = `w/apps/${app}/${rel}`;
      if (!syncPathOk(key) || !codeAppOf(key)) continue;
      const e = local[key];
      if (!e || fs.statSync(abs).size !== e.s) return false;
      read.push([abs, e.h]);
      left.delete(key);
    }
    if (left.size) return false;
    for (const [abs, hash] of read) if (sha256(await fs.promises.readFile(abs)) !== hash) return false;
    return true;
  } catch {
    return false; // cannot tell: the user is asked
  }
}

const readable = (v: string | null): v is string => v !== null && /^v?\d+(\.\d+)*$/.test(v.trim());

/** The version in an app manifest's text, or null. */
export function versionOf(text: string): string | null {
  try {
    const v = (JSON.parse(text) as { version?: unknown }).version;
    return typeof v === "string" && v.trim() ? v.trim().slice(0, 40) : null;
  } catch {
    return null;
  }
}

/** Compare the two sides of one app. */
export async function codeSides(p: UserPaths, app: string, local: Files, theirs: string | null, source: AppSource | undefined): Promise<CodeSides> {
  let mine: string | null = null;
  try {
    mine = versionOf(fs.readFileSync(path.join(p.apps, app, "manifest.json"), "utf8"));
  } catch { /* no such app here any more */ }
  const sides: CodeSides = { mine, theirs };
  if (!readable(mine) || !readable(theirs) || !source?.intact) return sides;
  const cmp = compareVersions(mine, theirs);
  const here = readInstallSource(p.appUpstream, app);
  if (cmp === 0 || !here || normalizeGitUrl(here.git) !== normalizeGitUrl(source.git)) return sides;
  return (await codeIntact(p, app, local)) ? { ...sides, choice: cmp > 0 ? "mine" : "theirs" } : sides;
}
