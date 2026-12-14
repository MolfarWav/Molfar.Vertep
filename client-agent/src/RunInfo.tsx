// Under an assistant message: the skills the run loaded (each opens in the
// memory panel) and what the run really took (steps, tokens, price).
import { useAuiState } from "@assistant-ui/react"
import { ArrowClockwise, BookOpen, Brain, Lightning, StopCircle } from "@phosphor-icons/react"
import type { ReactNode } from "react"
import type { RunSkill, RunSpend } from "./api"
import { modelShowsCost } from "./lib/cost-display"
import { compactTokens, usd } from "./lib/format"
import { InfoRows, InfoTip } from "./InfoTip"
import { effectiveModel, useAgent } from "./store"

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

const spendTokens = (s: RunSpend): number => s.input + s.output + s.cacheRead + s.cacheWrite

function spendLabel(s: RunSpend, showCost: boolean): string {
  const parts: string[] = []
  if (s.calls) parts.push(s.calls === 1 ? "1 step" : `${s.calls} steps`)
  parts.push(`${compactTokens(spendTokens(s))} tok`)
  if (showCost && s.cost !== null && s.cost > 0) parts.push(usd(s.cost))
  return parts.join(" · ")
}

/** What one run took, for its tap-able explanation. */
function SpendDetails({ s, showCost }: { s: RunSpend; showCost: boolean }): ReactNode {
  const n = (v: number): string => v.toLocaleString()
  const sp = s.split
  const share = (v: number): string => (sp?.sent ? `${Math.round((v / sp.sent) * 100)}%` : "")
  const rows: [string, string][] = [
    ["Input", `${n(s.input)} tok`],
    ["Output", `${n(s.output)} tok`],
    ["Cache read", `${n(s.cacheRead)} tok`],
    ["Cache write", `${n(s.cacheWrite)} tok`],
  ]
  if (s.calls) rows.push(["Model calls", String(s.calls)])
  if (showCost) rows.push(["Cost", s.cost === null ? "no known price" : usd(s.cost)])
  return (
    <>
      <p className="font-medium">What this run took</p>
      <p className="text-muted-foreground">Every step is one model call, and each call sends the conversation again, so a run with many steps costs more than its reply looks.</p>
      <InfoRows rows={rows} />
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
  const spend = msg.spend && spendTokens(msg.spend) > 0 ? msg.spend : null
  const memory = msg.memory ?? []
  if (!chips.length && !memory.length && !spend && !msg.stopped && !msg.quick) return null
  return (
    <div className="text-muted-foreground ms-2 flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs" data-testid="run-info">
      {msg.stopped ? (
        // without it a run cut short reads as a finished answer
        <span className="flex items-center gap-1 font-medium text-amber-700 dark:text-amber-400" data-testid="run-stopped">
          <StopCircle size={14} weight="fill" aria-hidden />
          Stopped · the reply is cut short
        </span>
      ) : null}
      {msg.quick ? (
        <span className="flex items-center gap-1" data-testid="run-quick">
          <Lightning size={14} aria-hidden />
          Quick answer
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

/** A quick answer that says the request needs the agent: one press sends the same question
 *  again as an Agent run, and the run bar stays on Agent for the messages after it. */
function AskAsAgent({ msgId }: { msgId: string }): ReactNode {
  const question = useAgent((s) => {
    const i = s.msgs.findIndex((m) => m.id === msgId)
    for (let j = i - 1; j >= 0; j--) {
      const m = s.msgs[j]
      if (m?.role === "user") return m.parts.map((p) => (p.kind === "text" ? p.text : "")).join("")
    }
    return ""
  })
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
