/**
 * json_batch (#622): a short, validated list of steps over JSON files, worked out here so the
 * model gets counts and a small sample and never the documents. A plan is data: a fixed set of
 * operations over named files, with no expressions, no recursion and no tool names. Reading goes
 * through the caller's `prepare`, which applies the same path and access checks as read_file.
 * The write side is batch-write.ts.
 */
import { randomBytes } from "node:crypto";
import { Value } from "typebox/value";
import { Type } from "typebox";
import { getAt, parsePointer, showPath, type JsonPath } from "./json-edit.js";

export const BATCH_LIMITS = {
  steps: 8,
  sources: 64,
  fields: 8,
  concurrency: 2,
  inputBytes: 16 * 1024 * 1024,
  records: 5000,
  replyBytes: 4096,
  rows: 50,
  defaultRows: 8,
  textChars: 400,
  listItems: 20,
  millis: 10_000,
  handles: 4,
  handleBytes: 256 * 1024,
  handleMs: 10 * 60_000,
};

const pointer = Type.String({ minLength: 1, maxLength: 256 });
const stepId = Type.String({ pattern: "^[A-Za-z][A-Za-z0-9_]{0,23}$" });
const scalarType = Type.Union([Type.String({ maxLength: 512 }), Type.Number(), Type.Boolean(), Type.Null()]);
const OPS = ["select", "filter", "sort", "group", "compare", "check"] as const;
const TESTS = ["eq", "ne", "contains", "gt", "lt", "exists", "missing"] as const;
const KINDS = ["string", "number", "boolean", "array", "object"] as const;
const literals = <T extends string>(values: readonly T[]) => Type.Union(values.map((v) => Type.Literal(v)));

const stepSchema = Type.Object(
  {
    id: stepId,
    op: literals(OPS),
    sources: Type.Optional(Type.Array(Type.String({ minLength: 1, maxLength: 512 }), { minItems: 1, maxItems: BATCH_LIMITS.sources })),
    each: Type.Optional(pointer),
    fields: Type.Optional(Type.Array(pointer, { maxItems: BATCH_LIMITS.fields })),
    from: Type.Optional(stepId),
    with: Type.Optional(stepId),
    field: Type.Optional(pointer),
    test: Type.Optional(literals(TESTS)),
    equals: Type.Optional(scalarType),
    value: Type.Optional(scalarType),
    desc: Type.Optional(Type.Boolean()),
    rules: Type.Optional(
      Type.Array(
        Type.Object(
          {
            field: pointer,
            required: Type.Optional(Type.Boolean()),
            type: Type.Optional(literals(KINDS)),
            maxLength: Type.Optional(Type.Integer({ minimum: 0 })),
          },
          { additionalProperties: false },
        ),
        { minItems: 1, maxItems: BATCH_LIMITS.fields },
      ),
    ),
  },
  { additionalProperties: false },
);

export const batchParameters = Type.Object(
  {
    steps: Type.Optional(Type.Array(stepSchema, { minItems: 1, maxItems: BATCH_LIMITS.steps })),
    return: Type.Optional(
      Type.Object(
        {
          from: stepId,
          fields: Type.Optional(Type.Array(pointer, { maxItems: BATCH_LIMITS.fields })),
          limit: Type.Optional(Type.Integer({ minimum: 0, maximum: BATCH_LIMITS.rows })),
        },
        { additionalProperties: false },
      ),
    ),
    page: Type.Optional(
      Type.Object(
        {
          handle: Type.String({ maxLength: 64 }),
          offset: Type.Optional(Type.Integer({ minimum: 0 })),
          limit: Type.Optional(Type.Integer({ minimum: 1, maximum: BATCH_LIMITS.rows })),
        },
        { additionalProperties: false },
      ),
    ),
  },
  { additionalProperties: false },
);

type Scalar = string | number | boolean | null;
type Step = {
  id: string;
  op: (typeof OPS)[number];
  sources?: string[];
  each?: string;
  fields?: string[];
  from?: string;
  with?: string;
  field?: string;
  test?: (typeof TESTS)[number];
  equals?: Scalar;
  value?: Scalar;
  desc?: boolean;
  rules?: { field: string; required?: boolean; type?: (typeof KINDS)[number]; maxLength?: number }[];
};
type Plan = { steps: Step[]; return: { from: string; fields?: string[]; limit?: number } };

