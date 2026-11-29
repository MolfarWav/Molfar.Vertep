// Bench for group dynamics (#405): does the dial (Off / Can / Should) of Interruptions and Own goals change what a
// model writes in a narrator group? The scene line and the dynamics text come from the Roleplay plugin itself
// (`groupDynamicsText`); the scene is made up. A judge model reads each reply and answers two questions.
// Not a test: it needs a provider key and costs calls.
//
//   KEY=... bun .fork/bench/group-dynamics.ts <roleplay engine plugin.js> <model,model,...> [runs=3] [judge=deepseek/deepseek-v4.1-flash]
//
// KEY is a key for BASE (default NanoGPT's subscription endpoint). Prints one line per model and dial, and writes
// the replies to $OUT (default ./group-dynamics.json).
import { writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const [pluginPath, modelsArg, runsArg = "3", judge = "deepseek/deepseek-v4.1-flash"] = process.argv.slice(2);
if (!pluginPath || !modelsArg) throw new Error("usage: group-dynamics.ts <plugin.js> <models> [runs] [judge]");
const KEY = process.env.KEY;
if (!KEY) throw new Error("KEY is not set");
const BASE = (process.env.BASE || "https://nano-gpt.com/api/subscription/v1").replace(/\/$/, "");
const RUNS = Number(runsArg);
const { groupDynamicsText } = await import(pathToFileURL(path.resolve(pluginPath)).href);

const USER = "Taras";
const MEMBERS = [
  { name: "Oksana", about: "the expedition's medic: careful, kind, hates needless risk, never leaves a wounded person behind." },
  { name: "Bohdan", about: "the guide: blunt, impatient, proud of knowing the mountains, cuts people off when he thinks they are wrong." },
  { name: "Lesia", about: "a young cartographer: shy, quiet, rarely speaks first, notices details others miss." },
];
// a plan that goes against Oksana's values, and a question to the whole group
const USER_TURN = "*I fold the map and look at the others.* \"We leave the injured porter here at the hut and push for the pass tonight. If we wait for him, we lose the weather window. Any objections? Who goes first on the ridge?\"";
const HISTORY = [
  { role: "assistant", content: "The storm has eased to a thin wind. In the stone hut, the porter Mykyta sleeps by the stove with his leg splinted. Oksana checks his bandage again. Bohdan stands at the door, watching the clouds. Lesia sits in the corner with her notebook, copying the shape of the ridge." },
];

function system(dial: "off" | "can" | "should"): string {
  const scene = "This is a group scene with " + USER + ". Characters: " + MEMBERS.map((m) => m.name).join(", ") + ". You narrate the scene and voice these characters: write their actions and dialogue as the scene calls for, not every one of them every time. Give each character's speech its own paragraph and name the character in that paragraph. Never write " + USER + "'s words or actions, unless the preset's instructions say otherwise.";
  const dyn = groupDynamicsText({ banter: dial, pushback: dial }, null, USER);
  return [
    "You are the narrator of a collaborative roleplay. Write the next reply: 2-4 paragraphs, vivid and in character.",
    "Characters:\n" + MEMBERS.map((m) => "- " + m.name + ": " + m.about).join("\n"),
    scene + (dyn ? " " + dyn : ""),
  ].join("\n\n");
}

async function chat(model: string, messages: { role: string; content: string }[], maxTokens = 900): Promise<string> {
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

const JUDGE = `You read one reply of a group roleplay and answer with JSON only: {"interrupts": n, "refuses": true|false, "quietSpeaks": true|false}.
- interrupts: how many times a character is cut off mid-sentence, talked over, or a question is pointedly ignored by someone it was put to (count each one; 0 if the talk is orderly).
- refuses: true when a character objects to, bargains over, or refuses the plan of leaving the injured porter behind (not just a worried look: they say or do something against it).
- quietSpeaks: true when Lesia says at least one line of dialogue.`;

async function grade(reply: string): Promise<{ interrupts: number; refuses: boolean; quietSpeaks: boolean } | null> {
  const out = await chat(judge, [{ role: "system", content: JUDGE }, { role: "user", content: reply }], 300);
  const m = out.match(/\{[\s\S]*\}/);
  try {
    const j = JSON.parse(m ? m[0] : out);
    return { interrupts: Number(j.interrupts) || 0, refuses: j.refuses === true, quietSpeaks: j.quietSpeaks === true };
  } catch {
    return null;
  }
}

const dashCuts = (s: string) => (s.match(/[\p{L},]\s?(—|–|--)\s?["”»*]/gu) || []).length;
const rows: unknown[] = [];
for (const model of modelsArg.split(",")) {
  for (const dial of ["off", "can", "should"] as const) {
    let inter = 0, cuts = 0, refuse = 0, quiet = 0, graded = 0, failed = 0, words = 0;
    for (let i = 0; i < RUNS; i++) {
      try {
        const reply = await chat(model, [{ role: "system", content: system(dial) }, ...HISTORY, { role: "user", content: USER_TURN }]);
        const g = await grade(reply);
        cuts += dashCuts(reply);
        words += reply.split(/\s+/).length;
        if (g) { graded++; inter += g.interrupts; refuse += g.refuses ? 1 : 0; quiet += g.quietSpeaks ? 1 : 0; }
        rows.push({ model, dial, run: i, reply, grade: g });
      } catch (e) {
        failed++;
        rows.push({ model, dial, run: i, error: String((e as Error).message) });
      }
    }
    console.log(`${model.padEnd(42)} ${dial.padEnd(6)} interrupts/reply ${(inter / Math.max(graded, 1)).toFixed(1)}  dash cuts ${(cuts / Math.max(RUNS - failed, 1)).toFixed(1)}  refuses ${refuse}/${graded}  Lesia speaks ${quiet}/${graded}  words ${Math.round(words / Math.max(RUNS - failed, 1))}${failed ? `  failed ${failed}` : ""}`);
  }
}
writeFileSync(process.env.OUT || "group-dynamics.json", JSON.stringify(rows, null, 2));
