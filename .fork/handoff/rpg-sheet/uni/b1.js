// Numbers follow Molfar.Vertep-RPG src/rules (tuning.ts, foes.ts): keep in step.
var ZONES = ["head", "torso", "belly", "arms", "legs"];
var HURT = { scratch: 0.1, light: 0.25, serious: 0.4, grave: 0.6 }, HEAL = { some: 0.25, much: 0.5 }, MPD = { small: 0.2, big: 0.5, some: 0.3 }, XP = { minor: 10, notable: 30, major: 80 };
function cl(s, n) { return String(s == null ? "" : s).replace(/\s+/g, " ").trim().slice(0, n || 40); }
function xpFor(n) { return 50 * n * (n - 1); }
function hpMax(m) { var t = 0; for (var i = 0; i < m.injuries.length; i++) if (m.injuries[i].zone === "torso") t++; return Math.max(1, Math.floor((10 + 3 * m.stats.endurance + 2 * m.level) * Math.max(0.1, 1 - t * 0.1))); }
function mpMax(m) { return 5 * m.stats.spirit + 2 * m.level; }
function newM(name) { return { name: name, level: 1, xp: 0, unspent: 0, stats: { might: 3, agility: 3, endurance: 3, wits: 3, spirit: 3 }, hpNow: null, mpNow: null, injuries: [], cond: [] }; }
function find(list, name) {
  var k = cl(name).toLowerCase(), i, hit = null, n = 0;
  if (!k) return null;
  for (i = 0; i < list.length; i++) if (list[i].name.toLowerCase() === k) return list[i];
  for (i = 0; i < list.length; i++) if (list[i].name.toLowerCase().split(" ").indexOf(k) >= 0) { hit = list[i]; n++; }
  return n === 1 ? hit : null;
}
var S = JSON.parse(input.sheet1), unknown = 0;
S.news = []; // what happened in this run only: told to the next reply, never kept
function say(t) { S.log.push(cl(t, 120)); if (S.log.length > 8) S.log.shift(); }
function drop(list, x) { var i = list.indexOf(x); if (i >= 0) list.splice(i, 1); }
function hpNow(m) { return m.hpNow === null ? hpMax(m) : Math.min(m.hpNow, hpMax(m)); }
function mpNow(m) { return m.mpNow === null ? mpMax(m) : Math.min(m.mpNow, mpMax(m)); }
function setCond(m, tag, on) {
  var i = m.cond.indexOf(tag);
  if (on && i < 0 && m.cond.length < 6) m.cond.push(tag);
  if (!on && i >= 0) m.cond.splice(i, 1);
}
function levelTo(m, n) { n = Math.min(10, Math.max(1, n)); if (n > m.level) m.unspent += 3 * (n - m.level); m.level = n; m.xp = Math.max(m.xp, xpFor(n)); }
function who(name) {
  var m = find(S.members, name);
  if (!m && unknown < 2) { unknown++; say("? unknown name: " + cl(name, 30)); }
  return m;
}
function line(l) {
  var m, x, a, w;
  if (/^(none\.?)$/i.test(l)) return;
  if ((m = /^me\s*:\s*(.{1,40})$/i.exec(l))) {
    if (S.me || /[{}<>]/.test(m[1])) return;
    x = find(S.members, m[1]);
    if (!x && S.members.length < 6) { x = newM(cl(m[1])); S.members.push(x); }
    if (x) { S.me = x.name; drop(S.members, x); S.members.unshift(x); }
    return;
  }
  if ((m = /^(join|leave)\s+(.{1,40})$/i.exec(l))) {
    x = find(S.members, m[2]);
    if (m[1].toLowerCase() === "join") { if (!x) { if (S.members.length < 6) { S.members.push(newM(cl(m[2]))); say(cl(m[2]) + " joins"); } else say("the party is full (6)"); } }
    else if (x && x.name !== S.me) { drop(S.members, x); say(x.name + " leaves"); }
    return;
  }
  if ((m = /^money\s*:\s*([=+-])\s*(\d{1,9})$/i.exec(l))) {
    a = Number(m[2]); S.money = Math.max(-1e9, Math.min(1e9, m[1] === "=" ? a : m[1] === "+" ? S.money + a : S.money - a)); return;
  }
  if ((m = /^item\s+(.{1,40}?)\s*:\s*([+-])\s*(\d{1,5})$/i.exec(l))) {
    var nm = cl(m[1]).toLowerCase(), it = null, i;
    for (i = 0; i < S.items.length; i++) if (S.items[i].name.toLowerCase() === nm) it = S.items[i];
    if (!it) { if (m[2] === "-" || S.items.length >= 20) return; it = { name: cl(m[1]), n: 0 }; S.items.push(it); }
    it.n = Math.min(1e6, Math.max(0, it.n + (m[2] === "+" ? 1 : -1) * Number(m[3])));
    if (it.n === 0) drop(S.items, it);
    return;
  }
  if (!(m = /^(hurt|heal|mp|cond|xp|level)\s+(.{1,60}?)\s*:\s*(.{1,40})$/i.exec(l))) return;
  var verb = m[1].toLowerCase(), arg = m[3].toLowerCase().replace(/[.`*]+$/, "").trim();
  if (verb === "level") {
    var n = Number(arg.replace(/[^\d]/g, ""));
    if (!(n >= 1 && n <= 99)) return;
    x = find(S.members, m[2]);
    if (x) { if (n <= 10) levelTo(x, n); }
    else if (!find(S.foes, m[2])) {
      var k = find(S.known, m[2]);
      if (k) k.lv = n; else if (S.known.length < 20) S.known.push({ name: cl(m[2]), lv: n });
    }
    return;
  }
  x = who(m[2]);
  if (!x) return;
  if (verb === "hurt") {
    a = /^(scratch|light|serious|grave)\b\s*(head|torso|belly|arms|legs)?/.exec(arg);
    if (!a) return;
    var cur = hpNow(x), dmg = Math.max(1, Math.round(HURT[a[1]] * hpMax(x)));
    if (a[1] !== "scratch" && x.injuries.length < 6) x.injuries.push({ sev: a[1], zone: a[2] || "" });
    x.hpNow = Math.max(0, Math.min(cur - dmg, hpMax(x)));
    if (x.hpNow === 0) setCond(x, "down", true);
  } else if (verb === "heal") {
    if ((a = /^treat\s+(light|serious|grave)$/.exec(arg))) {
      for (w = 0; w < x.injuries.length; w++) if (x.injuries[w].sev === a[1]) { x.injuries.splice(w, 1); break; }
    } else if (arg === "full") x.hpNow = null;
    else if (HEAL[arg]) { w = hpNow(x) + Math.round(HEAL[arg] * hpMax(x)); x.hpNow = w >= hpMax(x) ? null : w; setCond(x, "down", false); }
    if (x.hpNow !== null && x.hpNow > 0) setCond(x, "down", false);
  } else if (verb === "mp") {
    a = /^([+-]?)(small|big|some)$/.exec(arg);
    if (arg === "full") x.mpNow = null;
    else if (a) { w = Math.round(MPD[a[2]] * mpMax(x)); w = a[2] === "some" && a[1] !== "-" ? mpNow(x) + w : mpNow(x) - w; x.mpNow = w >= mpMax(x) ? null : Math.max(0, w); }
  } else if (verb === "cond") {
    a = /^([+-])\s*([\p{L}][\p{L} -]{0,19})$/u.exec(arg);
    if (a) setCond(x, a[2].trim(), a[1] === "+");
  } else if (verb === "xp") {
    if (!XP[arg]) return;
    x.xp += XP[arg];
    while (x.level < 10 && x.xp >= xpFor(x.level + 1)) { x.level++; x.unspent += 3; say(x.name + " reaches level " + x.level); S.news.push(x.name.split(" ")[0] + " reached level " + x.level); }
  }
}
var lines = String(input.lines || "").split("\n").slice(0, 24), i3;
for (i3 = 0; i3 < lines.length; i3++) line(lines[i3].replace(/−/g, "-").replace(/^[\s>*`•-]+/, "").replace(/[`*\s]+$/, ""));
return { sheet2: JSON.stringify(S) };
