// The Assistant task contract (issues #621, #624, #628), version 1.
//
// A scoped task is named by a versioned id ("file.edit@1") that resolves in a trusted registry
// kept in code; a request can never bring its own fields, tools, instructions or permissions.
// The engine's Assistant mode (assistant.ts) and the Roleplay helper (#624) share this shape and
// keep their own copy of the synthetic fixtures (test/fixtures/assistant-contract/), checked for
// parity when the two are joined. Pure: no node imports, so the file can be copied as it is.

export const CONTRACT_VERSION = 1;

/** What a task may do to its target. Only "replace" (exact text regions) exists so far. */
export type TaskOperation = "replace";

/** A task as the registry defines it. Nothing here comes from a request. */
export interface AssistantTaskDef {
  /** Stable name, e.g. "file.edit". With `version` it forms the id "file.edit@1". */
  name: string;
  version: number;
  /** Shown to the person beside the mode. */
  label: string;
  /** The kind of target the task works on. */
  target: "file";
  /** The one compact instruction the model gets; no skills, no tools, no history. */
  instruction: string;
  operations: readonly TaskOperation[];
  limits: {
    /** Model calls in all, the repair included. */
    maxGenerations: number;
    /** Repairs after an invalid proposal (provider retries are counted apart). */
    maxRepairs: number;
    /** Largest target the task takes, in characters. */
    maxTargetChars: number;
    /** Replacements one proposal may carry. */
    maxEdits: number;
    /** Output tokens asked of the model per call. */
    maxOutputTokens: number;
    /** Files one request may pick with "@" (1 when left out). */
    maxFiles?: number;
  };
  /** Call budgets the person may pick for a run (the first is the default). Left out: only
   *  `limits.maxGenerations`. A bigger budget lets a change go in steps and leaves room for repairs. */
  callBudgets?: readonly number[];
  /** What else a reply may be besides a change: an answer about the files, and `more` (a
   *  change made in steps). Left out: a change or a note that Agent is needed, nothing else. */
  replies?: { answer?: boolean; steps?: boolean };
}

/** One request for a task, built by the engine from trusted state (never sent whole by a client). */
export interface TaskInput {
  contract: typeof CONTRACT_VERSION;
  /** "file.edit@1" */
  taskId: string;
  requestId: string;
  target: { kind: "file"; id: string };
  /** Every file the request picked, the target first; `readOnly` ones are shown, never changed. */
  files?: Array<{ kind: "file"; id: string; readOnly?: boolean }>;
  /** The target as it was read: an edit is applied only while it is unchanged. */
  baseRevision: string;
  /** The values the task may see, by field id ("text" for a file). */
  selected: Record<string, string>;
  /** What the person asked for, in their words. */
  action: string;
}

/** One exact replacement: `oldText` must occur once in the target as the earlier edits left it. */
export interface TaskEdit {
  oldText: string;
  newText: string;
}

/** What the model returns: a change (in steps: `more` asks for another call; `file` names the
 *  file when several were picked), an answer about the files, or a note that the request is
 *  beyond the task. */
export type TaskProposal = { summary: string; edits: TaskEdit[]; file?: string; more?: boolean } | { answer: string } | { needsAgent: string };

/** Why a task did not end in a reviewed change. */
export type TaskFailureKind = "unsupported" | "invalid" | "stale" | "denied" | "cancelled" | "unavailable";

export interface TaskFailure {
  kind: TaskFailureKind;
  message: string;
}

/** "file.edit@1" → name and version; null for anything else. */
export function parseTaskId(raw: unknown): { name: string; version: number } | null {
  if (typeof raw !== "string") return null;
  const m = /^([a-z][a-z0-9]*(?:\.[a-z][a-zA-Z0-9]*){1,3})@([1-9][0-9]{0,3})$/.exec(raw);
  if (!m) return null;
  return { name: m[1] as string, version: Number(m[2]) };
}

export const taskIdOf = (def: Pick<AssistantTaskDef, "name" | "version">): string => `${def.name}@${def.version}`;

