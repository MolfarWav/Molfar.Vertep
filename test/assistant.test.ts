// Assistant mode (issue #621 step 2, checked against #628): the shared task contract, its
// fixtures, and one task run end to end with a fake model: what it sends, what it writes, and how
// each kind of failure ends.
import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import nodeCrypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { sessionFile } from "../src/agent/agent.js";
import { assistantRequest, resolveFileTarget, runAssistant } from "../src/agent/assistant.js";
import { applyEdits, CONTRACT_VERSION, parseProposal, parseTaskId, type TaskInput } from "../src/agent/assistant-contract.js";
import { ASSISTANT_TASK_IDS, resolveTask } from "../src/agent/assistant-tasks.js";
import { mentionPaths } from "../src/agent/mentions.js";
import type { AskRequest } from "../src/agent/tools.js";
import { runModeOf } from "../src/inspector.js";
import type { GenerateRequest, GenerateResult } from "../src/models.js";
import { bootstrapUserDir, type UserPaths } from "../src/paths.js";

const FIX = path.join(import.meta.dir, "fixtures", "assistant-contract");
const fixture = (name: string): string => fs.readFileSync(path.join(FIX, name), "utf8");
const TASK = resolveTask("file.edit@1");
if (!TASK) throw new Error("file.edit@1 is not registered");
const usage = { input: 30, output: 12, cacheRead: 0, cacheWrite: 0, costTotal: 0, priced: false };
const TODO = "# Todo\n\n- buy milk\n- call the bank\n";
const OK = JSON.stringify({ summary: "Marked the milk as done.", edits: [{ oldText: "- buy milk", newText: "- [x] buy milk" }] });

let tmp: string;
let p: UserPaths;
beforeEach(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "assistant-"));
  p = bootstrapUserDir(path.join(tmp, "data"), "mia");
  fs.mkdirSync(path.join(p.root, "notes"), { recursive: true });
  fs.writeFileSync(path.join(p.root, "notes", "todo.md"), TODO);
});
afterEach(() => {
  try {
    fs.rmSync(tmp, { recursive: true, force: true });
  } catch {
    /* watcher races */
  }
});

/** A model that answers from a list, one reply per call, and keeps what it was sent. */
const fakeModel = (replies: string[], seen: GenerateRequest[] = []) => {
  let i = 0;
  return async (req: GenerateRequest): Promise<GenerateResult> => {
    seen.push(req);
    return { text: replies[Math.min(i++, replies.length - 1)] ?? "", model: "faux/a", usage };
  };
};
const records = (id: string) =>
  fs.readFileSync(sessionFile(p, id), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as Record<string, unknown>);
const run = (over: Partial<Parameters<typeof runAssistant>[0]> & { replies?: string[]; answer?: string; seen?: GenerateRequest[]; asked?: AskRequest[] }) => {
  const { replies = [OK], answer = "Apply", seen = [], asked = [], ...rest } = over;
  return runAssistant({
    generate: fakeModel(replies, seen),
    paths: p,
    username: "mia",
    sessionId: "chat1",
    message: "@notes/todo.md mark the milk as done",
    task: TASK,
    permission: "normal",
    ask: async (q) => {
      asked.push(q);
      return answer;
    },
    ...rest,
  });
};
const todo = (): string => fs.readFileSync(path.join(p.root, "notes", "todo.md"), "utf8");

