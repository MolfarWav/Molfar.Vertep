// Engine run/turn records → the flat part list the UI renders. Both the
// session history loader and the final POST response go through here, so a
// stream and its authoritative record land on the same shapes.
import type { AgentResponse, AssistantOutcome, EngineRun, EngineTool, EngineTurn, RunCheckpoint, RunMemory, RunSkill, RunSpend } from "./api.js"
import type { StreamEvent } from "./streaming.js"

export type ToolState = "running" | "ok" | "error"

export interface ToolPartData {
  kind: "tool"
  callId: string
  name: string
  args: Record<string, unknown>
  state: ToolState
  summary?: string
  output?: string
  diff?: string
}

export interface ThinkPartData {
  kind: "think"
  text: string
  ms?: number
  done: boolean
}

export interface TextPartData {
  kind: "text"
  text: string
}

export type PartData = ToolPartData | ThinkPartData | TextPartData

export interface Msg {
  id: string
  role: "user" | "assistant"
  parts: PartData[]
  images?: string[]
  /** Engine run this message belongs to (its `at`); ids embed it so
   *  edit/regenerate can target the engine run to truncate from. */
  runAt?: number
  /** Set on the live in-flight assistant message; drives part statuses so
   *  the reasoning disclosure auto-opens while it streams. */
  streaming?: boolean
  /** apps the run changed, each with the checkpoint taken before the change */
  checkpoints?: RunCheckpoint[]
  /** what the run really took, and the skills it loaded (shown under the message) */
  spend?: RunSpend
  skills?: RunSkill[]
  /** memory entries the run relied on (memory_search hits) */
  memory?: RunMemory[]
  /** the person pressed Stop: the reply is cut short, not finished */
  stopped?: boolean
  /** the model call failed, and why */
  failed?: string
  /** a quick answer (the guide's reference desk, no tools) */
  quick?: boolean
  /** a quick answer or a task that said the request needs Agent mode: the reply offers to ask again there */
  needsAgent?: boolean
  /** an Assistant task (#621): how it ended */
  assistant?: AssistantOutcome
}

/** The run facts a message carries, from a run record or a run result. */
export function runInfo(r: {
  spend?: RunSpend
  skills?: RunSkill[]
  memory?: RunMemory[]
  stopped?: boolean
  error?: string
  runMode?: "quick" | "assistant"
  outcome?: AssistantOutcome
  needsAgent?: boolean
}): Pick<Msg, "spend" | "skills" | "memory" | "stopped" | "failed" | "quick" | "needsAgent" | "assistant"> {
  return {
    ...(r.spend ? { spend: r.spend } : {}),
    ...(r.skills?.length ? { skills: r.skills } : {}),
    ...(r.memory?.length ? { memory: r.memory } : {}),
    ...(r.stopped ? { stopped: true } : {}),
    ...(r.error ? { failed: r.error } : {}),
    ...(r.runMode === "quick" ? { quick: true } : {}),
    ...(r.runMode === "assistant" ? { assistant: r.outcome ?? "failed" } : {}),
    ...(r.needsAgent ? { needsAgent: true } : {}),
  }
}

let seq = 0
export const uid = (p: string): string => `${p}_${Date.now().toString(36)}${(seq++).toString(36)}`

function toolPart(t: EngineTool): ToolPartData {
  return {
    kind: "tool",
    callId: uid("call"),
    name: t.name,
    args: t.args ?? {},
    state: t.ok ? "ok" : "error",
    summary: t.summary,
    output: t.output,
    diff: t.diff,
  }
}

/** Some providers emit stray thinking fragments ("." or whitespace) around
 *  tool turns; an empty block is not reasoning. */
export const hasReasoning = (s: string | undefined): s is string => !!s && s.trim().length > 0

/** The parts a message shows. A blank thinking fragment is dropped here, for
 *  the live stream and the loaded history alike, so both lay out the same
 *  steps and the part indices the thread renders map back onto this list. */
export const visibleParts = (m: Msg): PartData[] =>
  m.parts.filter((p) => p.kind !== "think" || hasReasoning(p.text))

