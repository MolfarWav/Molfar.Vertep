// Numbers and a reading transcript for the #573 agenda bench.
//   node analyze.mjs   (reads out/<model>_on.json and out/<model>_off.json)
import fs from "node:fs";
const P = await import(process.env.PLUGIN);
const { SCENES } = await import("./scenes.ts");
const MODELS = [["glm", "GLM 5.3"], ["gemma", "Gemma 4 31B"], ["ds", "DeepSeek V4.1 Flash"]];
const userOf = (id) => SCENES.find((s) => s.id === id).user;
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const rd = (x, n = 0) => Number(x.toFixed(n));
const load = (f) => { try { return JSON.parse(fs.readFileSync("out/" + f + ".json", "utf8")).turns; } catch { return []; } };
const pct = (a, b) => (b ? Math.round((100 * a) / b) + "%" : "-");

const summary = {};
const read = [];
for (const [key, label] of MODELS) {
  const on = load(key + "_on");
  const off = load(key + "_off");
  const okOn = on.filter((t) => !t.err);
  const okOff = off.filter((t) => !t.err);
  const S = { label, callsOn: on.length, callsOff: off.length, errOn: on.length - okOn.length, errOff: off.length - okOff.length, notJsonOn: on.filter((t) => /not JSON/.test(t.lastError || "")).length, notJsonOff: off.filter((t) => /not JSON/.test(t.lastError || "")).length };
  const inOn = okOn.map((t) => t.inTok), inOff = okOff.map((t) => t.inTok);
  const outOn = okOn.map((t) => t.outTok), outOff = okOff.map((t) => t.outTok);
  S.inOn = rd(mean(inOn)); S.inOff = rd(mean(inOff)); S.dIn = rd(mean(inOn) - mean(inOff));
  S.outOn = rd(mean(outOn)); S.outOff = rd(mean(outOff)); S.dOut = rd(mean(outOut(okOn)) - mean(outOff));
  function outOut(a) { return a.map((t) => t.outTok); }
  // by turn index (the Previous state lists more plans as the chat goes)
  S.byTurn = [1, 2, 3, 4].map((n) => ({ n, dIn: rd(mean(okOn.filter((t) => t.turn === n).map((t) => t.inTok)) - mean(okOff.filter((t) => t.turn === n).map((t) => t.inTok))), dOut: rd(mean(okOn.filter((t) => t.turn === n).map((t) => t.outTok)) - mean(okOff.filter((t) => t.turn === n).map((t) => t.outTok))) }));
  S.msOn = rd(mean(okOn.map((t) => t.ms)) / 1000, 1); S.msOff = rd(mean(okOff.map((t) => t.ms)) / 1000, 1);
  S.reasonOn = rd(mean(okOn.map((t) => t.reasoning))); S.reasonOff = rd(mean(okOff.map((t) => t.reasoning)));
  S.maxOut = Math.max(0, ...okOn.map((t) => t.outTok));
  S.cut = on.filter((t) => t.finish === "length").length;
  // raw reports
  const logs = {};
  const add = (k) => (logs[k] = (logs[k] || 0) + 1);
  let reopenSame = 0, dupStep = 0, uaTotal = 0, uaCyr = 0, namesUserEv = 0, judged = 0, withCard = 0; let withKey = 0, entries = 0, entUserFlag = 0, entNamesUserUnflagged = 0, idUnknown = 0, restated = 0, entWithId = 0, emptyKeyTurns = 0, unknownDoneDrop = 0, turnsWithAnyChange = 0;
  const stored = {}; // scene -> who -> plans before this turn
  let prevScene = "";
  for (const t of on) {
    if (t.scene !== prevScene) { for (const k of Object.keys(stored)) delete stored[k]; prevScene = t.scene; }
    const ctx = { userName: userOf(t.scene), userNames: [userOf(t.scene)] };
    for (const l of t.log || []) add(l.what + ": " + l.why.replace(/\d+ turns/, "N turns"));
    let out = null;
    try { out = P.parseSensorText(t.text); } catch {}
    const ag = out && out.agenda && typeof out.agenda === "object" ? out.agenda : null;
    if (ag) {
      withKey++;
      if (!Object.keys(ag).length) emptyKeyTurns++;
      for (const [who, v] of Object.entries(ag)) {
        const before = (stored[who] || []).filter((p) => p.status === "open");
        for (const e of Array.isArray(v && v.open) ? v.open : []) {
          entries++;
          if (e.involvesUser === true) entUserFlag++;
          else if (P.agendaNamesUser(ctx, e.text) || P.agendaNamesUser(ctx, e.step)) entNamesUserUnflagged++;
          if (e.id) {
            entWithId++;
            const m = before.find((p) => p.id === e.id);
            if (!m) idUnknown++;
            else if ((e.text || "").trim().toLowerCase() === m.text.trim().toLowerCase() && (e.step || "").trim().toLowerCase() === (m.step || "").trim().toLowerCase()) restated++;
          }
        }
        for (const id of (v.done || []).concat(v.dropped || [])) if ((Array.isArray(v.open) ? v.open : []).some((e) => e && e.id === id)) reopenSame++;
        for (const id of [...(v.done || []), ...(v.dropped || []), ...(v.tick || [])]) if (!before.find((p) => p.id === id)) unknownDoneDrop++;
      }
    }
    if ((t.log || []).some((l) => !["opened"].includes(l.what) || l.why !== "from the card")) turnsWithAnyChange++;
    for (const [who, list] of Object.entries(t.agendaAfter || {})) stored[who] = list;
  }
  Object.assign(S, { withKey, turns: on.length, entries, entUserFlag, entNamesUserUnflagged, idUnknown, entWithId, restated, emptyKeyTurns, unknownDoneDrop, logs });
  // plans per person at the end, user-flagged plans stored
  let plansOpenEnd = 0, userPlansEnd = 0, openedStory = 0;
  const lastOf = {};
  for (const t of on) lastOf[t.scene] = t;
  for (const t of Object.values(lastOf)) for (const list of Object.values(t.agendaAfter || {})) for (const p of list) if (p.status === "open") { plansOpenEnd++; if (p.involvesUser) userPlansEnd++; }
  S.plansOpenEnd = plansOpenEnd; S.userPlansEnd = userPlansEnd;
  // repetition: a person's lead plan and step identical to the previous turn (turns 2..4), split by scene kind
  let rep = 0, repN = 0, repAllSame = 0;
  const prevState = {};
  let ps = "";
  for (const t of on) {
    if (t.scene !== ps) { for (const k of Object.keys(prevState)) delete prevState[k]; ps = t.scene; }
    for (const [who, list] of Object.entries(t.agendaAfter || {})) {
      const open = list.filter((p) => p.status === "open");
      const sig = JSON.stringify(open.map((p) => [p.id, p.text, p.step, p.doneWhen, p.horizon]));
      if (t.turn > 1 && prevState[who] !== undefined) { repN++; if (prevState[who] === sig) repAllSame++; }
      prevState[who] = sig;
    }
  }
  S.sameAsPrev = repAllSame; S.sameAsPrevOf = repN;
  summary[key] = S;

  // reading transcript: every event of the sensor's own (not "from the card") with the plan text
  read.push("\n######## " + label + " ########");
  let idx = 0;
  let sc = "";
  const planAt = {};
  for (const t of on) {
    if (t.scene !== sc) { read.push("\n== " + t.scene + " (" + SCENES.find((s) => s.id === t.scene).expect + ")"); sc = t.scene; }
    const lines = [];
    for (const l of t.log || []) {
      if (l.what === "opened" && l.why === "from the card") continue;
      idx++;
      const plan = Object.values(t.agendaAfter || {}).flat().find((p) => p.id === l.id && (!l.who || true));
      const step = plan && ["opened", "stepped", "marked", "merged"].includes(l.what) ? " | step: " + plan.step + (plan.doneWhen ? " | done: " + plan.doneWhen : "") + (plan.horizon ? " | " + plan.horizon : "") : "";
      lines.push(`  #${key}${idx} t${t.turn} ${l.who} ${l.what} ${l.id || ""} "${l.text || ""}"${step}  (${l.why})`);
    }
    if (!lines.length) read.push(`  t${t.turn} (no event)${t.err ? " ERR " + t.err : ""}${t.lastError ? " LASTERR " + t.lastError : ""}`);
    else read.push(...lines);
  }
}
fs.writeFileSync("out/summary.json", JSON.stringify(summary, null, 1));
fs.writeFileSync("out/read.txt", read.join("\n"));
console.log(JSON.stringify(summary, (k, v) => (k === "logs" ? undefined : v)));
for (const [k, S] of Object.entries(summary)) console.log("\n" + S.label, JSON.stringify(S.logs, null, 1));
