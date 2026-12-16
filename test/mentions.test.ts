import { describe, expect, it } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { findMentionables, mentionedFiles } from "../src/agent/mentions.js";

function workspace(): { root: string; apps: string } {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "mentions-"));
  const apps = path.join(root, "apps");
  const data = path.join(apps, "roleplay", "data");
  const write = (rel: string, doc: unknown) => {
    const abs = path.join(data, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, typeof doc === "string" ? doc : JSON.stringify(doc));
  };
  write("characters/ember/card.json", { spec: "chara_card_v2", name: "Ember", description: "A fox spirit." });
  write("characters/old-import/card.json", { spec: "chara_card_v3", data: { name: "Вартова Вежі" } });
  write("characters/broken/card.json", "{ not json");
  write("lorebooks/harbour.json", { id: "harbour", name: "Harbour Town", entries: [] });
  write("lorebooks/_example.json", { id: "_example", name: "Template", entries: [] });
  write("presets/default.json", { name: "Default", prompts: [] });
  return { root, apps };
}

describe("findMentionables", () => {
  it("lists characters, lorebooks and presets by name, characters first, templates left out", () => {
    const { root, apps } = workspace();
    const all = findMentionables(root, apps, "");
    // names sort by the runtime's locale; the kinds keep their order
    expect(all.map((m) => m.kind)).toEqual(["character", "character", "character", "lorebook", "preset"]);
    expect(all.map((m) => m.name).sort()).toEqual(["Default", "Ember", "Harbour Town", "broken", "Вартова Вежі"]);
    expect(all.find((m) => m.name === "Ember")?.path).toBe("apps/roleplay/data/characters/ember/card.json");
  });

  it("matches the name or the id, any case, Cyrillic included", () => {
    const { root, apps } = workspace();
    expect(findMentionables(root, apps, "harb").map((m) => m.path)).toEqual(["apps/roleplay/data/lorebooks/harbour.json"]);
    expect(findMentionables(root, apps, "вежі").map((m) => m.name)).toEqual(["Вартова Вежі"]);
    expect(findMentionables(root, apps, "OLD-IMPORT").map((m) => m.name)).toEqual(["Вартова Вежі"]);
  });

  it("sees a renamed character on the next call", () => {
    const { root, apps } = workspace();
    expect(findMentionables(root, apps, "ember")).toHaveLength(1);
    const card = path.join(apps, "roleplay", "data", "characters", "ember", "card.json");
    fs.writeFileSync(card, JSON.stringify({ spec: "chara_card_v2", name: "Cinder the Fox", description: "Renamed, longer." }));
    expect(findMentionables(root, apps, "cinder").map((m) => m.name)).toEqual(["Cinder the Fox"]);
  });

  it("lists personas, groups, worlds, agents, chats and Litopys records, and keeps one kind on request", () => {
    const { root, apps } = workspace();
    const data = path.join(apps, "roleplay", "data");
    const write = (rel: string, doc: unknown) => {
      fs.mkdirSync(path.dirname(path.join(data, rel)), { recursive: true });
      fs.writeFileSync(path.join(data, rel), typeof doc === "string" ? doc : JSON.stringify(doc));
    };
    write("personas/me.json", { name: "Rowan" });
    write("groups/g1.json", { name: "The Crew" });
    write("world/library/w-1.json", { v: 1, id: "w-1", name: "Saltmarsh" });
    write("world/library/w-2.draft.json", { name: "Half built" });
    write("agents/mood.vertep-agent.json", { format: "vertep-canvas", kind: "agent", title: "t", agent: { name: "Mood tracker" } });
    write("chats/c1.meta.json", { title: "Night at the docks" });
    write("chats/c1.jsonl", '{"id":"m1","role":"user","text":"hi"}\n');
    write("chats/c2.meta.json", { title: "No messages yet" });
    write("litopys/chats/c1.json", { chapters: [] });
    const all = findMentionables(root, apps, "");
    const byKind = (k: string) => all.filter((m) => m.kind === k).map((m) => [m.name, m.path]);
    expect(byKind("persona")).toEqual([["Rowan", "apps/roleplay/data/personas/me.json"]]);
    expect(byKind("group")).toEqual([["The Crew", "apps/roleplay/data/groups/g1.json"]]);
    expect(byKind("world")).toEqual([["Saltmarsh", "apps/roleplay/data/world/library/w-1.json"]]);
    expect(byKind("agent")).toEqual([["Mood tracker", "apps/roleplay/data/agents/mood.vertep-agent.json"]]);
    expect(byKind("chat")).toEqual([["Night at the docks", "apps/roleplay/data/chats/c1.jsonl"]]);
    expect(byKind("chronicle")).toEqual([["Night at the docks", "apps/roleplay/data/litopys/chats/c1.json"]]);
    expect(findMentionables(root, apps, "", 30, "chat").map((m) => m.kind)).toEqual(["chat"]);
    expect(findMentionables(root, apps, "docks", 30, "chronicle")).toHaveLength(1);
  });

  it("gives every kind its share of an unfiltered list", () => {
    const { root, apps } = workspace();
    const data = path.join(apps, "roleplay", "data");
    for (let i = 0; i < 40; i++) {
      fs.mkdirSync(path.join(data, "characters", `c${i}`), { recursive: true });
      fs.writeFileSync(path.join(data, "characters", `c${i}`, "card.json"), JSON.stringify({ name: `Char ${i}` }));
    }
    const all = findMentionables(root, apps, "");
    expect(all.filter((m) => m.kind === "character")).toHaveLength(12);
    expect(all.some((m) => m.kind === "lorebook") && all.some((m) => m.kind === "preset")).toBe(true);
    expect(findMentionables(root, apps, "", 60, "character")).toHaveLength(43);
  });

  it("is empty without apps", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "mentions-none-"));
    expect(findMentionables(root, path.join(root, "apps"), "")).toEqual([]);
  });
});

describe("mentionedFiles", () => {
  it("inlines a small file and shows only the shape of a big JSON file", () => {
    const { root, apps } = workspace();
    const card = path.join(apps, "roleplay", "data", "characters", "ember", "card.json");
    fs.writeFileSync(card, JSON.stringify({ spec: "chara_card_v2", name: "Ember", avatar: `data:image/png;base64,${"A".repeat(40_000)}` }));
    const files = mentionedFiles(root, "fix @apps/roleplay/data/characters/ember/card.json and @apps/roleplay/data/presets/default.json.");
    expect(files.map((f) => f.path)).toEqual(["apps/roleplay/data/characters/ember/card.json", "apps/roleplay/data/presets/default.json"]);
    const [big, small] = files;
    expect(big!.text).toContain("- avatar: string, 40022 chars");
    expect(big!.text).toContain("json_get");
    expect(big!.text).not.toContain("AAAA");
    expect(small!.text).toBe(JSON.stringify({ name: "Default", prompts: [] }));
  });

  it("falls back to the text head when a big .json file does not parse", () => {
    const { root } = workspace();
    fs.writeFileSync(path.join(root, "big.json"), `{ "a": "${"x".repeat(20_000)}"`);
    const [f] = mentionedFiles(root, "@big.json");
    expect(f!.text.startsWith('{ "a": "xxx')).toBe(true);
  });

  it("never reads outside the workspace", () => {
    const { root } = workspace();
    expect(mentionedFiles(root, "@../etc/passwd @/etc/passwd")).toEqual([]);
  });
});
