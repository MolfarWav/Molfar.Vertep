/** #622: the batch tools work records out locally and send back a count and a small sample. */
import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createBatchReader, BATCH_LIMITS } from "../src/agent/batch.js";
import { buildUserTools, WRITE_TOOLS, type AgentToolOptions } from "../src/agent/tools.js";
import { newPlanState, planGate } from "../src/agent/run-tools.js";
import { appCodeTouched, appTouched } from "../src/agent/memory.js";
import { bootstrapUserDir } from "../src/paths.js";

let dataDir: string;
beforeEach(() => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "json-batch-"));
});
afterEach(() => fs.rmSync(dataDir, { recursive: true, force: true }));

const DIR = "apps/roleplay/data";

function setup(files: Record<string, unknown>, opts: Partial<AgentToolOptions> = {}, user = "alice") {
  const p = bootstrapUserDir(dataDir, user);
  const paths = Object.keys(files).map((name) => `${DIR}/${name}`);
  for (const [name, content] of Object.entries(files)) {
    const abs = path.join(p.root, DIR, name);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, typeof content === "string" ? content : JSON.stringify(content));
  }
  const tools = buildUserTools(user, p, { dataDir: p.root, ...opts });
  const tool = (name: string) => {
    const t = tools.find((x) => x.name === name);
    if (!t) throw new Error(`${name} missing`);
    return async (params: unknown, signal?: AbortSignal) => {
      const out = await t.execute("test", params as never, signal);
      return JSON.parse((out.content[0] as { text: string }).text);
    };
  };
  const read = (rel: string): string => fs.readFileSync(path.join(p.root, rel), "utf8");
  return { p, paths, query: tool("json_batch"), write: tool("json_batch_set"), read };
}

const select = (sources: string[], fields: string[], extra: object = {}) => ({ id: "r", op: "select", sources, fields, ...extra });

