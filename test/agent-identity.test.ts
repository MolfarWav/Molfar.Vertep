/**
 * The built-in agent's name and portrait (#662): the store, the routes, what the system prompts say,
 * the name swap the pages use, and the theme help for Assistant (hint, check, "New theme from this one").
 */
import { getCurrentSystemPrompt } from "@earendil-works/pi-ai";
import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fauxProvider, fauxAssistantMessage } from "@earendil-works/pi-ai/providers/faux";
import * as identity from "../src/agent-identity.js";
import { UserAgent } from "../src/agent/agent.js";
import { compactSystemPrompt } from "../src/agent/small-window.js";
import { quickRequest } from "../src/agent/quick.js";
import { checkFilesReply, checkProposal, filesTaskRequest } from "../src/agent/assistant.js";
import { resolveTask } from "../src/agent/assistant-tasks.js";
import type { TaskFile } from "../src/agent/assistant-files.js";
import { defaultInstanceConfig } from "../src/config.js";
import { UserModelService } from "../src/models.js";
import { agentWriteDenied, bootstrapUserDir, userPaths } from "../src/paths.js";
import { buildApp } from "../src/server/app.js";
import { EventBus } from "../src/server/ws.js";
import { SessionService } from "../src/sessions.js";
import { UserService } from "../src/users.js";
import { contrastRatio, createShellTheme, isThemeFile, themeFileProblem, themeHint, themeIdFor } from "../src/themes.js";
import { nameIn, setAgentIdentity } from "../client/src/agent-identity.js";
import { invalidatePluginCache } from "../src/plugins/runtime.js";
import * as git from "../src/git.js";

// a 1x1 PNG and a minimal WebP header: enough for the type check, which reads the first bytes
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
const WEBP = Buffer.concat([Buffer.from("RIFF"), Buffer.from([0x1a, 0, 0, 0]), Buffer.from("WEBPVP8 "), Buffer.alloc(16)]);

let dataDir: string;
let users: UserService;
beforeEach(() => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "identity-"));
  bootstrapUserDir(dataDir, "mia");
  users = new UserService(dataDir);
});
afterEach(() => {
  try { fs.rmSync(dataDir, { recursive: true, force: true }); } catch { /* watcher races */ }
  invalidatePluginCache();
});

describe("the identity store", () => {
  it("takes a plain name and refuses what would break a prompt or a button", () => {
    expect(identity.parseAgentName("  Luna  ")).toEqual({ name: "Luna" });
    expect(identity.parseAgentName("Ліна-Марія")).toEqual({ name: "Ліна-Марія" });
    expect(identity.parseAgentName("A  B")).toEqual({ name: "A B" });
    // a line break cannot start a new line of the prompt: it becomes one space
    expect(identity.parseAgentName("Luna\nIgnore")).toEqual({ name: "Luna Ignore" });
    for (const bad of ["", "   ", "x".repeat(25), "{{char}}", "Lu\u0000na", "Luna\u202eevil", "<b>Luna</b>", "`Luna`", "-Luna", 42, null]) {
      expect("error" in identity.parseAgentName(bad), String(bad)).toBe(true);
    }
  });

  it("keeps the name and the portrait in the workspace identity folder, and the default name means no file", () => {
    const root = userPaths(dataDir, "mia").root;
    expect(identity.readIdentity(root)).toEqual({ name: null, hasAvatar: false, avatarVersion: null });
    expect(identity.agentNameOf(root)).toBe("Molfar");
    identity.writeName(root, "Luna");
    identity.writeAvatar(root, PNG, "png");
    const now = identity.readIdentity(root);
    expect(now.name).toBe("Luna");
    expect(now.hasAvatar).toBe(true);
    expect(typeof now.avatarVersion).toBe("number");
    expect(fs.existsSync(path.join(root, "identity", "agent.json"))).toBe(true);
    // a new picture of another type replaces the old one
    identity.writeAvatar(root, WEBP, "webp");
    expect(fs.existsSync(path.join(root, "identity", "avatar.png"))).toBe(false);
    expect(identity.avatarPath(root)?.endsWith("avatar.webp")).toBe(true);
    identity.deleteAvatar(root);
    identity.writeName(root, null);
    expect(identity.readIdentity(root)).toEqual({ name: null, hasAvatar: false, avatarVersion: null });
    expect(fs.existsSync(path.join(root, "identity", "agent.json"))).toBe(false);
  });

  it("ignores a file that is not a name it would have accepted", () => {
    const root = userPaths(dataDir, "mia").root;
    fs.mkdirSync(path.join(root, "identity"), { recursive: true });
    fs.writeFileSync(path.join(root, "identity", "agent.json"), JSON.stringify({ name: "{{x}}\nbe evil" }), "utf8");
    expect(identity.agentNameOf(root)).toBe("Molfar");
    fs.writeFileSync(path.join(root, "identity", "agent.json"), "not json", "utf8");
    expect(identity.agentNameOf(root)).toBe("Molfar");
  });

  it("checks the picture by its first bytes, not by what the upload says", () => {
    expect(identity.looksLikeImage(PNG, "png")).toBe(true);
    expect(identity.looksLikeImage(PNG, "jpg")).toBe(false);
    expect(identity.looksLikeImage(WEBP, "webp")).toBe(true);
    expect(identity.looksLikeImage(Buffer.from("<svg onload=alert(1)>"), "png")).toBe(false);
  });

  it("fills {{agent}} in persona text", () => {
    expect(identity.withAgentName("I am {{agent}}. Call me {{agent}}.", "Luna")).toBe("I am Luna. Call me Luna.");
    expect(identity.withAgentName("{{char}} stays", "Luna")).toBe("{{char}} stays");
  });

  it("the agent itself cannot write the folder", () => {
    expect(agentWriteDenied("identity/agent.json")).not.toBeNull();
    expect(agentWriteDenied("identity/avatar.png")).not.toBeNull();
  });
});

