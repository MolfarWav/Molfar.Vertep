// Run modes (issue #621): the request boundary, the policy, and a quick answer that
// carries nothing an earlier Agent run left behind.
import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fauxAssistantMessage, fauxProvider } from "@earendil-works/pi-ai/providers/faux";
import { UserAgent, sessionFile } from "../src/agent/agent.js";
import { setBuiltinSkillsDir } from "../src/agent/memory.js";
import { guideContents, guideExcerpts, guidePages, NEEDS_AGENT, parsePick, pickRequest, QUICK_LIMITS, quickModel, quickRequest, queryWords, runQuick } from "../src/agent/quick.js";
import { parseRunMode, resolveRunPolicy } from "../src/agent/run-mode.js";
import { defaultInstanceConfig } from "../src/config.js";
import { pageHash } from "../src/guide-pages.js";
import type { GenerateRequest, GenerateResult } from "../src/models.js";
import { UserModelService } from "../src/models.js";
import { bootstrapUserDir, userPaths, type UserPaths } from "../src/paths.js";
import { UserService } from "../src/users.js";

const put = (root: string, rel: string, text: string): void => {
  fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
  fs.writeFileSync(path.join(root, rel), text);
};
const SKILL = (name: string): string => `---\nname: ${name}\ndescription: test\n---\nbody\n`;
const usage = { input: 40, output: 9, cacheRead: 0, cacheWrite: 0, costTotal: 0, priced: false };
/** Tool names a request declares: pi puts them on the transcript's system messages. */
const toolNames = (ctx: { messages: unknown[] }): string[] =>
  (ctx.messages as Array<{ role?: string; toolsAdded?: Array<{ name: string }> }>)
    .filter((m) => m.role === "system")
    .flatMap((m) => (m.toolsAdded ?? []).map((t) => t.name));
const records = (p: UserPaths, id: string) =>
  fs.readFileSync(sessionFile(p, id), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as Record<string, unknown>);

let tmp: string;
let dataDir: string;
let p: UserPaths;
beforeEach(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "run-mode-"));
  dataDir = path.join(tmp, "data");
  p = bootstrapUserDir(dataDir, "mia");
  const builtin = path.join(tmp, "builtin");
  setBuiltinSkillsDir(builtin);
  put(builtin, "vertep-guide/SKILL.md", SKILL("vertep-guide"));
  put(builtin, "vertep-guide/pages/index.md", "# Start here\n\nWelcome to the guide.\n");
  put(builtin, "vertep-guide/pages/models.md", "# Models\n\nModels answer your messages.\n\n## Add a connection\n\nOpen Settings, then Connections, and paste the key.\n\n## Pick a default model\n\nThe star marks the default.\n");
  put(builtin, "vertep-guide/pages/apps.md", "# Apps\n\n## Install an app\n\nOpen the Store.\n");
});
afterEach(() => {
  setBuiltinSkillsDir(null);
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* watcher races */ }
});

describe("run mode at the request boundary", () => {
  it("leaving it out keeps the Agent; unknown values are refused", () => {
    expect(parseRunMode(undefined)).toEqual({ ok: true, mode: "agent" });
    expect(parseRunMode("quick")).toEqual({ ok: true, mode: "quick" });
    expect(parseRunMode("agent")).toEqual({ ok: true, mode: "agent" });
    expect(parseRunMode("assistant")).toEqual({ ok: true, mode: "assistant" });
    expect(parseRunMode("turbo")).toMatchObject({ ok: false, status: 400 });
    expect(parseRunMode(1)).toMatchObject({ ok: false, status: 400 });
  });

  it("the policy only narrows: quick has no tools, no history, one call; plan keeps the agent read-only", () => {
    expect(resolveRunPolicy("quick", "accept")).toEqual({ mode: "quick", tools: "none", history: "none", maxGenerations: 2, writes: false });
    expect(resolveRunPolicy("agent", "plan").writes).toBe(false);
    expect(resolveRunPolicy("agent", "normal")).toMatchObject({ tools: "granted", history: "session", maxGenerations: null, writes: true });
    expect(resolveRunPolicy("assistant", "accept")).toEqual({ mode: "assistant", tools: "none", history: "none", maxGenerations: 7, writes: true });
    expect(resolveRunPolicy("assistant", "plan").writes).toBe(false);
  });
});