/** Each model turn in the order it streamed: its reasoning, the text it wrote,
 *  then the tool calls it made. A thinking phase after a tool call stays after
 *  that call, where it happened. */
export function partsFromTurns(turns: EngineTurn[]): PartData[] {
  const out: PartData[] = []
  for (const turn of turns) {
    if (hasReasoning(turn.thinking)) {
      out.push({ kind: "think", text: turn.thinking, ...(turn.thinkingMs ? { ms: turn.thinkingMs } : {}), done: true })
    }
    if (turn.text) out.push({ kind: "text", text: turn.text })
    for (const t of turn.tools) out.push(toolPart(t))
  }
  return out
}

/** Legacy single-turn runs (no turns[]): thinking, then tools, then text. */
function partsLegacy(t: { thinking?: string; thinkingMs?: number; tools?: EngineTool[]; text?: string }): PartData[] {
  const out: PartData[] = []
  if (hasReasoning(t.thinking)) out.push({ kind: "think", text: t.thinking, ms: t.thinkingMs, done: true })
  for (const tool of t.tools ?? []) out.push(toolPart(tool))
  if (t.text) out.push({ kind: "text", text: t.text })
  return out
}

export function partsFromResponse(res: AgentResponse): PartData[] {
  const turns = res.turns ?? []
  const fromTurns = partsFromTurns(turns)
  if (fromTurns.length) {
    // Turn text carries the reply. A final turn that produced no text is
    // either an empty model response or a provider failure: the engine says
    // so in finalText/error, and turns never carry that, so add it here.
    const lastText = turns.at(-1)?.text
    const fallback = res.finalText || res.error
    if (!lastText && fallback) fromTurns.push({ kind: "text", text: fallback })
    return fromTurns
  }
  return partsLegacy({ thinking: res.thinking, thinkingMs: res.thinkingMs, tools: res.toolTrace, text: res.finalText || res.error })
}

export function msgsFromRuns(runs: EngineRun[]): Msg[] {
  const msgs: Msg[] = []
  for (const run of runs) {
    if (run.type === "compact") {
      msgs.push({
        id: uid("m"),
        role: "assistant",
        parts: [{ kind: "text", text: run.summary ? `_Compacted: ${run.summary}_` : "_Context compacted_" }],
      })
      continue
    }
    if (run.type !== "run") continue
    if (run.user !== undefined)
      msgs.push({
        id: `u${run.at}`,
        runAt: run.at,
        role: "user",
        parts: [{ kind: "text", text: run.user }],
        ...(run.images?.length ? { images: run.images } : {}),
      })
    const turns = run.turns ?? []
    // messages sent during the run (#70) split its reply where they landed
    const steers = turns.length ? (run.steers ?? []).filter((s) => s.text).sort((a, b) => a.turn - b.turn) : []
    let from = 0
    for (const [i, st] of steers.entries()) {
      const upto = Math.min(Math.max(st.turn, from), turns.length)
      const before = partsFromTurns(turns.slice(from, upto))
      if (before.length) msgs.push({ id: `a${run.at}s${i}`, runAt: run.at, role: "assistant", parts: before })
      msgs.push({ id: `u${run.at}s${i}`, runAt: run.at, role: "user", parts: [{ kind: "text", text: st.text }] })
      from = upto
    }
    const parts = turns.length
      ? partsFromTurns(turns.slice(from))
      : partsLegacy({ thinking: run.thinking, thinkingMs: run.thinkingMs, tools: run.tools, text: run.assistant })
    // a run stopped or broken before it wrote anything still gets its line, or it looks like silence
    if (parts.length || run.stopped || run.error)
      msgs.push({ id: `a${run.at}`, runAt: run.at, role: "assistant", parts, ...(run.checkpoints?.length ? { checkpoints: run.checkpoints } : {}), ...runInfo(run) })
  }
  return msgs
}

/** Fold a streamed delta/event into the live message's parts. */
/** A model call broke and is asked again: what it had written so far (the thought and text after
 *  the last tool) is void, or the new answer would start in the middle of the old one. */
