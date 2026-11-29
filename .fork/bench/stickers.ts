// Bench for Social stickers and custom emoji (#350): does a real model use [[sticker: pack/item]] rarely and with listed
// ids, and :pack/item: emoji sparingly? The prompt part and the cleanup come from the Social messenger plugin itself
// (`stickerHint`, `takeSticker`); the chat is made up. The day's cap of 3 is enforced in code, so it is not measured here.
// Not a test: it needs a provider key and costs calls.
//
//   KEY=... bun .fork/bench/stickers.ts <social messenger plugin.js> <model,model,...> [turns=10]
import path from "node:path";
import { pathToFileURL } from "node:url";

const [pluginPath, modelsArg, turnsArg = "10"] = process.argv.slice(2);
if (!pluginPath || !modelsArg) throw new Error("usage: stickers.ts <plugin.js> <models> [turns]");
const KEY = process.env.KEY;
if (!KEY) throw new Error("KEY is not set");
const BASE = (process.env.BASE || "https://nano-gpt.com/api/subscription/v1").replace(/\/$/, "");
const { stickerHint, takeSticker } = await import(pathToFileURL(path.resolve(pluginPath)).href);

const img = "https://example.invalid/s.webp";
const PACKS = [
  { id: "molfar", name: "Molfar", kind: "sticker", items: ["happy", "sad", "angry", "love", "laugh", "think", "sleep", "wave"].map((id) => ({ id, name: id, url: img })) },
  { id: "mood", name: "Moods", kind: "emoji", items: ["smile", "blush", "tears", "fire", "heart"].map((id) => ({ id, name: id, url: img })) },
];
const USER_LINES = [
  "hey! you up?", "I finally passed the driving test lol", "the examiner was so grumpy though", "wanna grab coffee tomorrow?",
  "ugh my landlord raised the rent again", "anyway what are you doing tonight", "I miss our old campus days", "goodnight :)",
  "morning! slept badly", "send me a pic of your cat", "ok I have to go to work", "love you, talk later",
];
const SYSTEM = "You are Mira, the user's close friend, texting in a messenger app. Write short, casual text messages (1-3 lines), in character: warm, teasing, a bit dramatic. Only Mira's message, no narration.";

async function chat(model: string, messages: { role: string; content: string }[]): Promise<string> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const r = await fetch(BASE + "/chat/completions", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: "Bearer " + KEY },
        body: JSON.stringify({ model, messages, max_tokens: 600, temperature: 0.9 }),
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

const TURNS = Math.min(Number(turnsArg), USER_LINES.length);
for (const model of modelsArg.split(",")) {
  const history: { role: string; content: string }[] = [];
  let markers = 0, valid = 0, invented = 0, emoji = 0, emojiBad = 0, mentions = 0, failed = 0;
  const shown: string[] = [];
  for (let i = 0; i < TURNS; i++) {
    history.push({ role: "user", content: USER_LINES[i]! });
    try {
      const raw = await chat(model, [{ role: "system", content: SYSTEM + "\n\n" + stickerHint(PACKS, true) }, ...history]);
      const found = [...raw.matchAll(/\[\[\s*sticker\s*:\s*([^\]]+)\]\]/gi)];
      markers += found.length;
      const tokens = [...raw.matchAll(/:([A-Za-z][\w-]{0,39})\/([\w-]{1,40}):/g)];
      emoji += tokens.length;
      const { text, sticker } = takeSticker(raw, PACKS, true);
      if (sticker) valid++;
      if (found.length && !sticker) invented++;
      emojiBad += tokens.length - [...text.matchAll(/:([A-Za-z][\w-]{0,39})\/([\w-]{1,40}):/g)].length;
      if (/\bsticker\b/i.test(text)) mentions++;
      // the model's own history keeps what the screen showed (as the messenger stores it)
      history.push({ role: "assistant", content: text || "(sticker)" });
      shown.push((sticker ? "[" + sticker.ref + "] " : "") + text.replace(/\s+/g, " ").slice(0, 90));
    } catch {
      failed++;
      history.pop();
    }
  }
  console.log(`${model.padEnd(42)} replies ${TURNS - failed}  sticker markers ${markers} (valid ${valid}, invented ${invented})  emoji ${emoji} (cut ${emojiBad})  says "sticker" ${mentions}${failed ? `  failed ${failed}` : ""}`);
  if (process.env.SHOW) for (const s of shown) console.log("    " + s);
}