/** A file the caller let through: its size now, a signature of its revision, and how to read it. */
export type Source = { size: number; revision: string; read: (signal: AbortSignal) => Promise<unknown> };
export type Prepare = (path: string) => Source;

/** Keys a pointer may never walk through. */
export const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);

/** "/_file" and "/_key" name where a record is, not a field of it. */
const PLACE = new Set(["/_file", "/_key"]);

function fieldPath(ref: string): JsonPath {
  const path = parsePointer(ref);
  if (!path.length || path.some((k) => UNSAFE_KEYS.has(String(k)))) throw new Error(`Invalid json_batch request: ${ref} is not a usable field`);
  return path;
}

const columnName = (ref: string): string => showPath(fieldPath(ref)).slice(1);

/** Refuse a plan as a whole, before any file is touched. */
export function parsePlan(input: unknown): Plan {
  if (!Value.Check(batchParameters, input)) {
    const first = Value.Errors(batchParameters, input)[0];
    throw new Error(`Invalid json_batch request${first ? `: ${first.instancePath || "/"} ${first.message}` : ""}`);
  }
  const { steps, return: ret } = input as { steps?: Step[]; return?: Plan["return"] };
  if (!steps || !ret) throw new Error("Invalid json_batch request: give steps and return, or page alone.");
  const seen = new Map<string, Step>();
  let sources = 0;
  const allowed: Record<Step["op"], string[]> = {
    select: ["sources", "each", "fields"],
    filter: ["from", "field", "test", "equals", "value"],
    sort: ["from", "field", "desc"],
    group: ["from", "field"],
    compare: ["from", "with", "field"],
    check: ["from", "rules"],
  };
  for (const step of steps) {
    const bad = (why: string): never => {
      throw new Error(`Invalid json_batch step "${step.id}": ${why}`);
    };
    if (seen.has(step.id)) bad("this id is already used");
    const extra = Object.keys(step).find((k) => k !== "id" && k !== "op" && !allowed[step.op].includes(k));
    if (extra) bad(`${step.op} takes no ${extra}`);
    for (const ref of [step.from, step.with]) {
      if (ref === undefined) continue;
      const earlier = seen.get(ref);
      if (!earlier) bad(`"${ref}" is not an earlier step`);
      else if (["group", "compare", "check"].includes(earlier.op)) bad(`a ${earlier.op} result can only be returned`);
    }
    if (step.op === "select") {
      if (!step.sources) bad("select needs sources");
      sources += step.sources?.length ?? 0;
    } else if (!step.from) bad(`${step.op} needs from`);
    if (["filter", "sort", "group", "compare"].includes(step.op) && !step.field) bad(`${step.op} needs field`);
    if (step.op === "compare" && !step.with) bad("compare needs with");
    if (step.op === "check" && !step.rules) bad("check needs rules");
    if (step.op === "filter") {
      const test = step.test ?? "eq";
      const given = step.equals !== undefined ? step.equals : step.value;
      if (step.equals !== undefined && step.value !== undefined) bad("give equals or value, not both");
      if (test === "exists" || test === "missing") {
        if (given !== undefined) bad(`${test} takes no value`);
      } else if (given === undefined) bad(`${test} needs equals or value`);
      if ((test === "gt" || test === "lt") && typeof given !== "number" && typeof given !== "string") bad(`${test} compares numbers or strings`);
    }
    for (const ref of [step.field, step.each, ...(step.fields ?? []), ...(step.rules ?? []).map((r) => r.field)]) {
      if (ref !== undefined) fieldPath(ref);
    }
    seen.set(step.id, step);
  }
  if (sources > BATCH_LIMITS.sources) throw new Error(`At most ${BATCH_LIMITS.sources} sources per request.`);
  if (!seen.has(ret.from)) throw new Error(`Invalid json_batch request: return.from "${ret.from}" is not a step`);
  for (const ref of ret.fields ?? []) fieldPath(ref);
  return { steps, return: ret };
}

