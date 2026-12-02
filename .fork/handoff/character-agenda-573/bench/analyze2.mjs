// Second part: labels from reading, language, duplicate steps, plans that name the player.
import fs from "node:fs";
const P = await import(process.env.PLUGIN);
const { SCENES } = await import("./scenes.ts");
const sc = (id) => SCENES.find((s) => s.id === id);
// Labels written after reading every event line in out/read.txt. Q = weak (generic, trivial, duplicate of a card plan, step on the wrong plan,
// same step twice), X = wrong (premature done, a finished plan opened again, a step invented around the player). Everything else judged = sensible.
const Q = {
  glm: [8, 12, 14, 19, 25, 38, 47, 53],
  gemma: [6, 7, 11, 13, 18, 27, 29, 30, 32, 43, 45, 48, 49, 53, 56, 64, 70],
  ds: [3, 4, 10, 13, 23, 24, 26, 36, 37, 40, 46, 57, 63, 81, 83],
};
const X = { glm: [], gemma: [], ds: [1, 7, 8, 29, 30, 55, 75, 78, 79] };
const DUPSEED = { glm: [8, 14, 38, 53], gemma: [13, 18, 32, 49, 56, 70], ds: [24, 46, 57, 63, 81] };
const GUARD = ["blocked", "merged", "marked"];
const out = {};
for (const key of ["glm", "gemma", "ds"]) {
  const on = JSON.parse(fs.readFileSync(`out/${key}_on.json`, "utf8")).turns;
  let idx = 0, judged = 0, q = 0, x = 0, byWhat = {}, namesUser = 0, uaN = 0, uaCyr = 0, dupStep = 0, personTurns = 0, openedStory = 0;
  const qSeen = new Set(Q[key]), xSeen = new Set(X[key]);
  for (const t of on) {
    const ctx = { userName: sc(t.scene).user, userNames: [sc(t.scene).user] };
    for (const l of t.log || []) {
      if (l.what === "opened" && l.why === "from the card") continue;
      idx++;
      if (GUARD.includes(l.what)) continue;
      judged++;
      byWhat[l.what] = (byWhat[l.what] || 0) + 1;
      if (qSeen.has(idx)) q++;
      if (xSeen.has(idx)) x++;
      if (l.what === "opened") openedStory++;
      const plan = Object.values(t.agendaAfter || {}).flat().find((p) => p.id === l.id);
      if (plan && ["opened", "stepped"].includes(l.what) && (P.agendaNamesUser(ctx, plan.text) || P.agendaNamesUser(ctx, plan.step))) namesUser++;
      if (plan && l.what === "opened" && sc(t.scene).lang === "uk") { uaN++; if (/[А-Яа-яІіЇїЄєҐґ]/.test(plan.text)) uaCyr++; }
    }
    for (const [who, list] of Object.entries(t.agendaAfter || {})) {
      const open = list.filter((p) => p.status === "open");
      personTurns++;
      const steps = open.map((p) => (p.step || "").trim().toLowerCase()).filter(Boolean);
      if (new Set(steps).size < steps.length) dupStep++;
    }
  }
  const sensible = judged - q - x;
  out[key] = { judged, sensible, q, x, byWhat, openedStory, namesUser, uaN, uaCyr, dupStep, personTurns, dupSeed: DUPSEED[key].length };
}
console.log(JSON.stringify(out, null, 1));
fs.writeFileSync("out/summary2.json", JSON.stringify(out, null, 1));
