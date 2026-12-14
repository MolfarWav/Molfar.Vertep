// The budget bar's wording (redesign A5), apart from React so tests can import it.
import { usd } from "./format.js"

/** "80% of the estimate · $0.40 of $0.50", and how full the bar is (0..1). */
export function budgetLine(cost: number, estimate: number): { text: string; share: number; over: boolean } {
  const share = cost / estimate
  return { text: `${Math.round(share * 100)}% of the estimate · ${usd(cost)} of ${usd(estimate)}`, share: Math.min(share, 1), over: share > 1 }
}
