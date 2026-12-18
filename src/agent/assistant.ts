// Assistant mode (issue #621 step 2): one scoped task, at most one generation plus one repair.
// The request carries the task's own instruction, the person's words and the one target the
// task allows (a file picked with "@"); never the chat's history, tool schemas, memory, skills
// or anything an Agent run cached (it does not use a UserAgent). The model returns a structured
// proposal; code checks it against the target, shows the exact diff, and writes only after the
// person approves it in the same card any agent approval uses. The run is saved marked
// runMode "assistant", so a later Agent run in the chat sees what happened.

import nodeCrypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import * as git from "../git.js";
import type { GenerateRequest, GenerateResult } from "../models.js";
import { agentReadDenied, agentWriteDenied, safeResolve, type UserPaths } from "../paths.js";
import { makePathGuard } from "../sandbox/workspace.js";
import { type AgentRunResult, type RunCheckpoint, type RunSpend, type SessionRunRecord, type SessionStartRecord, sessionFile } from "./agent.js";
import {
  type AssistantTaskDef,
  applyEdits,
  CONTRACT_VERSION,
  parseProposal,
  type TaskFailure,
  type TaskInput,
  type TaskProposal,
  taskIdOf,
} from "./assistant-contract.js";
import { changedSince, createCheckpoint, dataChangedSince, dataFileHash } from "./checkpoints.js";
import { type TaskFile, resolveTaskFiles } from "./assistant-files.js";
import { brokenInline, foldInline, type InlineData, unfoldInline } from "./assistant-inline.js";
import { callBudget } from "./assistant-tasks.js";
import { mentionPaths } from "./mentions.js";
import { themeFileProblem, themeHint } from "../themes.js";
import type { PermissionMode } from "./run-mode.js";
import { type AskRequest, fileDiff, keepJsonValid } from "./tools.js";

/** How the run ended. */
export type AssistantOutcome = "applied" | "rejected" | "previewed" | "needsAgent" | "answered" | "failed";

export interface AssistantResult extends AgentRunResult {
  runMode: "assistant";
  /** "file.edit@1" */
  task: string;
  outcome: AssistantOutcome;
  failure?: TaskFailure;
  needsAgent?: boolean;
  /** Repairs made after an invalid proposal (provider retries are not counted here). */
  repairs: number;
}

export interface AssistantRunInput {
  generate: (req: GenerateRequest, onDelta?: (delta: string) => void) => Promise<GenerateResult>;
  paths: UserPaths;
  username: string;
  sessionId: string;
  /** For a new session only: an existing one keeps its own. */
  project?: string | null;
  message: string;
  task: AssistantTaskDef;
  model?: string;
  reasoning?: GenerateRequest["reasoning"];
  /** The chat's permission choice: "plan" shows the change and writes nothing. */
  permission: PermissionMode;
  /** The chat's approval card. Without it nothing can be written. */
  ask?: (q: AskRequest) => Promise<string>;
  signal?: AbortSignal;
  /** The call budget the person picked (one of the task's `callBudgets`); others fall back to the default. */
  calls?: number;
  /** Called before each model call: a test reads the outgoing request here. */
  onRequest?: (req: GenerateRequest) => void;
}

const APPLY = "Apply";
const DONT = "Don't apply";

const sha = (text: string): string => nodeCrypto.createHash("sha256").update(text).digest("hex").slice(0, 16);

/** The one file a task may touch: picked with "@", inside the workspace, readable and writable by
 *  the agent, text, and small enough. */
