// Bench for the habits block (#340): does a model act on "Litopys · character habits"? The block text comes from the
// Roleplay Litopys plugin itself (`cardHabitsText`); the card and the scenes are made up. Each scene gives the habit's
// trigger; a judge model says whether the reply shows the habit. Runs with and without the block.
// Not a test: it needs a provider key and costs calls.
//
//   KEY=... bun .fork/bench/habits-block.ts <roleplay litopys plugin.js> <model,model,...> [runs=3] [judge]
import path from "node:path";
import { pathToFileURL } from "node:url";

const [pluginPath, modelsArg, runsArg = "3", judge = "deepseek/deepseek-v4.1-flash"] = process.argv.slice(2);
if (!pluginPath || !modelsArg) throw new Error("usage: habits-block.ts <plugin.js> <models> [runs] [judge]");
const KEY = process.env.KEY;
if (!KEY) throw new Error("KEY is not set");
const BASE = (process.env.BASE || "https://nano-gpt.com/api/subscription/v1").replace(/\/$/, "");
const RUNS = Number(runsArg);
const { cardHabitsText } = await import(pathToFileURL(path.resolve(pluginPath)).href);

const CARD = { name: "Iryna", description: "Iryna is a 28-year-old violin restorer in Lviv: precise, dry-humoured, private. She lives above her workshop." };
// habits the card does not already say, each with a scene that triggers it
const HABITS = [
  { id: "k1", name: "Hums when nervous", rule: "Hums a few bars of an old folk tune under her breath, without noticing.", when: "When she is nervous or waiting for bad news.", scene: "*The doctor's assistant says the test results will be ready in ten minutes and leaves Iryna alone with me in the waiting room.*" },
  { id: "k2", name: "Deflects praise with a fault", rule: "Answers a compliment by pointing out a flaw in her own work.", when: "When someone praises what she made.", scene: "*I hold up the violin she restored and turn it in the light.* \"Iryna, this is the most beautiful repair I have ever seen.\"" },
  { id: "k3", name: "Touches her ring finger", rule: "Turns the empty spot on her ring finger with her thumb, where a ring used to be.", when: "When someone mentions marriage or her past.", scene: "*Over coffee I ask casually:* \"Were you ever married, Iryna?\"" },
];
const mem = { habits: HABITS.map((k) => ({ ...k, on: true, state: "accepted" })), inject: { habitsMaxTokens: 400 } };
const block = cardHabitsText(mem, CARD, { cardSentences: [], chosen: [] });
if (!block) throw new Error("no habits block");

async function chat(model: string, messages: { role: string; content: string }[], maxTokens = 700): Promise<string> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const r = await fetch(BASE + "/chat/completions", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: "Bearer " + KEY },
        body: JSON.stringify({ model, messages, max_tokens: maxTokens, temperature: 0.9 }),
        signal: AbortSignal.timeout(120_000),
      });
      if (!r.ok) throw new Error(r.status + " " + (await r.text()).slice(0, 200));
      const j: any = await r.json();
      const text = String(j.choices?.[0]?.message?.content ?? "").trim();
      if (text) return text;
      throw new Error("empty answer");
    } catch (e) {
      if (attempt === 2) throw e;
      await new Promise((res) => setTimeout(res, 2000 * (attempt + 1)));
    }
  }
  return "";
}

async function shows(reply: string, h: (typeof HABITS)[number]): Promise<boolean | null> {
  const out = await chat(judge, [
    { role: "system", content: 'Answer with JSON only: {"shows": true|false}. Does the reply show the character doing this habit (the same behaviour, in any wording)?' },
    { role: "user", content: "Habit: " + h.rule + "\n\nReply:\n" + reply },
  ], 200);
  const m = out.match(/\{[\s\S]*\}/);
  try { return JSON.parse(m ? m[0] : out).shows === true; } catch { return null; }
}

const SYSTEM = "You are Iryna in a roleplay with Taras. Write Iryna's next reply: actions and dialogue, 1-3 paragraphs. Never write Taras's words or actions.\n\n" + CARD.description;
console.log("block: " + block.tokens + " tokens");
for (const model of modelsArg.split(",")) {
  for (const withBlock of [false, true]) {
    let hit = 0, graded = 0, failed = 0;
    for (const h of HABITS) {
      for (let i = 0; i < RUNS; i++) {
        try {
          // the insert sits before the last message, as Litopys' withInsert puts it
          const messages = [{ role: "system", content: SYSTEM }, ...(withBlock ? [{ role: "system", content: block.text }] : []), { role: "user", content: h.scene }];
          const reply = await chat(model, messages);
          const g = await shows(reply, h);
          if (g !== null) { graded++; if (g) hit++; }
        } catch { failed++; }
      }
    }
    console.log(`${model.padEnd(42)} ${withBlock ? "with block   " : "without block"} habit shown ${hit}/${graded}${failed ? `  failed ${failed}` : ""}`);
  }
}
