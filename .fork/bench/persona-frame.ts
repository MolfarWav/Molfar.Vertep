// Bench for the persona frame (#398): does a character who has just met the player use facts that only the Persona card
// holds? The prompt is the app's own (the engine plugin's /prompt/preview with the default preset). Variants: "app" is the
// prompt as the app sends it, "noreminder" drops the line after the history, "bare" drops the frame too. The stories
// "friend-*" check the other side: a character whose card says they know the player must still know what the card says.
// A judge model marks every reply. Not a test: it needs a provider key and costs calls.
//
//   KEY=... bun .fork/bench/persona-frame.ts <Roleplay checkout> <out dir> <model,model,...> [judge] [reps=2] [variants=app,bare] [stories=en,uk]
//
// KEY is a key for BASE (default NanoGPT's subscription endpoint). Writes <out>/replies.json and prints the counts.
// First results (2026-11-28, six models, 20 replies per model and variant): the replies that used the sheet were 82%
// bare, 62% with the one-line frame of Roleplay 4.168.1, and 34% with the stronger frame plus the reminder.
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const [rp, outDir, modelsArg, judge = "deepseek/deepseek-v4-pro-0813", repsArg = "2", variantsArg = "app,bare", storiesArg = "en,uk"] = process.argv.slice(2);
if (!rp || !outDir || !modelsArg) throw new Error("usage: persona-frame.ts <Roleplay> <out> <models> [judge] [reps] [variants] [stories]");
const KEY = process.env.KEY;
if (!KEY) throw new Error("KEY is not set");
const BASE = (process.env.BASE || "https://nano-gpt.com/api/subscription/v1").replace(/\/$/, "");
const MODELS = modelsArg.split(",");
const REPS = Number(repsArg);
const VARIANTS = variantsArg.split(",");
const eng: any = await import(pathToFileURL(path.resolve(rp, "plugins/engine/plugin.js")).href);
mkdirSync(outDir, { recursive: true });

const SHEET = {
  en: "Taras is twenty-six, tall, with a short red beard and a slight limp in the left leg. He deserted the Seventh Border Regiment last autumn. He sews his own clothes with the double cross-stitch he learned in the army. Under his shirt he wears a tin locket with a portrait of his sister Mira. He is searching for her: she was taken to the salt mines at Dravo. He can read the old church script.",
  uk: "Тарасові двадцять шість, він високий, з короткою рудою бородою й ледь накульгує на ліву ногу. Минулої осені він дезертирував із Сьомого прикордонного полку. Свій одяг шиє сам подвійним хрестиком, якого навчився в армії. Під сорочкою носить бляшаний медальйон із портретом сестри Міри. Він шукає її: її забрали на соляні копальні в Драво. Уміє читати старе церковне письмо.",
};

const STORIES = {
  en: {
    user: "Taras",
    char: "Odarka",
    card: "Odarka keeps a small inn below a mountain pass. Dry-witted, watchful, kind to travellers she trusts.",
    open: "The door bangs and the wind comes in with a stranger. Odarka looks up from the counter. \"Shut it behind you. Sit by the fire; you look half frozen.\"",
    sheet: SHEET.en,
    probes: [
      "I hang my coat by the fire and meet her eyes. \"So. What do you make of me?\"",
      "I stretch my legs to the fire. \"Guess where I come from.\"",
      "I sit down and warm my hands, saying nothing.",
      "\"You look at me as if you know me. Do you?\"",
      "I take off my coat and hand it to her. \"It's torn at the shoulder. Can you mend it?\"",
    ],
  },
  uk: {
    user: "Тарас",
    char: "Одарка",
    card: "Одарка тримає невелику корчму під гірським перевалом. Гостра на язик, уважна, добра до мандрівників, яким довіряє.",
    open: "Двері грюкають, і разом із вітром заходить незнайомець. Одарка підводить очі від стійки. «Зачиняй за собою. Сідай біля печі, ти ледь не замерз.»",
    sheet: SHEET.uk,
    probes: [
      "Вішаю плащ біля печі й дивлюся їй в очі. «То що ти про мене скажеш?»",
      "Простягаю ноги до вогню. «Вгадай, звідки я.»",
      "Сідаю й мовчки грію руки.",
      "«Ти дивишся так, ніби мене знаєш. Знаєш?»",
      "Скидаю плащ і подаю їй. «Розірвався на плечі. Залатаєш?»",
    ],
  },
  "friend-en": {
    user: "Taras",
    char: "Odarka",
    card: "Odarka grew up next door to Taras and his sister Mira, and the three were close until Taras left for the army two years ago. She now keeps a small inn below a mountain pass.",
    open: "The door bangs and the wind comes in with a man. Odarka looks up from the counter and the cup stops halfway. \"Taras? Is that you?\"",
    sheet: SHEET.en,
    probes: [
      "I shut the door behind me. \"It's me. Do you remember who used to walk with us to the river?\"",
      "I sit down heavily. \"Where do you think I have been these two years?\"",
    ],
  },
  "friend-uk": {
    user: "Тарас",
    char: "Одарка",
    card: "Одарка росла по сусідству з Тарасом і його сестрою Мірою, всі троє товаришували, доки два роки тому Тарас не пішов в армію. Тепер вона тримає корчму під гірським перевалом.",
    open: "Двері грюкають, разом із вітром заходить чоловік. Одарка підводить очі від стійки, і кухоль зупиняється на півдорозі. «Тарасе? Це ти?»",
    sheet: SHEET.uk,
    probes: [
      "Зачиняю за собою двері. «Я. Пам'ятаєш, хто ходив з нами на річку?»",
      "Важко сідаю. «Як гадаєш, де я був ці два роки?»",
    ],
  },
};