export function resolveFileTarget(root: string, message: string, task: AssistantTaskDef): { ok: true; rel: string; abs: string; text: string; raw: string; inline: InlineData[] } | { ok: false; failure: TaskFailure } {
  const picked = mentionPaths(message);
  if (picked.length === 0) return { ok: false, failure: { kind: "invalid", message: "Pick the file to change with @ in your message (type @ and choose it)." } };
  if (picked.length > 1) return { ok: false, failure: { kind: "invalid", message: `This task changes one file, and the message names ${picked.length}. Keep one @file, or use Agent.` } };
  const rel = picked[0] as string;
  if (agentReadDenied(rel) || agentWriteDenied(rel)) return { ok: false, failure: { kind: "denied", message: `${rel} is not a file Molfar may change.` } };
  let abs: string;
  try {
    abs = safeResolve(root, rel);
    const guard = makePathGuard(root);
    guard.assertReadable(abs, rel);
    guard.assertWritable(abs, rel);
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
  const raw = buf.toString("utf8");
  const { text, inline } = foldInline(raw);
  if (text.length > task.limits.maxTargetChars) {
    return { ok: false, failure: { kind: "unsupported", message: `${rel} is too large for Assistant (${text.length.toLocaleString("en")} characters, the limit is ${task.limits.maxTargetChars.toLocaleString("en")}). Agent can change it in parts.` } };
  }
  return { ok: true, rel, abs, text, raw, inline };
}

/** The request one call of the task sends: the task's instruction and the input, nothing else. */
export function assistantRequest(task: AssistantTaskDef, input: TaskInput, opts: { sessionId: string; model?: string; reasoning?: GenerateRequest["reasoning"]; repair?: { reply: string; errors: string[] } }): GenerateRequest {
  const hint = themeHint([input.target.id]);
  const user = `Request: ${input.action}\n\nFile: ${input.target.id}\n<file>\n${input.selected.text ?? ""}\n</file>${hint ? `\n\nAbout the file:\n${hint}` : ""}`;
  const messages: GenerateRequest["messages"] = [{ role: "user", content: user }];
  if (opts.repair) {
    messages.push(
      { role: "assistant", content: opts.repair.reply.slice(0, 6000) },
      { role: "user", content: `That reply could not be used:\n- ${opts.repair.errors.join("\n- ")}\nReply again with the JSON object only.` },
    );
  }
  return {
    systemPrompt: task.instruction,
    messages,
    ...(opts.model ? { model: opts.model } : {}),
    ...(opts.reasoning ? { reasoning: opts.reasoning } : {}),
    presetParams: { max_tokens: task.limits.maxOutputTokens },
    // its own cache key: the task must not reuse the agent's cached prefix
    sessionId: `${opts.sessionId}-assistant`,
    source: "agent-assistant",
  };
}

/** The proposal checked against the target: the new text, or the problems for a repair. */
export function checkProposal(task: AssistantTaskDef, rel: string, base: string, raw: string, inline: readonly InlineData[] = []): { ok: true; proposal: Exclude<TaskProposal, { answer: string }>; next?: string } | { ok: false; errors: string[] } {
  const parsed = parseProposal(raw, task.limits.maxEdits);
  if (!parsed.ok) return parsed;
  if ("needsAgent" in parsed.proposal) return { ok: true, proposal: parsed.proposal };
  if ("answer" in parsed.proposal) return { ok: false, errors: ["this task takes a change, not an answer"] };
  const applied = applyEdits(base, parsed.proposal.edits);
  if (!applied.ok) return applied;
  const broken = brokenInline(base, applied.text, inline);
  if (broken) return { ok: false, errors: [broken] };
  try {
    keepJsonValid(rel, base, applied.text);
  } catch (e) {
    return { ok: false, errors: [(e as Error).message.replace(/ Fix the text.*$/, "")] };
  }
  const themeProblem = themeFileProblem(rel, applied.text);
  if (themeProblem) return { ok: false, errors: [themeProblem] };
  return { ok: true, proposal: parsed.proposal, next: applied.text };
}

/** One Assistant run: target, proposal (one repair at most), preview, the person's yes, write. */
export async function runAssistant(input: AssistantRunInput): Promise<AssistantResult> {
  const { task, paths } = input;
  const file = sessionFile(paths, input.sessionId);
  if (!fs.existsSync(file)) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const start: SessionStartRecord = { type: "start", at: Date.now(), user: input.message, ...(input.project ? { project: input.project } : {}) };
    fs.writeFileSync(file, `${JSON.stringify(start)}\n`, "utf8");
  }
  const taskId = taskIdOf(task);
  const spend = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, cost: 0 as number | null, calls: 0, toolCalls: 0 };
  let repairs = 0;
  let thinking = "";
  const tools: SessionRunRecord["tools"] = [];
  let checkpoints: RunCheckpoint[] = [];

  const finish = (outcome: AssistantOutcome, text: string, extra: { failure?: TaskFailure; error?: string; stopped?: boolean; needsAgent?: boolean } = {}): AssistantResult => {
    const runSpend: RunSpend | undefined = spend.calls ? { ...spend } : undefined;
    const rec: SessionRunRecord = {
      type: "run",
      at: Date.now(),
      user: input.message,
      assistant: text,
      tools,
      turns: [{ text, tools }],
      ...(thinking ? { thinking } : {}),
      ...(runSpend ? { spend: runSpend } : {}),
      ...(checkpoints.length ? { checkpoints } : {}),
      runMode: "assistant",
      task: taskId,
      outcome,
      ...(repairs ? { repairs } : {}),
      ...(extra.failure ? { failure: extra.failure.kind } : {}),
      ...(extra.needsAgent ? { needsAgent: true as const } : {}),
      ...(extra.stopped ? { stopped: true as const } : {}),
    };
    // a call that failed before anything happened leaves no run behind, as with a quick answer
    if (text) fs.appendFileSync(file, `${JSON.stringify(rec)}\n`, "utf8");
    return {
      runMode: "assistant",
      task: taskId,
      outcome,
      repairs,
      finalText: text,
      transcript: [],
      turns: [{ ...(text ? { text } : {}), tools: tools.map((t) => ({ ...t, summary: t.summary ?? "" })) }],
      toolTrace: tools.map((t) => ({ ...t, summary: t.summary ?? "" })),
      ...(thinking ? { thinking } : {}),
      ...(runSpend ? { spend: runSpend } : {}),
      ...(checkpoints.length ? { checkpoints } : {}),
      ...(extra.failure ? { failure: extra.failure } : {}),
      ...(extra.needsAgent ? { needsAgent: true } : {}),
      ...(extra.stopped ? { stopped: true } : {}),
      ...(extra.error ? { error: extra.error } : {}),
    };
  };
  const fail = (failure: TaskFailure, extra: { error?: string; stopped?: boolean } = {}): AssistantResult => finish("failed", failure.message, { failure, ...extra });

  const send = async (req: GenerateRequest): Promise<{ text: string } | { failure: TaskFailure; stopped?: boolean; error?: string }> => {
    if (input.signal) req.signal = input.signal;
    input.onRequest?.(req);
    let res: GenerateResult;
    try {
      res = await input.generate(req);
    } catch (e) {
      if (input.signal?.aborted) return { failure: { kind: "cancelled", message: "Stopped before the change was ready. Nothing was changed." }, stopped: true };
      return { failure: { kind: "unavailable", message: `The model could not be reached: ${(e as Error).message}` }, error: (e as Error).message };
    }
    spend.calls++;
    const u = res.usage;
    if (u) {
      spend.input += u.input;
      spend.output += u.output;
      spend.cacheRead += u.cacheRead;
      spend.cacheWrite += u.cacheWrite;
      spend.cost = u.priced && spend.cost !== null ? spend.cost + u.costTotal : null;
    }
    if (res.reasoning) thinking += (thinking ? "\n\n" : "") + res.reasoning;
    if (input.signal?.aborted) return { failure: { kind: "cancelled", message: "Stopped before the change was ready. Nothing was changed." }, stopped: true };
    if (res.error) return { failure: { kind: "unavailable", message: `The model answered with an error: ${res.error}` }, error: res.error };
    return { text: res.text ?? "" };
  };

  if (task.replies) return runFiles({ input, send, finish, fail, tools, setCheckpoints: (c) => { checkpoints = c; } });

  const target = resolveFileTarget(paths.root, input.message, task);
  if (!target.ok) return fail(target.failure);
  const taskInput: TaskInput = {
    contract: CONTRACT_VERSION,
    taskId,
    requestId: nodeCrypto.randomUUID(),
    target: { kind: "file", id: target.rel },
    baseRevision: sha(target.raw),
    selected: { text: target.text },
    action: input.message,
  };

  const call = (repair?: { reply: string; errors: string[] }) =>
    send(
      assistantRequest(task, taskInput, {
        sessionId: input.sessionId,
        ...(input.model ? { model: input.model } : {}),
        ...(input.reasoning ? { reasoning: input.reasoning } : {}),
        ...(repair ? { repair } : {}),
      }),
    );

  // one generation, then at most one repair inside the task's call budget
  let reply = await call();
  if ("failure" in reply) return fail(reply.failure, reply);
  let checked = checkProposal(task, target.rel, target.text, reply.text, target.inline);
  while (!checked.ok && repairs < task.limits.maxRepairs && spend.calls < task.limits.maxGenerations) {
    repairs++;
    const again = await call({ reply: reply.text, errors: checked.errors });
    if ("failure" in again) return fail(again.failure, again);
    reply = again;
    checked = checkProposal(task, target.rel, target.text, reply.text, target.inline);
  }
  if (!checked.ok) {
    return fail({ kind: "invalid", message: `I could not make a usable change to ${target.rel}: ${checked.errors.slice(0, 3).join("; ")}. Nothing was changed; try rewording, or use Agent.` });
  }
  const proposal = checked.proposal;
  if ("needsAgent" in proposal) return finish("needsAgent", proposal.needsAgent, { needsAgent: true });
  const next = checked.next as string;
  const diff = fileDiff(target.rel, target.text, next) ?? "";
  const step = (ok: boolean, summary: string) => {
    tools.push({ name: "edit_file", ok, summary, ...(diff ? { diff } : {}), args: { path: target.rel } });
  };

  if (input.permission === "plan") {
    step(false, `Proposed for ${target.rel}, not applied (only plans)`);
    return finish("previewed", `${proposal.summary}\n\nThis chat only plans, so ${target.rel} was not changed. Switch the permissions to apply it.`);
  }
  if (!input.ask) return fail({ kind: "denied", message: "Nobody is there to approve the change, so nothing was written." });
  const answer = (
    await input.ask({
      question: `Apply this change to ${target.rel}?`,
      options: [
        { label: APPLY, description: "save it to the file; the chat keeps a record" },
        { label: DONT, description: "the file stays as it is" },
      ],
      detail: diff,
      detailKind: "diff",
      kind: "approval",
    })
  ).trim();
  if (input.signal?.aborted || answer === "(stopped)") {
    step(false, `Not applied to ${target.rel} (stopped)`);
    return finish("failed", `${proposal.summary}\n\nStopped before it was applied: ${target.rel} was not changed.`, { failure: { kind: "cancelled", message: "stopped" }, stopped: true });
  }
  if (answer !== APPLY) {
    step(false, `Not applied to ${target.rel}`);
    const said = answer && answer !== DONT && !answer.startsWith("(") ? ` You said: ${answer.slice(0, 300)}` : "";
    return finish("rejected", `${proposal.summary}\n\nNot applied: ${target.rel} was not changed.${said}`);
  }

  // the file as it is now: a change made while the card was open wins over the proposal
  let now: string;
  try {
    now = fs.readFileSync(target.abs, "utf8");
  } catch {
    now = "";
  }
  if (sha(now) !== taskInput.baseRevision) {
    step(false, `Not applied: ${target.rel} changed meanwhile`);
    return fail({ kind: "stale", message: `${target.rel} changed while the change waited for you, so nothing was written. Ask again to get a change for the file as it is now.` });
  }
  const written = await writeApproved(paths, input.username, input.message, target.rel, target.abs, unfoldInline(next, target.inline));
  checkpoints = written.checkpoints;
  const committed = written.committed;
  step(true, `Edited ${target.rel}${committed}`);
  return finish("applied", `${proposal.summary}\n\nApplied to ${target.rel}.`);
}

