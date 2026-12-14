/**
 * json_batch_set (#622): the write side of the batch tools. The whole plan is checked before
 * anything is written; each file is then written only if it is still the revision that was
 * checked. It reports what was applied, what failed and what was left out, never replays a
 * write and does not promise that several files change together.
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import { Type } from "typebox";
import { Value } from "typebox/value";
import { applyEdits, detectStyle, getAt, parsePointer, serialize, showPath, type JsonEdit, type JsonPath } from "./json-edit.js";
import { UNSAFE_KEYS } from "./batch.js";

export const WRITE_LIMITS = { files: 8, edits: 40 };

const pointer = Type.String({ maxLength: 256 });

export const batchWriteParameters = Type.Object(
  {
    writes: Type.Array(
      Type.Object(
        {
          path: Type.String({ minLength: 1, maxLength: 512 }),
          edits: Type.Array(
            Type.Object(
              {
                pointer,
                op: Type.Optional(Type.Union([Type.Literal("set"), Type.Literal("delete"), Type.Literal("append")])),
                value: Type.Optional(Type.Unknown()),
              },
              { additionalProperties: false },
            ),
            { minItems: 1 },
          ),
          expect: Type.Optional(
            Type.Array(
              Type.Object({ pointer, equals: Type.Union([Type.String(), Type.Number(), Type.Boolean(), Type.Null()]) }, { additionalProperties: false }),
            ),
          ),
        },
        { additionalProperties: false },
      ),
      { minItems: 1, maxItems: WRITE_LIMITS.files },
    ),
  },
  { additionalProperties: false },
);

type Write = { path: string; edits: JsonEdit[]; expect?: { pointer: string; equals: unknown }[] };

/** Where json_batch_set and json_batch arguments name files: nested, unlike the other file tools'. */
export function batchPaths(args: unknown): string[] {
  const a = args as { writes?: unknown; steps?: unknown } | null;
  const list = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v.filter((x): x is Record<string, unknown> => !!x && typeof x === "object") : []);
  return [...list(a?.writes).map((w) => w.path), ...list(a?.steps).flatMap((s) => (Array.isArray(s.sources) ? s.sources : []))].filter(
    (p): p is string => typeof p === "string",
  );
}

export interface BatchWriteHost {
  /** The absolute path, after the deny list and the guard; throws when the agent may not write it. */
  writable: (rel: string) => string;
  /** Asks the user for every protected file of the plan; throws on a no. */
  approve: (files: { rel: string; detail: string }[]) => Promise<void>;
  commit: (message: string) => Promise<string | null | undefined>;
  wrote: (rel: string) => string;
}

type Prepared = { rel: string; abs: string; raw: string; out: string; lines: string[] };
type Problem = { file: string; why: string };

const digest = (s: string): string => createHash("sha256").update(s).digest("hex");

const overlaps = (a: JsonPath, b: JsonPath): boolean => a.slice(0, Math.min(a.length, b.length)).every((k, i) => String(k) === String(b[i]));

/** Two edits of one file that contradict each other: the plan is wrong, not the order. */
function conflicting(edits: JsonEdit[], doc: unknown): string | undefined {
  const seen: { path: JsonPath; op: string }[] = [];
  for (const e of edits) {
    const op = e.op ?? "set";
    const path = parsePointer(e.pointer);
    if (path.some((k) => UNSAFE_KEYS.has(String(k)))) return `${e.pointer} is not a usable field`;
    for (const before of seen) {
      if (!(op === "append" && before.op === "append") && overlaps(path, before.path)) return `two edits change ${showPath(path)}: join them into one`;
    }
    seen.push({ path, op });
  }
  // deleting from a list moves the items after it, so no other edit may address that list
  for (const [i, d] of seen.entries()) {
    if (d.op !== "delete" || !d.path.length) continue;
    const parent = d.path.slice(0, -1);
    let list: unknown;
    try {
      list = getAt(doc, parent);
    } catch {
      continue;
    }
    if (Array.isArray(list) && seen.some((o, j) => j !== i && o.path.length >= parent.length && overlaps(o.path, parent))) {
      return `a delete from ${showPath(parent)} must be the only edit of that list in one call`;
    }
  }
  return undefined;
}

function prepare(rel: string, edits: JsonEdit[], expect: NonNullable<Write["expect"]>, host: BatchWriteHost): Prepared {
  const abs = host.writable(rel);
  const stat = fs.statSync(abs);
  if (!stat.isFile() || stat.size > 8 * 1024 * 1024) throw new Error("not a file, or over 8 MiB");
  const raw = fs.readFileSync(abs, "utf8");
  let doc: unknown;
  try {
    doc = JSON.parse(raw.replace(/^﻿/, ""));
  } catch {
    throw new Error("not valid JSON");
  }
  for (const want of expect) {
    let found: unknown;
    try {
      found = getAt(doc, parsePointer(want.pointer));
    } catch {
      throw new Error(`expected ${want.pointer} is not there`);
    }
    if (found !== want.equals) throw new Error(`${want.pointer} is not what expect says: the file differs from what you read`);
  }
  const clash = conflicting(edits, doc);
  if (clash) throw new Error(clash);
  const { doc: next, lines } = applyEdits(doc, structuredClone(edits));
  const body = serialize(next, detectStyle(raw));
  return { rel, abs, raw, out: raw.startsWith("﻿") && !body.startsWith("﻿") ? `﻿${body}` : body, lines };
}

