import fs from "node:fs";
import path from "node:path";
import { agentReadDenied, safeResolve } from "../paths.js";
import { BIG_JSON_CHARS, bigJsonView } from "./json-edit.js";

/**
 * Things the composer's "@" can name besides files: the characters, lorebooks,
 * presets, personas, groups, saved worlds, Forge agents, chats and Litopys
 * (Chronicle) records of the user's apps, found by their display name. Picking
 * one puts the file's workspace path in the message, so the agent (or an
 * Assistant task) works on exactly that file instead of searching for it by name.
 *
 * The layout is the Roleplay app's (`docs/DATA-FORMATS.md` there), looked for in
 * every app folder, so a copy or a fork of it is found too. Names come from the
 * files themselves; each file is parsed once per change (mtime + size cache).
 */

export const MENTION_KINDS = ["character", "lorebook", "preset", "persona", "group", "world", "agent", "chat", "chronicle"] as const;
export type MentionKind = (typeof MENTION_KINDS)[number];

export const isMentionKind = (v: unknown): v is MentionKind => typeof v === "string" && (MENTION_KINDS as readonly string[]).includes(v);

export interface Mentionable {
  kind: MentionKind;
  name: string;
  /** Workspace-relative path of the file. */
  path: string;
  app: string;
}

const cache = new Map<string, { stamp: string; name: string }>();
const CACHE_MAX = 5000;
const FILES_MAX = 3000;
/** With no kind asked for, each kind gets this many rows, so one long list (characters)
 *  does not hide the others. */
const PER_KIND = 12;

type Doc = Record<string, unknown> | null;
const str = (v: unknown): string | undefined => (typeof v === "string" && v.trim() ? v.trim() : undefined);

/** Where each kind keeps its display name. */
const NAME_OF: Record<"default" | "agent" | "chat", (doc: Doc) => string | undefined> = {
  // cards are written flat; an imported V2/V3 card may still nest under data
  default: (doc) => str(doc?.name) ?? str((doc?.data as Doc | undefined)?.name),
  agent: (doc) => str((doc?.agent as Doc | undefined)?.name) ?? str(doc?.title),
  chat: (doc) => str(doc?.title) ?? str(doc?.name),
};

function nameOf(abs: string, fallback: string, pick: keyof typeof NAME_OF = "default"): string {
  let st: fs.Stats;
  try {
    st = fs.statSync(abs);
  } catch {
    return fallback;
  }
  const stamp = `${pick}:${st.mtimeMs}:${st.size}`;
  const hit = cache.get(abs);
  if (hit?.stamp === stamp) return hit.name;
  let name = fallback;
  try {
    const raw = NAME_OF[pick](JSON.parse(fs.readFileSync(abs, "utf8")) as Doc);
    if (raw) name = raw.slice(0, 120);
  } catch {
    /* unreadable or broken: listed by its id */
  }
  if (cache.size >= CACHE_MAX) cache.clear();
  cache.set(abs, { stamp, name });
  return name;
}

/** Real directories / files only: a symlink is never followed out of the workspace. */
function entries(dir: string, want: "dir" | "file"): string[] {
  try {
    return fs
      .readdirSync(dir, { withFileTypes: true })
      .filter((e) => (want === "dir" ? e.isDirectory() : e.isFile()))
      .map((e) => e.name)
      // `_` files are AI-only templates, `.` ones are not data
      .filter((n) => !n.startsWith("_") && !n.startsWith("."));
  } catch {
    return [];
  }
}

const KIND_ORDER: Record<MentionKind, number> = Object.fromEntries(MENTION_KINDS.map((k, i) => [k, i])) as Record<MentionKind, number>;

/** Mentionables whose name or id contains `query`. `kind` keeps one kind and lists up to
 *  `limit` of it; without it each kind lists up to PER_KIND, so every kind shows. */
