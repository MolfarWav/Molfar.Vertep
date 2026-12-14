/**
 * A4: every ask names the step that waits on it. An approval (accept-mode shell) carries the bash
 * call's id and kind "approval"; ask_user carries its own call id and kind "question". The page uses
 * both to draw the approval inside the step instead of above the composer.
 */
import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fauxProvider, fauxAssistantMessage } from "@earendil-works/pi-ai/providers/faux";
import type { AskRequest } from "../src/agent/tools.js";
import { UserAgent } from "../src/agent/agent.js";
import { UserModelService } from "../src/models.js";
import { defaultInstanceConfig } from "../src/config.js";
import { bootstrapUserDir, userPaths } from "../src/paths.js";
import { UserService } from "../src/users.js";
import { invalidatePluginCache } from "../src/plugins/runtime.js";
import { defaultSandboxConfig, type SandboxRunner } from "../src/sandbox/index.js";
import { stepAsk } from "../src/agent/ask-step.js";
import { buildUserTools } from "../src/agent/tools.js";

function testSandbox(): SandboxRunner {
  return {
    config: { ...defaultSandboxConfig(), provider: "browser" },
    enabled: true,
    status: () => ({ provider: "browser", available: true, reason: "test", running: 0, unsafe: false, isolation: "wasm" }),
    run: async (_u, _r, input) => ({ exitCode: 0, stdout: `${input.command}\n`, stderr: "", timedOut: false, truncated: false, provider: "browser" }),
  };
}

let dataDir: string;
beforeEach(() => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "askstep-"));
});
afterEach(() => {
  try { fs.rmSync(dataDir, { recursive: true, force: true }); } catch { /* watcher races */ }
  invalidatePluginCache();
});

describe("ask names its step (A4)", () => {
  it("an approval carries the waiting tool call; ask_user is a question with its own call id", async () => {
    const users = new UserService(dataDir);
    users.create("admin", "admin", { password: "admin-pass-1" });
    users.create("kim", "user", { password: "test-pass-1" });
    bootstrapUserDir(dataDir, "kim");
    const svc = new UserModelService("kim", userPaths(dataDir, "kim"), defaultInstanceConfig());
    const handle = fauxProvider({ models: [{ id: "faux-agent" }] });
    handle.setResponses([
      fauxAssistantMessage([{ type: "toolCall", id: "sh1", name: "bash", arguments: { command: "echo hi" } }], { stopReason: "toolUse" }),
      fauxAssistantMessage([{ type: "toolCall", id: "q1", name: "ask_user", arguments: { question: "Which one?" } }], { stopReason: "toolUse" }),
      fauxAssistantMessage("done"),
    ]);
    svc.models.setProvider(handle.provider);
    const asked: AskRequest[] = [];
    const agent = await UserAgent.create("kim", svc, userPaths(dataDir, "kim"), users, defaultInstanceConfig(), {
      mode: "accept",
      sandbox: testSandbox(),
      ask: async (q) => {
        asked.push(q);
        return q.kind === "approval" ? "Run it" : "the first";
      },
    });
    const result = await agent.run("run it then ask");
    expect(result.finalText).toContain("done");
    expect(asked).toHaveLength(2);
    expect(asked[0]).toMatchObject({ kind: "approval", toolCallId: "sh1", question: "Run this shell command?" });
    expect(asked[1]).toMatchObject({ kind: "question", toolCallId: "q1", question: "Which one?" });
  }, 30_000);

  it("outside a tool call nothing is invented; an explicit kind wins", async () => {
    const seen: AskRequest[] = [];
    const ask = stepAsk(async (q) => {
      seen.push(q);
      return "";
    });
    await ask({ question: "loose" });
    await ask({ question: "given", kind: "approval" });
    expect(seen[0]).toEqual({ question: "loose", kind: "question" });
    expect(seen[1]).toEqual({ question: "given", kind: "approval" });
  });

  it("Skip and explain: a shell no with words passes them to the model", async () => {
    const p = bootstrapUserDir(dataDir, "lee");
    const tools = buildUserTools("lee", p, { dataDir: p.root, acceptShell: true, sandbox: testSandbox(), ask: async () => "use the build script instead" });
    const bash = tools.find((t) => t.name === "bash")!;
    const r = (await bash.execute("t1", { command: "rm -rf dist" })) as { content: { text: string }[] };
    expect(r.content[0]!.text).toContain("declined");
    expect(r.content[0]!.text).toContain("They said: use the build script instead");
    const plain = (await buildUserTools("lee", p, { dataDir: p.root, acceptShell: true, sandbox: testSandbox(), ask: async () => "Skip" })
      .find((t) => t.name === "bash")!
      .execute("t2", { command: "ls" })) as { content: { text: string }[] };
    expect(plain.content[0]!.text).not.toContain("They said");
  });
});