/** One agent's writer: it remembers what it applied, so the same call sent twice does not append twice. */
export function createBatchWriter(host: BatchWriteHost) {
  const applied = new Map<string, [string, string][]>();

  return async function write(input: unknown, signal?: AbortSignal): Promise<string> {
    if (!Value.Check(batchWriteParameters, input)) throw new Error("Invalid json_batch_set request");
    const { writes } = input as { writes: Write[] };
    if (writes.reduce((n, w) => n + w.edits.length, 0) > WRITE_LIMITS.edits) throw new Error(`At most ${WRITE_LIMITS.edits} edits per call.`);
    signal?.throwIfAborted();

    const request = digest(JSON.stringify(writes));
    const done = applied.get(request);
    const unchangedSince = (files: [string, string][]): boolean =>
      files.every(([rel, hash]) => {
        try {
          return digest(fs.readFileSync(host.writable(rel), "utf8")) === hash;
        } catch {
          return false;
        }
      });
    if (done && unchangedSince(done)) {
      return JSON.stringify({ applied: [], duplicate: true, note: "This exact call was already applied; nothing was written again." });
    }

    // edits of one file, in declared order, become one write of it
    const byFile = new Map<string, { edits: JsonEdit[]; expect: NonNullable<Write["expect"]> }>();
    for (const w of writes) {
      const rel = w.path.replace(/\\/g, "/").replace(/^\.\//, "");
      const group = byFile.get(rel) ?? { edits: [], expect: [] };
      group.edits.push(...w.edits);
      group.expect.push(...(w.expect ?? []));
      byFile.set(rel, group);
    }

    const ready: Prepared[] = [];
    const refused: Problem[] = [];
    for (const [rel, group] of byFile) {
      try {
        ready.push(prepare(rel, group.edits, group.expect, host));
      } catch (e) {
        refused.push({ file: rel, why: (e as Error).message.slice(0, 300) });
      }
    }
    if (refused.length) {
      throw new Error(JSON.stringify({ applied: [], failed: refused, skipped: ready.map((r) => r.rel), note: "Nothing was written." }));
    }

    const changing = ready.filter((r) => r.out !== r.raw);
    const unchanged = ready.filter((r) => r.out === r.raw).map((r) => r.rel);
    await host.approve(changing.map((r) => ({ rel: r.rel, detail: `${r.rel}:\n${r.lines.join("\n")}` })));

    const written: Prepared[] = [];
    const failed: Problem[] = [];
    const skipped: string[] = [];
    for (const [i, file] of changing.entries()) {
      // a turn of the event loop, so Stop can land between two files
      await new Promise<void>((resolve) => setImmediate(resolve));
      if (signal?.aborted) {
        skipped.push(...changing.slice(i).map((r) => r.rel));
        break;
      }
      try {
        // no await between this check and the write: nothing else in this process can slip in
        if (fs.readFileSync(host.writable(file.rel), "utf8") !== file.raw) throw new Error("changed since it was checked; read it again");
        fs.writeFileSync(file.abs, file.out, "utf8");
        written.push(file);
      } catch (e) {
        failed.push({ file: file.rel, why: (e as Error).message.slice(0, 300) });
        skipped.push(...changing.slice(i + 1).map((r) => r.rel));
        break;
      }
    }

    let commit = "";
    const notes: string[] = [];
    if (written.length) {
      try {
        const oid = await host.commit(`agent: json_batch_set ${written.map((r) => r.rel).join(", ")}`.slice(0, 200));
        if (oid) commit = oid.slice(0, 8);
      } catch (e) {
        notes.push(`Commit failed: ${(e as Error).message}. Retry with the git tool.`);
      }
      for (const r of written) {
        const note = host.wrote(r.rel).trim();
        if (note) notes.push(note);
      }
    }
    if (written.length === changing.length) {
      applied.set(request, ready.map((r): [string, string] => [r.rel, digest(r.out)]));
      if (applied.size > 32) applied.delete(applied.keys().next().value!);
    }
    return JSON.stringify({
      applied: written.map((r) => ({ file: r.rel, changes: r.lines.length })),
      ...(unchanged.length ? { unchanged } : {}),
      ...(failed.length ? { failed } : {}),
      ...(skipped.length ? { skipped } : {}),
      ...(commit ? { commit } : {}),
      ...(notes.length ? { notes } : {}),
    });
  };
}
