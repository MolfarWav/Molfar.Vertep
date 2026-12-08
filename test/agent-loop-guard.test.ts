/**
 * A run that goes in circles (#596): the same call with the same answer is noted, then refused, then the run is closed;
 * every 150 calls the user is asked whether to go on.
 */
import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fauxProvider, fauxAssistantMessage } from "@earendil-works/pi-ai/providers/faux";
import { UserAgent } from "../src/agent/agent.js";
import { checkCall, CALLS_AFTER_STOP, closingNote, LOOP_CUT_NOTE, STOPPED_NOTE, newLoopState, noteResult, REFUSALS_TO_STOP, REPEAT_LIMIT, REPEAT_NOTE, STEP_CHECKPOINT, type LoopState } from "../src/agent/loop-guard.js";
import { UserModelService } from "../src/models.js";
import { defaultInstanceConfig } from "../src/config.js";
import { bootstrapUserDir, userPaths } from "../src/paths.js";
import { UserService } from "../src/users.js";

const said = (text: string) => [{ type: "text", text }];

/** One call as the agent makes it: checked, then (when let through) its answer noted. */
async function call(st: LoopState, tool: string, args: unknown, answer = "same", ask?: Parameters<typeof checkCall>[3]) {
  const refused = await checkCall(st, tool, args, ask);
  if (refused) return { refused, note: undefined };
  return { refused: undefined, note: noteResult(st, tool, args, said(answer), false) };
}

describe("loop guard", () => {
  it("notes the third identical answer and refuses from the fifth call", async () => {
    const st = newLoopState();
    const out = [];
    for (let i = 0; i < REPEAT_LIMIT + 1; i++) out.push(await call(st, "agent_dry_run", { chat: "c1", draft: "mood" }));
    expect(out.map((o) => !!o.note)).toEqual([false, false, true, false, false]);
    expect(out[REPEAT_NOTE - 1]!.note).toContain("agent_dry_run");
    expect(out.at(-1)!.refused?.reason).toContain("same answer");
  });

  it("reads argument order as the same call, and a moving answer as no loop", async () => {
    const st = newLoopState();
    for (let i = 0; i < 20; i++) expect((await call(st, "plugin_log", { a: 1, b: 2 }, `line ${i}`)).refused).toBeUndefined();
    for (let i = 0; i < REPEAT_LIMIT; i++) await call(st, "grep", i % 2 ? { pattern: "x", path: "a" } : { path: "a", pattern: "x" });
    expect((await call(st, "grep", { pattern: "x", path: "a" })).refused).toBeDefined();
  });

  it("starts over after a change the run has not made before", async () => {
    const st = newLoopState();
    for (let i = 0; i < 30; i++) {
      await call(st, "edit_file", { path: "a.ts", new: `v${i}` }, "edited");
      expect((await call(st, "bash", { command: "bun test" }, "all passed")).refused).toBeUndefined();
    }
  });

  it("does not take the same two writes in turn for progress", async () => {
    const st = newLoopState();
    let refused = false;
    for (let i = 0; i < 20; i++) {
      await call(st, "write_file", { path: "a", content: "1" }, "wrote");
      refused ||= !!(await call(st, "write_file", { path: "a", content: "2" }, "wrote")).refused;
    }
    expect(refused).toBe(true);
  });

  it("tells the run to end after enough refusals, then cuts it", async () => {
    const st = newLoopState();
    for (let i = 0; i < REPEAT_LIMIT; i++) await call(st, "agent_dry_run", { draft: "d" });
    const refusals = [];
    for (let i = 0; i < REFUSALS_TO_STOP + CALLS_AFTER_STOP + 1; i++) refusals.push((await call(st, "agent_dry_run", { draft: "d" })).refused!);
    expect(refusals[REFUSALS_TO_STOP - 1]!.reason).toContain("Make no more tool calls");
    expect(refusals.slice(0, -1).some((r) => r.terminate)).toBe(false);
    expect(refusals.at(-1)!.terminate).toBe(true);
    // a call it never made is refused too: the run is over
    expect((await call(st, "read_file", { path: "z" })).refused).toBeDefined();
  });

  it("says the run was stopped when the model leaves no report", () => {
    const st = newLoopState();
    expect(closingNote(st, "")).toBeUndefined();
    st.stop = { by: "user" };
    expect(closingNote(st, "")).toBe(STOPPED_NOTE);
    expect(closingNote(st, "Done: the draft.")).toBeUndefined();
    st.stop = { by: "repeats" };
    expect(closingNote(st, "Done.")).toBe(LOOP_CUT_NOTE);
  });

  it("asks after 150 calls, goes on when told to, and stops with what the user said", async () => {
    const st = newLoopState();
    const questions: string[] = [];
    let reply = "Go on";
    const ask = async (q: { question?: string }) => {
      questions.push(q.question ?? "");
      return reply;
    };
    const run = async (n: number) => {
      let last: Awaited<ReturnType<typeof call>> | undefined;
      for (let i = 0; i < n; i++) last = await call(st, "read_file", { path: `f${st.calls}` }, "ok", ask);
      return last!;
    };
    expect((await run(STEP_CHECKPOINT)).refused).toBeUndefined();
    expect(questions).toEqual([]);
    expect((await run(1)).refused).toBeUndefined();
    expect(questions).toEqual([`Molfar has made ${STEP_CHECKPOINT} tool calls on this task. Go on?`]);
    reply = "only report the draft";
    expect((await run(STEP_CHECKPOINT)).refused?.reason).toContain("only report the draft");
    expect(questions.length).toBe(2);
    expect(st.stop?.by).toBe("user");
  });
});

describe("a looping run", () => {
  let dataDir: string;
  beforeEach(() => {
    dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "agentloop-"));
    bootstrapUserDir(dataDir, "mia");
  });
  afterEach(() => {
    try { fs.rmSync(dataDir, { recursive: true, force: true }); } catch { /* watcher races */ }
  });

  // a tool that exists, and one that does not: pi answers the second itself, past the hooks
  it.each([
    ["grep", { pattern: "zzz-nothing" }],
    ["list_dir", { path: "." }],
  ])("ends by itself when %s repeats, and says why in the reply and the saved turns", async (name, args) => {
    const users = new UserService(dataDir);
    users.create("admin", "admin", { password: "admin-pass-1" });
    users.create("mia", "user", { password: "test-pass-1" });
    const svc = new UserModelService("mia", userPaths(dataDir, "mia"), defaultInstanceConfig());
    const handle = fauxProvider({ models: [{ id: "faux-agent" }] });
    svc.models.setProvider(handle.provider);
    let n = 0;
    // a model that never learns: the same call, forever
    handle.setResponses(Array.from({ length: 100 }, () => () => fauxAssistantMessage([{ type: "toolCall", id: `t${n++}`, name, arguments: args }], { stopReason: "toolUse" })));
    const agent = await UserAgent.create("mia", svc, userPaths(dataDir, "mia"), users, defaultInstanceConfig(), { sessionId: "s1" });
    const result = await agent.run("look around");
    expect(n).toBeLessThan(REPEAT_LIMIT + REFUSALS_TO_STOP + CALLS_AFTER_STOP + 3);
    expect(result.finalText).toContain(LOOP_CUT_NOTE);
    expect(result.turns.at(-1)).toEqual({ text: LOOP_CUT_NOTE, tools: [] });
  });
});