// ---------- records ----------

/** One record: a whole file, or one member of its `each` list. */
type Item = { file: string; key: string | number; doc: unknown };
type Table = {
  items: Item[];
  /** Columns a result shows when return names none. */
  columns: string[];
  /** True when a source behind these records could not be read. */
  partial: boolean;
};

function lookup(item: Item, ref: string): { found: boolean; value: unknown } {
  if (PLACE.has(ref)) return { found: true, value: ref === "/_file" ? item.file : item.key };
  try {
    return { found: true, value: getAt(item.doc, fieldPath(ref)) };
  } catch {
    return { found: false, value: undefined };
  }
}

const isScalar = (v: unknown): v is Scalar => v === null || ["string", "number", "boolean"].includes(typeof v);

function compareValues(a: unknown, b: unknown): number {
  if (typeof a === "number" && typeof b === "number") return a - b;
  const x = String(a);
  const y = String(b);
  return x < y ? -1 : x > y ? 1 : 0;
}

function matches(step: Step, found: boolean, value: unknown): boolean {
  const test = step.test ?? "eq";
  const given = step.equals !== undefined ? step.equals : step.value;
  if (test === "exists") return found;
  if (test === "missing") return !found;
  if (!found) return false;
  if (test === "eq") return value === given;
  if (test === "ne") return value !== given;
  if (test === "contains") {
    if (Array.isArray(value)) return value.includes(given);
    return typeof value === "string" && typeof given === "string" && value.toLowerCase().includes(given.toLowerCase());
  }
  if (typeof value !== typeof given) return false;
  return test === "gt" ? compareValues(value, given) > 0 : compareValues(value, given) < 0;
}

const kindOf = (v: unknown): string => (v === null ? "null" : Array.isArray(v) ? "array" : typeof v);

// ---------- reading ----------

type Failure = { file: string; why: string };

const whyOf = (e: unknown): string => {
  const code = (e as NodeJS.ErrnoException | undefined)?.code;
  if (code === "ENOENT" || (e as Error | undefined)?.message?.startsWith("File not found")) return "not found";
  if (e instanceof SyntaxError) return "not valid JSON";
  // never the message itself: a parse or access error can quote the file
  return code ? `cannot read (${code})` : "not allowed or not a JSON file";
};

/** A read that may work a moment later: a file being replaced or written right now. */
const transient = (e: unknown): boolean => e instanceof SyntaxError || ["EBUSY", "EAGAIN", "EPERM", "EMFILE"].includes((e as NodeJS.ErrnoException | undefined)?.code ?? "");

type Loaded = { doc: unknown; revision: string } | { why: string };

async function loadSources(files: string[], prepare: Prepare, stop: AbortSignal): Promise<Map<string, Loaded>> {
  const out = new Map<string, Loaded>();
  const ready: { file: string; source: Source }[] = [];
  let bytes = 0;
  for (const file of files) {
    try {
      const source = prepare(file);
      bytes += source.size;
      ready.push({ file, source });
    } catch (e) {
      out.set(file, { why: whyOf(e) });
    }
  }
  if (bytes > BATCH_LIMITS.inputBytes) throw new Error("JSON batch exceeds 16 MiB of input. Request fewer files.");
  let next = 0;
  const worker = async (): Promise<void> => {
    while (next < ready.length) {
      const { file, source } = ready[next++]!;
      stop.throwIfAborted();
      for (let attempt = 0; ; attempt++) {
        try {
          out.set(file, { doc: await source.read(stop), revision: source.revision });
          break;
        } catch (e) {
          stop.throwIfAborted();
          if (attempt === 0 && transient(e)) continue;
          out.set(file, { why: whyOf(e) });
          break;
        }
      }
    }
  };
  await Promise.all(Array.from({ length: BATCH_LIMITS.concurrency }, worker));
  stop.throwIfAborted();
  return out;
}

// ---------- results ----------