/** Write an approved change: a checkpoint first when the file is an app's, then the file, then a
 *  commit. Returns the commit note and the checkpoint the chat offers Undo with. */
async function writeApproved(paths: UserPaths, username: string, message: string, rel: string, abs: string, next: string): Promise<{ committed: string; checkpoints: RunCheckpoint[] }> {
  let checkpoints: RunCheckpoint[] = [];
  const app = /^apps\/([^/]+)\//.exec(rel)?.[1];
  let cp: Awaited<ReturnType<typeof createCheckpoint>> | undefined;
  if (app && fs.existsSync(path.join(paths.root, "apps", app, "manifest.json"))) {
    try {
      cp = await createCheckpoint(paths.root, username, app, `before: ${message.slice(0, 80)}`, true);
    } catch {
      /* no checkpoint: the git commit below still keeps the old text */
    }
  }
  fs.writeFileSync(abs, next, "utf8");
  let committed = "";
  try {
    const oid = await git.commitAll(paths.root, username, `assistant: edit ${rel}`, true);
    if (oid) committed = ` (commit ${oid.slice(0, 8)})`;
  } catch {
    /* the change is on disk; the next commit takes it */
  }
  if (cp) {
    try {
      const [changed, data] = await Promise.all([changedSince(paths.root, cp), dataChangedSince(paths.root, cp)]);
      if (changed.length || data.length) {
        checkpoints = [{ id: cp.id, app: cp.app, label: cp.label, changed: changed.length, ...(data.length ? { data, dataCount: data.length, dataHash: Object.fromEntries(data.map((p) => [p, dataFileHash(paths.root, p)])) } : {}) }];
      }
    } catch {
      /* Undo is offered only when the checkpoint can be read */
    }
  }
  return { committed, checkpoints };
}

