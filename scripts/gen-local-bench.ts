/**
 * Measures the text models on this computer (#625) and prints a table to paste into an issue. Opt-in: nothing runs it,
 * no test and no build, and it downloads nothing. Download a model first in Settings > Connections and models.
 *
 *   bun run scripts/gen-local-bench.ts [--data <data folder>] [--model <id>]... [--context 8192] [--gpu cpu|auto]
 *                                      [--embeddings yes|no] [--runs 1]
 *
 * --data        the engine's data folder (default: DATA_DIR, then ./data). Close the engine first: two loaded models
 *               would measure each other.
 * --embeddings  only a note for the table: whether an embeddings model was in memory at the same time.
 * The questions are fixed (src/gen-local/fixtures.ts), in English and Ukrainian: sorting, extraction, a proposed change.
 * The table holds the computer's kind, never its name, a user or a path.
 */
import os from "node:os";
import path from "node:path";
import { GEN_FIXTURES } from "../src/gen-local/fixtures.js";
import { type GenTestResult, LocalGeneration } from "../src/gen-local/index.js";
import { runningEngine } from "../src/lock.js";

const args = process.argv.slice(2);
const all = (name: string) => args.flatMap((a, i) => (a === `--${name}` && args[i + 1] ? [args[i + 1] as string] : []));
const one = (name: string) => all(name)[0];
if (args.includes("--help")) {
  console.log("bun run scripts/gen-local-bench.ts [--data <folder>] [--model <id>]... [--context 8192] [--gpu cpu|auto] [--embeddings yes|no] [--runs 1]");
  process.exit(0);
}

const data = path.resolve(one("data") ?? process.env.DATA_DIR ?? "data");
if (await runningEngine(data)) {
  console.error("The engine is running on this data folder. Close it first: two loaded models would measure each other.");
  process.exit(1);
}
const gen = new LocalGeneration({ dir: path.join(data, "gen-local") });
const ready = gen.status().models.filter((m) => m.state === "ready");
const wanted = all("model").length ? ready.filter((m) => all("model").includes(m.id)) : ready;
if (!wanted.length) {
  console.error(`No downloaded model ${all("model").length ? `named ${all("model").join(", ")} ` : ""}in this data folder. Download one in Settings > Connections and models, or pass --data.`);
  process.exit(1);
}

const before = gen.settings();
const gpu = one("gpu") === undefined ? before.gpu : one("gpu");
const context = one("context") === undefined ? before.context : Number(one("context"));
const runs = Math.max(1, Math.min(20, Number(one("runs")) || 1));
const gib = (n: number | null) => (n === null ? "not known" : `${(n / 2 ** 30).toFixed(1)} GB`);
const sec = (ms: number | null) => (ms === null ? "-" : `${(ms / 1000).toFixed(1)} s`);
const rows: string[] = [];
const misses: string[] = [];
try {
  gen.setSettings({ gpu, context });
  for (const m of wanted) {
    for (let run = 1; run <= runs; run++) {
      await gen.unload(); // every run starts cold
      console.error(`${m.title}, run ${run} of ${runs}: ${GEN_FIXTURES.length} questions…`);
      let t: GenTestResult;
      try {
        t = await gen.test(m.id, GEN_FIXTURES);
      } catch (e) {
        rows.push(`| ${m.title} ${m.quantization} | failed | | | | | |`);
        misses.push(`- ${m.title}: ${(e as Error).message}`);
        continue;
      }
      const by = (lang: string) => { const c = t.cases.filter((x) => x.lang === lang); return `${c.reduce((a, x) => a + x.right, 0)}/${c.reduce((a, x) => a + x.total, 0)}`; };
      rows.push(`| ${m.title} ${m.quantization} | ${t.cases.filter((c) => c.valid).length}/${t.cases.length} | ${by("en")} | ${by("uk")} | ${sec(t.coldFirstMs)} / ${sec(t.warmFirstMs)} | ${t.tokensPerSec ?? "-"} | ${gib(t.peakBytes)} |`);
      for (const c of t.cases) if (!c.valid || c.right < c.total) misses.push(`- ${m.title}, ${c.id}: ${c.valid ? "" : "not in the asked form, "}${c.right} of ${c.total} right`);
    }
  }
} finally {
  gen.setSettings(before);
  await gen.close();
}
const st = gen.status();
const backend = gpu === "auto" ? `automatic (${st.program.gpu ?? "the program has no graphics part here"}, as much as fits)` : "processor only";
console.log(`### Text models on one computer, ${new Date().toISOString().slice(0, 10)}

- System: ${os.platform()} ${os.release()} ${os.arch()}
- Processor: ${st.computer.cpu || "not known"}, ${st.computer.cores} threads
- Memory: ${gib(st.computer.ramBytes)}
- Program: llama.cpp ${st.program.version}, ${backend}
- Context: ${context} tokens
- Embeddings model in memory at the same time: ${one("embeddings") ?? "not noted"}
- Video memory: not measured by this script

| Model | Right form | Fields right, English | Fields right, Ukrainian | First word cold / warm | Tokens per second | Peak memory |
| --- | --- | --- | --- | --- | --- | --- |
${rows.join("\n")}
${misses.length ? `\nWhat went wrong:\n${misses.join("\n")}\n` : ""}`);
process.exit(0);