describe("json_batch", () => {
  it("answers the issue's example: a count and matching ids, no document", async () => {
    const { paths, query } = setup({
      "a.json": { id: "a", status: "open", body: "SECRET-A".repeat(100) },
      "b.json": { id: "b", status: "closed", body: "SECRET-B".repeat(100) },
    });
    const out = await query({
      steps: [select(paths, ["/id", "/status"]), { id: "m", op: "filter", from: "r", field: "/status", equals: "open" }],
      return: { from: "m", fields: ["/id"], limit: 5 },
    });
    expect(out).toEqual({ matched: 1, rows: [{ id: "a" }], truncated: false });
  });

  it("counts only, over the members of a list in each file", async () => {
    const { paths, query } = setup({
      "book.json": { entries: [{ id: 1, disabled: true }, { id: 2 }, { id: 3, disabled: true }] },
    });
    const out = await query({
      steps: [select(paths, [], { each: "/entries" }), { id: "m", op: "filter", from: "r", field: "/disabled", equals: true }],
      return: { from: "m" },
    });
    expect(out).toEqual({ matched: 2, rows: [], truncated: false, missing: { "/disabled": 1 } });
  });

  it("sorts, groups, compares and checks without sending the records", async () => {
    const { paths, query } = setup({
      "old.json": { entries: [{ id: "x", order: 2, tags: ["town"], text: "one" }, { id: "y", order: 1, tags: ["town", "sea"], text: "two" }] },
      "new.json": { entries: [{ id: "y", order: 1, tags: ["town", "sea"], text: "changed" }, { id: "z", order: 3, tags: [], text: "" }] },
    });
    const entries = (id: string, file: string) => ({ id, op: "select", sources: [file], each: "/entries", fields: ["/id", "/text"] });
    const [oldFile, newFile] = paths as [string, string];

    const sorted = await query({ steps: [entries("a", oldFile), { id: "s", op: "sort", from: "a", field: "/order" }], return: { from: "s", fields: ["/id"] } });
    expect(sorted.rows).toEqual([{ id: "y" }, { id: "x" }]);
    const grouped = await query({ steps: [entries("a", oldFile), { id: "g", op: "group", from: "a", field: "/tags" }], return: { from: "g" } });
    expect(grouped.rows).toEqual([{ tags: "town", count: 2 }, { tags: "sea", count: 1 }]);
    const diff = await query({
      steps: [entries("a", oldFile), entries("b", newFile), { id: "d", op: "compare", from: "a", with: "b", field: "/id" }],
      return: { from: "d" },
    });
    expect(diff.rows).toEqual([
      { id: "x", status: "only_in_from" },
      { id: "y", status: "changed", changed: ["text"] },
      { id: "z", status: "only_in_with" },
    ]);
    const checked = await query({
      steps: [entries("b", newFile), { id: "c", op: "check", from: "b", rules: [{ field: "/text", required: true, maxLength: 3 }] }],
      return: { from: "c" },
    });
    expect(checked.rows.map((r: { problems: string[] }) => r.problems)).toEqual([["/text is longer than 3"], ["/text is empty"]]);
  });

  it("never presents a partial count as complete", async () => {
    const { p, paths, query } = setup({ "a.json": { v: 1 }, "bad.json": "{nope", "auth.json": { v: 1 }, "settings.txt": "x" });
    fs.writeFileSync(path.join(p.root, "auth.json"), JSON.stringify({ v: "key" }));
    const out = await query({ steps: [select([...paths, "../outside.json", "auth.json", `${DIR}/gone.json`], ["/v"])], return: { from: "r" } });
    expect(out.partial).toBe(true);
    expect(out.rows).toEqual([{ v: 1 }]);
    expect(out.failed.map((f: { file: string }) => f.file)).toContain("auth.json");
    expect(out.failed.find((f: { file: string }) => f.file === `${DIR}/bad.json`).why).toBe("not valid JSON");
    expect(out.failed.find((f: { file: string }) => f.file === `${DIR}/gone.json`).why).toBe("not found");
    expect(JSON.stringify(out)).not.toContain("key");
  });

  it("gives no result when nothing a step depends on could be read", async () => {
    const { query } = setup({});
    const out = await query({
      steps: [select([`${DIR}/gone.json`], ["/v"]), { id: "m", op: "filter", from: "r", field: "/v", equals: 1 }],
      return: { from: "m" },
    });
    expect(out.error).toContain('"m"');
    expect(out).not.toHaveProperty("matched");
  });

  it("refuses the whole plan before reading anything", async () => {
    const { paths, query } = setup({ "a.json": { v: 1 } });
    const step = select(paths, ["/v"]);
    for (const bad of [
      { steps: [step, step], return: { from: "r" } },
      { steps: [{ id: "m", op: "filter", from: "r", field: "/v", equals: 1 }, step], return: { from: "m" } },
      { steps: [step, { id: "s", op: "shell", from: "r" }], return: { from: "s" } },
      { steps: [step, { id: "m", op: "filter", from: "r", field: "/v", equals: 1, sources: paths }], return: { from: "m" } },
      { steps: [select(paths, ["/__proto__"])], return: { from: "r" } },
      { steps: [step], return: { from: "none" } },
      { steps: [select(Array(BATCH_LIMITS.sources + 1).fill("a.json"), ["/v"])], return: { from: "r" } },
      { steps: Array.from({ length: 9 }, (_, i) => ({ ...step, id: `s${i}` })), return: { from: "s0" } },
      { steps: [step], return: { from: "r" }, page: { handle: "x" } },
    ]) {
      await expect(query(bad)).rejects.toThrow("json_batch");
    }
  });

  it("caps the reply at 4 KiB, clips long values and names nested ones", async () => {
    const files = Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`${i}.json`, { v: "ї".repeat(700), deep: { a: "hidden" } }]));
    const { paths, query } = setup(files);
    const out = await query({ steps: [select(paths, ["/v", "/deep"])], return: { from: "r", limit: 50 } });
    expect(out.matched).toBe(20);
    expect(out.truncated).toBe(true);
    expect(out.rows.length).toBeGreaterThan(0);
    expect(out.rows[0].deep).toEqual({ shape: "object, 1 keys" });
    expect(Buffer.byteLength(JSON.stringify(out))).toBeLessThanOrEqual(BATCH_LIMITS.replyBytes);
    expect(JSON.stringify(out)).not.toContain("hidden");
  });

  it("pages a large result by handle and drops it when a file changes", async () => {
    const files = Object.fromEntries(Array.from({ length: 6 }, (_, i) => [`${i}.json`, { n: i }]));
    const { p, paths, query } = setup(files);
    const first = await query({ steps: [select(paths, ["/n"])], return: { from: "r", limit: 4 } });
    expect(first).toMatchObject({ matched: 6, truncated: true, next: 4 });
    const second = await query({ page: { handle: first.handle, offset: first.next } });
    expect(second).toEqual({ matched: 6, rows: [{ n: 4 }, { n: 5 }], truncated: false });
    // a handle of another chat or user is unknown here
    const other = setup(files, {}, "bob");
    await expect(other.query({ page: { handle: first.handle } })).rejects.toThrow("unknown or expired");
    fs.writeFileSync(path.join(p.root, paths[0]!), JSON.stringify({ n: 100 }));
    await expect(query({ page: { handle: first.handle } })).rejects.toThrow("stale");
    await expect(query({ page: { handle: first.handle } })).rejects.toThrow("unknown or expired");
  });

  it("expires a handle and rechecks access on every page", async () => {
    let now = 0;
    let allowed = true;
    const reader = createBatchReader(
      (file) => {
        if (!allowed) throw new Error("no");
        return { size: 10, revision: "1", read: async () => ({ file }) };
      },
      () => now,
    );
    const ask = async () => JSON.parse(await reader.run({ steps: [select(["a", "b"], ["/file"])], return: { from: "r", limit: 1 } }));
    const one = await ask();
    now = BATCH_LIMITS.handleMs + 1;
    await expect(reader.run({ page: { handle: one.handle } })).rejects.toThrow("expired");
    const two = await ask();
    allowed = false;
    await expect(reader.run({ page: { handle: two.handle } })).rejects.toThrow("stale");
  });

  it("retries a failed read once and stops when the run is stopped", async () => {
    let tries = 0;
    const stop = new AbortController();
    const reader = createBatchReader((file) => ({
      size: 1,
      revision: "1",
      read: async () => {
        if (file === "flaky" && tries++ === 0) throw new SyntaxError("half written");
        if (file === "stop") stop.abort();
        return { v: 1 };
      },
    }));
    const out = JSON.parse(await reader.run({ steps: [select(["flaky"], ["/v"])], return: { from: "r" } }));
    expect(out).toEqual({ matched: 1, rows: [{ v: 1 }], truncated: false });
    expect(tries).toBe(2);
    await expect(reader.run({ steps: [select(["stop", "b", "c"], ["/v"])], return: { from: "r" } }, stop.signal)).rejects.toThrow();
  });
});