type Row = Record<string, unknown>;
type Result = {
  rows: Row[];
  partial: boolean;
  failed: Failure[];
  missing: Record<string, number>;
  clipped: boolean;
};
type Held = Result & { expires: number; revisions: [string, string][] };

function shown(value: unknown): { value: unknown; clipped: boolean } {
  if (typeof value === "string") {
    return value.length > BATCH_LIMITS.textChars ? { value: `${value.slice(0, BATCH_LIMITS.textChars)}…`, clipped: true } : { value, clipped: false };
  }
  if (isScalar(value)) return { value, clipped: false };
  if (Array.isArray(value) && value.every(isScalar)) {
    const parts = value.slice(0, BATCH_LIMITS.listItems).map((v) => shown(v));
    return { value: parts.map((p) => p.value), clipped: value.length > parts.length || parts.some((p) => p.clipped) };
  }
  // a nested value is named, never sent: read it with json_get
  return { value: { shape: Array.isArray(value) ? `array, ${value.length} items` : `object, ${Object.keys(value as object).length} keys` }, clipped: false };
}

/** The reply for rows [offset, offset + limit), cut to the byte cap. `handle` is named only when rows remain. */
function render(result: Result, offset: number, limit: number, handle: string | undefined): string {
  const rows = result.rows.slice(offset, offset + limit);
  const encode = (): string => {
    const end = offset + rows.length;
    const more = end < result.rows.length;
    return JSON.stringify({
      matched: result.rows.length,
      rows,
      truncated: more || result.clipped,
      ...(result.partial ? { partial: true, failed: result.failed.slice(0, 8), ...(result.failed.length > 8 ? { failedCount: result.failed.length } : {}) } : {}),
      ...(Object.keys(result.missing).length ? { missing: result.missing } : {}),
      ...(more && limit > 0 && handle ? { handle, next: end } : {}),
    });
  };
  let out = encode();
  while (Buffer.byteLength(out) > BATCH_LIMITS.replyBytes && rows.length) {
    rows.pop();
    out = encode();
  }
  return out;
}

/**
 * The read side of one agent's json_batch. Pages of a large result are kept here, so a handle
 * works only for the user, workspace and chat whose tools made it.
 */
