// Runs an agent file through the real run loop twice: scripts as plain functions, and scripts in the engine's QuickJS box.
// Prints any scenario where the two disagree.
// usage (from the engine repo): ROLEPLAY_DIR=<Roleplay checkout> bun .fork/handoff/rpg-sheet/sandbox-diff.ts <agent.json> <scenarios.json>
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { runScript } from "../../../src/plugins/script-box";

// The Roleplay checkout (the agent runner lives there): ROLEPLAY_DIR=<path to Molfar.Vertep-Roleplay>
const run: any = await import(pathToFileURL(path.resolve(process.env.ROLEPLAY_DIR!, "src/canvas-kit/boards/agent-run.js")).href);

type Json = Record<string, any>;
const f: Json = JSON.parse(fs.readFileSync(process.argv[2]!, "utf8"));
const scenarios: Json[] = JSON.parse(fs.readFileSync(process.argv[3]!, "utf8"));
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

async function drive(ctx: Json, lines: string, box: boolean) {
  const answers: Json = {};
  for (let i = 0; i < 14; i++) {
    const r = run.runAgent(f, ctx, answers) as Json;
    if (r.status !== "need") return clone(r);
    for (const q of r.requests) {
      if (q.kind === "script") {
        if (box) {
          const res = await runScript({ code: q.code, input: clone(q.input), seed: ctx.seed ?? "s" }, "diff");
          answers[q.node] = res.ok ? { value: res.value } : { error: res.error };
          if (!res.ok) console.log("  SCRIPT ERROR", q.node, res.error);
        } else answers[q.node] = { value: clone(new Function("input", "seed", `"use strict";\n${q.code}`)(clone(q.input), ctx.seed ?? "s")) };
      } else answers[q.node] = { text: lines };
    }
  }
  throw new Error("did not finish");
}
const apply = (own: Json, r: Json): Json => { const n = { ...own }; for (const w of r.writes ?? []) if (w.op === "own.set") n[w.field] = w.value; return n; };

let bad = 0;
for (const [i, s] of scenarios.entries()) {
  const start = (): Json => { const o: Json = {}; for (const [k, v] of Object.entries(f.agent.state as Json)) o[k] = (v as Json).start ?? ""; return o; };
  let ownA: Json = start(), ownB: Json = start();
  for (const [j, st] of (s.steps as Json[]).entries()) {
    const a = await drive({ inputs: { reply: st.reply ?? "y", user: st.user ?? "x" }, own: ownA, dash: st.dash ?? {} }, st.lines ?? "none", false);
    const b = await drive({ inputs: { reply: st.reply ?? "y", user: st.user ?? "x" }, own: ownB, dash: st.dash ?? {} }, st.lines ?? "none", true);
    ownA = apply(ownA, a); ownB = apply(ownB, b);
    const same = JSON.stringify(ownA) === JSON.stringify(ownB) && JSON.stringify(a.outputs) === JSON.stringify(b.outputs);
    if (!same) { bad++; console.log(`DIFF scenario ${i} step ${j}`); console.log(JSON.stringify(ownA).slice(0, 400)); console.log(JSON.stringify(ownB).slice(0, 400)); }
  }
  if (!s.quiet) console.log(`scenario ${i} (${s.name}): last sheet ${String(ownB.sheet).slice(0, 160)}`);
}
console.log(bad ? `${bad} DIFFERENCES` : "QuickJS and plain functions agree on every step");
process.exit(bad ? 1 : 0);
