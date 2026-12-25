/**
 * #724: a plugin's manifest goes through the update's three-way merge like any other file, but the engine stamps
 * `origin` and `source` into it, and the commit in that stamp is new with every update. A user's `limits` written after
 * the stamp conflicted with it, though nobody else had touched them.
 */
import { describe, expect, it } from "bun:test";
import { mergeTrees, type UpdateStrategy } from "../src/apps/update.js";

const F = "plugins/net/manifest.json";
const REPO = "https://example.com/app.git";
const J = (o: unknown) => Buffer.from(`${JSON.stringify(o, null, 2)}\n`);
const up = (version: string, networkHosts = ["a.com", "b.com"]) => ({ name: "Net", version, permissions: ["routes", "network"], networkHosts });
const stamp = (m: object, head: string, git = REPO) => ({ ...m, origin: "imported", source: { git, head } });
const base = stamp(up("1.0.0"), "aaa");
const merge = async (ours: object, theirs: object, strategy: UpdateStrategy = "merge", file = F) => {
  const r = await mergeTrees(new Map([[file, J(base)]]), new Map([[file, J(ours)]]), new Map([[file, J(theirs)]]), strategy, { base: "v1", theirs: "v2" });
  return { conflicts: r.conflicts.length, text: r.writes.get(file)?.toString() ?? "" };
};
const mine = { ...stamp(up("1.0.0", ["a.com", "b.com", "user.com"]), "aaa"), limits: { executionMs: 30000 } };

describe("a plugin manifest in an app update (#724)", () => {
  it("the user's host and limits survive, with the update's version and stamp, and no question", async () => {
    const r = await merge(mine, stamp(up("1.0.1"), "bbb"));
    expect(r.conflicts).toBe(0);
    expect(JSON.parse(r.text)).toEqual({ ...up("1.0.1", ["a.com", "b.com", "user.com"]), origin: "imported", source: { git: REPO, head: "bbb" }, limits: { executionMs: 30000 } });
  });

  it("a host list both sides changed is still the user's decision, and only that", async () => {
    const theirs = stamp(up("1.0.1", ["a.com", "b.com", "new.com"]), "bbb");
    expect((await merge(mine, theirs)).conflicts).toBe(1);
    const kept = JSON.parse((await merge(mine, theirs, "mine")).text);
    expect(kept.networkHosts).toContain("user.com");
    expect(kept.version).toBe("1.0.1");
    expect(kept.source.head).toBe("bbb");
    const marked = (await merge(mine, theirs, "agent")).text;
    expect(marked.match(/<<<<<<</g)).toHaveLength(1);
    expect(marked).not.toContain('"aaa"');
  });

  it("a plugin from another repository, another file and broken JSON are merged as plain text, as before", async () => {
    const other = { ...stamp(up("1.0.0"), "aaa", "https://example.com/other.git"), limits: { executionMs: 1 } };
    expect((await merge(other, stamp(up("1.0.1"), "bbb"))).conflicts).toBe(1);
    expect((await merge(mine, stamp(up("1.0.1"), "bbb"), "merge", "src/plugin.json")).conflicts).toBe(1);
    const r = await mergeTrees(new Map([[F, J(base)]]), new Map([[F, Buffer.from("{ broken")]]), new Map([[F, J(stamp(up("1.0.1"), "bbb"))]]), "merge", { base: "v1", theirs: "v2" });
    expect(r.conflicts).toHaveLength(1);
  });
});