describe("guide sections for a quick answer", () => {
  it("picks the sections that share words with the question, heading first", () => {
    const ex = guideExcerpts(p.root, "How do I add a connection key?");
    expect(ex[0]).toMatchObject({ book: "vertep", page: "models", heading: "Add a connection" });
    expect(ex.some((e) => e.page === "apps")).toBe(false);
  });

  it("finds nothing for a question with no matching words, and stays inside the budget", () => {
    expect(guideExcerpts(p.root, "zzz qqq")).toEqual([]);
    put(path.join(tmp, "builtin"), "vertep-guide/pages/long.md", `# Long\n\n${"connection ".repeat(3000)}\n`);
    const ex = guideExcerpts(p.root, "connection");
    expect(ex.length).toBeLessThanOrEqual(QUICK_LIMITS.excerpts);
    expect(ex.reduce((n, e) => n + e.text.length, 0)).toBeLessThanOrEqual(QUICK_LIMITS.excerptChars + QUICK_LIMITS.excerpts);
  });

  it("reads a current translation too, so a question in Ukrainian finds its page", () => {
    put(path.join(tmp, "builtin"), "vertep-guide/l10n/uk/models.md", "# Моделі\n\n## Додати підключення\n\nВідкрийте Налаштування.\n");
    // the translation's source hash is wrong: it is stale, so English is served and nothing Ukrainian matches
    expect(guideExcerpts(p.root, "як додати підключення", "uk")).toEqual([]);
    const en = fs.readFileSync(path.join(tmp, "builtin", "vertep-guide/pages/models.md"), "utf8");
    put(path.join(tmp, "builtin"), "vertep-guide/l10n/uk/models.md", `<!-- source: ${pageHash(en)} -->\n# Моделі\n\n## Додати підключення\n\nВідкрийте Налаштування.\n`);
    expect(guideExcerpts(p.root, "як додати підключення", "uk")[0]).toMatchObject({ page: "models", heading: "Додати підключення" });
  });

  it("Ukrainian word endings match: agenta finds agenty, stop words and greetings do not count", () => {
    put(path.join(tmp, "builtin"), "vertep-guide/pages/forge.md", "# Forge\n\n## Agents\n\nMake one in the editor.\n");
    const en = fs.readFileSync(path.join(tmp, "builtin", "vertep-guide/pages/forge.md"), "utf8");
    put(path.join(tmp, "builtin"), "vertep-guide/l10n/uk/forge.md", `<!-- source: ${pageHash(en)} -->\n# Кузня\n\n## Агенти\n\nСтворіть у редакторі.\n`);
    expect(guideExcerpts(p.root, "як створити агента?", "uk")[0]).toMatchObject({ page: "forge", heading: "Агенти" });
    expect(queryWords("привіт, як ти можеш мені допомогти?")).toEqual(["допомогти"]);
    expect(queryWords("пам’ять")).toEqual(["пам'ять"]);
  });

  it("the contents list every page with its headings; they drop when the list is too long", () => {
    const pages = guidePages(p.root);
    expect(pages.map((x) => `${x.book}/${x.page}`).sort()).toEqual(["vertep/apps", "vertep/index", "vertep/models"]);
    const toc = guideContents(pages);
    expect(toc).toContain("- vertep/models: Models — Add a connection · Pick a default model");
    const [first] = pages;
    if (!first) throw new Error("no page");
    const many = Array.from({ length: 200 }, (_, i) => ({ ...first, page: `p${i}`, headings: ["a long heading here", "and another one"] }));
    const short = guideContents(many);
    expect(short.length).toBeLessThanOrEqual(QUICK_LIMITS.contentsChars);
    expect(short).not.toContain("a long heading");
  });

  it("the pick reads only real page ids, in order, at most the limit", () => {
    const pages = guidePages(p.root);
    expect(parsePick("vertep/models\nvertep/nope\nVERTEP/apps", pages)).toEqual(["vertep/models", "vertep/apps"]);
    expect(parsePick("NONE", pages)).toEqual([]);
    expect(parsePick("vertep/models, vertep/apps, vertep/index, vertep/models", pages).length).toBeLessThanOrEqual(QUICK_LIMITS.pages);
  });

  it("both requests hold the message and the guide only: no history, no tools", () => {
    const pages = guidePages(p.root);
    const pick = pickRequest("add a connection", guideContents(pages), { sessionId: "s1" });
    expect(pick.messages).toEqual([{ role: "user", content: "add a connection" }]);
    expect(pick.tools).toBeUndefined();
    expect(pick.systemPrompt).toContain("vertep/models: Models");
    expect(pick.systemPrompt).not.toContain("paste the key");
    const req = quickRequest("add a connection", pages.filter((x) => x.page === "models"), guideContents(pages, false), { sessionId: "s1" });
    expect(req.messages).toEqual([{ role: "user", content: "add a connection" }]);
    expect(req.tools).toBeUndefined();
    expect(req.sessionId).toBe("s1-quick");
    // the page is read whole, every section of it
    expect(req.systemPrompt).toContain("paste the key");
    expect(req.systemPrompt).toContain("The star marks the default.");
    expect(req.systemPrompt).not.toContain("Open the Store.");
  });
});

