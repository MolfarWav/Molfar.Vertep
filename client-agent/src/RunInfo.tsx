// Under an assistant message: the skills the run loaded (each opens in the
// memory panel) and what the run really took (steps, tokens, price).
import { useAuiState } from "@assistant-ui/react"
import { BookOpen, Brain, StopCircle } from "@phosphor-icons/react"
import type { ReactNode } from "react"
import type { RunSkill, RunSpend } from "./api"
import { modelShowsCost } from "./lib/cost-display"
import { compactTokens, usd } from "./lib/format"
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

function spendTitle(s: RunSpend, showCost: boolean): string {
  const n = (v: number): string => v.toLocaleString()
  const price = s.cost === null ? "no known price" : usd(s.cost)
  const sp = s.split
  const share = (v: number): string => `${Math.round((v / sp!.sent) * 100)}%`
  const where = sp?.sent
    ? `\nWhere the input went (estimate): prompt ${share(sp.prompt)}, tools ${share(sp.tools)}, earlier tasks ${share(sp.earlier)}, this task's steps ${share(sp.steps)}, tool results ${share(sp.results)}`
    : ""
  return `This run: input ${n(s.input)}, output ${n(s.output)}, cache read ${n(s.cacheRead)}, cache write ${n(s.cacheWrite)} tokens${s.calls ? `, ${s.calls} model calls` : ""}${showCost ? `; ${price}` : ""}${where}`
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
  if (!chips.length && !memory.length && !spend && !msg.stopped) return null
  return (
    <div className="text-muted-foreground ms-2 flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs" data-testid="run-info">
      {msg.stopped ? (
        // without it a run cut short reads as a finished answer
        <span className="flex items-center gap-1 font-medium text-amber-700 dark:text-amber-400" data-testid="run-stopped">
          <StopCircle size={14} weight="fill" aria-hidden />
          Stopped · the reply is cut short
        </span>
      ) : null}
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
        <span className="ms-auto" title={spendTitle(spend, showCost)} data-testid="run-spend">
          {spendLabel(spend, showCost)}
        </span>
      ) : null}
    </div>
  )
}
