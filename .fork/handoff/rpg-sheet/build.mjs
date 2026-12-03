// node build.mjs <uni|dan> <out.json> : assembles an agent file from the four script sources of a profile
import fs from "node:fs";
import path from "node:path";

const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
const [profile, out] = process.argv.slice(2);
const meta = JSON.parse(fs.readFileSync(path.join(here, profile, "meta.json"), "utf8"));
const src = (n) => fs.readFileSync(path.join(here, profile, n + ".js"), "utf8");
const code = { a: src("a"), b1: src("b1"), b2: src("b2"), c1: src("c1"), c2: src("c2") };
for (const [k, v] of Object.entries(code)) if (v.length > 8000) throw new Error(`script ${k} is ${v.length} characters, the limit is 8000`);

const t = (id) => ({ id, type: "text" });
const node = (id, type, x, y, title, params) => ({ id, type, x, y, title, params });
const edge = (n, from, to) => ({ id: "e" + n, from, to });

const file = {
  format: "vertep-canvas", version: 1, kind: "agent", title: meta.name,
  agent: {
    formatVersion: 1, id: meta.id, version: meta.version, name: meta.name, description: meta.description, author: meta.author,
    trigger: { when: "after", everyN: 1, keywords: [] },
    models: { fast: { hint: "lists short event lines; a small model is enough" } },
    limits: { maxCalls: 1, concurrency: 1 },
    state: { sheet: { type: "text", start: meta.seedProfile ? (await import("file:///" + path.join(here, profile, meta.seedProfile).replace(/\\/g, "/"))).text : "" }, html: { type: "text", start: "" }, line: { type: "text", start: "" } },
    panels: [
      { id: "sheet", title: meta.panelTitle, place: "float", widgets: [{ w: "html", height: 280, bind: "html" }, { w: "text", bind: "line" }] },
      { id: "bar", title: meta.panelTitle, place: "top1", widgets: [{ w: "text", bind: "line" }] },
    ],
  },
  nodes: [
    node("in", "agent.input", 10, 120, "Input", { give: [
      { id: "reply", source: "lastReply" }, { id: "user", source: "lastUserMessage" },
      { id: "present", source: "state", field: "present", as: "text", optional: true },
    ] }),
    node("rd", "state.read", 10, 320, "The sheet", { field: "sheet", as: "text" }),
    node("a", "code.script", 260, 120, "Your words, the question", { code: code.a, inputs: [t("reply"), t("user"), t("sheet")], outputs: [t("sheet1"), t("story")] }),
    node("ask", "model.ask", 520, 120, "What happened", { role: "fast", prompt: meta.prompt, answer: { as: "text" }, maxTokens: 170, batchKey: null }),
    node("b1", "code.script", 780, 120, "The party", { code: code.b1, inputs: [t("sheet1"), t("lines")], outputs: [t("sheet2")] }),
    node("b2", "code.script", 1040, 120, "The foes", { code: code.b2, inputs: [t("sheet2"), t("lines")], outputs: [t("sheet3")] }),
    node("c1", "code.script", 1300, 120, "Draw the panel", { code: code.c1, inputs: [t("sheet3"), t("present")], outputs: [t("html")] }),
    node("c2", "code.script", 1300, 220, "Bar and hint", { code: code.c2, inputs: [t("sheet3")], outputs: [t("line"), t("insert")] }),
    node("sa", "state.set", 520, 320, "Sheet (your words)", { field: "sheet", as: "text" }),
    node("sb", "state.set", 1300, 320, "Sheet (the story)", { field: "sheet", as: "text" }),
    node("sh", "state.set", 1560, 320, "Panel", { field: "html", as: "text" }),
    node("sl", "state.set", 1560, 420, "Bar line", { field: "line", as: "text" }),
    node("mg", "logic.merge", 1820, 370, "Any write", { count: 4 }),
    node("log", "agent.output", 2080, 370, "Log", { kind: "state-patch", show: "log" }),
    node("oi", "agent.output", 1560, 20, "Hint", { kind: "prompt-insert", label: meta.label, show: "inspector" }),
  ],
  edges: [
    edge(1, "in:reply", "a:reply"), edge(2, "in:user", "a:user"), edge(3, "rd:value", "a:sheet"), edge(4, "in:present", "c1:present"),
    edge(5, "a:story", "ask:story"), edge(6, "a:sheet1", "b1:sheet1"), edge(7, "a:sheet1", "sa:value"),
    edge(8, "ask:text", "b1:lines"), edge(9, "ask:text", "b2:lines"), edge(10, "b1:sheet2", "b2:sheet2"),
    edge(11, "b2:sheet3", "c1:sheet3"), edge(21, "b2:sheet3", "c2:sheet3"), edge(12, "b2:sheet3", "sb:value"),
    edge(13, "c1:html", "sh:value"), edge(14, "c2:line", "sl:value"), edge(15, "c2:insert", "oi:in"),
    edge(16, "sa:done", "mg:i1"), edge(17, "sb:done", "mg:i2"), edge(18, "sh:done", "mg:i3"), edge(19, "sl:done", "mg:i4"),
    edge(20, "mg:out", "log:in"),
  ],
};
fs.writeFileSync(out, JSON.stringify(file, null, 2) + "\n");
console.log("wrote", out, Object.entries(code).map(([k, v]) => `${k}=${v.length}`).join(" "));