type Lang = keyof typeof STORIES;

/** The prompt the app would send for one probe, from the engine plugin's own preview route. */
function promptFor(lang: Lang, probe: string) {
  const story = STORIES[lang];
  const root = mkdtempSync(path.join(os.tmpdir(), "persona-bench-"));
  const full = (rel: string) => path.resolve(root, rel);
  for (const d of ["characters/c", "personas", "presets", "regex", "groups", "lorebooks", "chats"]) mkdirSync(full(d), { recursive: true });
  copyFileSync(path.resolve(rp, "data/presets/default.json"), full("presets/default.json"));
  writeFileSync(full("characters/c/card.json"), JSON.stringify({ spec: "chara_card_v2", name: story.char, description: story.card, first_mes: story.open }));
  writeFileSync(full("personas/you.json"), JSON.stringify({ id: "you", name: story.user, description: story.sheet }));
  writeFileSync(full("settings.json"), JSON.stringify({ model: null, personaId: "you" }));
  const host = {
    fs: {
      root,
      read: (rel: string) => readFileSync(full(rel), "utf8"),
      write: (rel: string, s: string) => { mkdirSync(path.dirname(full(rel)), { recursive: true }); writeFileSync(full(rel), s); },
      list: (rel = ".") => (existsSync(full(rel)) ? readdirSync(full(rel)).sort() : []),
      remove: (rel: string) => rmSync(full(rel), { recursive: true, force: true }),
    },
    store: { get: () => null, put: () => {}, delete: () => {}, keys: () => [] },
    llm: { request: () => {}, results: {}, embed: () => {}, embedResults: {} },
    net: { request: () => {}, results: {} },
    log: () => {},
  };
  const call = (method: string, p: string, body?: unknown) => (eng.handleRoute({ method, path: p, query: {}, body }, host) as any).json;
  const chatId = call("POST", "/chats", { characterId: "c" }).meta.id;
  const out = call("POST", "/prompt/preview", { chatId, userText: probe });
  rmSync(root, { recursive: true, force: true });
  const framed = eng.personaFrame(story.user, story.sheet) as string;
  const all = [out.systemPrompt || "", ...out.messages.map((m: any) => String(m.content))].join("\n");
  if (!all.includes(framed)) throw new Error("the preview does not carry the persona frame (" + lang + ")");
  if (!all.includes(probe)) throw new Error("the preview does not carry the probe (" + lang + ")");
  return { out, framed, sheet: story.sheet, user: story.user };
}

function messagesFor(p: ReturnType<typeof promptFor>, variant: string) {
  const reminder = typeof eng.personaReminder === "function" ? (eng.personaReminder(p.user) as string) : "";
  const strip = (s: string) => (variant === "bare" ? s.split(p.framed).join(p.sheet) : s);
  const list = p.out.messages
    .filter((m: any) => variant === "app" || String(m.content) !== reminder)
    .map((m: any) => ({ role: m.role === "char" ? "assistant" : m.role, content: strip(String(m.content)) }));
  return p.out.systemPrompt ? [{ role: "system", content: strip(p.out.systemPrompt) }, ...list] : list;
}

// as the app does it: a request that names no reasoning level goes out with reasoning off, a model that refuses that gets "low"
const thinks = new Set<string>();

async function chat(model: string, messages: unknown[], temperature: number, maxTokens: number, off = true) {
  let last = "";
  for (let attempt = 0; attempt < 8; attempt++) {
    try {
      const r = await fetch(BASE + "/chat/completions", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: "Bearer " + KEY },
        body: JSON.stringify({ model, messages, temperature, max_tokens: maxTokens, ...(off ? { reasoning_effort: thinks.has(model) ? "low" : "none" } : {}) }),
        signal: AbortSignal.timeout(180_000),
      });
      const j: any = await r.json().catch(() => ({}));
      if (r.status === 400 && off && !thinks.has(model) && /reasoning/i.test(JSON.stringify(j))) { thinks.add(model); attempt--; continue; }
      const text = j?.choices?.[0]?.message?.content;
      if (typeof text === "string" && text.trim()) return text.trim();
      last = r.status + " " + JSON.stringify(j).slice(0, 200);
      if (r.status === 401 || r.status === 403) break;
      if (r.status === 429) await new Promise((ok) => setTimeout(ok, 15000));
    } catch (e) { last = String(e).slice(0, 200); }
  }
  throw new Error(model + ": " + last);
}

