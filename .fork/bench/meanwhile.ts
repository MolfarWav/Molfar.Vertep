// Bench for Meanwhile (#449): the plugin's real /meanwhile/run route on a synthetic story, several passes in a row, with a
// real model behind host.llm. The people's World DM notes are left as they were between passes (the worst case for
// repeats). Not a test: it needs a provider key and costs calls.
//
//   KEY=... bun .fork/bench/meanwhile.ts <out dir> <name=plugin.js,...> <model,model,...> [passes=5] [langs=en,uk]
//
// KEY is a key for BASE (default NanoGPT's subscription endpoint). Writes <out>/<variant>__<model>__<lang>.json and prints
// one line of counts per run.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const [outDir, pluginsArg, modelsArg, passesArg = "5", langsArg = "en,uk"] = process.argv.slice(2);
if (!outDir || !pluginsArg || !modelsArg) throw new Error("usage: meanwhile.ts <out> <name=plugin.js,...> <models> [passes] [langs]");
const KEY = process.env.KEY;
if (!KEY) throw new Error("KEY is not set");
const BASE = (process.env.BASE || "https://nano-gpt.com/api/subscription/v1").replace(/\/$/, "");
const PASSES = Number(passesArg);
mkdirSync(outDir, { recursive: true });
const plugins: [string, any][] = [];
for (const pair of pluginsArg.split(",")) {
  const at = pair.indexOf("=");
  plugins.push([pair.slice(0, at), await import(pathToFileURL(path.resolve(pair.slice(at + 1))).href)]);
}

const STORIES = {
  en: {
    user: "Taras", host: "Odarka",
    people: [
      { id: "p1", name: "Maksym", now: "lies at the foot of the toll tower stairs with a broken leg, waiting for someone to come", about: "The old keeper of the toll tower on the pass." },
      { id: "p2", name: "Petro", now: "drunk, has shut himself in the stable after finding his cargo papers gone", about: "A salt merchant stuck on the road by the snow." },
      { id: "p3", name: "Yavdokha", now: "has been sent for to treat the toll keeper and is packing her bag", about: "The village herbalist, who trusts no soldiers." },
    ],
    card: { id: "p4", name: "Captain Hrynko" },
    places: [["l1", "the inn"], ["l2", "the toll tower"], ["l3", "the shrine on the north road"], ["l4", "the village below"]],
    front: { name: "The border patrol", goal: "to find the deserter hiding near the pass" },
    threads: ["Someone took the salt merchant's cargo papers.", "The pass is closed and the village is running short of food."],
    label: "A quiet evening by the stove",
    lines: ["The wind shakes the shutters while the pot simmers.", "I feed the stove another log.", "Odarka counts the loaves left on the shelf.", "I ask how long the snow will hold."],
  },
  uk: {
    user: "Тарас", host: "Одарка",
    people: [
      { id: "p1", name: "Максим", now: "лежить унизу сходів митної вежі зі зламаною ногою й чекає, що хтось прийде", about: "Старий доглядач митної вежі на перевалі." },
      { id: "p2", name: "Петро", now: "п'яний, замкнувся в стайні, виявивши, що зникли папери на вантаж", about: "Солеторговець, якого сніг застав у дорозі." },
      { id: "p3", name: "Явдоха", now: "по неї послали лікувати митника, вона складає торбу", about: "Сільська травниця, що не довіряє солдатам." },
    ],
    card: { id: "p4", name: "Капітан Гринько" },
    places: [["l1", "корчма"], ["l2", "митна вежа"], ["l3", "каплиця на північній дорозі"], ["l4", "село внизу"]],
    front: { name: "Прикордонний дозір", goal: "знайти дезертира, що ховається біля перевалу" },
    threads: ["Хтось забрав у солеторговця папери на вантаж.", "Перевал закритий, а в селі закінчується їжа."],
    label: "Тихий вечір біля печі",
    lines: ["Вітер трясе віконниці, поки булькає горщик.", "Я підкидаю в піч поліно.", "Одарка лічить хлібини на полиці.", "Я питаю, чи довго триматиметься сніг."],
  },
} as const;
type Lang = keyof typeof STORIES;

