/**
 * The budget bar's feed (redesign A5): after each model call the run sends what it has used so far,
 * so the page can set it against run_budget's estimate while the run works.
 */
import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fauxProvider, fauxAssistantMessage } from "@earendil-works/pi-ai/providers/faux";
import { UserAgent, type AgentStreamEvent } from "../src/agent/agent.js";
import { UserModelService } from "../src/models.js";
import { defaultInstanceConfig } from "../src/config.js";
import { bootstrapUserDir, userPaths } from "../src/paths.js";
import { UserService } from "../src/users.js";

let dataDir: string;
beforeEach(() => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "livespend-"));
  bootstrapUserDir(dataDir, "mia");
});
afterEach(() => {
  try { fs.rmSync(dataDir, { recursive: true, force: true }); } catch { /* watcher races */ }
});

describe("live spend", () => {
  it("a spend event follows every model call, counting up", async () => {
    const users = new UserService(dataDir);
    users.create("admin", "admin", { password: "admin-pass-1" });
    users.create("mia", "user", { password: "test-pass-1" });
    const svc = new UserModelService("mia", userPaths(dataDir, "mia"), defaultInstanceConfig());
    const handle = fauxProvider({ models: [{ id: "faux-agent" }] });
    svc.models.setProvider(handle.provider);
    handle.setResponses([
      () => fauxAssistantMessage([{ type: "toolCall", id: "a", name: "list_dir", arguments: { path: "." } }], { stopReason: "toolUse" }),
      () => fauxAssistantMessage("done"),
    ]);
    const agent = await UserAgent.create("mia", svc, userPaths(dataDir, "mia"), users, defaultInstanceConfig(), { sessionId: "s1" });
    const seen: Extract<AgentStreamEvent, { type: "spend" }>[] = [];
    const res = await agent.run("list the files", { onEvent: (ev) => { if (ev.type === "spend") seen.push(ev); } });
    expect(seen.map((e) => e.calls)).toEqual([1, 2]);
    expect(seen[1]?.tokens ?? 0).toBeGreaterThanOrEqual(seen[0]?.tokens ?? 0);
    // no run_budget in this run: nothing to measure against
    expect(seen.every((e) => e.estimate === undefined)).toBe(true);
    expect(res.spend?.calls).toBe(2);
  });
});
