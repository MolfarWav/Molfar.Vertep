/** #622 evidence: a model that makes one tool call per step, serial lookups against one batch. */
import { getCurrentSystemPrompt, getCurrentTools } from "@earendil-works/pi-ai";
import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fauxAssistantMessage, fauxProvider } from "@earendil-works/pi-ai/providers/faux";
import { UserAgent } from "../src/agent/agent.js";
import { estimateTextTokens } from "../src/agent/context-budget.js";
import { UserModelService } from "../src/models.js";
import { defaultInstanceConfig } from "../src/config.js";
import { bootstrapUserDir, ensureWorkspaceAgentsMd, userPaths } from "../src/paths.js";
import { UserService } from "../src/users.js";

let dataDir: string;
let users: UserService;
beforeEach(() => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "batch-agent-"));
  bootstrapUserDir(dataDir, "mia");
  ensureWorkspaceAgentsMd(dataDir, "mia");
  users = new UserService(dataDir);
});
afterEach(() => {
  try { fs.rmSync(dataDir, { recursive: true, force: true }); } catch { /* watcher races */ }
});

type Call = [string, Record<string, unknown>];
const FILES = Array.from({ length: 8 }, (_, i) => `apps/roleplay/data/characters/c${i}/card.json`);

/** Runs the calls one per step; returns what every outgoing request held. */
async function run(calls: Call[]) {
  const p = userPaths(dataDir, "mia");
  for (const [i, file] of FILES.entries()) {
    fs.mkdirSync(path.dirname(path.join(p.root, file)), { recursive: true });
    fs.writeFileSync(path.join(p.root, file), JSON.stringify({ id: `c${i}`, status: i % 4 ? "closed" : "open", description: `PRIVATE-TEXT-${i} `.repeat(200) }));
  }
  const svc = new UserModelService("mia", p, defaultInstanceConfig());
  const handle = fauxProvider({ models: [{ id: "faux-agent", contextWindow: 128_000 }] });
  svc.models.setProvider(handle.provider);
  const requests: { tokens: number; text: string }[] = [];
  const seen = (messages: unknown[]) => {
    const list = messages as never;
    const text = JSON.stringify([getCurrentSystemPrompt(list), getCurrentTools(list), (messages as { role: string }[]).filter((m) => m.role !== "system")]);
    requests.push({ tokens: estimateTextTokens(text), text });
  };
  handle.setResponses([
    ...calls.map(([name, args], i) => (ctx: { messages: unknown[] }) => {
      seen(ctx.messages);
      return fauxAssistantMessage([{ type: "toolCall", id: `call-${i}`, name, arguments: args as never }], { stopReason: "toolUse" });
    }),
    (ctx: { messages: unknown[] }) => {
      seen(ctx.messages);
      return fauxAssistantMessage("2 open");
    },
  ]);
  const agent = await UserAgent.create("mia", svc, p, users, defaultInstanceConfig(), {});
  await agent.run("which cards are open?");
  return { rounds: requests.length, input: requests.reduce((n, r) => n + r.tokens, 0), sent: requests.at(-1)!.text };
}

describe("a model that asks for one tool call at a time", () => {
  it("gets the answer in three requests, with no document in any of them", async () => {
    const serial = await run(FILES.map((file): Call => ["json_get", { path: file, pointers: ["/id", "/status"] }]));
    const batch = await run([
      ["tools_enable", { group: "batch" }],
      [
        "json_batch",
        {
          steps: [{ id: "r", op: "select", sources: FILES, fields: ["/id", "/status"] }, { id: "m", op: "filter", from: "r", field: "/status", equals: "open" }],
          return: { from: "m", fields: ["/id"] },
        },
      ],
    ]);
    expect(serial.rounds).toBe(9);
    expect(batch.rounds).toBe(3);
    expect(batch.sent).toContain('{\\"matched\\":2');
    expect(batch.sent).not.toContain("PRIVATE-TEXT");
    expect(batch.input).toBeLessThan(serial.input);
    console.log(`[#622] rounds ${serial.rounds} -> ${batch.rounds}; estimated input over the run ${serial.input} -> ${batch.input} tokens`);
  });
});
