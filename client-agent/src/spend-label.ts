// What a run took, as one line under its reply (#627): model calls, tool calls, tokens, price.
import type { RunSpend } from "./api.js"
import { compactTokens, usd } from "./lib/format.js"

export const spendTokens = (s: RunSpend): number => s.input + s.output + s.cacheRead + s.cacheWrite

const plural = (n: number, one: string): string => `${n} ${one}${n === 1 ? "" : "s"}`

/** "2 model calls · 6 tool calls · 12.0k tok · $0.01" (#627). A run whose provider reported no usage
 *  says so instead of "0 tok"; a run from before the counts carries only the tokens. */
export function spendLabel(s: RunSpend, showCost: boolean): string {
  const parts: string[] = []
  if (s.calls) parts.push(plural(s.calls, "model call"))
  if (s.toolCalls !== undefined && (s.toolCalls > 0 || s.calls)) parts.push(plural(s.toolCalls, "tool call"))
  parts.push(spendTokens(s) > 0 ? `${compactTokens(spendTokens(s))} tok` : "usage not reported")
  if (showCost && s.cost !== null && s.cost > 0) parts.push(usd(s.cost))
  return parts.join(" · ")
}

/** A run worth a line: it used tokens, or it made calls whose usage the provider did not report. */
export const hasSpend = (s: RunSpend | undefined): s is RunSpend => !!s && (spendTokens(s) > 0 || !!s.calls)

