/**
 * A run that goes in circles (#596: one tool called 236 times, about 19.5M
 * tokens, stopped by hand). Two checks, both counted per run:
 *
 * - The same call giving the same answer. The 3rd carries a note, from the 5th
 *   it is refused, and after 10 refusals the run is told to reply and end. A
 *   change the run has not made before starts the count over, so "edit, test,
 *   edit, test" is not a loop however alike the test output is.
 * - Every 150 tool calls the user is asked whether to go on. A loop whose
 *   arguments differ every time is caught only here.
 *
 * A call refused before it runs (an unknown tool, arguments that do not fit,
 * another gate's "no") passes no hook of ours; countRejected counts those from
 * the agent's events.
 *
 * Comparing the answer, not only the arguments, keeps honest repeats going: a
 * status call whose result moves, a file read again after it changed.
 */
import { createHash } from "node:crypto";
import { isLookup } from "./batch-nudge.js";
import { WRITE_TOOLS, type AskRequest } from "./tools.js";

/** The identical answer to an identical call that gets a note. */
export const REPEAT_NOTE = 3;
/** After this many identical answers the call is not run again. */
export const REPEAT_LIMIT = 4;
/** Refused calls before the run is told to end. */
export const REFUSALS_TO_STOP = 10;
/** Tool calls between two "go on?" questions. */
export const STEP_CHECKPOINT = 150;
/** Calls a run told to end may still make before it is cut off. */
export const CALLS_AFTER_STOP = 3;

export const LOOP_CUT_NOTE =
  "Stopped here: the same calls kept giving the same answers. What was changed stays; say what to do next, or ask again with more detail.";

export const STOPPED_NOTE = "Stopped here, as you asked. What was changed stays.";

export interface LoopState {
  calls: number;
  byTool: Map<string, number>;
  /** call key -> the answer it last gave and how many times in a row */
  seen: Map<string, { answer: string; count: number }>;
  /** changing calls already made: only a new one counts as progress */
  changed: Set<string>;
  refused: number;
  askAt: number;
  /** set once the run has to end; the model is told to reply */
  stop?: { by: "repeats" | "user"; said?: string };
  afterStop: number;
  /** ids of calls already counted, so countRejected leaves them alone */
  handled: Set<string>;
}

export const newLoopState = (): LoopState => ({
  calls: 0,
  byTool: new Map(),
  seen: new Map(),
  changed: new Set(),
  refused: 0,
  askAt: STEP_CHECKPOINT,
  afterStop: 0,
  handled: new Set(),
});

const stable = (v: unknown): string => {
  if (Array.isArray(v)) return `[${v.map(stable).join(",")}]`;
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    return `{${Object.keys(o).sort().map((k) => `${JSON.stringify(k)}:${stable(o[k])}`).join(",")}}`;
  }
  return JSON.stringify(v) ?? "null";
};

const digest = (s: string): string => createHash("sha1").update(s).digest("hex");
const keyOf = (tool: string, args: unknown): string => `${tool} ${digest(stable(args))}`;

/** Could this call have changed something? */
function changes(tool: string, args: unknown): boolean {
  if (tool === "ask_user") return true;
  if (tool === "app_request") return String((args as { method?: unknown } | undefined)?.method ?? "GET").toUpperCase() !== "GET";
  if (!WRITE_TOOLS.has(tool)) return false;
  return !(tool === "bash" && isLookup({ name: tool, arguments: args }));
}

/** The user spoke: what was repeating may now be wanted. */
export function clearRepeats(st: LoopState): void {
  st.seen.clear();
  st.refused = 0;
}

export interface LoopRefusal {
  block: true;
  reason: string;
  terminate?: boolean;
}

const stopReason = (st: LoopState): string => {
  const why = st.stop?.by === "user"
    ? `the user stopped the run here${st.stop.said ? ` and said: ${st.stop.said}` : ""}`
    : "the same calls kept giving the same answers";
  return `Not run: ${why}. Make no more tool calls. Reply to the user now: what is done, what is not, and what you would need.`;
};