/** The model's reply as a proposal, or the problems found, in words short enough for one repair.
 *  Takes the JSON alone or inside a ```json fence. */
export function parseProposal(raw: string, maxEdits: number, allow: { answer?: boolean; steps?: boolean; file?: boolean } = {}): { ok: true; proposal: TaskProposal } | { ok: false; errors: string[] } {
  const text = raw.trim();
  const fenced = /^```(?:json)?\s*\n([\s\S]*?)\n?```$/i.exec(text);
  const body = (fenced ? (fenced[1] ?? "") : text).trim();
  let value: unknown;
  try {
    value = JSON.parse(body);
  } catch (e) {
    return { ok: false, errors: [`the reply is not JSON (${(e as Error).message})`] };
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) return { ok: false, errors: ["the reply must be one JSON object"] };
  const obj = value as Record<string, unknown>;
  if (typeof obj.needsAgent === "string" && obj.needsAgent.trim()) return { ok: true, proposal: { needsAgent: obj.needsAgent.trim().slice(0, 500) } };
  if (allow.answer && typeof obj.answer === "string" && obj.answer.trim()) return { ok: true, proposal: { answer: obj.answer.trim().slice(0, 12_000) } };
  const errors: string[] = [];
  const known = new Set(["summary", "edits", ...(allow.steps ? ["more"] : []), ...(allow.file ? ["file"] : [])]);
  const extra = Object.keys(obj).filter((k) => !known.has(k));
  if (extra.length) errors.push(`unknown keys: ${extra.join(", ")}`);
  if (typeof obj.summary !== "string" || !obj.summary.trim()) errors.push(`"summary" must be a non-empty string`);
  if (!Array.isArray(obj.edits) || obj.edits.length === 0) errors.push(`"edits" must be a non-empty list`);
  else if (obj.edits.length > maxEdits) errors.push(`at most ${maxEdits} edits`);
  else {
    obj.edits.forEach((e, i) => {
      const edit = e as Record<string, unknown> | null;
      if (!edit || typeof edit !== "object" || typeof edit.oldText !== "string" || typeof edit.newText !== "string") {
        errors.push(`edit ${i + 1}: needs "oldText" and "newText" strings`);
      } else if (!edit.oldText) errors.push(`edit ${i + 1}: "oldText" is empty`);
      else if (Object.keys(edit).some((k) => k !== "oldText" && k !== "newText")) errors.push(`edit ${i + 1}: only "oldText" and "newText" are allowed`);
    });
  }
  if ("more" in obj && allow.steps && typeof obj.more !== "boolean") errors.push(`"more" must be true or false`);
  if ("file" in obj && allow.file && typeof obj.file !== "string") errors.push(`"file" must be the path of one file you were shown`);
  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    proposal: {
      summary: (obj.summary as string).trim().slice(0, 500),
      edits: (obj.edits as TaskEdit[]).map((e) => ({ oldText: e.oldText, newText: e.newText })),
      ...(allow.file && typeof obj.file === "string" ? { file: obj.file.trim() } : {}),
      ...(allow.steps && obj.more === true ? { more: true } : {}),
    },
  };
}

/** Apply the edits to the base text in order, all or nothing. */
export function applyEdits(base: string, edits: readonly TaskEdit[]): { ok: true; text: string } | { ok: false; errors: string[] } {
  let out = base;
  const errors: string[] = [];
  edits.forEach((e, i) => {
    if (errors.length) return;
    const count = out.split(e.oldText).length - 1;
    if (count === 0) errors.push(`edit ${i + 1}: "oldText" is not in the file (copy it exactly, spaces and line breaks included)`);
    else if (count > 1) errors.push(`edit ${i + 1}: "oldText" occurs ${count} times; include more of the surrounding text`);
    else out = out.replace(e.oldText, () => e.newText);
  });
  if (errors.length) return { ok: false, errors };
  if (out === base) return { ok: false, errors: ["the edits change nothing"] };
  return { ok: true, text: out };
}
