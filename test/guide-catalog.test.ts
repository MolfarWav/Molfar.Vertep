// The guide's feature catalog: which CHANGELOG feature is on which guide page, and how
// Quick answer reads it (scripts/guide-audit.ts, src/guide-catalog.ts).
import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { setBuiltinSkillsDir } from "../src/agent/memory.js";
import { guideContents, guideExcerpts, guidePages, QUICK_LIMITS } from "../src/agent/quick.js";
import { type AuditPage, audit, autoSkip, buildCatalog, catalogText, compareVersions, featureName, gapsMarkdown, matchFeature, parseChangelog } from "../src/guide-catalog.js";
import { readGuideCatalog } from "../src/guide-pages.js";

const CHANGELOG = `# Changelog

Intro text.

## Unreleased

- **A budget bar against the estimate (#600).** Once you agree, a thin bar shows "80% of the estimate" with "Review" and "Stop".
- **No engine code changed.** This release carries Roleplay.

## 1.2.0 (2026-12-01)

- **Sync sorts conflicts into folders.** The list "Changed on both devices" is grouped.
  It goes on here.
- New (#255): **an embeddings model on this computer, one click.** Settings > Memory.
- Roleplay 4.1.0 comes with this release as an app update: lots of things.
- Tooling: the browser check compiles again.
- **No engine code changed.** Social 0.3.0.

## 1.0.0 (2026-11-01)

- **Very old feature.** Before since.
`;

const PAGES: AuditPage[] = [
  { id: "molfar", title: "Molfar", markdown: "# Molfar\n\n## What he asks first\n\nA budget bar shows the estimate: \"80% of the estimate\", with \"Review\" and \"Stop\". Apps and models and files.\n" },
  { id: "devices", title: "Devices", markdown: "# Devices\n\n## Sync\n\nIf the same thing \"Changed on both devices\", the conflicts are sorted into folders. Apps and models and files.\n" },
  { id: "apps", title: "Apps", markdown: "# Apps\n\nApps and models and files. A model on this computer.\n" },
];

describe("CHANGELOG bullets", () => {
  it("reads titles, issues, labels and releases", () => {
    const all = parseChangelog(CHANGELOG);
    expect(all.map((f) => f.version)).toEqual(["Unreleased", "Unreleased", "1.2.0", "1.2.0", "1.2.0", "1.2.0", "1.2.0", "1.0.0"]);
    const [bar, , sync, emb] = all;
    expect(bar).toMatchObject({ key: "a-budget-bar-against-the-estimate", title: "A budget bar against the estimate (#600)", issues: [600] });
    expect(bar?.labels).toEqual(["80% of the estimate", "Review", "Stop"]);
    expect(sync?.text).toContain("It goes on here.");
    expect(emb).toMatchObject({ key: "an-embeddings-model-on-this-computer-one-click", issues: [] });
  });

  it("a repeated title: the oldest keeps the plain key, so a new bullet never takes it over", () => {
    const keys = parseChangelog(CHANGELOG).filter((f) => f.key.startsWith("no-engine-code-changed")).map((f) => `${f.version}:${f.key}`);
    expect(keys).toEqual(["Unreleased:no-engine-code-changed-2", "1.2.0:no-engine-code-changed"]);
  });

  it("app releases and tooling skip themselves", () => {
    const all = parseChangelog(CHANGELOG);
    expect(all.filter((f) => autoSkip(f)).map((f) => f.key)).toEqual(["no-engine-code-changed-2", "roleplay-4-1-0-comes-with-this-release", "tooling-the-browser-check-compiles-again", "no-engine-code-changed"]);
  });

  it("versions compare as numbers, Unreleased last", () => {
    expect(compareVersions("1.10.3", "1.9.9")).toBe(1);
    expect(compareVersions("Unreleased", "9.0.0")).toBe(1);
    expect(compareVersions("1.2.0", "1.2.0")).toBe(0);
  });
});

describe("matching a feature to pages", () => {
  it("rare words and quoted labels cover a page; words every page has do not", () => {
    const [bar, , sync] = parseChangelog(CHANGELOG);
    if (!bar || !sync) throw new Error("no bullets");
    expect(matchFeature(bar, PAGES)[0]).toMatchObject({ page: "molfar", covered: true });
    expect(matchFeature(sync, PAGES)[0]).toMatchObject({ page: "devices", covered: true });
    const common = { ...bar, title: "Apps and models and files", labels: [] };
    expect(matchFeature(common, PAGES).some((m) => m.covered)).toBe(false);
  });

  it("the audit: marks win, app releases skip, older releases are left out, stale marks are reported", () => {
    const r = audit(CHANGELOG, PAGES, {
      since: "1.2.0",
      features: { "an-embeddings-model-on-this-computer-one-click": { pages: ["apps", "settings"] }, gone: { skip: "x" } },
    });
    const status = Object.fromEntries(r.rows.map((x) => [x.feature.key, x.status]));
    expect(status).toEqual({
      "a-budget-bar-against-the-estimate": "auto",
      "no-engine-code-changed-2": "skip",
      "sync-sorts-conflicts-into-folders": "auto",
      "an-embeddings-model-on-this-computer-one-click": "manual",
      "roleplay-4-1-0-comes-with-this-release": "skip",
      "tooling-the-browser-check-compiles-again": "skip",
      "no-engine-code-changed": "skip",
    });
    expect(r.unknownNotes).toEqual(["gone"]);
    expect(r.missingPages).toEqual([{ key: "an-embeddings-model-on-this-computer-one-click", page: "settings" }]);
  });

  it("a feature no page describes is a gap, with the closest pages", () => {
    const md = `## 1.3.0 (2026-12-02)\n\n- **Dice rolls with advantage.** Roll twice, keep the higher.\n`;
    const r = audit(md, PAGES, {});
    expect(r.rows[0]?.status).toBe("gap");
    expect(gapsMarkdown(r, { book: "engine" })).toContain("| Dice rolls with advantage | 1.3.0 |");
  });
});