describe("the task contract (#628)", () => {
  it("task ids carry a name and a version; the registry knows only its own tasks", () => {
    expect(parseTaskId("file.edit@1")).toEqual({ name: "file.edit", version: 1 });
    for (const bad of ["file.edit", "edit@1", "File.edit@1", "file.edit@0", "file.edit@1@2", 3, null]) expect(parseTaskId(bad)).toBeNull();
    expect(ASSISTANT_TASK_IDS).toEqual(["file.edit@1"]);
    expect(resolveTask("file.edit@2")).toBeNull();
    expect(resolveTask("chat.reply@1")).toBeNull();
  });

  it("the fixture input has every field the contract names, and its base revision is its text's", () => {
    const input = JSON.parse(fixture("task-input.json")) as TaskInput;
    expect(input.contract).toBe(CONTRACT_VERSION);
    expect(Object.keys(input).sort()).toEqual(["action", "baseRevision", "contract", "requestId", "selected", "target", "taskId"]);
    expect(resolveTask(input.taskId)).not.toBeNull();
    const text = input.selected.text ?? "";
    expect(nodeCrypto.createHash("sha256").update(text).digest("hex").slice(0, 16)).toBe(input.baseRevision);
  });

  it("each fixture proposal parses and applies as its name says", () => {
    const base = (JSON.parse(fixture("task-input.json")) as TaskInput).selected.text ?? "";
    const ok = parseProposal(fixture("proposal-ok.json"), 20);
    expect(ok.ok).toBe(true);
    if (ok.ok && "edits" in ok.proposal) expect(applyEdits(base, ok.proposal.edits)).toEqual({ ok: true, text: base.replace("- buy milk", "- [x] buy milk") });
    expect(parseProposal(fixture("proposal-needs-agent.json"), 20)).toMatchObject({ ok: true, proposal: { needsAgent: expect.any(String) } });
    const extra = parseProposal(fixture("proposal-unknown-key.json"), 20);
    expect(extra).toMatchObject({ ok: false });
    if (!extra.ok) expect(extra.errors.join(" ")).toContain("unknown keys: operation");
    const missing = parseProposal(fixture("proposal-missing-text.json"), 20);
    expect(missing.ok).toBe(true);
    if (missing.ok && "edits" in missing.proposal) expect(applyEdits(base, missing.proposal.edits).ok).toBe(false);
  });

  it("a proposal in a json fence is read; other shapes are refused with reasons", () => {
    expect(parseProposal(`\`\`\`json\n${OK}\n\`\`\``, 20).ok).toBe(true);
    expect(parseProposal("Sure! Here it is.", 20)).toMatchObject({ ok: false });
    expect(parseProposal("[]", 20)).toMatchObject({ ok: false });
    expect(parseProposal(JSON.stringify({ summary: "x", edits: [] }), 20)).toMatchObject({ ok: false });
    expect(parseProposal(JSON.stringify({ summary: "x", edits: [{ oldText: "", newText: "y" }] }), 20)).toMatchObject({ ok: false });
    const many = { summary: "x", edits: Array.from({ length: 3 }, (_, i) => ({ oldText: `a${i}`, newText: "b" })) };
    expect(parseProposal(JSON.stringify(many), 2)).toMatchObject({ ok: false });
  });

  it("edits apply in order, all or nothing; text found twice or not at all is refused", () => {
    expect(applyEdits("a b a", [{ oldText: "a", newText: "c" }]).ok).toBe(false);
    expect(applyEdits("a b", [{ oldText: "z", newText: "c" }]).ok).toBe(false);
    expect(applyEdits("a b", [{ oldText: "a", newText: "a" }]).ok).toBe(false);
    expect(applyEdits("a b", [{ oldText: "a", newText: "c" }, { oldText: "c b", newText: "d" }])).toEqual({ ok: true, text: "d" });
  });
});

describe("the target", () => {
  it("is the one file picked with @", () => {
    expect(mentionPaths("@notes/todo.md fix it, please.")).toEqual(["notes/todo.md"]);
    expect(mentionPaths("mail me@example.com")).toEqual([]);
    expect(resolveFileTarget(p.root, "fix the list", TASK)).toMatchObject({ ok: false, failure: { kind: "invalid" } });
    fs.writeFileSync(path.join(p.root, "notes", "b.md"), "b");
    expect(resolveFileTarget(p.root, "@notes/todo.md and @notes/b.md", TASK)).toMatchObject({ ok: false, failure: { kind: "invalid" } });
    expect(resolveFileTarget(p.root, "@notes/none.md", TASK)).toMatchObject({ ok: false, failure: { kind: "invalid" } });
    expect(resolveFileTarget(p.root, "@notes/todo.md", TASK)).toMatchObject({ ok: true, rel: "notes/todo.md", text: TODO });
  });

  it("refuses a path outside the workspace, a binary file and a file over the limit", () => {
    expect(resolveFileTarget(p.root, "@../../etc/passwd", TASK)).toMatchObject({ ok: false });
    fs.writeFileSync(path.join(p.root, "notes", "pic.bin"), Buffer.from([1, 0, 2, 3]));
    expect(resolveFileTarget(p.root, "@notes/pic.bin", TASK)).toMatchObject({ ok: false, failure: { kind: "unsupported" } });
    fs.writeFileSync(path.join(p.root, "notes", "big.md"), "x".repeat(TASK.limits.maxTargetChars + 1));
    expect(resolveFileTarget(p.root, "@notes/big.md", TASK)).toMatchObject({ ok: false, failure: { kind: "unsupported" } });
  });
});

