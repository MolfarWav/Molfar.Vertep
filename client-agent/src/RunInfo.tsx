// Under an assistant message: the skills the run loaded (each opens in the
// memory panel) and what the run really took (steps, tokens, price).
import { useAuiState } from "@assistant-ui/react"
import { ArrowClockwise, BookOpen, Brain, Lightning, Sparkle, StopCircle, WarningCircle } from "@phosphor-icons/react"
import type { ReactNode } from "react"
import type { AssistantOutcome, RunSkill, RunSpend } from "./api"
import { modelShowsCost } from "./lib/cost-display"
import { compactTokens, usd } from "./lib/format"
import { InfoRows, InfoTip } from "./InfoTip"
import { hasSpend, spendLabel, spendTokens } from "./spend-label"
import type { Msg } from "./runs"
import { effectiveModel, useAgent } from "./store"
import { nameIn } from "@/agent-identity"

interface SkillChip extends RunSkill {
  count: number
}

/** The same skill (and file) loaded twice is one chip: tokens add up. */
export function mergeSkills(list: readonly RunSkill[]): SkillChip[] {
  const out = new Map<string, SkillChip>()
  for (const s of list) {
    const key = `${s.scope ?? ""}\n${s.name}\n${s.file ?? ""}`
    const known = out.get(key)
    if (known) {
      known.tokens += s.tokens
      known.count += 1
    } else out.set(key, { ...s, count: 1 })
  }
  return [...out.values()]
}

/** What one run took, for its tap-able explanation. */
function SpendDetails({ s, showCost }: { s: RunSpend; showCost: boolean }): ReactNode {
  const n = (v: number): string => v.toLocaleString()
  const sp = s.split
  const share = (v: number): string => (sp?.sent ? `${Math.round((v / sp.sent) * 100)}%` : "")
  const reported = spendTokens(s) > 0
  const rows: [string, string][] = []
  if (s.calls) rows.push(["Model calls", String(s.calls)])
  if (s.toolCalls !== undefined) rows.push(["Tool calls", String(s.toolCalls)])
  if (reported) {
    rows.push(
      ["Input", `${n(s.input)} tok`],
      ["Cached input read", `${n(s.cacheRead)} tok`],
      ["Cache write", `${n(s.cacheWrite)} tok`],
      ["Output", `${n(s.output)} tok`],
    )
  }
  if (showCost) rows.push(["Cost", s.cost === null ? "no known price" : usd(s.cost)])
  return (
    <>
      <p className="font-medium">What this run took</p>
      <p className="text-muted-foreground">Every step is one model call, and each call sends the conversation again, so a run with many steps costs more than its reply looks.</p>
      <InfoRows rows={rows} />
      <p className="text-muted-foreground" data-testid="run-spend-source">
        {reported
          ? nameIn("Token counts are the provider's own. The split below is Molfar's estimate.")
          : "The provider reported no token counts for this run, so there is nothing to price."}
      </p>
      {sp?.sent ? (
        <>
          <p className="font-medium">Where the input went (estimate)</p>
          <InfoRows
            rows={[
              ["Prompt", share(sp.prompt)],
              ["Tools", share(sp.tools)],
              ["Earlier tasks", share(sp.earlier)],
              ["This task's steps", share(sp.steps)],
              ["Tool results", share(sp.results)],
            ]}
          />
        </>
      ) : null}
    </>
  )
}