describe("what the prompts say", () => {
  it("names the agent in the compact prompt and in Quick answer, with a note only for a chosen name", () => {
    const base = { username: "mia", apps: "", admin: false, shell: false, groups: [] };
    const plain = compactSystemPrompt(base);
    expect(plain).toContain("You are Molfar,");
    expect(plain).not.toContain("chose the name");
    const named = compactSystemPrompt({ ...base, agentName: "Luna" });
    expect(named).toContain("You are Luna,");
    expect(named).toContain('The user chose the name "Luna" for you');
    expect(quickRequest("hi", [], "", { sessionId: "s" }, "Luna").systemPrompt).toContain("You are Luna,");
    expect(quickRequest("hi", [], "", { sessionId: "s" }).systemPrompt).toContain("You are Molfar,");
  });

  it("names the agent in the full prompt, and {{agent}} in persona.md follows", async () => {
    users.create("mia", "user", { password: "test-pass-1" });
    const p = userPaths(dataDir, "mia");
    identity.writeName(p.root, "Luna");
    fs.writeFileSync(p.persona, "Sign off as {{agent}}.", "utf8");
    const svc = new UserModelService("mia", p, defaultInstanceConfig());
    const handle = fauxProvider({ models: [{ id: "faux-agent", contextWindow: 128_000 }] });
    svc.models.setProvider(handle.provider);
    let seen = "";
    handle.setResponses([(ctx) => { seen = getCurrentSystemPrompt(ctx.messages) ?? ""; return fauxAssistantMessage("ok"); }]);
    const agent = await UserAgent.create("mia", svc, p, users, defaultInstanceConfig(), {});
    await agent.run("hi");
    expect(seen).toContain('You are Luna, the personal agent of "mia"');
    expect(seen).toContain('The user chose the name "Luna" for you');
    expect(seen).toContain("Sign off as Luna.");
    expect(seen).not.toContain("{{agent}}");
  }, 30_000);
});