/**
 * Before a tool runs. `ask` is absent when nobody can answer or the user
 * switched questions about money off; the step question is then not asked.
 */
export async function checkCall(st: LoopState, tool: string, args: unknown, ask?: (q: AskRequest) => Promise<string>): Promise<LoopRefusal | undefined> {
  st.calls++;
  st.byTool.set(tool, (st.byTool.get(tool) ?? 0) + 1);
  if (!st.stop && ask && st.calls > st.askAt) {
    const made = st.askAt;
    st.askAt += STEP_CHECKPOINT;
    const most = [...st.byTool].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([n, c]) => `${n} × ${c}`).join(", ");
    const answer = (
      await ask({
        question: `Molfar has made ${made} tool calls on this task. Go on?`,
        options: [
          { label: "Go on", description: `asked again after ${STEP_CHECKPOINT} more`, recommended: true },
          { label: "Stop", description: "Molfar reports what is done and what is left" },
        ],
        detail: `Most used: ${most}.`,
      })
    ).trim();
    if (answer !== "Go on") st.stop = { by: "user", ...(answer && answer !== "Stop" && answer !== "(no answer)" ? { said: answer } : {}) };
  }
  if (st.stop) {
    st.afterStop++;
    return { block: true, reason: stopReason(st), ...(st.afterStop > CALLS_AFTER_STOP ? { terminate: true } : {}) };
  }
  const had = st.seen.get(keyOf(tool, args));
  if (!had || had.count < REPEAT_LIMIT) return undefined;
  st.refused++;
  if (st.refused >= REFUSALS_TO_STOP) {
    st.stop = { by: "repeats" };
    return { block: true, reason: stopReason(st) };
  }
  return {
    block: true,
    reason: `Not run: you have made this exact ${tool} call ${had.count} times and got the same answer each time. It will not change. Use the answer you have, do something different, or reply to the user.`,
  };
}

/** After a tool ran (also when it failed). Returns a note for the model, if any. */
export function noteResult(st: LoopState, tool: string, args: unknown, content: readonly { type: string; text?: string }[], isError: boolean): string | undefined {
  const key = keyOf(tool, args);
  if (!isError && changes(tool, args) && !st.changed.has(key)) {
    st.changed.add(key);
    clearRepeats(st);
  }
  const answer = digest(`${isError}\n${content.map((c) => c.text ?? c.type).join("\n")}`);
  const had = st.seen.get(key);
  const count = had?.answer === answer ? had.count + 1 : 1;
  st.seen.set(key, { answer, count });
  if (count !== REPEAT_NOTE) return undefined;
  return `[This is the third time this exact ${tool} call gave this same answer. Repeating it will not change it: use what you have, change something, or reply to the user.]`;
}

/**
 * A call refused before our hooks saw it. Returns true when the run has to be
 * cut off now: it was told to end and keeps making such calls.
 */
export function countRejected(st: LoopState, tool: string, args: unknown, content: readonly { type: string; text?: string }[]): boolean {
  if (st.stop) return ++st.afterStop > CALLS_AFTER_STOP;
  noteResult(st, tool, args, content, true);
  if ((st.seen.get(keyOf(tool, args))?.count ?? 0) <= REPEAT_LIMIT) return false;
  if (++st.refused >= REFUSALS_TO_STOP) st.stop = { by: "repeats" };
  return false;
}

/**
 * The line that ends a closed run for the user, or nothing. After repeats it is
 * always said; after the user's "Stop" only when the model left no report.
 */
export function closingNote(st: LoopState, reply: string): string | undefined {
  if (st.stop?.by === "repeats") return LOOP_CUT_NOTE;
  return st.stop?.by === "user" && !reply ? STOPPED_NOTE : undefined;
}
