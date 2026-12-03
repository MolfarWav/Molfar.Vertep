// Numbers follow Molfar.Vertep-RPG src/rules (tuning.ts, foes.ts): keep in step.
function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0"); }
function hpMax(m) { var t = 0; for (var i = 0; i < m.injuries.length; i++) if (m.injuries[i].zone === "torso") t++; return Math.max(1, Math.floor((10 + 3 * m.stats.endurance + 2 * m.level) * Math.max(0.1, 1 - t * 0.1))); }
function mpMax(m) { return 5 * m.stats.spirit + 2 * m.level; }
var S = JSON.parse(input.sheet3);
function hp(m) { return m.hpNow === null ? hpMax(m) : Math.min(m.hpNow, hpMax(m)); }
function mp(m) { return m.mpNow === null ? mpMax(m) : Math.min(m.mpNow, mpMax(m)); }
var best = 0, k, m, f, p, q;
for (k = 0; k < S.members.length; k++) best = Math.max(best, S.members[k].level);
function danger(f) { var d = f.level - best; return d >= 2 ? "deadly" : d === 1 ? "hard" : "even"; }
var bits = [], live = [], dz = "";
for (k = 0; k < S.members.length; k++) { m = S.members[k]; bits.push(m.name.split(" ")[0] + " Lv" + m.level + " " + hp(m) + "/" + hpMax(m)); }
for (k = 0; k < S.foes.length; k++) if (S.foes[k].state === "fighting") { live.push(S.foes[k].name); var dd = danger(S.foes[k]); if (dd === "deadly" || (dd === "hard" && dz !== "deadly") || !dz) dz = dd; }
var line = bits.join(" \u00B7 ") + (live.length ? " \u00B7 vs " + live.join(", ") + " (" + dz + ")" : "") + (S.money ? " \u00B7 " + fmt(S.money) + " " + S.currency : "");
var out = { line: line.slice(0, 300) || "No one on the sheet yet" };
if (S.members.length || S.foes.length || S.money || S.items.length) {
  var t = [], ft = [], its = [];
  for (k = 0; k < S.members.length; k++) {
    m = S.members[k]; p = [];
    for (q = 0; q < m.injuries.length; q++) p.push(m.injuries[q].sev + (m.injuries[q].zone ? " " + m.injuries[q].zone : "") + " injury");
    p = p.concat(m.cond);
    t.push(m.name + " Lv" + m.level + " HP " + hp(m) + "/" + hpMax(m) + " MP " + mp(m) + "/" + mpMax(m) + (p.length ? " (" + p.join(", ") + ")" : ""));
  }
  for (k = 0; k < S.foes.length; k++) {
    f = S.foes[k];
    var mx = f.hpMax || 20, now = f.hpNow === null ? mx : Math.min(f.hpNow, mx);
    ft.push(f.name + " Lv" + f.level + " " + f.archetype + " (" + (f.state !== "fighting" ? f.state : now * 4 <= mx ? "nearly beaten" : now < mx ? "wounded" : "unhurt") + ")");
  }
  for (k = 0; k < S.items.length; k++) its.push(S.items[k].name + " x" + S.items[k].n);
  // What the writer should know about growth: this run's level-ups once, and who has points to spend.
  var news = Array.isArray(S.news) ? S.news : [], un = [];
  for (k = 0; k < S.members.length; k++) if (S.members[k].unspent > 0) un.push(S.members[k].name.split(" ")[0]);
  var tail = (news.length ? " Just now: " + news.slice(0, 3).join(", ") + "." : "") + (un.length ? " " + un.slice(0, 3).join(", ") + (un.length > 1 ? " have" : " has") + " points to spend." : "") + " Keep wounds, supplies and foes consistent with this.]";
  var mk = function (withFoes) { return "[Sheet: " + t.join("; ") + (withFoes && ft.length ? ". Foes: " + ft.join("; ") : "") + ". " + S.money + " " + S.currency + (its.length ? ", " + its.join(", ") : "") + "." + tail; };
  var ins = mk(true);
  if (ins.length > 400) ins = mk(false);
  out.insert = ins.length > 400 ? "[Sheet: " + t.join("; ").slice(0, 389 - tail.length) + "..." + tail : ins;
}
return out;