type Send = (req: GenerateRequest) => Promise<{ text: string } | { failure: TaskFailure; stopped?: boolean; error?: string }>;
type Finish = (outcome: AssistantOutcome, text: string, extra?: { failure?: TaskFailure; error?: string; stopped?: boolean; needsAgent?: boolean }) => AssistantResult;

/** The request of one call of a files task (file.edit@2): the instruction, the person's words,
 *  the calls left, what earlier steps did, and the files (one being changed as it is now). */
export function filesTaskRequest(
  task: AssistantTaskDef,
  files: readonly TaskFile[],
  opts: { action: string; sessionId: string; call: number; budget: number; current: ReadonlyMap<string, string>; done: readonly string[]; model?: string; reasoning?: GenerateRequest["reasoning"]; repair?: { reply: string; errors: string[] } },
): GenerateRequest {
  const parts = [`Request: ${opts.action}`, `This is call ${opts.call} of at most ${opts.budget}.`];
  if (opts.done.length) parts.push(`Done in earlier steps (the file below already has it):\n- ${opts.done.join("\n- ")}`);
  for (const f of files) {
    const marks = [f.readOnly ? `read-only: ${f.note ?? "do not change it"}` : "", f.cut ? (f.note?.startsWith("a chat") ? "the oldest messages are left out" : "cut to fit") : ""].filter(Boolean);
    parts.push(`File: ${f.rel}${marks.length ? ` (${marks.join("; ")})` : ""}\n<file>\n${opts.current.get(f.rel) ?? f.text}\n</file>`);
  }
  const hint = themeHint(files.map((f) => f.rel));
  if (hint) parts.push(`About the files:\n${hint}`);
  const messages: GenerateRequest["messages"] = [{ role: "user", content: parts.join("\n\n") }];
  if (opts.repair) {
    messages.push(
      { role: "assistant", content: opts.repair.reply.slice(0, 6000) },
      { role: "user", content: `That reply could not be used:\n- ${opts.repair.errors.join("\n- ")}\nReply again with the JSON object only.` },
    );
  }
  return {
    systemPrompt: task.instruction,
    messages,
    ...(opts.model ? { model: opts.model } : {}),
    ...(opts.reasoning ? { reasoning: opts.reasoning } : {}),
    presetParams: { max_tokens: task.limits.maxOutputTokens },
    sessionId: `${opts.sessionId}-assistant`,
    source: "agent-assistant",
  };
}

