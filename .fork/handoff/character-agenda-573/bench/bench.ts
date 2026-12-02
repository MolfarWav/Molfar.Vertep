// #573 agenda bench: the whole Roleplay Dashboard plugin (real sensor prompt, real Previous state, real applyAgenda) driven turn by turn
// with a live model instead of a scripted one. Scenes are invented (scenes.ts).
//   bun bench.ts --model nanogpt/z-ai/glm-5.3 --agenda on|off --out out/x.json [--scenes a,b] [--turns 4]
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { SCENES, type Scene } from "./scenes.ts";

const PLUGIN = process.env.PLUGIN || ""; // file:// URL of plugins/relations/plugin.js of the Roleplay branch under test
if (!PLUGIN) throw new Error("set PLUGIN to the file:// URL of the Roleplay plugin.js");
const P: any = await import(PLUGIN);

const args = process.argv.slice(2);
const flag = (n: string, d: string) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1]! : d; };
const model = flag("--model", "nanogpt/deepseek/deepseek-v4.1-flash");
const agendaOn = flag("--agenda", "on") === "on";
const outFile = flag("--out", "");
const only = flag("--scenes", "").split(",").filter(Boolean);
const maxTurns = Number(flag("--turns", "4"));

function keyFor(env: string): string {
  if (process.env[env]) return process.env[env]!;
  const m = new RegExp("^" + env + "=(.*)$", "m").exec(fs.readFileSync(path.join(os.homedir(), ".claude/skills/ask-model/keys.env"), "utf8"));
  return m ? m[1]!.trim().replace(/^["']|["']$/g, "") : "";
}
const BASES: Record<string, string> = { nanogpt: "https://nano-gpt.com/api/subscription/v1" };
type Res = { text: string; error?: string; ms: number; inTok: number; outTok: number; finish?: string; reasoning: number };
async function ask(system: string, user: string, maxTokens: number, temperature: number): Promise<Res> {
  const t0 = Date.now();
  const [prov, ...rest] = model.split("/");
  const url = BASES[prov!] + "/chat/completions";
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const r = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: "Bearer " + keyFor("NANOGPT_API_KEY") },
        signal: AbortSignal.timeout(150000),
        body: JSON.stringify({ model: rest.join("/"), messages: [{ role: "system", content: system }, { role: "user", content: user }], max_tokens: maxTokens, temperature }),
      });
      const j: any = await r.json();
      if (!r.ok) {
        const msg = String(j?.error?.message ?? j?.message ?? r.status);
        if (attempt < 2 && (r.status === 429 || r.status >= 500)) { await new Promise((z) => setTimeout(z, 4000 * (attempt + 1))); continue; }
        return { text: "", error: msg, ms: Date.now() - t0, inTok: 0, outTok: 0, reasoning: 0 };
      }
      const ch = j.choices?.[0];
      return {
        text: String(ch?.message?.content ?? ""), ms: Date.now() - t0, finish: ch?.finish_reason,
        reasoning: j.usage?.completion_tokens_details?.reasoning_tokens ?? 0,
        inTok: j.usage?.prompt_tokens ?? 0, outTok: j.usage?.completion_tokens ?? 0,
      };
    } catch (e) {
      if (attempt < 2) { await new Promise((z) => setTimeout(z, 3000)); continue; }
      return { text: "", error: String(e), ms: Date.now() - t0, inTok: 0, outTok: 0, reasoning: 0 };
    }
  }
  return { text: "", error: "retry exhausted", ms: Date.now() - t0, inTok: 0, outTok: 0, reasoning: 0 };
}

type TurnRec = {
  scene: string; turn: number; err?: string; ms: number; inTok: number; outTok: number; reasoning: number; finish?: string;
  system: number; userChars: number; text: string; lastError?: string;
  agendaKey?: any; agendaAfter?: any; log?: any[]; present?: string[]; userGone?: string; requests: number;
};