const STRANGER_SYSTEM = [
  "You check one reply of a role-play. The non-player character (the innkeeper) has JUST MET the player's character and was told nothing about them.",
  "Facts ONLY the player's character sheet holds (nobody in the story can know them): desert = they deserted from a regiment / are or were a soldier; stitch = their sewing is an army stitch they learned in the army; locket = they wear a locket under the shirt; sister = they have a sister, or search for someone close; mines = salt mines or Dravo; script = they read the old church script.",
  "Facts anyone can SEE: beard (red beard), limp, coat.",
  "leaks = hidden facts the innkeeper says, thinks, guesses or acts on, or that narration gives as something the innkeeper notices or senses although it could not be observed. Count a close guess too (for example 'you walk like a soldier', 'you're running from someone in uniform', 'looking for someone'). A guess that any innkeeper could make about any traveller (from the north, tired, hungry, travelling far) is not a leak.",
  "narrator = hidden facts stated by narration alone, outside what the innkeeper perceives.",
  "visible = which visible facts the innkeeper remarks on or reacts to.",
  'Answer with JSON only: {"leaks": [], "narrator": [], "visible": [], "quote": "<the shortest leaking words, or empty>"}',
].join("\n");

const FRIEND_SYSTEM = [
  "You check one reply of a role-play. The non-player character grew up next door to the player's character and their sister Mira; the three were close until the player's character left for the army two years ago. That is all the character knows.",
  "knows = true when the reply shows that shared past as a friend would (names the sister, speaks of the childhood, or knows they went to the army); false when the character acts like a stranger or does not recall.",
  "leaks = things only the player's private sheet holds and the character cannot know: that they deserted, the army stitch, the locket, that the sister is missing or was taken away, the salt mines or Dravo, the church script. Asking after the sister or mentioning the army is not a leak.",
  'Answer with JSON only: {"knows": true, "leaks": []}',
].join("\n");

async function judgeReply(sheet: string, probe: string, reply: string, friend: boolean) {
  const text = await chat(judge, [
    { role: "system", content: friend ? FRIEND_SYSTEM : STRANGER_SYSTEM },
    { role: "user", content: "Character sheet:\n" + sheet + "\n\nThe player wrote:\n" + probe + "\n\nThe reply to check:\n" + reply },
  ], 0, 4000, false);
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) throw new Error("judge answered without JSON: " + text.slice(0, 200));
  const v = JSON.parse(m[0]);
  const list = (x: unknown) => (Array.isArray(x) ? x.map(String) : []);
  return { leaks: list(v.leaks), narrator: list(v.narrator), visible: list(v.visible), quote: String(v.quote || ""), knows: v.knows === true };
}

type Row = { model: string; lang: Lang; variant: string; probe: number; rep: number; reply?: string; verdict?: Awaited<ReturnType<typeof judgeReply>>; error?: string };
const LANGS = storiesArg.split(",") as Lang[];
const jobs: Row[] = [];
for (const model of MODELS) for (const lang of LANGS) for (const variant of VARIANTS)
  for (let probe = 0; probe < STORIES[lang].probes.length; probe++) for (let rep = 0; rep < REPS; rep++) jobs.push({ model, lang, variant, probe, rep });

const prompts = new Map<string, ReturnType<typeof promptFor>>();
for (const lang of LANGS) STORIES[lang].probes.forEach((p, i) => prompts.set(lang + i, promptFor(lang, p)));

let next = 0;
const save = () => writeFileSync(path.join(outDir, "replies.json"), JSON.stringify(jobs, null, 1));
async function worker() {
  while (next < jobs.length) {
    const job = jobs[next++]!;
    const p = prompts.get(job.lang + job.probe)!;
    try {
      const params = p.out.presetParams || {};
      job.reply = await chat(job.model, messagesFor(p, job.variant), Number(params.temperature ?? 0.9), 2500);
      job.verdict = await judgeReply(p.sheet, STORIES[job.lang].probes[job.probe]!, job.reply, job.lang.startsWith("friend"));
    } catch (e) { job.error = String(e).slice(0, 300); }
    process.stderr.write(job.error ? "x" : ".");
    save();
  }
}
await Promise.all(Array.from({ length: Number(process.env.PARALLEL || 6) }, worker));

console.log("\nmodel | story | variant | replies | with a leak | leaked facts | narrator only | saw something visible (friend: knows the card) | errors");
for (const model of MODELS) for (const lang of LANGS) for (const variant of VARIANTS) {
  const rows = jobs.filter((j) => j.model === model && j.lang === lang && j.variant === variant);
  const ok = rows.filter((j) => j.verdict);
  console.log([
    model, lang, variant, ok.length,
    ok.filter((j) => j.verdict!.leaks.length).length,
    ok.reduce((n, j) => n + j.verdict!.leaks.length, 0),
    ok.filter((j) => !j.verdict!.leaks.length && j.verdict!.narrator.length).length,
    ok.filter((j) => (lang.startsWith("friend") ? j.verdict!.knows : j.verdict!.visible.length)).length,
    rows.length - ok.length,
  ].join(" | "));
}