export function dropBrokenCall(parts: PartData[]): PartData[] {
  const out = [...parts]
  while (out.length && (out[out.length - 1]?.kind === "text" || out[out.length - 1]?.kind === "think")) out.pop()
  return out
}

/** The message a stream event belongs to. A step that began before a correction keeps its place: its
 *  result goes to the bubble that shows it, not to the new one under the correction. */
export function eventTarget(msgs: readonly Msg[], liveId: string, ev: StreamEvent): string {
  if (!ev.id || (ev.type !== "tool_start" && ev.type !== "tool_end")) return liveId
  return [...msgs].reverse().find((m) => m.parts.some((p) => p.kind === "tool" && p.callId === ev.id))?.id ?? liveId
}

export function applyStreamEvent(parts: PartData[], ev: StreamEvent): PartData[] {
  if (ev.type === "retry") return dropBrokenCall(parts)
  const out = [...parts]
  const last = out[out.length - 1]
  if (ev.type === "text") {
    if (last?.kind === "text") out[out.length - 1] = { ...last, text: last.text + (ev.delta ?? "") }
    else out.push({ kind: "text", text: ev.delta ?? "" })
    return out
  }
  if (ev.type === "thinking") {
    // some providers send the reply's first letter or two before the
    // reasoning ("К", thinking, "артка …"): that stub moves after the
    // thought, so the text reads whole
    const stub = last?.kind === "text" && last.text.length <= 3 && out[out.length - 2]?.kind !== "text" ? last : undefined
    if (stub) out.pop()
    const tail = out[out.length - 1]
    if (tail?.kind === "think" && !tail.done) out[out.length - 1] = { ...tail, text: tail.text + (ev.delta ?? "") }
    // a thinking phase that starts after a tool call or text is a new step, placed there
    else out.push({ kind: "think", text: ev.delta ?? "", done: false })
    if (stub) out.push(stub)
    return out
  }
  if (ev.type === "thinking_end") {
    // the open thought may sit just before a moved text stub
    const i = last?.kind === "think" ? out.length - 1 : last?.kind === "text" && out[out.length - 2]?.kind === "think" ? out.length - 2 : -1
    const think = i >= 0 ? out[i] : undefined
    if (think?.kind === "think") out[i] = { ...think, done: true, ms: ev.ms }
    return out
  }
  if (ev.type === "tool_start") {
    // the same call is announced as the model starts writing it, again with
    // its finished arguments, and once more as it executes
    const i = ev.id ? out.findIndex((p) => p.kind === "tool" && p.callId === ev.id) : -1
    const known = i >= 0 ? out[i] : undefined
    if (known?.kind === "tool") {
      if (ev.args && Object.keys(ev.args).length) out[i] = { ...known, args: ev.args }
    } else {
      out.push({ kind: "tool", callId: ev.id ?? uid("call"), name: ev.name ?? "tool", args: ev.args ?? {}, state: "running" })
    }
    return out
  }
  if (ev.type === "tool_end") {
    const i = out.findIndex((p) => p.kind === "tool" && p.callId === ev.id)
    const p = out[i]
    if (p?.kind === "tool") out[i] = { ...p, state: ev.ok ? "ok" : "error", summary: ev.summary, output: ev.output, diff: ev.diff }
    return out
  }
  return out
}

/**
 * The ids the thread already showed stay on the messages that replace them after a reload. assistant-ui's
 * external store keeps every message id it has seen, so swapping the live turn's ids (`m_…`/`live_…`) for
 * the run record's (`u<at>`/`a<at>`) left the old user message beside the new one as a branch ("2 / 2").
 * Only uid-made ids (`<prefix>_…`) are carried over, by position and role; the run's `runAt` comes from
 * the record, so editing and regenerating still find their run.
 */
export function keepShownIds(prev: Msg[], next: Msg[]): Msg[] {
  return next.map((m, i) => {
    const old = prev[i]
    return old && old.role === m.role && old.id !== m.id && /^[a-z]+_/.test(old.id) ? { ...m, id: old.id } : m
  })
}