describe("the catalog", () => {
  it("lists covered features with names and search words, the same bytes every time", () => {
    const notes = { since: "1.2.0", features: { "a-budget-bar-against-the-estimate": { pages: ["molfar"], name: "Budget bar; estimate", uk: ["бюджет", "кошторис"] } } };
    const r = audit(CHANGELOG, PAGES, notes);
    const c = buildCatalog(r, notes);
    expect(c.features.map((f) => f.key)).toEqual(["a-budget-bar-against-the-estimate", "sync-sorts-conflicts-into-folders"]);
    expect(c.features[0]).toMatchObject({ name: "Budget bar, estimate", since: "Unreleased", issues: [600], pages: ["molfar"], terms: { uk: ["бюджет", "кошторис"] } });
    expect(c.features[0]?.terms.en).toContain("budget");
    expect(catalogText(c)).toBe(catalogText(buildCatalog(audit(CHANGELOG, PAGES, notes), notes)));
  });

  it("a name without a mark is the title's first clause, at most 60 characters, no issue numbers", () => {
    const [bar] = parseChangelog(CHANGELOG);
    if (!bar) throw new Error("no bullet");
    expect(featureName(bar)).toBe("A budget bar against the estimate");
    expect(featureName({ ...bar, title: "Settings > Sync: a very long title that goes on and on and on past the limit" })).toBe("Settings > Sync");
  });

  it("the engine's own catalog is current", () => {
    const dir = path.join(import.meta.dir, "..", "builtin-skills", "vertep-guide");
    const pages = fs.readdirSync(path.join(dir, "pages")).filter((f) => f.endsWith(".md")).map((f) => {
      const markdown = fs.readFileSync(path.join(dir, "pages", f), "utf8");
      return { id: f.slice(0, -3), title: /^#\s+(.+)$/m.exec(markdown)?.[1] ?? "", markdown };
    });
    const notes = JSON.parse(fs.readFileSync(path.join(dir, "features.json"), "utf8"));
    const r = audit(fs.readFileSync(path.join(import.meta.dir, "..", "CHANGELOG.md"), "utf8"), pages, notes);
    expect(r.missingPages).toEqual([]);
    expect(r.unknownNotes).toEqual([]);
  });
});

describe("Quick answer reads the catalog", () => {
  let tmp: string;
  beforeEach(() => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), "guide-catalog-"));
    const put = (rel: string, text: string) => {
      fs.mkdirSync(path.dirname(path.join(tmp, "builtin", rel)), { recursive: true });
      fs.writeFileSync(path.join(tmp, "builtin", rel), text);
    };
    setBuiltinSkillsDir(path.join(tmp, "builtin"));
    put("vertep-guide/SKILL.md", "---\nname: vertep-guide\ndescription: test\n---\nbody\n");
    put("vertep-guide/pages/index.md", "# Start here\n\nWelcome.\n");
    put("vertep-guide/pages/molfar.md", "# Molfar\n\n## Costs\n\nA thin bar over the message box.\n\n## Memory\n\nNotes.\n");
    put(
      "vertep-guide/catalog.json",
      JSON.stringify({
        version: 1,
        features: [
          { name: "Budget bar against the estimate", pages: ["molfar"], terms: { en: ["budget"], uk: ["кошторис"] } },
          { name: "Budget bar", pages: ["molfar"], terms: { en: [] } },
          { name: "On a page that is gone", pages: ["Bad Id"], terms: {} },
          { name: 5, pages: ["molfar"] },
        ],
      }),
    );
  });
  afterEach(() => {
    setBuiltinSkillsDir(null);
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  it("reads only valid entries", () => {
    expect(readGuideCatalog(tmp, "vertep").map((f) => f.name)).toEqual(["Budget bar against the estimate", "Budget bar"]);
    expect(readGuideCatalog(tmp, "nope")).toEqual([]);
  });

  it("the contents name a page's features; an older name a newer one starts with is dropped", () => {
    const pages = guidePages(tmp);
    expect(pages.find((x) => x.page === "molfar")?.features).toEqual(["Budget bar against the estimate"]);
    expect(guideContents(pages)).toContain("- vertep/molfar: Molfar — Costs · Memory | features: Budget bar against the estimate");
  });

  it("too long: headings go first, then features", () => {
    const [first] = guidePages(tmp);
    if (!first) throw new Error("no page");
    const many = Array.from({ length: 150 }, (_, i) => ({ ...first, page: `p${i}`, headings: ["a heading"], features: ["a feature name here"] }));
    const noHeads = guideContents(many);
    expect(noHeads).not.toContain("a heading");
    expect(noHeads).toContain("a feature name here");
    const huge = Array.from({ length: 400 }, (_, i) => ({ ...first, page: `p${i}`, headings: ["a heading"], features: ["a feature name here"] }));
    const bare = guideContents(huge);
    expect(bare.length).toBeLessThanOrEqual(QUICK_LIMITS.contentsChars);
    expect(bare).not.toContain("a feature name");
  });

  it("the word match finds a page by a feature's Ukrainian word the page itself lacks", () => {
    expect(guideExcerpts(tmp, "де мій кошторис?", "uk")[0]).toMatchObject({ page: "molfar" });
  });
});