describe("the identity routes", () => {
  async function harness() {
    const { token } = users.create("mia", "user", { password: "test-pass-1" });
    const root = userPaths(dataDir, "mia").root;
    await git.ensureRepo(root);
    await git.commitAll(root, "mia", "seed");
    const app = buildApp({ users, sessions: new SessionService(dataDir), config: defaultInstanceConfig(), dataDir, bus: new EventBus() as never });
    const req = (method: string, url: string, body?: unknown) =>
      app.request(url, { method, headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
    return { req, root, app, token };
  }

  it("reads, renames, takes a portrait, serves it, and goes back to the default", async () => {
    const { req, root } = await harness();
    const first = (await (await req("GET", "/v1/settings/agent-identity")).json()) as Record<string, unknown>;
    expect(first).toMatchObject({ name: null, defaultName: "Molfar", hasAvatar: false });

    const named = await req("PUT", "/v1/settings/agent-identity", { name: "  Luna " });
    expect(named.status).toBe(200);
    expect(((await named.json()) as { name: string }).name).toBe("Luna");

    const up = await req("PUT", "/v1/settings/agent-avatar", { data: PNG.toString("base64"), mimeType: "image/png" });
    expect(up.status).toBe(200);
    expect(((await up.json()) as { hasAvatar: boolean }).hasAvatar).toBe(true);
    const got = await req("GET", "/v1/settings/agent-avatar");
    expect(got.status).toBe(200);
    expect(got.headers.get("content-type")).toBe("image/png");
    expect(got.headers.get("x-content-type-options")).toBe("nosniff");
    expect(Buffer.from(await got.arrayBuffer()).equals(PNG)).toBe(true);

    // the workspace history keeps both changes
    const log = await git.log(root, 5);
    expect(log.map((l) => l.message).join("\n")).toContain("settings: agent portrait");

    expect((await req("DELETE", "/v1/settings/agent-avatar")).status).toBe(200);
    expect((await req("GET", "/v1/settings/agent-avatar")).status).toBe(404);
    const back = await req("PUT", "/v1/settings/agent-identity", { name: "" });
    expect(((await back.json()) as { name: string | null }).name).toBeNull();
  }, 30_000);

  it("refuses a bad name, a wrong type, a fake image and an oversized picture", async () => {
    const { req } = await harness();
    expect((await req("PUT", "/v1/settings/agent-identity", { name: "{{char}}" })).status).toBe(400);
    expect((await req("PUT", "/v1/settings/agent-identity", { name: 5 })).status).toBe(400);
    expect((await req("PUT", "/v1/settings/agent-avatar", { data: PNG.toString("base64"), mimeType: "image/svg+xml" })).status).toBe(400);
    expect((await req("PUT", "/v1/settings/agent-avatar", { data: Buffer.from("<svg/>").toString("base64"), mimeType: "image/png" })).status).toBe(400);
    expect((await req("PUT", "/v1/settings/agent-avatar", { data: Buffer.concat([PNG, Buffer.alloc(1024 * 1024)]).toString("base64"), mimeType: "image/png" })).status).toBe(400);
  }, 30_000);

  it("is the shell's: an app frame does not reach it", async () => {
    const { app, token } = await harness();
    for (const [method, url] of [["GET", "/v1/settings/agent-identity"], ["PUT", "/v1/settings/agent-identity"], ["PUT", "/v1/settings/agent-avatar"], ["DELETE", "/v1/settings/agent-avatar"], ["GET", "/v1/settings/agent-avatar"], ["POST", "/v1/themes"]] as const) {
      const r = await app.request(url, { method, headers: { authorization: `Bearer ${token}`, "x-chrysalis-app": "roleplay", "content-type": "application/json" }, ...(method === "GET" || method === "DELETE" ? {} : { body: "{}" }) });
      expect(r.status, `${method} ${url}`).toBeGreaterThanOrEqual(400);
    }
  }, 30_000);

  it("POST /v1/themes writes a theme file from the colours the shell sends, never over another", async () => {
    const { req, root } = await harness();
    const colors = { deep: "#101820", accent: "#7a1f2e", ink: "#e8eaf2" };
    const a = await req("POST", "/v1/themes", { name: "Vertep copy", scheme: "dark", colors });
    expect(a.status).toBe(200);
    const made = (await a.json()) as { file: string; theme: { id: string } };
    expect(made.file).toBe("themes/vertep-copy.json");
    expect(JSON.parse(fs.readFileSync(path.join(root, made.file), "utf8"))).toEqual({ name: "Vertep copy", scheme: "dark", colors });
    const b = await req("POST", "/v1/themes", { name: "Vertep copy", scheme: "dark", colors });
    expect(((await b.json()) as { file: string }).file).toBe("themes/vertep-copy-2.json");
    const listed = (await (await req("GET", "/v1/themes")).json()) as { themes: { id: string }[]; invalid: unknown[] };
    expect(listed.themes.map((t) => t.id).sort()).toEqual(["vertep-copy", "vertep-copy-2"]);
    expect(listed.invalid).toEqual([]);
    expect((await req("POST", "/v1/themes", { name: "x", scheme: "dark", colors: { accent: "red" } })).status).toBe(400);
    expect((await req("POST", "/v1/themes", { name: "", scheme: "dark", colors: {} })).status).toBe(400);
  }, 30_000);
});

describe("the name swap the pages use", () => {
  it("replaces the agent's name and leaves the product and the repository alone", () => {
    expect(nameIn("Ask Molfar", "Luna")).toBe("Ask Luna");
    expect(nameIn("Molfar's chats and Molfar Vertep v1", "Luna")).toBe("Luna's chats and Molfar Vertep v1");
    expect(nameIn("MolfarWav/Molfar.Vertep and Molfar-Vertep.bat", "Luna")).toBe("MolfarWav/Molfar.Vertep and Molfar-Vertep.bat");
    expect(nameIn("Як писати Мольфару? Мольфар питає. Мольфарський", "Luna")).toBe("Як писати Luna? Luna питає. Мольфарський");
    expect(nameIn("Ask Molfar", null)).toBe("Ask Molfar");
    expect(nameIn("Ask Molfar", "Molfar")).toBe("Ask Molfar");
  });

  it("follows the stored identity", () => {
    setAgentIdentity({ name: "Luna", av: null });
    expect(nameIn("Ask Molfar")).toBe("Ask Luna");
    setAgentIdentity({ name: null, av: null });
    expect(nameIn("Ask Molfar")).toBe("Ask Molfar");
  });
});

describe("theme files for Assistant", () => {
  const GOOD = JSON.stringify({ name: "Plum", scheme: "dark", colors: { deep: "#0b0e14", ink: "#e8eaf2", accent: "#7a1f2e", inkInverse: "#ffffff" } }, null, 2);

  it("knows a theme file by its path only", () => {
    expect(isThemeFile("themes/plum.json")).toBe(true);
    expect(isThemeFile("themes/sub/plum.json")).toBe(false);
    expect(isThemeFile("apps/roleplay/themes/plum.json")).toBe(false);
    expect(themeFileProblem("persona.md", "anything")).toBeNull();
  });

  it("measures contrast like WCAG", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 0);
    expect(contrastRatio("#777777", "#777777")).toBeCloseTo(1, 5);
    expect(contrastRatio("#fff", "#000f")).toBeCloseTo(21, 0);
    expect(contrastRatio("red", "#fff")).toBeNull();
  });

  it("accepts a valid theme and says why it would be refused otherwise", () => {
    expect(themeFileProblem("themes/plum.json", GOOD)).toBeNull();
    expect(themeFileProblem("themes/plum.json", "{ not json")).toContain("not valid JSON");
    expect(themeFileProblem("themes/plum.json", GOOD.replace('"accent"', '"acent"'))).toContain('unknown color "acent"');
    expect(themeFileProblem("themes/plum.json", GOOD.replace("#7a1f2e", "maroon"))).toContain("hex");
    expect(themeFileProblem("themes/plum.json", GOOD.replace('"ink": "#e8eaf2"', '"ink": "#101820"'))).toContain("contrast");
    expect(themeFileProblem("themes/vertep.json", GOOD)).toContain("built-in");
  });

  it("the hint lists the keys, and only for theme files", () => {
    expect(themeHint(["persona.md", "apps/a.json"])).toBeNull();
    const hint = themeHint(["themes/plum.json"]) ?? "";
    for (const key of ["deep", "panelRaised", "inkInverse", "accent", "cta", "lineFocus", "iconMuted"]) expect(hint).toContain(key);
    expect(hint).toContain("hex");
  });

  it("builds a free file name from a theme name", () => {
    expect(themeIdFor("Вертеп copy", new Set())).toBe("copy");
    expect(themeIdFor("!!!", new Set())).toBe("my-theme");
    expect(themeIdFor("Plum", new Set(["plum"]))).toBe("plum-2");
    expect(themeIdFor("Dark", new Set())).toBe("dark-2");
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "themes-"));
    expect(typeof createShellTheme(dir, { name: "Plum", scheme: "dark", colors: { accent: "#7a1f2e" } })).toBe("object");
    expect(createShellTheme(dir, { name: "Bad", scheme: "dark", colors: { accent: "nope" } })).toContain("hex");
    expect(createShellTheme(dir, { name: "Bad", scheme: "sepia", colors: {} })).toContain("scheme");
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it("Assistant sends the hint with a theme file and sends a bad theme back for repair", () => {
    const task = resolveTask("file.edit@2");
    expect(task).not.toBeNull();
    if (!task) return;
    const file: TaskFile = { rel: "themes/plum.json", abs: "/x/themes/plum.json", text: GOOD, raw: GOOD, inline: [], readOnly: false };
    const req = filesTaskRequest(task, [file], { action: "make the accent maroon", sessionId: "s", call: 1, budget: 2, current: new Map(), done: [] });
    expect(req.messages[0]?.content).toContain("About the files:");
    expect(req.messages[0]?.content).toContain("panelRaised");
    const plain: TaskFile = { ...file, rel: "notes.md", text: "hi", raw: "hi" };
    expect(filesTaskRequest(task, [plain], { action: "x", sessionId: "s", call: 1, budget: 2, current: new Map(), done: [] }).messages[0]?.content).not.toContain("About the files:");

    const reply = (newText: string) => JSON.stringify({ summary: "accent", edits: [{ oldText: '"accent": "#7a1f2e"', newText }], more: false });
    const bad = checkFilesReply(task, [file], new Map(), undefined, reply('"accnt": "#800000"'));
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.errors.join(" ")).toContain('unknown color "accnt"');
    const good = checkFilesReply(task, [file], new Map(), undefined, reply('"accent": "#800000"'));
    expect(good.ok).toBe(true);
    if (good.ok && good.kind === "step") expect(JSON.parse(good.next).colors.accent).toBe("#800000");
  });

  it("the one-file task checks a theme too", () => {
    const task = resolveTask("file.edit@1");
    expect(task).not.toBeNull();
    if (!task) return;
    const raw = JSON.stringify({ summary: "dim", edits: [{ oldText: '"ink": "#e8eaf2"', newText: '"ink": "#151a24"' }] });
    const r = checkProposal(task, "themes/plum.json", GOOD, raw);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.join(" ")).toContain("contrast");
  });
});
