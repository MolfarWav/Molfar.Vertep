/**
 * A run the person stopped says so (redesign plan F2): the run record keeps `stopped`, and the
 * chat's message carries it even when the stop came before any text, so it does not read as a
 * finished answer or as silence.
 */
import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fauxProvider, fauxAssistantMessage } from "@earendil-works/pi-ai/providers/faux";
import { UserAgent } from "../src/agent/agent.js";
import { UserModelService } from "../src/models.js";
import { defaultInstanceConfig } from "../src/config.js";
import { bootstrapUserDir, userPaths } from "../src/paths.js";
import { UserService } from "../src/users.js";
import { msgsFromRuns, runInfo } from "../client-agent/src/runs.js";
import type { EngineRun } from "../client-agent/src/api.js";

let dataDir: string;
beforeEach(() => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "agentstop-"));
  bootstrapUserDir(dataDir, "mia");
});
afterEach(() => {
  try { fs.rmSync(dataDir, { recursive: true, force: true }); } catch { /* watcher races */ }
});

function sessionRuns(id: string): EngineRun[] {
  const root = userPaths(dataDir, "mia").root;
  const file = fs.readdirSync(root, { recursive: true }).map(String).find((f) => f.endsWith(`${id}.jsonl`));
  if (!file) return [];
  return fs.readFileSync(path.join(root, file), "utf8").trim().split("\n").map((l) => JSON.parse(l) as EngineRun).filter((r) => r.type === "run");
}

describe("a stopped run", () => {
  it("is saved as stopped and shows as stopped in the chat", async () => {
    const users = new UserService(dataDir);
    users.create("admin", "admin", { password: "admin-pass-1" });
    users.create("mia", "user", { password: "test-pass-1" });
    const svc = new UserModelService("mia", userPaths(dataDir, "mia"), defaultInstanceConfig());
    const handle = fauxProvider({ models: [{ id: "faux-agent" }] });
    svc.models.setProvider(handle.provider);
    let agent: UserAgent | null = null;
    handle.setResponses([
      () => {
        agent!.stop();
        return fauxAssistantMessage([{ type: "toolCall", id: "a", name: "list_dir", arguments: { path: "." } }], { stopReason: "toolUse" });
      },
      () => fauxAssistantMessage("never reached"),
    ]);
    agent = await UserAgent.create("mia", svc, userPaths(dataDir, "mia"), users, defaultInstanceConfig(), { sessionId: "s1" });
    const res = await agent.run("list the files");
    expect(res.stopped).toBe(true);
    expect(runInfo(res).stopped).toBe(true);

    const runs = sessionRuns("s1");
    expect(runs.length).toBe(1);
    expect(runs[0]?.stopped).toBe(true);
    const reply = msgsFromRuns(runs).find((m) => m.role === "assistant");
    expect(reply?.stopped).toBe(true);
  });

  it("a finished run carries no stop mark", async () => {
    const users = new UserService(dataDir);
    users.create("admin", "admin", { password: "admin-pass-1" });
    users.create("mia", "user", { password: "test-pass-1" });
    const svc = new UserModelService("mia", userPaths(dataDir, "mia"), defaultInstanceConfig());
    const handle = fauxProvider({ models: [{ id: "faux-agent" }] });
    svc.models.setProvider(handle.provider);
    handle.setResponses([() => fauxAssistantMessage("done")]);
    const agent = await UserAgent.create("mia", svc, userPaths(dataDir, "mia"), users, defaultInstanceConfig(), { sessionId: "s2" });
    await agent.run("hi");
    const runs = sessionRuns("s2");
    expect(runs[0]?.stopped).toBeUndefined();
    expect(msgsFromRuns(runs).find((m) => m.role === "assistant")?.stopped).toBeUndefined();
  });

  it("a model call that failed keeps why in the record, and the chat says it after a reload (#627)", async () => {
    const users = new UserService(dataDir);
    users.create("admin", "admin", { password: "admin-pass-1" });
    users.create("mia", "user", { password: "test-pass-1" });
    const svc = new UserModelService("mia", userPaths(dataDir, "mia"), defaultInstanceConfig());
    const handle = fauxProvider({ models: [{ id: "faux-agent" }] });
    svc.models.setProvider(handle.provider);
    handle.setResponses([() => fauxAssistantMessage("", { stopReason: "error", errorMessage: '400: {"message":"This key has no credit left","code":400}' })]);
    const agent = await UserAgent.create("mia", svc, userPaths(dataDir, "mia"), users, defaultInstanceConfig(), { sessionId: "s3" });
    const res = await agent.run("hi");
    expect(res.error).toBe("This key has no credit left");
    const runs = sessionRuns("s3");
    expect(runs[0]?.error).toBe("This key has no credit left");
    const msgs = msgsFromRuns(runs);
    expect(msgs.map((m) => m.role)).toEqual(["user", "assistant"]);
    expect(msgs[1]?.failed).toBe("This key has no credit left");
  });

  it("a stop before any text still leaves a line in the chat", () => {
    const runs: EngineRun[] = [{ type: "run", at: 1, user: "go", assistant: "", turns: [{ tools: [] }], stopped: true }];
    const msgs = msgsFromRuns(runs);
    expect(msgs.map((m) => m.role)).toEqual(["user", "assistant"]);
    expect(msgs[1]?.stopped).toBe(true);
  });
});
