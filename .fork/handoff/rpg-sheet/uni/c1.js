// Numbers follow Molfar.Vertep-RPG src/rules (tuning.ts, foes.ts): keep in step.
var STATS = ["might", "agility", "endurance", "wits", "spirit"], KEY = ["M", "A", "E", "W", "S"];
function cl(s, n) { return String(s == null ? "" : s).replace(/\s+/g, " ").trim().slice(0, n || 40); }
function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " "); }
function hpMax(m) { var t = 0; for (var i = 0; i < m.injuries.length; i++) if (m.injuries[i].zone === "torso") t++; return Math.max(1, Math.floor((10 + 3 * m.stats.endurance + 2 * m.level) * Math.max(0.1, 1 - t * 0.1))); }
function mpMax(m) { return 5 * m.stats.spirit + 2 * m.level; }
var S = JSON.parse(input.sheet3), here = String(input.present || "");
var BOX = "margin:0 0 5px;padding:4px 7px;border:1px solid rgba(128,128,128,0.4);border-radius:6px;font-size:13px";
var CHIP = "margin-right:3px;padding:0 5px;border-radius:8px;font-size:11px;background:rgba(128,128,128,0.25)";
function hp(m) { return m.hpNow === null ? hpMax(m) : Math.min(m.hpNow, hpMax(m)); }
function mp(m) { return m.mpNow === null ? mpMax(m) : Math.min(m.mpNow, mpMax(m)); }
function row(label, now, max, color, nonum) {
  var p = Math.max(0, Math.min(100, Math.round((now / max) * 100)));
  return '<div style="display:flex;align-items:center;gap:5px;font-size:11px"><span style="opacity:0.7">' + label + '</span><div style="flex:1;height:6px;background:rgba(128,128,128,0.3)"><div style="width:' + p + "%;height:6px;background:" + color + '"></div></div><span>' + (nonum ? "" : now + "/" + max) + "</span></div>";
}
function chips(list) { var o = ""; for (var i = 0; i < list.length; i++) o += '<span style="' + CHIP + '">' + esc(list[i]) + "</span>"; return o; }
var best = 0, i;
for (i = 0; i < S.members.length; i++) best = Math.max(best, S.members[i].level);
function danger(f) { var d = f.level - best; return d >= 2 ? ["deadly", "#d9534f"] : d === 1 ? ["hard", "#e0a030"] : ["even", "#3fa66b"]; }
function member(m, mode) {
  var c = [], k, hpc = hp(m) * 4 <= hpMax(m) ? "#d9534f" : "#3fa66b", st = "";
  for (k = 0; k < m.injuries.length; k++) c.push(m.injuries[k].sev + (m.injuries[k].zone ? " " + m.injuries[k].zone : ""));
  for (k = 0; k < m.cond.length; k++) c.push(m.cond[k]);
  for (k = 0; k < 5; k++) st += KEY[k] + m.stats[STATS[k]] + " ";
  var head = "<b>" + esc(m.name) + "</b> " + chips(["Lv " + m.level]) + (m.name === S.me ? chips(["you"]) : "") + (m.unspent ? chips(["+" + m.unspent + " to spend"]) : "");
  if (!mode) return '<div style="' + BOX + '">' + head + chips(["HP " + hp(m) + "/" + hpMax(m)].concat(c)) + "</div>";
  return '<div style="' + BOX + '"><div>' + head + "</div>" + row("HP", hp(m), hpMax(m), hpc) + (mode > 1 ? row("MP", mp(m), mpMax(m), "#4a86d9") + '<div style="font-size:11px;opacity:0.75">' + st + "xp " + m.xp + (m.level < 10 ? "/" + 50 * (m.level + 1) * m.level : "") + "</div>" : "") + (c.length ? "<div>" + chips(c) + "</div>" : "") + "</div>";
}
function foe(f, mode) {
  var s = f.stats || [3, 3, 3, 3, 3], mx = f.hpMax || 20, now = f.hpNow === null ? mx : Math.min(f.hpNow, mx), d = danger(f), off = f.state !== "fighting", st = "";
  for (var k = 0; k < 5; k++) st += KEY[k] + s[k] + " ";
  var head = "<b>" + esc(f.name) + "</b> " + chips(["Lv " + f.level, f.archetype]) + (off ? chips([f.state]) : '<span style="' + CHIP + ";color:" + d[1] + '">' + d[0] + "</span>");
  return '<div style="' + BOX + (off ? ";opacity:0.5" : "") + '"><div>' + head + "</div>" + (mode ? row("HP", now, mx, "#d9534f", true) : "") + (mode > 1 ? '<div style="font-size:11px;opacity:0.75">' + st + "</div>" : "") + "</div>";
}
function draw(mode) {
  var h = "", k, sec = "";
  if (!S.me) h += '<div style="' + BOX + ';opacity:0.8">Tip: write (sheet: me = Your Name) so the sheet knows which one is you.</div>';
  for (k = 0; k < S.members.length; k++) h += member(S.members[k], mode);
  if (!S.members.length) h += '<div style="opacity:0.7;padding:4px 8px">Nobody on the sheet yet. A character appears when the story shows them join.</div>';
  for (k = 0; k < S.foes.length; k++) h += foe(S.foes[k], mode);
  var its = [];
  for (k = 0; k < S.items.length; k++) its.push(esc(S.items[k].name) + " ×" + S.items[k].n);
  h += '<div style="font-size:13px;margin:2px 0">' + fmt(S.money) + " " + esc(S.currency) + (its.length ? " · " + its.join(", ") : "") + "</div>";
  var names = here.split(","), out = [];
  for (k = 0; k < names.length; k++) {
    var nm = cl(names[k]), low = nm.toLowerCase(), skip = !nm, j, kn = null;
    for (j = 0; j < S.members.length; j++) if (S.members[j].name.toLowerCase().split(" ").indexOf(low) >= 0 || S.members[j].name.toLowerCase() === low) skip = true;
    for (j = 0; j < S.known.length; j++) if (S.known[j].name.toLowerCase() === low || S.known[j].name.toLowerCase().split(" ").indexOf(low) >= 0) kn = S.known[j];
    if (!skip && out.length < 6) out.push(esc(nm) + (kn ? " (Lv " + esc(kn.lv) + ")" : ""));
  }
  if (out.length) h += '<div style="font-size:12px;opacity:0.8">Here: ' + out.join(", ") + "</div>";
  var lg = S.log.slice(-3);
  if (lg.length) { for (k = 0; k < lg.length; k++) sec += "<div>" + esc(lg[k]) + "</div>"; h += '<div style="font-size:11px;opacity:0.65;margin-top:3px">' + sec + "</div>"; }
  return h;
}
var html = draw(2);
if (html.length > 8000) html = draw(1);
if (html.length > 8000) html = draw(0);
return { html: html.slice(0, 8100) };