describe("a quick answer", () => {
  const fakeGenerate = (text: string, seen: GenerateRequest[] = []) =>
    async (req: GenerateRequest): Promise<GenerateResult> => {
      seen.push(req);
      return { text, model: "faux/a", usage };
    };

  it("picks pages, answers from them whole, and saves the run marked quick, so the chat keeps it", async () => {
    const seen: GenerateRequest[] = [];
    const replies = ["vertep/models", "Settings, then Connections."];
    const generate = async (req: GenerateRequest): Promise<GenerateResult> => {
      seen.push(req);
      return { text: replies[seen.length - 1] ?? "", model: "faux/a", usage };
    };
    const r = await runQuick({ generate, paths: p, sessionId: "q1", message: "where do I put my key?" });
    expect(seen.length).toBe(2);
    expect(seen[1]?.systemPrompt).toContain("The star marks the default.");
    expect(r).toMatchObject({ runMode: "quick", finalText: "Settings, then Connections.", toolTrace: [], spend: { calls: 2, cost: null, input: 80 }, guidePages: ["vertep/models"] });
    const recs = records(p, "q1");
    expect(recs.map((x) => x.type)).toEqual(["start", "run"]);
    expect(recs[1]).toMatchObject({ runMode: "quick", user: "where do I put my key?", tools: [] });
  });

  it("a pick with no page id falls back to the word match", async () => {
    const seen: GenerateRequest[] = [];
    const r = await runQuick({ generate: fakeGenerate("I think the models page", seen), paths: p, sessionId: "q0", message: "how do I add a connection?" });
    expect(seen.length).toBe(2);
    expect(r.guidePages?.[0]).toBe("vertep/models");
    expect(seen[1]?.systemPrompt).toContain("paste the key");
  });

  it("a request that needs the workspace comes back as a switch to Agent, with the reason", async () => {
    const r = await runQuick({ generate: fakeGenerate(`${NEEDS_AGENT} it has to edit the card file.`), paths: p, sessionId: "q2", message: "fix my card" });
    expect(r.needsAgent).toBe(true);
    expect(r.finalText).toBe("it has to edit the card file.");
    // saved too, so the reply keeps its "Ask again as Agent" after a reload
    expect(records(p, "q2")[1]).toMatchObject({ runMode: "quick", needsAgent: true });
  });

  it("Stop during the call: reported as stopped, nothing saved but the chat's start", async () => {
    const abort = new AbortController();
    const r = await runQuick({
      generate: async (req) => {
        abort.abort();
        expect(req.signal?.aborted).toBe(true);
        return { text: "", model: "faux/a", usage };
      },
      paths: p,
      sessionId: "q3",
      message: "hello",
      signal: abort.signal,
    });
    expect(r.stopped).toBe(true);
    expect(r.error).toBeUndefined();
    expect(records(p, "q3").map((x) => x.type)).toEqual(["start"]);
  });

  it("after an Agent run the quick request carries none of its tool results; Agent comes back with its tools", async () => {
    const users = new UserService(dataDir);
    users.create("admin", "admin", { password: "admin-pass-1" });
    users.create("mia", "user", { password: "test-pass-1" });
    const svc = new UserModelService("mia", userPaths(dataDir, "mia"), defaultInstanceConfig());
    const handle = fauxProvider({ models: [{ id: "faux-a" }] });
    svc.models.setProvider(handle.provider);
    put(p.root, "notes.txt", "SENTINEL-FROM-A-TOOL-RESULT");

    handle.setResponses([
      fauxAssistantMessage([{ type: "toolCall", id: "tc1", name: "read_file", arguments: { path: "notes.txt" } }], { stopReason: "toolUse" }),
      fauxAssistantMessage("The notes hold a sentinel."),
    ]);
    const agent = await UserAgent.create("mia", svc, p, users, defaultInstanceConfig());
    await agent.run("read notes.txt");
    expect(JSON.stringify(records(p, agent.sessionId))).toContain("SENTINEL-FROM-A-TOOL-RESULT");

    let quickPayload = "";
    let quickTools = -1;
    handle.setResponses([
      (ctx) => {
        quickPayload = JSON.stringify(ctx);
        quickTools = toolNames(ctx).length;
        return fauxAssistantMessage("vertep/models");
      },
      (ctx) => {
        quickPayload += JSON.stringify(ctx);
        quickTools += toolNames(ctx).length;
        return fauxAssistantMessage("Quick answer.");
      },
    ]);
    // the same model the Agent run used, not whatever generate() would default to
    const model = await quickModel(svc, "mia", p, defaultInstanceConfig(), null);
    expect(model).toBe(agent.model.ref);
    const q = await runQuick({ generate: (req, onDelta) => svc.generate(req, onDelta), paths: p, sessionId: agent.sessionId, message: "what is a model?", model });
    expect(q.finalText).toBe("Quick answer.");
    expect(quickTools).toBe(0);
    expect(quickPayload).not.toContain("SENTINEL-FROM-A-TOOL-RESULT");
    expect(quickPayload).not.toContain("read notes.txt");
    expect(quickPayload).not.toContain("read_file");

    // back to Agent in the same chat: its tools return, and it sees the quick exchange
    let agentTools: string[] = [];
    let agentPayload = "";
    handle.setResponses([
      (ctx) => {
        agentTools = toolNames(ctx);
        agentPayload = JSON.stringify(ctx.messages);
        return fauxAssistantMessage("Back.");
      },
    ]);
    const again = await UserAgent.create("mia", svc, p, users, defaultInstanceConfig(), { sessionId: agent.sessionId });
    await again.run("and now?");
    expect(agentTools).toContain("read_file");
    expect(agentPayload).toContain("Quick answer.");
    expect(agentPayload).toContain("what is a model?");
  }, 30_000);

  it("a quick reply that only said \"needs Agent\" is left out of the Agent's history", async () => {
    const users = new UserService(dataDir);
    users.create("admin", "admin", { password: "admin-pass-1" });
    users.create("mia", "user", { password: "test-pass-1" });
    const svc = new UserModelService("mia", userPaths(dataDir, "mia"), defaultInstanceConfig());
    const handle = fauxProvider({ models: [{ id: "faux-a" }] });
    svc.models.setProvider(handle.provider);
    await runQuick({ generate: fakeGenerate(`${NEEDS_AGENT} it has to edit the card file.`), paths: p, sessionId: "q9", message: "fix my card" });
    let agentPayload = "";
    handle.setResponses([
      (ctx) => {
        agentPayload = JSON.stringify(ctx.messages);
        return fauxAssistantMessage("Done.");
      },
    ]);
    const agent = await UserAgent.create("mia", svc, p, users, defaultInstanceConfig(), { sessionId: "q9" });
    await agent.run("fix my card");
    expect(agentPayload).not.toContain("it has to edit the card file.");
  }, 30_000);
});

