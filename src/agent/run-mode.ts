// Run modes (issue #621): how much of the agent one send may use.
//   quick     - one answer from the guide and the model's own knowledge: no tools,
//               no chat history, at most one model call.
//   assistant - a scoped editor task (#624 builds the task registry); refused until then.
//   agent     - the full loop as before: tools, history, approvals, loop guard (#596).
// The mode binds one run. Leaving it out keeps the old behaviour (agent).

export const RUN_MODES = ["quick", "assistant", "agent"] as const;
export type RunMode = (typeof RUN_MODES)[number];

/** The permission choice the composer already sends as `mode`. */
export type PermissionMode = "normal" | "accept" | "plan";

export type RunModeParse =
  | { ok: true; mode: RunMode }
  | { ok: false; status: 400 | 501; error: string };

/** Read the request's `runMode`. Unknown values are refused before a run starts. */
export function parseRunMode(value: unknown): RunModeParse {
  if (value === undefined || value === null || value === "") return { ok: true, mode: "agent" };
  if (typeof value !== "string" || !(RUN_MODES as readonly string[]).includes(value)) {
    return { ok: false, status: 400, error: `invalid runMode (allowed: ${RUN_MODES.join(", ")})` };
  }
  if (value === "assistant") {
    // the mode needs a trusted task (field list, schema, allowed operations) that no
    // caller can supply yet: refusing beats running it as a full agent by mistake
    return { ok: false, status: 501, error: "assistant mode is not available yet: it needs an editor task" };
  }
  return { ok: true, mode: value as RunMode };
}

export interface RunPolicy {
  mode: RunMode;
  /** "none": the model gets no tool schemas at all. "granted": the agent's own toolset, as the permission mode allows. */
  tools: "none" | "granted";
  /** "none": only this message goes out. "session": the chat's earlier turns ride along. */
  history: "none" | "session";
  /** Model calls the run may make; null: the agent's own limits (loop guard, cost checks). */
  maxGenerations: number | null;
  /** Whether the run may change anything in the workspace. */
  writes: boolean;
}

/** What a run may use. Pure: restrictions only narrow, nothing in the request widens them. */
export function resolveRunPolicy(mode: RunMode, permission: PermissionMode = "normal"): RunPolicy {
  if (mode === "quick") return { mode, tools: "none", history: "none", maxGenerations: 1, writes: false };
  if (mode === "assistant") return { mode, tools: "none", history: "none", maxGenerations: 2, writes: false };
  return { mode, tools: "granted", history: "session", maxGenerations: null, writes: permission !== "plan" };
}