export function findMentionables(root: string, appsDir: string, query: string, limit = 30, kind?: MentionKind): Mentionable[] {
  const q = query.trim().toLowerCase();
  const out: Mentionable[] = [];
  let seen = 0;
  const consider = (k: MentionKind, app: string, abs: string, id: string, pick: keyof typeof NAME_OF = "default", nameFile = abs) => {
    if (kind && k !== kind) return;
    if (seen++ >= FILES_MAX) return;
    const name = nameOf(nameFile, id, pick);
    if (q && !name.toLowerCase().includes(q) && !id.toLowerCase().includes(q)) return;
    out.push({ kind: k, name, app, path: path.relative(root, abs).split(path.sep).join("/") });
  };
  const jsonFiles = (dir: string, suffix = ".json") => entries(dir, "file").filter((f) => f.endsWith(suffix) && !f.endsWith(".draft.json"));
  for (const app of entries(appsDir, "dir")) {
    const data = path.join(appsDir, app, "data");
    for (const id of entries(path.join(data, "characters"), "dir")) {
      const card = path.join(data, "characters", id, "card.json");
      if (fs.existsSync(card) && fs.lstatSync(card).isFile()) consider("character", app, card, id);
    }
    const plain: [MentionKind, string][] = [
      ["lorebook", "lorebooks"],
      ["preset", "presets"],
      ["persona", "personas"],
      ["group", "groups"],
      ["world", path.join("world", "library")],
    ];
    for (const [k, sub] of plain) {
      for (const f of jsonFiles(path.join(data, sub))) consider(k, app, path.join(data, sub, f), f.slice(0, -5));
    }
    for (const f of jsonFiles(path.join(data, "agents"), ".vertep-agent.json")) {
      consider("agent", app, path.join(data, "agents", f), f.slice(0, -".vertep-agent.json".length), "agent");
    }
    // a chat is named by its meta; its messages are the .jsonl beside it (older ones in <id>.parts/)
    const chats = path.join(data, "chats");
    for (const f of jsonFiles(chats, ".meta.json")) {
      const id = f.slice(0, -".meta.json".length);
      const log = path.join(chats, `${id}.jsonl`);
      if (fs.existsSync(log)) consider("chat", app, log, id, "chat", path.join(chats, f));
      const record = path.join(data, "litopys", "chats", `${id}.json`);
      if (fs.existsSync(record)) consider("chronicle", app, record, id, "chat", path.join(chats, f));
    }
  }
  out.sort((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || a.name.localeCompare(b.name));
  if (kind) return out.slice(0, limit);
  const taken: Partial<Record<MentionKind, number>> = {};
  const shared: Mentionable[] = [];
  for (const m of out) {
    const n = (taken[m.kind] ?? 0) + 1;
    taken[m.kind] = n;
    if (n <= PER_KIND) shared.push(m);
  }
  return shared;
}

/** Kinds Assistant reads but never writes: a chat is written through Roleplay's chat store
 *  (parts, the meta's transcript record), never as a raw file. */
export function readOnlyMention(rel: string): boolean {
  return /^apps\/[^/]+\/data\/chats\/[^/]+\.jsonl$/.test(rel) || /^apps\/[^/]+\/data\/chats\/[^/]+\.parts\//.test(rel);
}

export interface MentionedFile {
  path: string;
  text: string;
  truncated: boolean;
}

/** Files a message pointed at with "@path". Workspace-relative only, read
 *  through the same guard every file tool uses, capped so a message naming
 *  a huge file does not become the whole context. Anything that is not a
 *  readable text file in the workspace is left as the plain text it is. */
const MENTION_BYTES = 64 * 1024;

/** The "@path" names in a message, in order, each once (up to 10), with trailing punctuation cut.
 *  Nothing is read or checked here. */
export function mentionPaths(message: string): string[] {
  const out: string[] = [];
  for (const m of message.matchAll(MENTION_RE)) {
    const rel = (m[1] ?? "").replace(/[.,;:!?)\]]+$/, "");
    if (rel && !out.includes(rel) && out.length < 10) out.push(rel);
  }
  return out;
}

// a path ends at whitespace; letters of any script: an attached "картка.json" keeps its name
const MENTION_RE = /(?:^|\s)@([\p{L}\p{N}._][\p{L}\p{N}._/-]{0,255})/gu;

export function mentionedFiles(root: string, message: string): MentionedFile[] {
  const out: MentionedFile[] = [];
  const seen = new Set<string>();
  // a path ends at whitespace; trailing sentence punctuation is not part of it
  // letters of any script: an attached "картка.json" keeps its name
  for (const m of message.matchAll(/(?:^|\s)@([\p{L}\p{N}._][\p{L}\p{N}._/\-]{0,255})/gu)) {
    const rel = (m[1] ?? "").replace(/[.,;:!?)\]]+$/, "");
    if (!rel || seen.has(rel) || out.length >= 10) continue;
    seen.add(rel);
    if (agentReadDenied(rel)) continue;
    let abs: string;
    try {
      abs = safeResolve(root, rel);
    } catch {
      continue;
    }
    try {
      if (!fs.statSync(abs).isFile()) continue;
      const buf = fs.readFileSync(abs);
      // a binary file is not context, it is noise
      if (buf.subarray(0, 4096).includes(0)) continue;
      // A big JSON file (a character card with its base64 portrait, a
      // lorebook) is mostly not what the message is about: its first 64 KB
      // would cost a whole context for a cut-off avatar. Its shape names the
      // fields and their sizes, which is what the next json_get needs.
      const shape = buf.length > BIG_JSON_CHARS && /\.json$/i.test(rel) ? bigJsonView(buf.toString("utf8")) : null;
      if (shape) {
        out.push({ path: rel, text: shape, truncated: false });
        continue;
      }
      const truncated = buf.length > MENTION_BYTES;
      out.push({ path: rel, text: buf.subarray(0, MENTION_BYTES).toString("utf8"), truncated });
    } catch { /* unreadable: the model still has the path */ }
  }
  return out;
}
