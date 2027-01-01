/**
 * The user's "links to Settings and Molfar" switch per app (issue #783). The shell actions of the bridge (open Settings,
 * Home or another app, a draft for Molfar, a notification) belong to official apps, and official is what this engine
 * installed from the maintainers, or found byte for byte the same. A copy the user edited, or any app of their own, can
 * never be that, so they may turn these actions on for it by hand.
 *
 * It opens the SHELL actions only. The engine routes an official app may write (`appBridgeAllows`: model prices, MCP
 * servers, embeddings) still ask for an official install.
 *
 * Only the shell's route changes it, and the record lives next to the credentials (`UserPaths.appShell`), not in the
 * workspace: an app or the agent must not turn it on, and it never travels in a synced or restored workspace.
 */
import fs from "node:fs";
import path from "node:path";

type Grants = Record<string, true>;

function readAll(file: string): Grants {
  const out: Grants = Object.create(null) as Grants;
  try {
    const raw = JSON.parse(fs.readFileSync(file, "utf8")) as unknown;
    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      for (const [id, on] of Object.entries(raw)) if (on === true) out[id] = true;
    }
  } catch { /* nothing granted yet */ }
  return out;
}

function writeAll(file: string, all: Grants): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(all, null, 2) + "\n", { mode: 0o600 });
  fs.renameSync(tmp, file);
}

export function shellAccess(file: string, appId: string): boolean {
  return readAll(file)[appId] === true;
}

export function setShellAccess(file: string, appId: string, granted: boolean): void {
  const all = readAll(file);
  if ((all[appId] === true) === granted) return;
  if (granted) all[appId] = true;
  else delete all[appId];
  writeAll(file, all);
}

/** An app was renamed: its switch follows it, and never lands on an app that already had the new name. */
export function moveShellAccess(file: string, from: string, to: string): void {
  const granted = shellAccess(file, from);
  setShellAccess(file, from, false);
  setShellAccess(file, to, granted);
}
