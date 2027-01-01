// The budget bar's wording (redesign A5), apart from React so tests can import it.
import { usd } from "./format.js"

/** From here the bar warns: there is still time to look at the steps or stop (#627). */
export const BUDGET_NEAR = 0.8

/** "80% of the estimate · $0.40 of $0.50", how full the bar is (0..1), and the warning once the run is
 *  close to the estimate or past it. */
export function budgetLine(cost: number, estimate: number): { text: string; share: number; warning: string | null } {
  const share = cost / estimate
  const warning = share > 1 ? "Over the estimate" : share >= BUDGET_NEAR ? "Close to the estimate" : null
  return { text: `${Math.round(share * 100)}% of the estimate · ${usd(cost)} of ${usd(estimate)}`, share: Math.min(share, 1), warning }
}
