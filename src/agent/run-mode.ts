// Run modes (issue #621): how much of the agent one send may use.
//   quick     - the guide's reference desk: one call picks guide pages, one answers; no tools,
//               no chat history, at most two model calls.
//   assistant - one scoped task from the trusted registry (assistant-tasks.ts): a structured
//               proposal, checked in code, shown as a diff and written only on the person's yes.
//   agent     - the full loop as before: tools, history, approvals, loop guard (#596).
// The mode binds one run. Leaving it out keeps the old behaviour (agent).

export const RUN_MODES = ["quick", "assistant", "agent"] as const;
export type RunMode = (typeof RUN_MODES)[number];

/** The permission choice the composer already sends as `mode`. */
export type PermissionMode = "normal" | "accept" | "plan";

export type RunModeParse =
  | { ok: true; mode: RunMode }
  | { ok: false; status: 400; error: string };

/** Read the request's `runMode`. Unknown values are refused before a run starts. */
export function parseRunMode(value: unknown): RunModeParse {
  if (value === undefined || value === null || value === "") return { ok: true, mode: "agent" };
  if (typeof value !== "string" || !(RUN_MODES as readonly string[]).includes(value)) {
    return { ok: false, status: 400, error: `invalid runMode (allowed: ${RUN_MODES.join(", ")})` };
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
  if (mode === "quick") return { mode, tools: "none", history: "none", maxGenerations: 2, writes: false };
  // writes only through the reviewed apply in code (assistant.ts), never through a model tool;
  // 7 is the largest call budget a person can pick (file.edit@2), 2 the default
  if (mode === "assistant") return { mode, tools: "none", history: "none", maxGenerations: 7, writes: permission !== "plan" };
  return { mode, tools: "granted", history: "session", maxGenerations: null, writes: permission !== "plan" };
}
