// The run report under a finished reply (redesign A8): what a run changed, read off its tool steps.
import { describe, expect, test } from "bun:test";
import { reportLine, runReport } from "../client-agent/src/run-report.js";
import type { PartData } from "../client-agent/src/runs.js";

const tool = (name: string, args: Record<string, unknown>, output = "", state: "ok" | "error" = "ok"): PartData => ({ kind: "tool", callId: `${name}-${Math.random()}`, name, args, state, output });

describe("run report", () => {
  test("counts files, memory, skills and questions", () => {
    const r = runReport([
      { kind: "text", text: "Done." },
      tool("write_file", { path: "apps/a/src/x.ts" }),
      tool("edit_file", { path: "apps/a/src/x.ts" }),
      tool("json_set", { path: "apps/a/data/card.json" }),
      tool("edit_file", { path: "apps/a/src/y.ts" }, "", "error"),
      tool("ask_user", { question: "Which one?" }),
      tool("ask_user", { question: "Sure?" }),
      tool("memory_propose", { scope: "app:a", entry: "Uses tabs", topic: "style" }, "Saved to .memory/apps/a/style.md: - Uses tabs (2026-12-14)"),
      tool("memory_propose", { scope: "global", entry: "x" }, "Not saved: the user skipped this entry. Do not propose it again."),
      tool("skill_propose", { name: "card-check" }, "Saved skills/card-check/SKILL.md. It is in your skills list from the next session"),
    ]);
    expect(r.files).toEqual(["apps/a/src/x.ts", "apps/a/data/card.json"]);
    expect(r.fileCount).toBe(2);
    expect(r.questions).toBe(2);
    expect(r.memory).toEqual([{ scope: "app:a", topic: "style", line: "- Uses tabs (2026-12-14)", replaced: false }]);
    expect(r.skills).toEqual(["card-check"]);
    expect(reportLine(r)).toBe("Changed 2 files · memory +1 · skill saved · 2 questions");
  });

  test("a replaced entry is reported but marked, so Undo leaves it alone", () => {
    const r = runReport([tool("memory_propose", { entry: "B" }, "Saved to .memory/MEMORY.md: - B\nReplaced: - A")]);
    expect(r.memory[0]).toMatchObject({ scope: "global", line: "- B", replaced: true });
  });

  test("a removed entry is reported on its own and is nothing to undo (#731)", () => {
    const r = runReport([
      tool("memory_propose", { scope: "app:a", replaces: "tabs" }, "Removed from apps/a/.memory/MEMORY.md: - 2026-12-01: Uses tabs"),
      tool("memory_propose", { scope: "global", replaces: "x" }, "Kept: the user did not remove this entry."),
    ]);
    expect(r.memory).toEqual([]);
    expect(r.removed).toEqual([{ scope: "app:a", line: "- 2026-12-01: Uses tabs" }]);
    expect(reportLine(r)).toBe("memory −1");
  });

  test("checkpoint counts win when the shell changed more files than the tools name", () => {
    const r = runReport([tool("write_file", { path: "apps/a/src/x.ts" })], [{ id: "c1", app: "a", label: "before", changed: 3, dataCount: 1 }]);
    expect(r.fileCount).toBe(4);
    expect(reportLine(r)).toBe("Changed 4 files");
  });

  test("a run that changed nothing has no line, questions alone included", () => {
    expect(reportLine(runReport([tool("ask_user", {}), tool("read_file", { path: "x" })]))).toBe("");
  });
});

describe("budget bar wording", () => {
  test("spend against the estimate, capped bar, a warning from 80% on", async () => {
    const { budgetLine } = await import("../client-agent/src/lib/budget.js");
    expect(budgetLine(0.39, 0.5).warning).toBeNull();
    // before the money is spent, while Stop still saves something (#627)
    expect(budgetLine(0.4, 0.5)).toEqual({ text: "80% of the estimate · $0.400 of $0.500", share: 0.8, warning: "Close to the estimate" });
    expect(budgetLine(0.5, 0.5).warning).toBe("Close to the estimate");
    const over = budgetLine(0.6, 0.5);
    expect(over.share).toBe(1);
    expect(over.warning).toBe("Over the estimate");
    expect(over.text.startsWith("120% of the estimate")).toBe(true);
  });
});