describe("an Assistant run", () => {
  it("sends only the task's instruction and the input: no tools, no history, its own cache key", async () => {
    const seen: GenerateRequest[] = [];
    // an earlier Agent run in the same chat left a tool result behind
    const file = sessionFile(p, "chat1");
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, `${JSON.stringify({ type: "start", at: 1, user: "x" })}\n${JSON.stringify({ type: "run", at: 2, user: "x", final: "SENTINEL-AGENT-REPLY", tools: [{ name: "read_file", ok: true, summary: "SENTINEL-TOOL-RESULT" }] })}\n`);
    await run({ seen });
    expect(seen).toHaveLength(1);
    const req = seen[0] as GenerateRequest;
    expect(req.tools).toBeUndefined();
    expect(req.sessionId).toBe("chat1-assistant");
    expect(req.source).toBe("agent-assistant");
    expect(req.systemPrompt).toBe(TASK.instruction);
    expect(req.messages).toHaveLength(1);
    const sent = JSON.stringify(req);
    expect(sent).not.toContain("SENTINEL");
    expect(sent).toContain("- call the bank");
    expect(req.presetParams).toMatchObject({ max_tokens: TASK.limits.maxOutputTokens });
  });

  it("shows the diff, writes after Apply and saves the run marked assistant", async () => {
    const asked: AskRequest[] = [];
    const res = await run({ asked });
    expect(res).toMatchObject({ runMode: "assistant", task: "file.edit@1", outcome: "applied", repairs: 0 });
    expect(todo()).toBe(TODO.replace("- buy milk", "- [x] buy milk"));
    expect(asked).toHaveLength(1);
    expect(asked[0]).toMatchObject({ kind: "approval", detailKind: "diff" });
    expect(asked[0]?.detail).toContain("+- [x] buy milk");
    const rec = records("chat1").find((r) => r.type === "run");
    expect(rec).toMatchObject({ runMode: "assistant", task: "file.edit@1", outcome: "applied", spend: { calls: 1, toolCalls: 0 } });
    expect((rec?.tools as Array<{ name: string; ok: boolean }> | undefined)?.[0]).toMatchObject({ name: "edit_file", ok: true });
  });

  it("writes nothing when the person says no, and keeps what they said", async () => {
    const res = await run({ answer: "not now, the bank first" });
    expect(res.outcome).toBe("rejected");
    expect(res.finalText).toContain("not now, the bank first");
    expect(todo()).toBe(TODO);
  });

  it("only shows the change in a chat that plans, and asks nothing", async () => {
    const asked: AskRequest[] = [];
    const res = await run({ permission: "plan", asked });
    expect(res.outcome).toBe("previewed");
    expect(asked).toHaveLength(0);
    expect(todo()).toBe(TODO);
    expect(records("chat1").find((r) => r.type === "run")?.tools).toMatchObject([{ name: "edit_file", ok: false }]);
  });

  it("writes nothing with no one to approve", async () => {
    const res = await run({ ask: undefined });
    expect(res).toMatchObject({ outcome: "failed", failure: { kind: "denied" } });
    expect(todo()).toBe(TODO);
  });

  it("refuses a stale change: the file changed while the card was open", async () => {
    const res = await run({
      ask: async () => {
        fs.writeFileSync(path.join(p.root, "notes", "todo.md"), `${TODO}- walk the dog\n`);
        return "Apply";
      },
    });
    expect(res).toMatchObject({ outcome: "failed", failure: { kind: "stale" } });
    expect(todo()).toBe(`${TODO}- walk the dog\n`);
    expect(records("chat1").find((r) => r.type === "run")).toMatchObject({ failure: "stale" });
  });

  it("repairs an unusable proposal once, telling the model what was wrong", async () => {
    const seen: GenerateRequest[] = [];
    const res = await run({ replies: ['{"summary":"x","edits":[{"oldText":"- walk the dog","newText":"y"}]}', OK], seen });
    expect(res).toMatchObject({ outcome: "applied", repairs: 1 });
    expect(seen).toHaveLength(2);
    expect(JSON.stringify(seen[1]?.messages)).toContain("is not in the file");
  });

  it("stops after one repair: two bad proposals end as invalid with nothing written", async () => {
    const seen: GenerateRequest[] = [];
    const res = await run({ replies: ["not json", "still not json"], seen });
    expect(seen).toHaveLength(TASK.limits.maxGenerations);
    expect(res).toMatchObject({ outcome: "failed", failure: { kind: "invalid" }, repairs: 1 });
    expect(todo()).toBe(TODO);
  });

  it("hands a request that is too big to Agent", async () => {
    const res = await run({ replies: [fixture("proposal-needs-agent.json")] });
    expect(res).toMatchObject({ outcome: "needsAgent", needsAgent: true });
    expect(records("chat1").find((r) => r.type === "run")).toMatchObject({ needsAgent: true, outcome: "needsAgent" });
  });

  it("a stop during the repair ends as cancelled with nothing written", async () => {
    const ac = new AbortController();
    let n = 0;
    const res = await runAssistant({
      generate: async () => {
        if (++n === 2) ac.abort();
        return { text: "not json", model: "faux/a", usage };
      },
      paths: p,
      username: "mia",
      sessionId: "chat1",
      message: "@notes/todo.md mark the milk as done",
      task: TASK,
      permission: "normal",
      ask: async () => "Apply",
      signal: ac.signal,
    });
    expect(res).toMatchObject({ outcome: "failed", failure: { kind: "cancelled" }, stopped: true });
    expect(todo()).toBe(TODO);
  });

  it("a stop at the approval card writes nothing", async () => {
    const res = await run({ answer: "(stopped)" });
    expect(res).toMatchObject({ outcome: "failed", failure: { kind: "cancelled" } });
    expect(todo()).toBe(TODO);
  });

  it("a model that cannot be reached ends as unavailable", async () => {
    const res = await run({
      generate: async () => {
        throw new Error("connection refused");
      },
    });
    expect(res).toMatchObject({ outcome: "failed", failure: { kind: "unavailable" } });
  });

  it("a missing @file ends before any model call", async () => {
    const seen: GenerateRequest[] = [];
    const res = await run({ message: "mark the milk as done", seen });
    expect(seen).toHaveLength(0);
    expect(res).toMatchObject({ outcome: "failed", failure: { kind: "invalid" } });
    expect(res.finalText).toContain("@");
  });
});

describe("the request a task sends", () => {
  it("a repair carries the earlier reply, cut short, and the reasons", () => {
    const input: TaskInput = JSON.parse(fixture("task-input.json"));
    const req = assistantRequest(TASK, input, { sessionId: "s", repair: { reply: "x".repeat(9000), errors: ["the reply is not JSON"] } });
    expect(req.messages).toHaveLength(3);
    expect(String((req.messages[1] as { content: string }).content).length).toBe(6000);
    expect(String((req.messages[2] as { content: string }).content)).toContain("the reply is not JSON");
  });
});

describe("the inspector keeps each mode apart (#627)", () => {
  it("names the mode from the source and maps a mode's cache key back to its chat", () => {
    expect(runModeOf("agent", "c1")).toEqual({ runMode: "agent", chatId: "c1" });
    expect(runModeOf("agent-quick", "c1-quick")).toEqual({ runMode: "quick", chatId: "c1" });
    expect(runModeOf("agent-assistant", "c1-assistant")).toEqual({ runMode: "assistant", chatId: "c1" });
    expect(runModeOf("chat", "c1")).toEqual({});
  });
});
