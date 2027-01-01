/**
 * Which tasks a model on this computer does, chosen on THIS device (#625, as the embeddings choice of #431). A file of
 * its own in the credentials folder (`UserPaths.genLocal`), which neither a sync nor a profile backup carries: a phone
 * with the same workspace keeps its own choice, usually none. Empty = the task goes as before.
 */
import fs from "node:fs";
import path from "node:path";
import type { UserPaths } from "../paths.js";
import type { GenRole } from "./catalog.js";

export const GEN_ROLES: readonly GenRole[] = ["quick", "assistant", "background"];
export type GenRoles = Record<GenRole, string | null>;

const ID = /^[a-z0-9][a-z0-9.-]{0,40}$/;

export function readGenRoles(p: UserPaths): GenRoles {
  const out: GenRoles = { quick: null, assistant: null, background: null };
  try {
    const raw = JSON.parse(fs.readFileSync(p.genLocal, "utf8")) as { roles?: Record<string, unknown> };
    for (const r of GEN_ROLES) if (typeof raw.roles?.[r] === "string" && ID.test(raw.roles[r] as string)) out[r] = raw.roles[r] as string;
  } catch { /* nothing chosen */ }
  return out;
}

/** Changes the named roles; null clears one. */
export function writeGenRoles(p: UserPaths, patch: Partial<GenRoles>): GenRoles {
  const next = { ...readGenRoles(p), ...patch };
  fs.mkdirSync(path.dirname(p.genLocal), { recursive: true });
  const tmp = `${p.genLocal}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, `${JSON.stringify({ roles: Object.fromEntries(Object.entries(next).filter(([, v]) => v)) }, null, 2)}\n`, { mode: 0o600 });
  fs.renameSync(tmp, p.genLocal);
  return next;
}