function workspace(lang: Lang, model: string) {
  const s = STORIES[lang];
  const files: Record<string, string> = {};
  const put = (p: string, v: unknown) => { files[p] = typeof v === "string" ? v : JSON.stringify(v); };
  put("meanwhile/config.json", { v: 1, enabled: true, model, k: 3, clockHours: 6, minReplies: 1, spoilers: "all" });
  put("chats/c1.meta.json", { id: "c1", title: "Pass", characterId: "odarka", userName: s.user, model });
  put("registry/c1.json", {
    entities: [
      ...s.people.map((p) => ({ id: p.id, kind: "person", name: p.name, aliases: [], src: "world" })),
      { id: s.card.id, kind: "person", name: s.card.name, aliases: [], src: "card", card: "hrynko" },
      { id: "p5", kind: "person", name: s.host, aliases: [], src: "card", card: "odarka" },
      ...s.places.map(([id, name]) => ({ id, kind: "place", name, aliases: [] })),
    ],
  });
  put("world/state/c1.json", {
    fronts: [{ id: "f1", name: s.front.name, goal: s.front.goal, clock: 1, size: 4 }],
    entities: s.people.map((p, i) => ({ id: "w" + (i + 1), kind: "person", status: "active", hook: { text: p.now }, text: p.about })),
    regIds: Object.fromEntries(s.people.map((p, i) => ["w" + (i + 1), p.id])),
  });
  return files;
}

// as the app does it: a request that names no reasoning level goes out with reasoning off, a model that refuses that gets "low"
const thinks = new Set<string>();

async function ask(model: string, spec: any) {
  const messages = [{ role: "system", content: spec.systemPrompt }, ...spec.messages];
  let last = "";
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const r = await fetch(BASE + "/chat/completions", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: "Bearer " + KEY },
        body: JSON.stringify({ model, messages, temperature: spec.presetParams.temperature, max_tokens: spec.presetParams.max_tokens, reasoning_effort: thinks.has(model) ? "low" : "none" }),
        signal: AbortSignal.timeout(180_000),
      });
      if (r.status === 429) { await new Promise((ok) => setTimeout(ok, 20000)); last = "429 rate limit"; continue; }
      const j: any = await r.json().catch(() => ({}));
      if (r.status === 400 && !thinks.has(model) && /reasoning/i.test(JSON.stringify(j))) { thinks.add(model); attempt--; continue; }
      const m = j?.choices?.[0]?.message;
      if (m) return { text: m.content || "", reasoning: m.reasoning_content || m.reasoning || "", model, usage: { input: j.usage?.prompt_tokens, output: j.usage?.completion_tokens, priced: false }, finish: j.choices[0].finish_reason };
      last = r.status + " " + JSON.stringify(j).slice(0, 200);
    } catch (e) { last = String(e).slice(0, 200); }
  }
  return { error: last };
}