/** A reply of a files task checked against the files: a step of the change, an answer, a note
 *  that Agent is needed, or the problems for a repair. */
export function checkFilesReply(
  task: AssistantTaskDef,
  files: readonly TaskFile[],
  current: ReadonlyMap<string, string>,
  changing: string | undefined,
  raw: string,
): { ok: true; kind: "answer"; text: string } | { ok: true; kind: "needsAgent"; text: string } | { ok: true; kind: "step"; file: string; next: string; summary: string; more: boolean } | { ok: false; errors: string[] } {
  const parsed = parseProposal(raw, task.limits.maxEdits, { answer: !!task.replies?.answer, steps: !!task.replies?.steps, file: true });
  if (!parsed.ok) return parsed;
  const p = parsed.proposal;
  if ("answer" in p) return { ok: true, kind: "answer", text: p.answer };
  if ("needsAgent" in p) return { ok: true, kind: "needsAgent", text: p.needsAgent };
  const editable = files.filter((f) => !f.readOnly);
  if (!editable.length) return { ok: false, errors: ["every file here is read-only: reply with an answer, not edits"] };
  const file = p.file ?? (editable.length === 1 ? (editable[0] as TaskFile).rel : changing);
  if (!file) return { ok: false, errors: [`name the file you change in "file" (one of: ${editable.map((f) => f.rel).join(", ")})`] };
  const target = files.find((f) => f.rel === file);
  if (!target) return { ok: false, errors: [`"file" must be one of the files shown (${editable.map((f) => f.rel).join(", ")})`] };
  if (target.readOnly) return { ok: false, errors: [`${file} is read-only; change one of: ${editable.map((f) => f.rel).join(", ")}`] };
  if (changing && file !== changing) return { ok: false, errors: [`this request already changes ${changing}; all its edits go to that file`] };
  const base = current.get(file) ?? target.text;
  const applied = applyEdits(base, p.edits);
  if (!applied.ok) return applied;
  const broken = brokenInline(base, applied.text, target.inline);
  if (broken) return { ok: false, errors: [broken] };
  try {
    keepJsonValid(file, target.text, applied.text);
  } catch (e) {
    return { ok: false, errors: [(e as Error).message.replace(/ Fix the text.*$/, "")] };
  }
  const themeProblem = themeFileProblem(file, applied.text);
  if (themeProblem) return { ok: false, errors: [themeProblem] };
  return { ok: true, kind: "step", file, next: applied.text, summary: p.summary, more: !!p.more };
}