export function RunInfo(): ReactNode {
  const id = useAuiState((s) => s.message.id)
  const msg = useAgent((s) => s.msgs.find((m) => m.id === id))
  const openSkill = useAgent((s) => s.openSkill)
  const openMemory = useAgent((s) => s.openMemory)
  const showCost = useAgent((s) => modelShowsCost(s.models, effectiveModel(s)))
  if (!msg || msg.streaming) return null
  const chips = msg.skills?.length ? mergeSkills(msg.skills) : []
  const spend = hasSpend(msg.spend) ? msg.spend : null
  const memory = msg.memory ?? []
  if (!chips.length && !memory.length && !spend && !msg.stopped && !msg.failed && !msg.quick && !msg.assistant) return null
  return (
    <div className="text-muted-foreground ms-2 flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs" data-testid="run-info">
      {msg.stopped ? (
        // without it a run cut short reads as a finished answer
        <span className="flex items-center gap-1 font-medium text-amber-700 dark:text-amber-400" data-testid="run-stopped">
          <StopCircle size={14} weight="fill" aria-hidden />
          Stopped · the reply is cut short
        </span>
      ) : null}
      {msg.failed ? (
        // the toast goes away and a reload forgets it; the chat keeps why there is no answer
        <span className="text-destructive flex basis-full items-start gap-1 font-medium" data-testid="run-failed">
          <WarningCircle size={14} weight="fill" className="mt-px shrink-0" aria-hidden />
          <span className="min-w-0 wrap-break-word">Failed · {msg.failed}</span>
        </span>
      ) : null}
      {msg.failed && msg.runAt !== undefined && !msg.parts.some((p) => p.kind === "tool") ? <TryAgain msgId={msg.id} at={msg.runAt} /> : null}
      {msg.quick ? (
        <span className="flex items-center gap-1" data-testid="run-quick">
          <Lightning size={14} aria-hidden />
          Quick answer
        </span>
      ) : null}
      {msg.assistant ? (
        <span className="flex items-center gap-1" data-testid="run-assistant" data-outcome={msg.assistant}>
          <Sparkle size={14} aria-hidden />
          Assistant · {ASSISTANT_OUTCOME[msg.assistant]}
        </span>
      ) : null}
      {msg.needsAgent ? <AskAsAgent msgId={msg.id} /> : null}
      {chips.length ? (
        <div className="flex min-w-0 flex-wrap items-center gap-1" data-testid="run-skills">
          <BookOpen size={14} className="shrink-0" aria-hidden />
          {chips.map((c) => {
            const scope = c.scope ?? "global"
            const label = `${c.name}${c.file ? `/${c.file}` : ""} · ${compactTokens(c.tokens)} tok${c.count > 1 ? ` ×${c.count}` : ""}`
            return (
              <button
                key={`${scope}/${c.name}/${c.file ?? ""}`}
                type="button"
                title={`Skill ${c.name} (${scope}) loaded in this run, about ${c.tokens.toLocaleString()} tokens`}
                className="bg-muted/60 hover:bg-muted hover:text-foreground max-w-full truncate rounded-md px-1.5 py-0.5"
                onClick={() => openSkill({ scope, name: c.name, ...(c.file ? { file: c.file } : {}) })}
              >
                {label}
              </button>
            )
          })}
        </div>
      ) : null}
      {memory.length ? (
        <div className="flex min-w-0 flex-wrap items-center gap-1" data-testid="run-memory">
          <Brain size={14} className="text-brand shrink-0" aria-hidden />
          {memory.map((m) => (
            <button
              key={`${m.file}|${m.date ?? ""}|${m.text}`}
              type="button"
              title={`From memory (${m.file}): ${m.text}`}
              className="bg-brand-soft text-brand hover:bg-brand/20 max-w-full truncate rounded-md px-1.5 py-0.5"
              onClick={() => openMemory({ file: m.file, text: m.text, ...(m.scope ? { scope: m.scope } : {}) })}
            >
              from memory: {m.text.length > 40 ? `${m.text.slice(0, 39).trimEnd()}…` : m.text}
            </button>
          ))}
        </div>
      ) : null}
      {spend ? (
        <InfoTip className="ms-auto" label={`What this run took: ${spendLabel(spend, showCost)}`} testId="run-spend" trigger={spendLabel(spend, showCost)}>
          <SpendDetails s={spend} showCost={showCost} />
        </InfoTip>
      ) : null}
    </div>
  )
}

/** How an Assistant task ended, in the words under the reply. */
export const ASSISTANT_OUTCOME: Record<AssistantOutcome, string> = {
  applied: "change applied",
  rejected: "not applied",
  previewed: "preview only, nothing written",
  needsAgent: "needs Agent",
  answered: "answered, nothing changed",
  failed: "nothing changed",
}

/** The person's message a reply answers. */
function questionOf(msgs: readonly Msg[], msgId: string): string {
  const q = msgs.slice(0, msgs.findIndex((m) => m.id === msgId)).reverse().find((m) => m.role === "user")
  return q?.parts.map((p) => (p.kind === "text" ? p.text : "")).join("") ?? ""
}

/** Send the message again in place of the failed run. Only for a run that took no step: one that
 *  already changed something would do it a second time. */
function TryAgain({ msgId, at }: { msgId: string; at: number }): ReactNode {
  const question = useAgent((s) => questionOf(s.msgs, msgId))
  const running = useAgent((s) => s.running)
  const editAt = useAgent((s) => s.editAt)
  if (!question.trim()) return null
  return (
    <button
      type="button"
      disabled={running}
      className="bg-brand-soft text-brand hover:bg-brand/20 flex items-center gap-1 rounded-md px-1.5 py-0.5 font-medium disabled:opacity-50"
      data-testid="try-again"
      onClick={() => void editAt(at, question)}
    >
      <ArrowClockwise size={14} aria-hidden />
      Try again
    </button>
  )
}

/** A quick answer that says the request needs the agent: one press sends the same question
 *  again as an Agent run, and the run bar stays on Agent for the messages after it. */
function AskAsAgent({ msgId }: { msgId: string }): ReactNode {
  const question = useAgent((s) => questionOf(s.msgs, msgId))
  const running = useAgent((s) => s.running)
  const send = useAgent((s) => s.send)
  const setRunMode = useAgent((s) => s.setRunMode)
  if (!question.trim()) return null
  return (
    <button
      type="button"
      disabled={running}
      className="bg-brand-soft text-brand hover:bg-brand/20 flex items-center gap-1 rounded-md px-1.5 py-0.5 font-medium disabled:opacity-50"
      data-testid="ask-as-agent"
      onClick={() => {
        setRunMode("agent")
        void send(question, undefined, undefined, "agent")
      }}
    >
      <ArrowClockwise size={14} aria-hidden />
      Ask again as Agent
    </button>
  )
}