async function run(variant: string, plugin: any, model: string, lang: Lang) {
  const s = STORIES[lang];
  const files = workspace(lang, model);
  const msgs: any[] = [];
  const snapshots: Record<string, unknown> = {};
  const results: Record<string, any> = {};
  const asked: { key: string; spec: any }[] = [];
  const raw: any[] = [];
  const host = {
    fs: {
      read: (p: string) => { if (!(p in files)) throw new Error("ENOENT " + p); return files[p]!; },
      write: (p: string, v: string) => { files[p] = v; },
      remove: (p: string) => { delete files[p]; },
      list: (dir: string) => Object.keys(files).filter((k) => k.startsWith(dir + "/")).map((k) => k.slice(dir.length + 1)),
    },
    llm: { request: (key: string, spec: any) => { asked.push({ key, spec }); }, results },
    log: () => {},
  };
  const addTurn = (pass: number) => {
    for (let i = 0; i < 4; i++) {
      const n = msgs.length;
      const role = i % 2 ? "user" : "char";
      msgs.push({ id: "m" + n, role, name: role === "user" ? s.user : s.host, text: s.lines[i], swipe: 0 });
      // the first message is hours before the rest, so the first pass has time behind it too
      const minutes = pass === 0 && i === 0 ? 8 * 60 : 18 * 60 + pass * 10 * 60 + i;
      snapshots["m" + n + "#0"] = {
        present: [s.host, s.user],
        scene: { new: false, label: s.label },
        clock: { day: 1 + Math.floor(minutes / 1440), time: String(Math.floor((minutes % 1440) / 60)).padStart(2, "0") + ":" + String(minutes % 60).padStart(2, "0"), place: s.places[0]![1] },
        threads: s.threads.map((text, t) => ({ text, status: "open", kind: t ? "side" : "main" })),
      };
    }
    files["chats/c1.jsonl"] = msgs.map((m) => JSON.stringify(m)).join("\n") + "\n";
    files["dashboard/state/c1.json"] = JSON.stringify({ snapshots, personIds: {} });
  };
  let prompt = "";
  for (let pass = 0; pass < PASSES; pass++) {
    addTurn(pass);
    asked.length = 0;
    let res = plugin.handleRoute({ method: "POST", path: "/meanwhile/run", body: { chatId: "c1", force: true } }, host);
    for (let hop = 0; res?.__llmPending && hop < 3; hop++) {
      const req = asked.shift()!;
      if (!prompt) prompt = req.spec.systemPrompt + "\n\n" + req.spec.messages[0].content;
      const answer = await ask(model, req.spec);
      raw.push({ pass, key: req.key, ...answer });
      results[req.key] = answer;
      res = plugin.handleRoute({ method: "POST", path: "/meanwhile/run", body: { chatId: "c1", force: true }, stash: res.stash }, host);
      delete results[req.key];
    }
    if (!res?.json?.ok) raw.push({ pass, failed: res?.json });
  }
  const state = JSON.parse(files["meanwhile/state/c1.json"] || "{}");
  const events = state.events || [];
  const dropped = (state.log || []).flatMap((l: any) => l.dropped || []);
  const errors = (state.log || []).filter((l: any) => l.error).map((l: any) => l.error);
  const tag = [variant, model.replace(/[^a-z0-9.]+/gi, "_"), lang].join("__");
  const rumours = state.rumours || [];
  writeFileSync(path.join(outDir, tag + ".json"), JSON.stringify({ variant, model, lang, events, rumours, log: state.log, raw, prompt }, null, 1));
  const share = (f: (e: any) => boolean) => events.filter(f).length;
  console.log([
    variant, model, lang,
    "passes " + (state.log || []).length,
    "kept " + events.length,
    "dropped " + dropped.length + (dropped.length ? " (" + [...new Set(dropped)].slice(0, 3).join("; ") + ")" : ""),
    "public/local " + share((e) => e.visibility !== "secret"),
    "witnesses " + share((e) => e.witnesses.length > 0),
    "effects " + share((e) => e.effects.length > 0),
    // #449 S3: rumours born, hops, and the steps left out for want of the model's words
    "rumours " + rumours.length + " (carriers " + rumours.reduce((n: number, r: any) => n + r.carriers.length, 0) + ", left out " + (state.log || []).flatMap((l: any) => (l.rumours && l.rumours.notes) || []).length + ")",
    "errors " + errors.length + (errors.length ? " (" + String(errors[0]).slice(0, 80) + ")" : ""),
  ].join(" | "));
}

const langs = langsArg.split(",") as Lang[];
// one model's runs go one after another (the provider's burst limit); models run side by side
await Promise.all(modelsArg.split(",").map(async (model) => {
  for (const [variant, plugin] of plugins) for (const lang of langs) await run(variant, plugin, model, lang);
}));
