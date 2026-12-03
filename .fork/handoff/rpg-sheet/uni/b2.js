// Numbers follow Molfar.Vertep-RPG src/rules (tuning.ts, foes.ts): keep in step.
var W = { balanced: [1, 1, 1, 1, 1], brute: [3, 1, 2, 0.5, 0.5], scout: [1.5, 3, 1, 1, 0.5], archer: [2, 2.5, 1, 1, 0.5], caster: [0.5, 1.5, 1, 3, 2], tank: [2, 0.5, 3, 0.5, 1] };
var HURT = { scratch: 0.1, light: 0.25, serious: 0.4, grave: 0.6 };
function cl(s, n) { return String(s == null ? "" : s).replace(/\s+/g, " ").trim().slice(0, n || 40); }
function foeStats(level, arch) {
  var w = W[arch] || W.balanced, out = [1, 1, 1, 1, 1], left = Math.min(15 + 3 * level, 50) - 5, guard, i;
  for (guard = 0; left > 0 && guard < 100; guard++) {
    var open = [], total = 0, shares = [], given = 0;
    for (i = 0; i < 5; i++) if (out[i] < 10) { open.push(i); total += w[i]; }
    if (!open.length) break;
    for (i = 0; i < open.length; i++) shares.push({ i: open[i], raw: (w[open[i]] / total) * left });
    for (i = 0; i < shares.length; i++) { var take = Math.min(Math.floor(shares[i].raw), 10 - out[shares[i].i]); out[shares[i].i] += take; given += take; }
    if (given === 0) {
      shares.sort(function (a, b) { return b.raw - a.raw; });
      for (i = 0; i < shares.length; i++) { if (left - given <= 0) break; out[shares[i].i]++; given++; }
    }
    left -= given;
  }
  return out;
}
function foeHp(f) { return 10 + 3 * foeStats(f.level, f.archetype)[2] + 2 * f.level; }
function find(list, name) {
  var k = cl(name).toLowerCase(), i;
  for (i = 0; i < list.length; i++) if (list[i].name.toLowerCase() === k) return list[i];
  return null;
}
var S = JSON.parse(input.sheet2);
function say(t) { S.log.push(cl(t, 120)); if (S.log.length > 8) S.log.shift(); }
var seen = false, sum = 0, n = 0, i2;
for (i2 = 0; i2 < S.members.length; i2++) { sum += S.members[i2].level; n++; }
var partyLv = n ? Math.round(sum / n) : 1;
function foeLine(name, rest) {
  var f = find(S.foes, name), r = rest.toLowerCase().replace(/[.`*]+$/, "").trim(), m;
  if (!f && /^(down|fled|gone)$/.test(r)) { if (r === "down" && S.foes.length < 6) S.foes.push({ name: cl(name), level: partyLv, archetype: "balanced", hpNow: 0, state: "down" }); return; }
  if ((m = /^hurt\s+(scratch|light|serious|grave)$/.exec(r))) {
    if (!f) return;
    var mx = foeHp(f), cur = f.hpNow === null ? mx : Math.min(f.hpNow, mx);
    f.hpNow = Math.max(0, cur - Math.max(1, Math.round(HURT[m[1]] * mx)));
    if (f.hpNow === 0) f.state = "down";
    return;
  }
  if (/^(down|fled|gone)$/.test(r)) { f.state = r; if (r === "down") f.hpNow = 0; return; }
  var ar = /\b(balanced|brute|scout|archer|caster|tank)\b/.exec(r), lv = /\blv\s*(\d{1,2})\b/.exec(r);
  if (!ar && !lv) return;
  if (!f) {
    if (S.foes.length >= 6) return;
    f = { name: cl(name), level: lv ? Math.min(10, Math.max(1, Number(lv[1]))) : Math.max(1, partyLv - 1), archetype: ar ? ar[1] : "balanced", hpNow: null, state: "fighting" };
    S.foes.push(f); say("a foe: " + f.name);
  } else { if (lv) f.level = Math.min(10, Math.max(1, Number(lv[1]))); if (ar) f.archetype = ar[1]; }
}
var lines = String(input.lines || "").split("\n").slice(0, 24), k, m2;
for (k = 0; k < lines.length; k++) {
  var l = lines[k].replace(/−/g, "-").replace(/^[\s>*`•-]+/, "").replace(/[`*\s]+$/, "");
  if (/^foes\s*:\s*clear\.?$/i.test(l)) { if (S.foes.length) say("the foes are gone"); S.foes = []; seen = true; continue; }
  if ((m2 = /^foe\s+(.{1,40}?)\s*:\s*(.{1,40})$/i.exec(l))) { foeLine(m2[1], m2[2]); seen = true; }
}
// Experience: a foe that went down pays everyone on the sheet once, by its level minus theirs. Weaker nothing, equal minor 10, one above notable 30, more above major 80 and 40 per extra level, at most 400. Tune here.
function xpFor(n) { return 50 * n * (n - 1); }
function worth(g) { return g < 0 ? 0 : g === 0 ? 10 : g === 1 ? 30 : Math.min(400, 80 + 40 * (g - 2)); }
for (k = 0; k < S.foes.length; k++) {
  var fo = S.foes[k], j, mb, w;
  if (fo.state !== "down" || fo.paid) continue;
  fo.paid = true;
  for (j = 0; j < S.members.length; j++) {
    mb = S.members[j]; w = worth(fo.level - mb.level);
    if (!w || mb.level >= 10) continue;
    mb.xp = Math.min(1e6, mb.xp + w);
    while (mb.level < 10 && mb.xp >= xpFor(mb.level + 1)) { mb.level++; mb.unspent += 3; say(mb.name + " reaches level " + mb.level); S.news.push(mb.name.split(" ")[0] + " reached level " + mb.level); }
  }
}
if (seen) S.foesIdle = 0;
else if (S.foes.length) {
  var live = false;
  for (k = 0; k < S.foes.length; k++) if (S.foes[k].state === "fighting") live = true;
  S.foesIdle++;
  if (S.foesIdle >= (live ? 8 : 3)) { S.foes = []; S.foesIdle = 0; say("the foes are gone"); }
}
for (k = 0; k < S.foes.length; k++) { var ff = S.foes[k]; ff.stats = foeStats(ff.level, ff.archetype); ff.hpMax = 10 + 3 * ff.stats[2] + 2 * ff.level; }
return { sheet3: JSON.stringify(S) };