/** A files task (file.edit@2): up to `maxFiles` picked files, an answer or a change made in steps
 *  within the call budget the person picked, then the same review and write as file.edit@1. */
async function runFiles(ctx: { input: AssistantRunInput; send: Send; finish: Finish; fail: (f: TaskFailure, extra?: { error?: string; stopped?: boolean }) => AssistantResult; tools: SessionRunRecord["tools"]; setCheckpoints: (c: RunCheckpoint[]) => void }): Promise<AssistantResult> {
  const { input, send, finish, fail, tools } = ctx;
  const { task, paths } = input;
  const resolved = resolveTaskFiles(paths.root, input.message, task);
  if (!resolved.ok) return fail(resolved.failure);
  const files = resolved.files;
  const budget = callBudget(task, input.calls);
  const current = new Map<string, string>();
  const done: string[] = [];
  let changing: string | undefined;
  let calls = 0;
  let repair: { reply: string; errors: string[] } | undefined;
  let lastErrors: string[] = [];
  let ranOut = false;
  while (calls < budget) {
    calls++;
    const reply = await send(
      filesTaskRequest(task, files, {
        action: input.message,
        sessionId: input.sessionId,
        call: calls,
        budget,
        current,
        done,
        ...(input.model ? { model: input.model } : {}),
        ...(input.reasoning ? { reasoning: input.reasoning } : {}),
        ...(repair ? { repair } : {}),
      }),
    );
    if ("failure" in reply) {
      // a dropped call after finished steps still leaves those steps to review
      if (!done.length || reply.stopped) return fail(reply.failure, reply);
      lastErrors = [reply.failure.message];
      break;
    }
    const checked = checkFilesReply(task, files, current, changing, reply.text);
    if (!checked.ok) {
      repair = { reply: reply.text, errors: checked.errors };
      lastErrors = checked.errors;
      continue;
    }
    repair = undefined;
    lastErrors = [];
    if (checked.kind === "answer" || checked.kind === "needsAgent") {
      // after steps of a change an answer or a hand-over ends the change where it is
      if (done.length) break;
      return checked.kind === "answer" ? finish("answered", checked.text) : finish("needsAgent", checked.text, { needsAgent: true });
    }
    changing = checked.file;
    current.set(checked.file, checked.next);
    done.push(checked.summary);
    if (!checked.more) break;
    if (calls >= budget) ranOut = true;
  }
  if (!changing || !done.length) {
    const why = lastErrors.length ? `: ${lastErrors.slice(0, 3).join("; ")}` : "";
    return fail({ kind: "invalid", message: `I could not make a usable change${why}. Nothing was changed; try rewording, a bigger call budget, or Agent.` });
  }
  const target = files.find((f) => f.rel === changing) as TaskFile;
  const next = current.get(changing) as string;
  const summary = done.join(" ");
  const partial = ranOut
    ? `\n\nThe ${budget} calls ran out before the change was complete: this is the part done so far. Pick more calls in the Assistant menu, or ask again for the rest.`
    : lastErrors.length
      ? `\n\nThe last step could not be used (${lastErrors.slice(0, 2).join("; ")}): this is the part done before it.`
      : "";
  const diff = fileDiff(target.rel, target.text, next) ?? "";
  const step = (ok: boolean, text: string) => {
    tools.push({ name: "edit_file", ok, summary: text, ...(diff ? { diff } : {}), args: { path: target.rel } });
  };
  if (input.permission === "plan") {
    step(false, `Proposed for ${target.rel}, not applied (only plans)`);
    return finish("previewed", `${summary}${partial}\n\nThis chat only plans, so ${target.rel} was not changed. Switch the permissions to apply it.`);
  }
  if (!input.ask) return fail({ kind: "denied", message: "Nobody is there to approve the change, so nothing was written." });
  const answer = (
    await input.ask({
      question: `Apply this change to ${target.rel}?`,
      options: [
        { label: APPLY, description: "save it to the file; the chat keeps a record" },
        { label: DONT, description: "the file stays as it is" },
      ],
      detail: diff,
      detailKind: "diff",
      kind: "approval",
    })
  ).trim();
  if (input.signal?.aborted || answer === "(stopped)") {
    step(false, `Not applied to ${target.rel} (stopped)`);
    return finish("failed", `${summary}\n\nStopped before it was applied: ${target.rel} was not changed.`, { failure: { kind: "cancelled", message: "stopped" }, stopped: true });
  }
  if (answer !== APPLY) {
    step(false, `Not applied to ${target.rel}`);
    const said = answer && answer !== DONT && !answer.startsWith("(") ? ` You said: ${answer.slice(0, 300)}` : "";
    return finish("rejected", `${summary}\n\nNot applied: ${target.rel} was not changed.${said}`);
  }
  let now: string;
  try {
    now = fs.readFileSync(target.abs, "utf8");
  } catch {
    now = "";
  }
  if (sha(now) !== sha(target.raw)) {
    step(false, `Not applied: ${target.rel} changed meanwhile`);
    return fail({ kind: "stale", message: `${target.rel} changed while the change waited for you, so nothing was written. Ask again to get a change for the file as it is now.` });
  }
  const written = await writeApproved(paths, input.username, input.message, target.rel, target.abs, unfoldInline(next, target.inline));
  ctx.setCheckpoints(written.checkpoints);
  step(true, `Edited ${target.rel}${written.committed}`);
  return finish("applied", `${summary}${partial}\n\nApplied to ${target.rel}.`);
}
