/** The diff the owner reads before a change asked by an external app is applied (#626): nothing of it may hide. */
import { describe, expect, it } from "bun:test";
import { diffText, foldSame, hiddenCount, showHidden } from "../client/src/text-diff.js";

const old = (d: ReturnType<typeof diffText>) => d.pieces.filter((p) => p.kind !== "added").map((p) => p.text).join("");
const fresh = (d: ReturnType<typeof diffText>) => d.pieces.filter((p) => p.kind !== "removed").map((p) => p.text).join("");

describe("text diff", () => {
  it("holds both texts exactly, whatever the alphabet", () => {
    for (const [a, b] of [
      ["A quiet port.", "A loud port.\nGulls."],
      ["", "Щось нове"],
      ["Тиха гавань біля моря, де сплять човни.", "Гучна гавань біля моря, де кричать чайки."],
      ["同じ港", "違う港"],
      ["a b c", "a\u200B b c"],
      ["x ".repeat(3000), "y z ".repeat(3000)],
    ] as const) {
      const d = diffText(a, b);
      expect(old(d)).toBe(a);
      expect(fresh(d)).toBe(b);
    }
  });

  it("changes whole words, and joins neighbours into one change", () => {
    expect(diffText("Тиха стара гавань", "Гучна нова гавань").pieces).toEqual([
      { kind: "removed", text: "Тиха стара" },
      { kind: "added", text: "Гучна нова" },
      { kind: "same", text: " гавань" },
    ]);
  });

  it("says when almost everything is new", () => {
    const text = "The harbour pilot knows every rock between the lighthouse and the old pier by heart.";
    expect(diffText(text, text.replace("old", "new")).rewritten).toBe(false);
    expect(diffText(text, "Zebra zoo zigzag quickly jumps over lazy foxes while bees hum under bright summer clouds").rewritten).toBe(true);
  });

  it("names characters nobody can see, and leaves emoji and line ends alone", () => {
    expect(showHidden("a\u202Eb\u200Bc")).toEqual(["a", { code: "U+202E" }, "b", { code: "U+200B" }, "c"]);
    expect(showHidden("x\u{E0041}\u00AD\u2800\u3164").filter((p) => typeof p !== "string")).toHaveLength(4);
    expect(hiddenCount("line\nline\ttab 👩‍🚀 ❤️ 👍🏽")).toBe(0);
    // a joiner outside an emoji is not one
    expect(hiddenCount("a\u200Db")).toBe(1);
    expect(hiddenCount("👩\u200Db")).toBe(1);
    expect(showHidden("a\u00A0b")).toEqual(["a\u00A0b"]);
    expect(showHidden("a\u00A0b", true)).toEqual(["a", { code: "U+00A0" }, "b"]);
  });

  it("folds only long unchanged text, and loses nothing of it", () => {
    expect(foldSame("short")).toBeNull();
    const long = "word ".repeat(200);
    const fold = foldSame(long)!;
    expect(fold.head + fold.hidden + fold.tail).toBe(long);
    expect(fold.hidden.length).toBeGreaterThan(700);
  });
});
