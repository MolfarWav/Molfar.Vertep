// The built-in agent's name and portrait, chosen by the user (#662). They live in the user's
// workspace, `identity/agent.json` and `identity/avatar.<ext>`, so a backup, a sync and an account
// rename carry them like the rest of the workspace. The agent itself cannot write the folder
// (`AGENT_WRITE_DENYLIST`): who it is called is the user's choice, made in Settings.
import fs from "node:fs";
import path from "node:path";

/** What the agent is called when the user has not chosen a name. */
export const DEFAULT_AGENT_NAME = "Molfar";
export const AGENT_NAME_MAX = 24;
/** The picture the shell sends is already scaled down; this only stops a stray upload. */
export const AGENT_AVATAR_MAX_BYTES = 1024 * 1024;
export const AVATAR_EXTS = ["png", "jpg", "webp", "gif"] as const;
export type AvatarExt = (typeof AVATAR_EXTS)[number];
export const AVATAR_MIME_TO_EXT: Readonly<Record<string, AvatarExt>> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};
export const AVATAR_EXT_TO_MIME: Readonly<Record<AvatarExt, string>> = {
  png: "image/png",
  jpg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
};

/** The token a user may write in persona.md: the prompt shows the agent's name there. */
export const AGENT_NAME_TOKEN = "{{agent}}";

export interface AgentIdentity {
  /** The name the user chose, or null for the default. */
  name: string | null;
  hasAvatar: boolean;
  /** Changes with the picture, so a page can tell its copy is old. */
  avatarVersion: number | null;
}

const dirOf = (root: string): string => path.join(root, "identity");
const fileOf = (root: string): string => path.join(dirOf(root), "agent.json");

/** A name that is safe to put in a system prompt and on a button: one line, letters, digits and a
 *  little punctuation, no markup and no template braces. Returns the cleaned name or why it was refused. */
export function parseAgentName(raw: unknown): { name: string } | { error: string } {
  if (typeof raw !== "string") return { error: "name must be text" };
  const name = raw.normalize("NFC").replace(/\s+/g, " ").trim();
  if (!name) return { error: "name is empty" };
  if (Array.from(name).length > AGENT_NAME_MAX) return { error: `name is at most ${AGENT_NAME_MAX} characters` };
  if (!/^[\p{L}\p{N}][\p{L}\p{N} .,'’_\-!?]*$/u.test(name)) return { error: "name may hold letters, digits, spaces and . , ' _ - ! ? only, and must start with a letter or digit" };
  return { name };
}

export function avatarPath(root: string): string | null {
  for (const ext of AVATAR_EXTS) {
    const p = path.join(dirOf(root), `avatar.${ext}`);
    try {
      if (fs.statSync(p).isFile()) return p;
    } catch {
      /* none of this type */
    }
  }
  return null;
}

export function readIdentity(root: string): AgentIdentity {
  let name: string | null = null;
  try {
    const o = JSON.parse(fs.readFileSync(fileOf(root), "utf8")) as { name?: unknown };
    const r = parseAgentName(o?.name);
    if ("name" in r) name = r.name;
  } catch {
    /* no file, or one that is not JSON: the default name */
  }
  const file = avatarPath(root);
  let avatarVersion: number | null = null;
  if (file) {
    try {
      avatarVersion = Math.floor(fs.statSync(file).mtimeMs);
    } catch {
      /* gone between the two calls */
    }
  }
  return { name, hasAvatar: avatarVersion !== null, avatarVersion };
}

/** The name the prompt and the pages show. */
export const agentNameOf = (root: string): string => readIdentity(root).name ?? DEFAULT_AGENT_NAME;

export function writeName(root: string, name: string | null): void {
  fs.mkdirSync(dirOf(root), { recursive: true });
  if (name === null || name === DEFAULT_AGENT_NAME) {
    fs.rmSync(fileOf(root), { force: true });
    return;
  }
  fs.writeFileSync(fileOf(root), JSON.stringify({ name }, null, 2) + "\n", "utf8");
}

export function writeAvatar(root: string, bytes: Buffer, ext: AvatarExt): void {
  deleteAvatar(root);
  fs.mkdirSync(dirOf(root), { recursive: true });
  fs.writeFileSync(path.join(dirOf(root), `avatar.${ext}`), bytes);
}

export function deleteAvatar(root: string): void {
  for (const ext of AVATAR_EXTS) fs.rmSync(path.join(dirOf(root), `avatar.${ext}`), { force: true });
}

/** True when the bytes really are the image type the upload claims (the first bytes, not the name). */
export function looksLikeImage(bytes: Buffer, ext: AvatarExt): boolean {
  if (ext === "png") return bytes.length > 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (ext === "jpg") return bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (ext === "gif") return bytes.length > 6 && /^GIF8[79]a$/.test(bytes.subarray(0, 6).toString("latin1"));
  return bytes.length > 12 && bytes.subarray(0, 4).toString("latin1") === "RIFF" && bytes.subarray(8, 12).toString("latin1") === "WEBP";
}

/** persona.md may write {{agent}}; the prompt shows the chosen name there. */
export const withAgentName = (text: string, name: string): string => text.split(AGENT_NAME_TOKEN).join(name);

/** The sentence that follows "You are <name>" when the user renamed the agent: the guide, the skills
 *  and the tool texts still say Molfar, and the model has to know that is itself. */
export const nameNote = (name: string): string =>
  name === DEFAULT_AGENT_NAME ? "" : ` The user chose the name "${name}" for you in Settings; answer to it. The guide, the skills and the tool texts call you Molfar: that is you.`;
