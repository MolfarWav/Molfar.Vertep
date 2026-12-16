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
import { brokenInline, foldInline, unfoldInline } from "../src/agent/assistant-inline.js";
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
    expect(ASSISTANT_TASK_IDS).toEqual(["file.edit@1", "file.edit@2"]);
    expect(resolveTask("file.edit@3")).toBeNull();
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

// A card keeps its portrait inline: a short card is not a large file for that (#652)
describe("data kept inside a file", () => {
  const PORTRAIT = `data:image/jpeg;base64,${"QUJD".repeat(20_000)}`;
  const CARD = `${JSON.stringify({ name: "Ilse", personality: "Dry.", avatar: PORTRAIT }, null, 2)}\n`;
  const card = () => path.join(p.root, "notes", "card.json");
  const edit = (oldText: string, newText: string) => JSON.stringify({ summary: "Changed.", edits: [{ oldText, newText }] });
  beforeEach(() => fs.writeFileSync(card(), CARD));

  for (const id of ["file.edit@1", "file.edit@2"]) {
    const task = resolveTask(id);
    if (!task) throw new Error(`${id} is not registered`);

    it(`${id}: the model and the diff see a mark, the file keeps its data`, async () => {
      expect(CARD.length).toBeGreaterThan(task.limits.maxTargetChars);
      const seen: GenerateRequest[] = [];
      const asked: AskRequest[] = [];
      const res = await run({ task, message: "@notes/card.json add humour", replies: [edit('"Dry."', '"Dry, with humour."')], seen, asked });
      expect(res.outcome).toBe("applied");
      const sent = String(seen[0]?.messages[0]?.content);
      expect(sent).toContain("data:image/jpeg;base64,[inline data 1: kept as it is]");
      expect(sent).not.toContain("QUJDQUJD");
      expect(asked[0]?.detail).not.toContain("QUJDQUJD");
      expect(fs.readFileSync(card(), "utf8")).toBe(CARD.replace("Dry.", "Dry, with humour."));
    });

    it(`${id}: a rewritten mark is sent back for repair, a removed one drops the data`, async () => {
      const mark = "data:image/jpeg;base64,[inline data 1: kept as it is]";
      const seen: GenerateRequest[] = [];
      const res = await run({ task, message: "@notes/card.json drop the portrait", replies: [edit(mark, "data:image/jpeg;base64,[inline data 1]"), edit(`"${mark}"`, '""')], seen, calls: 3 });
      expect(res.outcome).toBe("applied");
      expect(JSON.stringify(seen[1]?.messages)).toContain("copy it exactly");
      expect(JSON.parse(fs.readFileSync(card(), "utf8"))).toEqual({ name: "Ilse", personality: "Dry.", avatar: "" });
    });
  }

  it("folds each long data URL and leaves a short one", () => {
    const icon = "data:image/png;base64,iVBORw0KGgo=";
    const folded = foldInline(`${PORTRAIT} ${icon} ${PORTRAIT}`);
    expect(folded.inline).toHaveLength(2);
    expect(folded.text).toContain(icon);
    expect(folded.text).toContain("[inline data 2: kept as it is]");
    expect(unfoldInline(folded.text, folded.inline)).toBe(`${PORTRAIT} ${icon} ${PORTRAIT}`);
    expect(brokenInline(folded.text, folded.text, folded.inline)).toBeNull();
  });
});

