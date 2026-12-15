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
import { mentionPaths } from "./mentions.js";
import type { PermissionMode } from "./run-mode.js";
import { type AskRequest, fileDiff, keepJsonValid } from "./tools.js";

/** How the run ended. */
export type AssistantOutcome = "applied" | "rejected" | "previewed" | "needsAgent" | "failed";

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
  /** Called before each model call: a test reads the outgoing request here. */
  onRequest?: (req: GenerateRequest) => void;
}

const APPLY = "Apply";
const DONT = "Don't apply";

const sha = (text: string): string => nodeCrypto.createHash("sha256").update(text).digest("hex").slice(0, 16);

/** The one file a task may touch: picked with "@", inside the workspace, readable and writable by
 *  the agent, text, and small enough. */
export function resolveFileTarget(root: string, message: string, task: AssistantTaskDef): { ok: true; rel: string; abs: string; text: string } | { ok: false; failure: TaskFailure } {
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
  const text = buf.toString("utf8");
  if (text.length > task.limits.maxTargetChars) {
    return { ok: false, failure: { kind: "unsupported", message: `${rel} is too large for Assistant (${text.length.toLocaleString("en")} characters, the limit is ${task.limits.maxTargetChars.toLocaleString("en")}). Agent can change it in parts.` } };
  }
  return { ok: true, rel, abs, text };
}

/** The request one call of the task sends: the task's instruction and the input, nothing else. */
export function assistantRequest(task: AssistantTaskDef, input: TaskInput, opts: { sessionId: string; model?: string; reasoning?: GenerateRequest["reasoning"]; repair?: { reply: string; errors: string[] } }): GenerateRequest {
  const user = `Request: ${input.action}\n\nFile: ${input.target.id}\n<file>\n${input.selected.text ?? ""}\n</file>`;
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
export function checkProposal(task: AssistantTaskDef, rel: string, base: string, raw: string): { ok: true; proposal: TaskProposal; next?: string } | { ok: false; errors: string[] } {
  const parsed = parseProposal(raw, task.limits.maxEdits);
  if (!parsed.ok) return parsed;
  if ("needsAgent" in parsed.proposal) return { ok: true, proposal: parsed.proposal };
  const applied = applyEdits(base, parsed.proposal.edits);
  if (!applied.ok) return applied;
  try {
    keepJsonValid(rel, base, applied.text);
  } catch (e) {
    return { ok: false, errors: [(e as Error).message.replace(/ Fix the text.*$/, "")] };
  }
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

  const target = resolveFileTarget(paths.root, input.message, task);
  if (!target.ok) return fail(target.failure);
  const taskInput: TaskInput = {
    contract: CONTRACT_VERSION,
    taskId,
    requestId: nodeCrypto.randomUUID(),
    target: { kind: "file", id: target.rel },
    baseRevision: sha(target.text),
    selected: { text: target.text },
    action: input.message,
  };

  const call = async (repair?: { reply: string; errors: string[] }): Promise<{ text: string } | { failure: TaskFailure; stopped?: boolean; error?: string }> => {
    const req = assistantRequest(task, taskInput, {
      sessionId: input.sessionId,
      ...(input.model ? { model: input.model } : {}),
      ...(input.reasoning ? { reasoning: input.reasoning } : {}),
      ...(repair ? { repair } : {}),
    });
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

  // one generation, then at most one repair inside the task's call budget
  let reply = await call();
  if ("failure" in reply) return fail(reply.failure, reply);
  let checked = checkProposal(task, target.rel, target.text, reply.text);
  while (!checked.ok && repairs < task.limits.maxRepairs && spend.calls < task.limits.maxGenerations) {
    repairs++;
    const again = await call({ reply: reply.text, errors: checked.errors });
    if ("failure" in again) return fail(again.failure, again);
    reply = again;
    checked = checkProposal(task, target.rel, target.text, reply.text);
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
  const app = /^apps\/([^/]+)\//.exec(target.rel)?.[1];
  let cp: Awaited<ReturnType<typeof createCheckpoint>> | undefined;
  if (app && fs.existsSync(path.join(paths.root, "apps", app, "manifest.json"))) {
    try {
      cp = await createCheckpoint(paths.root, input.username, app, `before: ${input.message.slice(0, 80)}`, true);
    } catch {
      /* no checkpoint: the git commit below still keeps the old text */
    }
  }
  fs.writeFileSync(target.abs, next, "utf8");
  let committed = "";
  try {
    const oid = await git.commitAll(paths.root, input.username, `assistant: edit ${target.rel}`, true);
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
  step(true, `Edited ${target.rel}${committed}`);
  return finish("applied", `${proposal.summary}\n\nApplied to ${target.rel}.`);
}
