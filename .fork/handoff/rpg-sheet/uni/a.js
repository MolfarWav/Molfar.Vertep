// Numbers follow Molfar.Vertep-RPG src/rules (tuning.ts, foes.ts): keep in step.
var STATS = ["might", "agility", "endurance", "wits", "spirit"], ARCH = ["balanced", "brute", "scout", "archer", "caster", "tank"], ZONES = ["head", "torso", "belly", "arms", "legs"], SEV = ["light", "serious", "grave"];
function cl(s, n) { return String(s == null ? "" : s).replace(/\s+/g, " ").trim().slice(0, n || 40); }
function iv(v, lo, hi, d) { v = Math.floor(Number(v)); return isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; }
function xpFor(n) { return 50 * n * (n - 1); }
function budget(l) { return 15 + 3 * l; }
function hpMax(m) { var t = 0; for (var i = 0; i < m.injuries.length; i++) if (m.injuries[i].zone === "torso") t++; return Math.max(1, Math.floor((10 + 3 * m.stats.endurance + 2 * m.level) * Math.max(0.1, 1 - t * 0.1))); }
function mpMax(m) { return 5 * m.stats.spirit + 2 * m.level; }
function newM(name) { return { name: name, level: 1, xp: 0, unspent: 0, stats: { might: 3, agility: 3, endurance: 3, wits: 3, spirit: 3 }, hpNow: null, mpNow: null, injuries: [], cond: [] }; }
function opt(v, hi) { return v == null ? null : iv(v, 0, hi, null); }
function load(s) {
  var d = null, text = String(s || "").trim();
  try { d = JSON.parse(text); } catch (e) {}
  var bad = !!text && !(d && typeof d === "object");
  if (!d || typeof d !== "object") d = {};
  var o = { v: 1, me: d.me ? cl(d.me) : null, currency: cl(d.currency, 20) || "gold", members: [], known: [], foes: [], foesIdle: iv(d.foesIdle, 0, 99, 0), money: iv(d.money, -1e9, 1e9, 0), items: [], log: [] }, a, i, k, r;
  a = Array.isArray(d.members) ? d.members : [];
  for (i = 0; i < a.length && o.members.length < 6; i++) {
    r = a[i];
    if (!r || !cl(r.name)) continue;
    var m = newM(cl(r.name));
    m.level = iv(r.level, 1, 10, 1); m.xp = iv(r.xp, 0, 1e6, 0); m.unspent = iv(r.unspent, 0, 99, 0);
    for (k = 0; k < 5; k++) m.stats[STATS[k]] = iv(r.stats && r.stats[STATS[k]], 1, 10, 3);
    m.hpNow = opt(r.hpNow, 9999); m.mpNow = opt(r.mpNow, 9999);
    var inj = Array.isArray(r.injuries) ? r.injuries : [], cd = Array.isArray(r.cond) ? r.cond : [];
    for (k = 0; k < inj.length && m.injuries.length < 6; k++) if (inj[k] && SEV.indexOf(inj[k].sev) >= 0) m.injuries.push({ sev: inj[k].sev, zone: ZONES.indexOf(inj[k].zone) >= 0 ? inj[k].zone : "" });
    for (k = 0; k < cd.length && m.cond.length < 6; k++) if (cl(cd[k], 20)) m.cond.push(cl(cd[k], 20));
    o.members.push(m);
  }
  a = Array.isArray(d.foes) ? d.foes : [];
  for (i = 0; i < a.length && o.foes.length < 6; i++) {
    r = a[i];
    if (!r || !cl(r.name)) continue;
    o.foes.push({ name: cl(r.name), level: iv(r.level, 1, 10, 1), archetype: ARCH.indexOf(r.archetype) >= 0 ? r.archetype : "balanced", hpNow: opt(r.hpNow, 9999), state: ["fighting", "down", "fled", "gone"].indexOf(r.state) >= 0 ? r.state : "fighting", paid: r.paid === true });
  }
  a = Array.isArray(d.items) ? d.items : [];
  for (i = 0; i < a.length && o.items.length < 20; i++) if (a[i] && cl(a[i].name) && iv(a[i].n, 1, 1e6, 0) > 0) o.items.push({ name: cl(a[i].name), n: iv(a[i].n, 1, 1e6, 1) });
  a = Array.isArray(d.known) ? d.known : [];
  for (i = 0; i < a.length && o.known.length < 20; i++) if (a[i] && cl(a[i].name)) o.known.push({ name: cl(a[i].name), lv: a[i].lv === "?" ? "?" : iv(a[i].lv, 1, 99, 1) });
  a = Array.isArray(d.log) ? d.log : [];
  for (i = Math.max(0, a.length - 8); i < a.length; i++) if (typeof a[i] === "string") o.log.push(cl(a[i], 120));
  if (bad) o.log.push("the saved sheet was unreadable: started over");
  return o;
}
function find(list, name) {
  var k = cl(name).toLowerCase(), i, hit = null, n = 0;
  if (!k) return null;
  for (i = 0; i < list.length; i++) if (list[i].name.toLowerCase() === k) return list[i];
  for (i = 0; i < list.length; i++) if (list[i].name.toLowerCase().split(" ").indexOf(k) >= 0) { hit = list[i]; n++; }
  return n === 1 ? hit : null;
}
function say(S, t) { S.log.push(cl(t, 120)); if (S.log.length > 8) S.log.shift(); }
function addM(S, name) { if (S.members.length >= 6) return null; var m = newM(name); S.members.push(m); return m; }
function drop(list, x) { var i = list.indexOf(x); if (i >= 0) list.splice(i, 1); }
function cmd(S, c) {
  c = c.replace(/−/g, "-").trim();
  var m, x, n;
  if (/^reset$/i.test(c)) { S.me = null; S.currency = "gold"; S.members = []; S.known = []; S.foes = []; S.foesIdle = 0; S.money = 0; S.items = []; S.log = []; say(S, "sheet reset"); return; }
  if ((m = /^me\s*=\s*(.{1,40})$/i.exec(c))) {
    x = find(S.members, m[1]) || addM(S, cl(m[1]));
    if (!x) return say(S, "refused: the party is full (6)");
    S.me = x.name; drop(S.members, x); S.members.unshift(x); return;
  }
  if ((m = /^remove\s+(.{1,40})$/i.exec(c))) {
    var L = [S.members, S.foes, S.known];
    for (n = 0; n < 3; n++) { x = find(L[n], m[1]); if (x) { drop(L[n], x); if (S.me === x.name) S.me = null; return say(S, "removed " + x.name); } }
    return;
  }
  if ((m = /^currency\s*=\s*(.{1,20})$/i.exec(c))) { S.currency = cl(m[1], 20); return; }
  if ((m = /^money\s*=\s*(-?\d{1,9})$/i.exec(c))) { S.money = Number(m[1]); return; }
  if ((m = /^(.{1,40}?)\s+(might|agility|endurance|wits|spirit)\s*\+\s*(\d{1,2})$/i.exec(c))) {
    x = find(S.members, m[1]); n = Number(m[3]); var key = m[2].toLowerCase();
    if (!x) return say(S, "? unknown name: " + cl(m[1]));
    var sum = 0; for (var i = 0; i < 5; i++) sum += x.stats[STATS[i]];
    if (n < 1 || x.unspent < n || x.stats[key] + n > 10 || sum + n > budget(x.level)) return say(S, "refused: " + x.name + " " + key + " +" + n + " (no points to spend, or over the limit)");
    x.stats[key] += n; x.unspent -= n; return say(S, x.name + " " + key + " +" + n);
  }
  if ((m = /^(.{1,40}?)\s+(level|lv|hp)\s*=\s*(\d{1,4})$/i.exec(c))) {
    x = find(S.members, m[1]); n = Number(m[3]);
    if (!x) return say(S, "? unknown name: " + cl(m[1]));
    if (m[2].toLowerCase() === "hp") { x.hpNow = Math.min(n, hpMax(x)); return; }
    n = Math.min(10, Math.max(1, n)); if (n > x.level) x.unspent += 3 * (n - x.level);
    x.level = n; x.xp = Math.max(x.xp, xpFor(n)); return;
  }
  if ((m = /^foe\s+(.{1,60})$/i.exec(c))) {
    var rest = m[1], lv = /\blv\s*(\d{1,2})\b/i.exec(rest), ar = /\b(balanced|brute|scout|archer|caster|tank)\b/i.exec(rest);
    var name = cl(rest.replace(/\blv\s*\d{1,2}\b/i, " ").replace(/\b(balanced|brute|scout|archer|caster|tank)\b/i, " "));
    if (!name) return;
    x = find(S.foes, name);
    if (!x) { if (S.foes.length >= 6) return say(S, "refused: 6 foes at most"); x = { name: name, level: 1, archetype: "balanced", hpNow: null, state: "fighting" }; S.foes.push(x); }
    if (lv) x.level = Math.min(10, Math.max(1, Number(lv[1]))); if (ar) x.archetype = ar[1].toLowerCase(); x.hpNow = null; x.state = "fighting";
  }
}
var S = load(input.sheet), user = String(input.user || ""), reply = String(input.reply || "");
var re = /\(sheet:\s*([^)]{1,80})\)/gi, mm;
while ((mm = re.exec(user)) !== null) cmd(S, mm[1]);
var rest = user.replace(/\(sheet:[^)]*\)/gi, " ").trim();
function names(list) { var o = []; for (var i = 0; i < list.length; i++) o.push(list[i].name); return o.join(", ") || "none"; }
var story = "Roster (use these exact names). Party: " + names(S.members) + ". Foes: " + names(S.foes) + ". Items: " + names(S.items) + ". Money is counted in " + S.currency + ".\n";
if (!S.me) story += "The player character is {{user}}. The player's name is not set yet: write a first line  me: <the player's name>\n";
story += "\nPlayer wrote:\n" + rest.slice(-1000) + "\n\nStory reply:\n" + reply.slice(-4000);
return { sheet1: JSON.stringify(S), story: story };
