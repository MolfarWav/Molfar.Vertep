/**
 * The card skill lives in the Roleplay app (`.skills/edit-large-card/SKILL.md`); this repo keeps a copy in
 * `.fork/app-skills/roleplay/edit-large-card/SKILL.md` for sessions without a Roleplay checkout (CLAUDE.md, the card format
 * rule). The copy drifted once unseen (Molfar.Vertep#257, point 3: two lorebook fields missing). The two repositories are
 * apart, so this compares them only where a Roleplay checkout is at hand: `ROLEPLAY_DIR`, or a sibling folder named
 * `Molfar.Vertep-Roleplay`. Elsewhere (CI) it is skipped, and says so.
 */
import { describe, expect, it } from "bun:test";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dir, "..");
const COPY = path.join(ROOT, ".fork/app-skills/roleplay/edit-large-card/SKILL.md");
const candidates = [process.env.ROLEPLAY_DIR, path.resolve(ROOT, "../Molfar.Vertep-Roleplay")].filter((d): d is string => !!d);
const source = candidates.map((d) => path.join(d, ".skills/edit-large-card/SKILL.md")).find((f) => fs.existsSync(f));
const text = (f: string) => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");

describe("the card skill copy (Molfar.Vertep#257)", () => {
  it.skipIf(!source)("matches the Roleplay app's skill (no Roleplay checkout here: set ROLEPLAY_DIR to check)", () => {
    expect(text(COPY)).toBe(text(source as string));
  });
});