describe("file.edit@2: several files, answers, steps and a call budget", () => {
  const V2 = resolveTask("file.edit@2");
  if (!V2) throw new Error("file.edit@2 is not registered");
  const chatDir = () => path.join(p.root, "apps", "roleplay", "data", "chats");
  const writeChat = () => {
    fs.mkdirSync(path.join(chatDir(), "c1.parts"), { recursive: true });
    fs.writeFileSync(path.join(chatDir(), "c1.meta.json"), JSON.stringify({ title: "Docks" }));
    fs.writeFileSync(path.join(chatDir(), "c1.parts", "1.jsonl"), `${JSON.stringify({ id: "m1", role: "user", name: "Rowan", text: "OLDEST-LINE where is the ship?" })}\n`);
    fs.writeFileSync(path.join(chatDir(), "c1.jsonl"), `${JSON.stringify({ id: "m2", role: "char", name: "Ada", text: "At pier nine, under a red flag.", swipes: ["x"], extra: { big: "SENTINEL-EXTRA" } })}\n`);
  };
  const run2 = (over: Partial<Parameters<typeof runAssistant>[0]> & { replies?: string[]; seen?: GenerateRequest[] }) => {
    const { replies = [OK], seen = [], ...rest } = over;
    return runAssistant({
      generate: fakeModel(replies, seen),
      paths: p,
      username: "mia",
      sessionId: "chat2",
      message: "@notes/todo.md mark the milk as done",
      task: V2,
      permission: "normal",
      ask: async () => "Apply",
      ...rest,
    });
  };

  it("answers a question about a chat, read as a transcript with its parts, and writes nothing", async () => {
    writeChat();
    const seen: GenerateRequest[] = [];
    const res = await run2({ message: "@apps/roleplay/data/chats/c1.jsonl where is the ship?", replies: [JSON.stringify({ answer: "Pier nine." })], seen });
    expect(res).toMatchObject({ outcome: "answered", finalText: "Pier nine." });
    const sent = String(seen[0]?.messages[0]?.content);
    expect(sent).toContain("read-only");
    expect(sent).toContain("Rowan (player): OLDEST-LINE");
    expect(sent).toContain("Ada (character): At pier nine");
    expect(sent.indexOf("OLDEST-LINE")).toBeLessThan(sent.indexOf("At pier nine"));
    expect(sent).not.toContain("SENTINEL-EXTRA");
    expect(records("chat2").find((r) => r.type === "run")).toMatchObject({ outcome: "answered", runMode: "assistant", task: "file.edit@2" });
  });

  it("refuses edits to a chat and repairs into the file that may change", async () => {
    writeChat();
    const bad = JSON.stringify({ summary: "x", file: "apps/roleplay/data/chats/c1.jsonl", edits: [{ oldText: "pier", newText: "dock" }] });
    const good = JSON.stringify({ summary: "Noted the ship.", file: "notes/todo.md", edits: [{ oldText: "- call the bank", newText: "- call the bank\n- ship at pier nine" }] });
    const seen: GenerateRequest[] = [];
    const res = await run2({ message: "@apps/roleplay/data/chats/c1.jsonl @notes/todo.md add where the ship is", replies: [bad, good], seen, calls: 3 });
    expect(res.outcome).toBe("applied");
    expect(seen).toHaveLength(2);
    expect(JSON.stringify(seen[1]?.messages)).toContain("read-only");
    expect(todo()).toContain("- ship at pier nine");
    expect(fs.readFileSync(path.join(chatDir(), "c1.jsonl"), "utf8")).toContain("pier nine");
  });

  it("makes a change in steps, one approval for the whole diff", async () => {
    const step1 = JSON.stringify({ summary: "Milk done.", edits: [{ oldText: "- buy milk", newText: "- [x] buy milk" }], more: true });
    const step2 = JSON.stringify({ summary: "Bank done.", edits: [{ oldText: "- call the bank", newText: "- [x] call the bank" }], more: false });
    const seen: GenerateRequest[] = [];
    const asked: AskRequest[] = [];
    const res = await run2({ replies: [step1, step2], seen, calls: 3, ask: async (q) => {
        asked.push(q);
        return "Apply";
      },
    });
    expect(res.outcome).toBe("applied");
    expect(asked).toHaveLength(1);
    expect(todo()).toBe("# Todo\n\n- [x] buy milk\n- [x] call the bank\n");
    // the second call sees the first step done
    const second = String(seen[1]?.messages[0]?.content);
    expect(second).toContain("call 2 of at most 3");
    expect(second).toContain("Milk done.");
    expect(second).toContain("- [x] buy milk");
  });

  it("stops at the budget and offers the part done so far", async () => {
    const step = (n: number) => JSON.stringify({ summary: `Step ${n}.`, edits: [{ oldText: n === 1 ? "- buy milk" : "- call the bank", newText: n === 1 ? "- [x] buy milk" : "- [x] call the bank" }], more: true });
    const seen: GenerateRequest[] = [];
    const res = await run2({ replies: [step(1), step(2), step(3)], seen });
    expect(seen).toHaveLength(2);
    expect(res.outcome).toBe("applied");
    expect(res.finalText).toContain("The 2 calls ran out");
    expect(todo()).toBe("# Todo\n\n- [x] buy milk\n- [x] call the bank\n");
  });

  it("takes only the offered budgets", async () => {
    const seen: GenerateRequest[] = [];
    const res = await run2({ replies: ["not json"], seen, calls: 50 });
    expect(seen).toHaveLength(2);
    expect(res).toMatchObject({ outcome: "failed", failure: { kind: "invalid" } });
    const seen5: GenerateRequest[] = [];
    await run2({ replies: ["not json"], seen: seen5, calls: 5 });
    expect(seen5).toHaveLength(5);
  });

  it("caps the files of one request", async () => {
    const res = await run2({ message: "@a.md @b.md @c.md @d.md merge" });
    expect(res).toMatchObject({ outcome: "failed", failure: { kind: "invalid" } });
    expect(res.finalText).toContain("up to 3 files");
  });

  it("version 1 still takes no answer", () => {
    expect(parseProposal(JSON.stringify({ answer: "x" }), 20).ok).toBe(false);
    expect(parseProposal(JSON.stringify({ answer: "x" }), 20, { answer: true })).toMatchObject({ ok: true, proposal: { answer: "x" } });
  });
});
