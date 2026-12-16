// The files an Assistant task (file.edit@2) works on: up to `maxFiles` picked with "@", each
// read through the agent's guards. A file the agent may change is shown whole and may be
// edited; a chat is read-only (Roleplay writes chats through its chat store, never as a raw
// file) and is shown as a short transcript, its oldest messages left out when it does not fit.

import fs from "node:fs";
import path from "node:path";
import { agentReadDenied, agentWriteDenied, safeResolve } from "../paths.js";
import { makePathGuard } from "../sandbox/workspace.js";
import type { AssistantTaskDef, TaskFailure } from "./assistant-contract.js";
import { foldInline, type InlineData } from "./assistant-inline.js";
import { mentionPaths, readOnlyMention } from "./mentions.js";

export interface TaskFile {
  rel: string;
  abs: string;
  /** The file as the model reads it (inline data folded); for a chat, its transcript. */
  text: string;
  /** The file as it is on disk; empty for a chat. */
  raw: string;
  /** The data folded out of `text`, to put back when it is written. */
  inline: InlineData[];
  readOnly: boolean;
  /** Why it is read-only, shown beside its name. */
  note?: string;
  /** The transcript or text was cut to fit. */
  cut?: boolean;
}

/** Characters every file of one request may take together. Files to change come first; read-only
 *  ones share what is left. */
export const SHOWN_MAX = 64_000;

/** One chat line as the model reads it. */
function chatLine(raw: string): string | null {
  let m: Record<string, unknown>;
  try {
    m = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return null;
  }
  if (!m || typeof m !== "object") return null;
  const text = typeof m.text === "string" ? m.text : typeof m.mes === "string" ? m.mes : "";
  if (!text.trim()) return null;
  const who = typeof m.name === "string" && m.name.trim() ? m.name.trim() : String(m.role ?? "?");
  const role = m.role === "user" ? "player" : m.role === "system" ? "system" : "character";
  return `${who} (${role}${m.hidden ? ", hidden" : ""}): ${text.trim()}`;
}

/** A Roleplay chat as lines, oldest first: its closed parts (`<id>.parts/<n>.jsonl`), then the tail. */
export function chatTranscript(abs: string): string[] {
  const parts = abs.replace(/\.jsonl$/, ".parts");
  const files: string[] = [];
  try {
    const names = fs.readdirSync(parts).filter((n) => /^\d+\.jsonl$/.test(n));
    names.sort((a, b) => Number.parseInt(a, 10) - Number.parseInt(b, 10));
    for (const n of names) files.push(path.join(parts, n));
  } catch {
    /* a short chat is one file */
  }
  files.push(abs);
  const out: string[] = [];
  for (const f of files) {
    let text: string;
    try {
      text = fs.readFileSync(f, "utf8");
    } catch {
      continue;
    }
    for (const raw of text.split("\n")) {
      const line = raw.trim() ? chatLine(raw) : null;
      if (line) out.push(line);
    }
  }
  return out;
}

/** The newest lines that fit in `room` characters. */
function newestThatFit(lines: string[], room: number): { text: string; cut: boolean } {
  const kept: string[] = [];
  let size = 0;
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i] as string;
    if (size + line.length + 1 > room) break;
    kept.push(line);
    size += line.length + 1;
  }
  kept.reverse();
  return { text: kept.join("\n"), cut: kept.length < lines.length };
}

/** The files a request picked, checked and read. */
export function resolveTaskFiles(root: string, message: string, task: AssistantTaskDef): { ok: true; files: TaskFile[] } | { ok: false; failure: TaskFailure } {
  const max = task.limits.maxFiles ?? 1;
  const picked = mentionPaths(message);
  if (picked.length === 0) return { ok: false, failure: { kind: "invalid", message: "Pick the file to work on with @ in your message (type @ and choose it)." } };
  if (picked.length > max) return { ok: false, failure: { kind: "invalid", message: `Assistant works on up to ${max} files, and the message names ${picked.length}. Keep fewer, or use Agent.` } };
  const guard = makePathGuard(root);
  const found: Array<Omit<TaskFile, "text" | "raw" | "inline"> & { buf: Buffer; chat: boolean }> = [];
  for (const rel of picked) {
    if (agentReadDenied(rel)) return { ok: false, failure: { kind: "denied", message: `${rel} is not a file Molfar may read.` } };
    let abs: string;
    try {
      abs = safeResolve(root, rel);
      guard.assertReadable(abs, rel);
    } catch (e) {
      return { ok: false, failure: { kind: "denied", message: (e as Error).message } };
    }
    let buf: Buffer;
    try {
      if (!fs.statSync(abs).isFile()) throw new Error("not a file");
      buf = fs.readFileSync(abs);
    } catch {
      return { ok: false, failure: { kind: "invalid", message: `${rel} is not a file in your workspace.` } };
    }
    if (buf.subarray(0, 4096).includes(0)) return { ok: false, failure: { kind: "unsupported", message: `${rel} is not a text file.` } };
    const chat = readOnlyMention(rel);
    let readOnly = chat;
    let note = chat ? "a chat: read it, never change it" : undefined;
    if (!readOnly) {
      try {
        if (agentWriteDenied(rel)) throw new Error("denied");
        guard.assertWritable(abs, rel);
      } catch {
        readOnly = true;
        note = "Molfar may read it but not change it";
      }
    }
    found.push({ rel, abs, readOnly, ...(note ? { note } : {}), buf, chat });
  }
  const files: TaskFile[] = [];
  let used = 0;
  for (const f of found.filter((x) => !x.readOnly)) {
    const raw = f.buf.toString("utf8");
    const { text, inline } = foldInline(raw);
    if (text.length > task.limits.maxTargetChars) {
      return { ok: false, failure: { kind: "unsupported", message: `${f.rel} is too large for Assistant (${text.length.toLocaleString("en")} characters, the limit is ${task.limits.maxTargetChars.toLocaleString("en")}). Agent can change it in parts.` } };
    }
    used += text.length;
    files.push({ rel: f.rel, abs: f.abs, text, raw, inline, readOnly: false });
  }
  if (used > SHOWN_MAX) return { ok: false, failure: { kind: "unsupported", message: `These files are too large together for Assistant (${used.toLocaleString("en")} characters, the limit is ${SHOWN_MAX.toLocaleString("en")}). Pick fewer, or use Agent.` } };
  const readers = found.filter((x) => x.readOnly);
  const room = readers.length ? Math.floor((SHOWN_MAX - used) / readers.length) : 0;
  for (const f of readers) {
    let shown: { text: string; cut: boolean };
    if (f.chat) shown = newestThatFit(chatTranscript(f.abs), room);
    else {
      const { text } = foldInline(f.buf.toString("utf8"));
      shown = text.length > room ? { text: text.slice(0, room), cut: true } : { text, cut: false };
    }
    files.push({ rel: f.rel, abs: f.abs, text: shown.text, raw: "", inline: [], readOnly: true, ...(f.note ? { note: f.note } : {}), ...(shown.cut ? { cut: true } : {}) });
  }
  // the order the person picked them in
  files.sort((a, b) => picked.indexOf(a.rel) - picked.indexOf(b.rel));
  return { ok: true, files };
}
