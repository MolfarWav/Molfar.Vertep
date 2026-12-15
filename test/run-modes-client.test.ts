// The page's side of run modes (#621, #627): where the model runs, the spend line, which
// inspector entries belong to a chat, and how saved runs of each mode come back.
import { describe, expect, it } from "bun:test";
import type { EngineRun } from "../client-agent/src/api.js";
import { inChat } from "../client-agent/src/inspector-filter.js";
import { locationKey, runLocation } from "../client-agent/src/run-location.js";
import { msgsFromRuns, runInfo } from "../client-agent/src/runs.js";
import { hasSpend, spendLabel } from "../client-agent/src/spend-label.js";
import { modelLocation } from "../src/models.js";

describe("where the model runs", () => {
  it("the engine reads it from the endpoint: a local address is this machine, any other is the cloud", () => {
    expect(modelLocation("http://localhost:11434/v1")).toBe("local");
    expect(modelLocation("http://127.0.0.1:1234/v1")).toBe("local");
    expect(modelLocation("https://api.example.com/v1")).toBe("remote");
    expect(modelLocation(undefined)).toBeNull();
    expect(modelLocation("not a url")).toBeNull();
  });

  it("the page shows it for a picked model; Auto and a model it does not know are not known", () => {
    const models = [
      { provider: "ollama", modelId: "qwen", location: "local" as const },
      { provider: "cloud", modelId: "big", location: "remote" as const },
      { provider: "old", modelId: "x" },
    ];
    expect(runLocation(models, "ollama/qwen")).toBe("local");
    expect(runLocation(models, "cloud/big")).toBe("remote");
    expect(runLocation(models, "old/x")).toBeNull();
    expect(runLocation(models, null)).toBeNull();
    expect(runLocation(models, "gone/y")).toBeNull();
    expect(locationKey(null)).toBe("unknown");
  });
});

describe("the spend line", () => {
  const base = { input: 9000, output: 3000, cacheRead: 0, cacheWrite: 0, cost: 0.012 };
  it("counts model calls, tool calls, tokens and the price", () => {
    expect(spendLabel({ ...base, calls: 2, toolCalls: 6 }, true)).toBe("2 model calls · 6 tool calls · 12.0k tok · $0.012");
    expect(spendLabel({ ...base, calls: 1, toolCalls: 0 }, false)).toBe("1 model call · 0 tool calls · 12.0k tok");
  });

  it("says usage was not reported instead of 0 tok, and an old run keeps just its tokens", () => {
    expect(spendLabel({ input: 0, output: 0, cacheRead: 0, cacheWrite: 0, cost: null, calls: 1, toolCalls: 0 }, true)).toBe("1 model call · 0 tool calls · usage not reported");
    expect(hasSpend({ input: 0, output: 0, cacheRead: 0, cacheWrite: 0, cost: null, calls: 1 })).toBe(true);
    expect(hasSpend({ input: 0, output: 0, cacheRead: 0, cacheWrite: 0, cost: null })).toBe(false);
    expect(spendLabel({ ...base, cost: null }, true)).toBe("12.0k tok");
  });
});

describe("inspector entries of a chat", () => {
  it("a quick answer and an Assistant task belong to their chat; other chats and apps do not", () => {
    expect(inChat({ source: "agent", sessionId: "c1", runMode: "agent", chatId: "c1" }, "c1")).toBe(true);
    expect(inChat({ source: "agent-quick", sessionId: "c1-quick", runMode: "quick", chatId: "c1" }, "c1")).toBe(true);
    expect(inChat({ source: "agent-assistant", sessionId: "c1-assistant", runMode: "assistant", chatId: "c1" }, "c1")).toBe(true);
    expect(inChat({ source: "agent-assistant", sessionId: "c2-assistant", runMode: "assistant", chatId: "c2" }, "c1")).toBe(false);
    // an entry saved before modes: only the agent's own requests
    expect(inChat({ source: "agent", sessionId: "c1" }, "c1")).toBe(true);
    expect(inChat({ source: "chat", sessionId: "c1" }, "c1")).toBe(false);
    expect(inChat({ source: "agent", sessionId: "c1" }, null)).toBe(false);
  });
});

describe("saved runs of each mode", () => {
  it("a chat from before run modes loads as it did: no mode marks, no spend line", () => {
    const runs = [{ type: "run", at: 1, user: "hi", assistant: "hello", tools: [] }] as unknown as EngineRun[];
    const msgs = msgsFromRuns(runs);
    expect(msgs.map((m) => m.role)).toEqual(["user", "assistant"]);
    const a = msgs[1];
    expect(a?.quick).toBeUndefined();
    expect(a?.assistant).toBeUndefined();
    expect(a?.spend).toBeUndefined();
  });

  it("an Assistant run comes back with how it ended; one that needs Agent offers it", () => {
    const runs = [
      { type: "run", at: 1, user: "@a.md fix", assistant: "Applied to a.md.", tools: [], runMode: "assistant", task: "file.edit@1", outcome: "applied" },
      { type: "run", at: 2, user: "@a.md redo all", assistant: "Too big.", tools: [], runMode: "assistant", task: "file.edit@1", outcome: "needsAgent", needsAgent: true },
    ] as unknown as EngineRun[];
    const msgs = msgsFromRuns(runs);
    expect(msgs[1]?.assistant).toBe("applied");
    expect(msgs[3]).toMatchObject({ assistant: "needsAgent", needsAgent: true });
    expect(runInfo({ runMode: "assistant" }).assistant).toBe("failed");
    expect(runInfo({ runMode: "quick" })).toMatchObject({ quick: true });
  });
});