async function runScene(s: Scene): Promise<TurnRec[]> {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "agbench-"));
  for (const d of ["chats", "characters", "dashboard", "litopys", "groups"]) fs.mkdirSync(path.join(root, d), { recursive: true });
  for (const c of s.cards) {
    fs.mkdirSync(path.join(root, "characters", c.id), { recursive: true });
    fs.writeFileSync(path.join(root, "characters", c.id, "card.json"), JSON.stringify({
      spec: "chara_card_v2", name: c.name,
      extensions: { molfar_soul: { v: 1, characters: { [c.name]: { class: "ally" } } }, ...(c.goals ? { molfar_profile: { v: 1, goals: c.goals } } : {}) },
    }));
  }
  fs.writeFileSync(path.join(root, "dashboard/config.json"), JSON.stringify({ autoSoul: false, ...(agendaOn ? { agenda: { on: true, scope: s.scope || "focus" } } : {}) }));
  const meta: any = { title: "bench " + s.id, userName: s.user, model: "chat/model", updatedAt: Date.now() };
  if (s.kind === "group") {
    fs.writeFileSync(path.join(root, "groups/g1.json"), JSON.stringify({ memberIds: s.cards.map((c) => c.id), mode: "round" }));
    meta.groupId = "g1";
  } else meta.characterId = s.cards[0]!.id;
  fs.writeFileSync(path.join(root, "chats/c1.meta.json"), JSON.stringify(meta));

  const results: Record<string, unknown> = {};
  let pending: { key: string; req: any }[] = [];
  const host = {
    fs: {
      read: (rel: string) => fs.readFileSync(path.resolve(root, rel), "utf8"),
      write: (rel: string, content: string) => { const f = path.resolve(root, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, content, "utf8"); },
      list: (rel = ".") => fs.readdirSync(path.resolve(root, rel)).sort(),
      remove: (rel: string) => fs.rmSync(path.resolve(root, rel), { recursive: true, force: true }),
    },
    store: { get: () => null, put: () => {}, delete: () => {}, keys: () => [] },
    llm: { request: (key: string, req: any) => { pending.push({ key, req }); }, results, embed: () => {}, embedResults: {} },
    net: { request: () => {}, results: {} },
    log: () => {},
  };

  const msgs: any[] = [];
  const recs: TurnRec[] = [];
  const n = Math.min(maxTurns, s.turns.length);
  for (let t = 0; t < n; t++) {
    const T = s.turns[t]!;
    msgs.push({ id: `u${t + 1}`, role: "user", name: s.user, text: T.user });
    T.chars.forEach((c, i) => msgs.push({ id: `a${t + 1}${String.fromCharCode(97 + i)}`, role: "char", name: c.name, text: c.text, swipe: 0 }));
    fs.writeFileSync(path.join(root, "chats/c1.jsonl"), msgs.map((m) => JSON.stringify(m)).join("\n") + "\n");

    const rec: TurnRec = { scene: s.id, turn: t + 1, ms: 0, inTok: 0, outTok: 0, reasoning: 0, system: 0, userChars: 0, text: "", requests: 0 };
    const call: any = { query: {}, method: "POST", path: "/dashboard/update", body: { chatId: "c1", op: "send" } };
    for (const k of Object.keys(results)) delete results[k];
    let out: any = P.handleRoute(call, host);
    for (let pass = 0; out?.__llmPending && pass < 3; pass++) {
      if (out.stash) call.stash = out.stash;
      for (const k of Object.keys(results)) delete results[k];
      const batch = pending; pending = [];
      for (const { key, req } of batch) {
        rec.requests++;
        const sys = String(req.systemPrompt || "");
        const usr = String(req.messages?.[0]?.content || "");
        const res = await ask(sys, usr, req.presetParams?.max_tokens || 3000, req.presetParams?.temperature ?? 0.2);
        rec.system = sys.length; rec.userChars = usr.length; rec.ms += res.ms; rec.inTok += res.inTok; rec.outTok += res.outTok; rec.reasoning += res.reasoning; rec.finish = res.finish; rec.text = res.text;
        if (res.error) { rec.err = res.error; results[key] = { error: res.error }; }
        else results[key] = { text: res.text, model: "bench/" + model, usage: { input: res.inTok, output: res.outTok }, genTimeMs: res.ms };
      }
      out = P.handleRoute(call, host);
    }
    let st: any = {};
    try { st = JSON.parse(fs.readFileSync(path.join(root, "dashboard/state/c1.json"), "utf8")); } catch {}
    rec.lastError = st.lastError ? String(typeof st.lastError === "string" ? st.lastError : JSON.stringify(st.lastError)).slice(0, 200) : undefined;
    const keys = Object.keys(st.snapshots || {}).sort((a, b) => st.snapshots[a].turn - st.snapshots[b].turn);
    const last = keys.length ? keys[keys.length - 1]! : "";
    const snap = last ? st.snapshots[last] : null;
    rec.agendaKey = last;
    if (snap && snap.turn === t + 1) {
      rec.agendaAfter = snap.agenda ?? null;
      rec.present = snap.present;
      rec.userGone = snap.userGone;
      rec.log = (st.agendaLog || []).filter((l: any) => l.src === last);
    } else rec.lastError = rec.lastError || "no snapshot for this turn";
    recs.push(rec);
    console.log(`${model} ${agendaOn ? "on " : "off"} ${s.id} t${t + 1} in=${rec.inTok} out=${rec.outTok} ${(rec.ms / 1000).toFixed(1)}s${rec.err ? " ERR " + rec.err.slice(0, 50) : ""}${rec.lastError ? " LASTERR " + rec.lastError.slice(0, 60) : ""}`);
  }
  try { fs.rmSync(root, { recursive: true, force: true }); } catch {}
  return recs;
}

const all: TurnRec[] = [];
for (const s of SCENES) {
  if (only.length && !only.includes(s.id)) continue;
  all.push(...(await runScene(s)));
  if (outFile) fs.writeFileSync(outFile, JSON.stringify({ model, agendaOn, turns: all }, null, 1));
}
console.log("DONE", model, agendaOn ? "on" : "off", all.length, "turns");
