// Which CHANGELOG features the guide describes, and the catalog Quick answer reads.
//   bun scripts/guide-audit.ts                  summary and the gap list
//   bun scripts/guide-audit.ts --json           the whole audit as JSON
//   bun scripts/guide-audit.ts --issue          the gap list as the "Guide gaps" issue body (Markdown)
//   bun scripts/guide-audit.ts --write          rewrite catalog.json
//   bun scripts/guide-audit.ts --check          exit 1 when catalog.json is out of date
// Options: --dir <guide skill folder> (default builtin-skills/vertep-guide; Roleplay's is
// <its repo>/.skills/guide), --changelog <file> (default CHANGELOG.md next to the skill's repo).
// No model: the gaps are found by words and by the marks in features.json (src/guide-catalog.ts).
import fs from "node:fs";
import path from "node:path";
import { type AuditPage, audit, buildCatalog, catalogText, type FeatureNotes, gapsMarkdown } from "../src/guide-catalog.ts";

const args = process.argv.slice(2);
const opt = (name: string): string | undefined => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const repo = path.join(import.meta.dir, "..");
const dir = path.resolve(opt("--dir") ?? path.join(repo, "builtin-skills", "vertep-guide"));
const changelogFile = path.resolve(opt("--changelog") ?? path.join(opt("--dir") ? path.resolve(dir, "..", "..") : repo, "CHANGELOG.md"));
const book = opt("--book") ?? (opt("--dir") ? path.basename(path.resolve(dir, "..", "..")) : "engine");

const pages: AuditPage[] = fs
  .readdirSync(path.join(dir, "pages"))
  .filter((f) => f.endsWith(".md"))
  .sort()
  .map((f) => {
    const markdown = fs.readFileSync(path.join(dir, "pages", f), "utf8").replace(/\r\n/g, "\n");
    return { id: f.slice(0, -3), title: /^#\s+(.+)$/m.exec(markdown)?.[1]?.trim() ?? f.slice(0, -3), markdown };
  });
const notesFile = path.join(dir, "features.json");
const notes: FeatureNotes = fs.existsSync(notesFile) ? JSON.parse(fs.readFileSync(notesFile, "utf8")) : {};
const result = audit(fs.readFileSync(changelogFile, "utf8"), pages, notes);
const catalogFile = path.join(dir, "catalog.json");
const fresh = catalogText(buildCatalog(result, notes));
const stale = !fs.existsSync(catalogFile) || fs.readFileSync(catalogFile, "utf8").replace(/\r\n/g, "\n") !== fresh;

if (args.includes("--write")) {
  fs.writeFileSync(catalogFile, fresh);
  console.log(`wrote ${path.relative(process.cwd(), catalogFile)}: ${buildCatalog(result, notes).features.length} features`);
} else if (args.includes("--check")) {
  if (stale) {
    console.error("catalog.json is out of date: run bun scripts/guide-audit.ts --write");
    process.exit(1);
  }
  console.log("catalog.json is up to date");
} else if (args.includes("--json")) {
  console.log(JSON.stringify({ ...result, catalogStale: stale }, null, 2));
} else if (args.includes("--issue")) {
  console.log(gapsMarkdown(result, { book, catalogStale: stale }));
} else {
  const n = (s: string) => result.rows.filter((r) => r.status === s).length;
  console.log(`since ${result.since}: ${result.rows.length} features · ${n("manual")} marked · ${n("auto")} matched · ${n("skip")} skipped · ${n("gap")} gaps${stale ? " · catalog.json out of date" : ""}`);
  for (const r of result.rows) {
    const where = r.status === "gap" ? r.near.map((m) => `${m.page}:${Math.round(m.words * 100)}%${m.labels.length ? `+${m.labels.length}l` : ""}`).join(" ") : r.status === "skip" ? (r.skip ?? "") : r.pages.join(" ");
    console.log(`${r.status.padEnd(6)} ${r.feature.version.padEnd(10)} ${r.feature.key}  ->  ${where}`);
  }
  for (const m of result.missingPages) console.log(`!! ${m.key}: no page ${m.page}`);
  for (const k of result.unknownNotes) console.log(`!! features.json: ${k} is in no CHANGELOG bullet`);
}