describe("POST /v1/agent runMode", () => {
  it("refuses an unknown mode, and an Assistant run with no known task, before any run", async () => {
    const { buildApp } = await import("../src/server/app.js");
    const { SessionService } = await import("../src/sessions.js");
    const { EventBus } = await import("../src/server/ws.js");
    const users = new UserService(dataDir);
    users.create("admin", "admin", { password: "admin-pass-1" });
    const { token } = users.create("mia", "user", { password: "test-pass-1" });
    const app = buildApp({ users, sessions: new SessionService(dataDir), config: defaultInstanceConfig(), dataDir, bus: new EventBus() as never });
    const post = (body: unknown) =>
      app.request("/v1/agent", { method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify(body) });
    expect((await post({ message: "hi", runMode: "turbo" })).status).toBe(400);
    const noTask = await post({ message: "hi", runMode: "assistant" });
    expect(noTask.status).toBe(400);
    expect(await noTask.json()).toMatchObject({ failure: "unsupported" });
    expect((await post({ message: "hi", runMode: "assistant", task: "file.delete@1" })).status).toBe(400);
    expect((await post({ message: "hi", runMode: "assistant", task: "file.edit@9" })).status).toBe(400);
    expect(fs.existsSync(path.join(p.root, "agent", "sessions")) ? fs.readdirSync(path.join(p.root, "agent", "sessions")) : []).toEqual([]);
  });
});
