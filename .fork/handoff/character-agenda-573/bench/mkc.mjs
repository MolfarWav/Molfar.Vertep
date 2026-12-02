import fs from "node:fs";
let s = fs.readFileSync("plugin_c.js", "utf8").split("\r\n").join("\n");
const rep = (a, b) => { if (!s.includes(a)) throw new Error("not found: " + a.slice(0, 60)); s = s.replace(a, () => b); };
rep(`    const rep = report[name] || {};\n    const close = `, `    const rep = report[name] || {};\n    const closedNow = [];\n    const close = `);
rep(`if (t) close(t, "done", "the text shows it");`, `if (t) {\n        close(t, "done", "the text shows it");\n        closedNow.push(t);\n      }`);
rep(`if (t) close(t, "dropped", "the text shows it");`, `if (t) {\n        close(t, "dropped", "the text shows it");\n        closedNow.push(t);\n      }`);
rep(`      const e = cleanAgendaEntry(raw);\n      if (!e) continue;\n`, `      const e = cleanAgendaEntry(raw);\n      if (!e) continue;\n      // a plan the same report closed is not opened again, by its id or told in other words\n      if (closedNow.some((c) => (e.id ? c.id === e.id : agendaOverlap(c.text, e.text) > 0.5))) {\n        log(name, e, "blocked", "a finished plan is not opened again");\n        continue;\n      }\n`);
fs.writeFileSync("plugin_c.js", s);
console.log("ok");