export function createBatchReader(prepare: Prepare, now: () => number = Date.now) {
  const held = new Map<string, Held>();

  const prune = (): void => {
    for (const [key, h] of held) if (h.expires <= now()) held.delete(key);
    while (held.size > BATCH_LIMITS.handles) held.delete(held.keys().next().value!);
  };

  function page(request: { handle: string; offset?: number; limit?: number }): string {
    prune();
    const h = held.get(request.handle);
    if (!h) throw new Error("This result handle is unknown or expired. Run the query again.");
    for (const [file, revision] of h.revisions) {
      let current: string | undefined;
      try {
        current = prepare(file).revision;
      } catch {
        current = undefined;
      }
      if (current !== revision) {
        held.delete(request.handle);
        throw new Error(`This result is stale: ${file} changed or is no longer readable. Run the query again.`);
      }
    }
    return render(h, request.offset ?? 0, request.limit ?? BATCH_LIMITS.defaultRows, request.handle);
  }

  async function run(input: unknown, signal?: AbortSignal): Promise<string> {
    const request = input as { page?: Parameters<typeof page>[0]; steps?: unknown; return?: unknown } | null;
    if (request?.page !== undefined) {
      if (!Value.Check(batchParameters, input) || request.steps !== undefined || request.return !== undefined) {
        throw new Error("Invalid json_batch request: page goes alone.");
      }
      signal?.throwIfAborted();
      return page(request.page);
    }
    const plan = parsePlan(input);
    const timeout = AbortSignal.timeout(BATCH_LIMITS.millis);
    const stop = signal ? AbortSignal.any([signal, timeout]) : timeout;
    stop.throwIfAborted();
    const files = [...new Set(plan.steps.flatMap((s) => s.sources ?? []))];
    const loaded = await loadSources(files, prepare, stop);
    const failures = new Map<string, Failure>();
    for (const [file, l] of loaded) if ("why" in l) failures.set(file, { file, why: l.why });

    const tables = new Map<string, Table>();
    const made = new Map<string, Row[]>(); // group, compare and check make rows of their own
    const dead = new Set<string>();
    const missing = new Map<string, Map<string, number>>();
    const miss = (step: string, ref: string): void => {
      const m = missing.get(step) ?? new Map<string, number>();
      m.set(ref, (m.get(ref) ?? 0) + 1);
      missing.set(step, m);
    };

    for (const step of plan.steps) {
      if ((step.from && dead.has(step.from)) || (step.with && dead.has(step.with))) {
        dead.add(step.id);
        continue;
      }
      if (step.op === "select") {
        const items: Item[] = [];
        let read = 0;
        for (const file of step.sources!) {
          const l = loaded.get(file)!;
          if ("why" in l) continue;
          if (!step.each) {
            items.push({ file, key: 0, doc: l.doc });
          } else {
            const list = lookup({ file, key: 0, doc: l.doc }, step.each).value;
            if (!list || typeof list !== "object") {
              failures.set(file, { file, why: `no list at ${step.each}` });
              continue;
            }
            const members: [string | number, unknown][] = Array.isArray(list) ? list.map((v, i) => [i, v]) : Object.entries(list);
            for (const [key, doc] of members) items.push({ file, key, doc });
          }
          read++;
          if (items.length > BATCH_LIMITS.records) throw new Error(`More than ${BATCH_LIMITS.records} records. Query fewer files.`);
        }
        if (!read) dead.add(step.id);
        tables.set(step.id, { items, columns: step.fields ?? [], partial: read < step.sources!.length });
        continue;
      }
      const src = tables.get(step.from!)!;
      const carried = missing.get(step.from!);
      if (carried) missing.set(step.id, new Map(carried));
      if (step.op === "filter") {
        const test = step.test ?? "eq";
        const items = src.items.filter((item) => {
          const { found, value } = lookup(item, step.field!);
          if (!found && test !== "exists" && test !== "missing") miss(step.id, step.field!);
          return matches(step, found, value);
        });
        tables.set(step.id, { ...src, items });
      } else if (step.op === "sort") {
        const keyed = src.items.map((item) => ({ item, at: lookup(item, step.field!) }));
        for (const k of keyed) if (!k.at.found) miss(step.id, step.field!);
        keyed.sort((a, b) => {
          // records without the field go last either way
          if (a.at.found !== b.at.found) return a.at.found ? -1 : 1;
          return compareValues(a.at.value, b.at.value) * (step.desc ? -1 : 1);
        });
        tables.set(step.id, { ...src, items: keyed.map((k) => k.item) });
      } else if (step.op === "group") {
        const counts = new Map<string, { value: unknown; count: number }>();
        for (const item of src.items) {
          const { found, value } = lookup(item, step.field!);
          if (!found) {
            miss(step.id, step.field!);
            continue;
          }
          // a list groups by each of its members (tags, keys)
          for (const v of Array.isArray(value) ? value : [value]) {
            const key = JSON.stringify(v);
            const group = counts.get(key);
            if (group) group.count++;
            else counts.set(key, { value: shown(v).value, count: 1 });
          }
        }
        const name = columnName(step.field!);
        made.set(step.id, [...counts.values()].sort((a, b) => b.count - a.count).map((g) => ({ [name]: g.value, count: g.count })));
        tables.set(step.id, { items: [], columns: [], partial: src.partial });
      } else if (step.op === "check") {
        const rows: Row[] = [];
        for (const item of src.items) {
          const problems: string[] = [];
          for (const rule of step.rules!) {
            const { found, value } = lookup(item, rule.field);
            if (!found || value === "" || value === null) {
              if (rule.required) problems.push(`${rule.field} is empty`);
              continue;
            }
            if (rule.type && kindOf(value) !== rule.type) problems.push(`${rule.field} is ${kindOf(value)}, not ${rule.type}`);
            if (rule.maxLength !== undefined && (typeof value === "string" || Array.isArray(value)) && value.length > rule.maxLength) {
              problems.push(`${rule.field} is longer than ${rule.maxLength}`);
            }
          }
          if (!problems.length) continue;
          const row: Row = { _file: item.file, _key: item.key, problems };
          for (const ref of src.columns) {
            const at = lookup(item, ref);
            if (at.found) row[columnName(ref)] = shown(at.value).value;
          }
          rows.push(row);
        }
        made.set(step.id, rows);
        tables.set(step.id, { items: [], columns: [], partial: src.partial });
      } else {
        const other = tables.get(step.with!)!;
        const index = (items: Item[]): Map<string, Item> => {
          const map = new Map<string, Item>();
          for (const item of items) {
            const at = lookup(item, step.field!);
            if (!at.found) miss(step.id, step.field!);
            else map.set(JSON.stringify(at.value), item);
          }
          return map;
        };
        const a = index(src.items);
        const b = index(other.items);
        const columns = [...new Set([...src.columns, ...other.columns])].filter((ref) => ref !== step.field);
        const name = columnName(step.field!);
        const rows: Row[] = [];
        for (const key of new Set([...a.keys(), ...b.keys()])) {
          const x = a.get(key);
          const y = b.get(key);
          const id = shown(JSON.parse(key)).value;
          if (!x || !y) {
            rows.push({ [name]: id, status: x ? "only_in_from" : "only_in_with" });
            continue;
          }
          const changed = columns.filter((ref) => JSON.stringify(lookup(x, ref)) !== JSON.stringify(lookup(y, ref)));
          if (changed.length) rows.push({ [name]: id, status: "changed", changed: changed.map(columnName) });
        }
        made.set(step.id, rows);
        tables.set(step.id, { items: [], columns: [], partial: src.partial || other.partial });
      }
    }

    const from = plan.return.from;
    const failed = [...failures.values()];
    if (dead.has(from)) {
      return JSON.stringify({ error: `Step "${from}" has no result: nothing it depends on could be read.`, partial: true, failed: failed.slice(0, 8) });
    }
    const table = tables.get(from)!;
    const limit = plan.return.limit ?? BATCH_LIMITS.defaultRows;
    let clipped = false;
    let rows = made.get(from);
    if (rows) {
      if (plan.return.fields) throw new Error("return.fields does not apply to a group, compare or check result.");
    } else {
      const columns = plan.return.fields ?? table.columns;
      rows = table.items.map((item) => {
        const row: Row = {};
        for (const ref of columns) {
          const at = lookup(item, ref);
          if (!at.found) {
            miss(from, ref);
            continue;
          }
          const value = shown(at.value);
          clipped ||= value.clipped;
          row[columnName(ref)] = value.value;
        }
        return row;
      });
      // nothing to show for any record: a count alone
      if (!columns.length) rows = rows.map(() => ({}));
    }
    const result: Result = {
      rows,
      partial: table.partial,
      failed: table.partial ? failed : [],
      missing: Object.fromEntries(missing.get(from) ?? []),
      clipped,
    };
    stop.throwIfAborted();
    // a count asks for no rows, and empty rows are not worth paging
    const countOnly = limit === 0 || (!made.has(from) && !(plan.return.fields ?? table.columns).length);
    if (countOnly) {
      return JSON.stringify({
        matched: rows.length,
        rows: [],
        truncated: false,
        ...(result.partial ? { partial: true, failed: failed.slice(0, 8), ...(failed.length > 8 ? { failedCount: failed.length } : {}) } : {}),
        ...(Object.keys(result.missing).length ? { missing: result.missing } : {}),
      });
    }
    let handle: string | undefined;
    if (render(result, 0, limit, "x".repeat(16)).includes('"next":') && Buffer.byteLength(JSON.stringify(rows)) <= BATCH_LIMITS.handleBytes) {
      handle = randomBytes(8).toString("hex");
      const revisions = files.flatMap((file): [string, string][] => {
        const l = loaded.get(file)!;
        return "why" in l ? [] : [[file, l.revision]];
      });
      held.set(handle, { ...result, revisions, expires: now() + BATCH_LIMITS.handleMs });
      prune();
    }
    return render(result, 0, limit, handle);
  }

  return { run };
}