describe("json_batch_set", () => {
  const one = (file: string, pointer: string, value: unknown) => ({ path: file, edits: [{ pointer, value }] });

  it("changes several files in one call and keeps their format", async () => {
    const { paths, write, read } = setup({ "a.json": '{\n  "v": 1,\n  "keep": "x"\n}\n', "b.json": { v: 2 } });
    const out = await write({ writes: [one(paths[0]!, "/v", 10), one(paths[1]!, "/v", 2)] });
    expect(out.applied).toEqual([{ file: paths[0], changes: 1 }]);
    expect(out.unchanged).toEqual([paths[1]]);
    expect(out.commit).toBeString();
    expect(read(paths[0]!)).toBe('{\n  "v": 10,\n  "keep": "x"\n}\n');
  });

  it("writes nothing when one file of the plan fails its check", async () => {
    const { paths, write, read } = setup({ "a.json": { v: 1 }, "b.json": { v: 2 } });
    const [a, b] = paths as [string, string];
    for (const second of [
      { path: b, edits: [{ pointer: "/v", value: 3 }], expect: [{ pointer: "/v", equals: 99 }] },
      one("auth.json", "/v", 1),
      one("../outside.json", "/v", 1),
      one(`${DIR}/gone.json`, "/v", 1),
      { path: b, edits: [{ pointer: "/v/deeper", value: 1 }] },
      one(b, "/__proto__/x", 1),
    ]) {
      await expect(write({ writes: [one(a, "/v", 10), second] })).rejects.toThrow("Nothing was written");
    }
    expect(read(a)).toBe('{"v":1}');
    expect(read(b)).toBe('{"v":2}');
  });

  it("refuses edits that contradict each other and serializes the rest in order", async () => {
    const { paths, write, read } = setup({ "a.json": { list: [1, 2], o: {} } });
    const a = paths[0]!;
    await expect(write({ writes: [one(a, "/o/k", 1), one(a, "/o", {})] })).rejects.toThrow("join them into one");
    await expect(write({ writes: [{ path: a, edits: [{ pointer: "/list/0", op: "delete" }, { pointer: "/list/1", value: 9 }] }] })).rejects.toThrow("only edit of that list");
    await write({ writes: [{ path: a, edits: [{ pointer: "/list", op: "append", value: 3 }] }, { path: a, edits: [{ pointer: "/list", op: "append", value: 4 }] }] });
    expect(JSON.parse(read(a)).list).toEqual([1, 2, 3, 4]);
  });

  it("does not repeat an identical call that was already applied", async () => {
    const { paths, write, read } = setup({ "a.json": { list: [] } });
    const call = { writes: [{ path: paths[0]!, edits: [{ pointer: "/list", op: "append", value: 1 }] }] };
    await write(call);
    expect(await write(call)).toMatchObject({ applied: [], duplicate: true });
    expect(JSON.parse(read(paths[0]!)).list).toEqual([1]);
  });

  const protect = (root: string) => fs.writeFileSync(path.join(root, "settings.json"), JSON.stringify({ agentProtectedPaths: [`${DIR}/**`] }));

  it("asks before protected files, and reports a file changed while the question was open", async () => {
    let onAsk: () => string = () => "Don't allow";
    const { p, paths, write, read } = setup({ "a.json": { v: 1 }, "b.json": { v: 2 }, "c.json": { v: 3 } }, { ask: async () => onAsk() }, "carol");
    protect(p.root);
    const writes = paths.map((file) => one(file, "/v", 0));
    await expect(write({ writes })).rejects.toThrow("did not allow");
    expect(read(paths[0]!)).toBe('{"v":1}');
    onAsk = () => {
      fs.writeFileSync(path.join(p.root, paths[1]!), '{"v":22}');
      return "Allow";
    };
    const out = await write({ writes });
    expect(out.applied).toEqual([{ file: paths[0], changes: 1 }]);
    expect(out.failed).toEqual([{ file: paths[1], why: "changed since it was checked; read it again" }]);
    expect(out.skipped).toEqual([paths[2]]);
    expect(read(paths[1]!)).toBe('{"v":22}');
    expect(read(paths[2]!)).toBe('{"v":3}');
  });

  it("leaves the remaining files alone when stopped halfway", async () => {
    const { paths, write, read } = setup({ "a.json": { v: 1 }, "b.json": { v: 2 } });
    const stop = new AbortController();
    const running = write({ writes: paths.map((file) => one(file, "/v", 0)) }, stop.signal);
    // lands after the first file's turn of the loop and before the second's
    setImmediate(() => setImmediate(() => stop.abort()));
    const out = await running;
    expect(out.applied).toEqual([{ file: paths[0], changes: 1 }]);
    expect(out.skipped).toEqual([paths[1]]);
    expect(read(paths[1]!)).toBe('{"v":2}');
  });

  it("is a write tool behind the plan gate and the app checks", () => {
    expect(WRITE_TOOLS.has("json_batch_set")).toBe(true);
    const files = Array.from({ length: 4 }, (_, i) => one(`${DIR}/${i}.json`, "/v", 1));
    expect(planGate(newPlanState(), "json_batch_set", { writes: files }, false)).toContain("run_budget");
    expect(planGate(newPlanState(), "json_batch_set", { writes: files.slice(0, 2) }, false)).toBeUndefined();
    expect(appTouched("json_batch_set", { writes: files })).toBe("roleplay");
    expect(appTouched("json_batch", { steps: [select([files[0]!.path], [])] })).toBe("roleplay");
    expect(appCodeTouched("json_batch_set", { writes: [one("apps/roleplay/manifest.json", "/name", "x")] })).toBe(true);
  });
});
