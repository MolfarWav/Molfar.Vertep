// The budget bar (redesign A5): while a run works after the person agreed to run_budget's estimate, a thin bar
// over the composer sets the spend so far against it: "80% of the estimate · $0.40 of $0.50", with Review
// (the steps in Master view) and Stop. From 80% it turns amber and says so in words. It is a yardstick only: nothing stops at 100% (Sergey, 2026-12-14).
// A run with no estimate, or a model with no known price, shows nothing.
import { Warning } from "@phosphor-icons/react"
import type { ReactNode } from "react"
import { budgetLine } from "./lib/budget"
import { cn } from "./lib/utils"
import { useAgent } from "./store"

export function BudgetBar(): ReactNode {
  const running = useAgent((s) => s.running)
  const live = useAgent((s) => s.liveSpend)
  const setLedgerView = useAgent((s) => s.setLedgerView)
  const stop = useAgent((s) => s.stop)
  if (!running || !live?.estimate || live.cost === null) return null
  const b = budgetLine(live.cost, live.estimate)
  const link = "text-link hover:text-foreground font-medium underline underline-offset-2"
  return (
    <div className="text-muted-foreground mb-1.5 grid gap-1 px-1 text-xs" data-testid="budget-bar" data-guide="agent.budget">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
        {/* a live region that is always there, so the change of its words is read out, not every new sum */}
        <span className="flex flex-wrap items-center">
          <span role="status" className={cn("flex items-center gap-1 font-medium text-amber-700 dark:text-amber-400", b.warning && "me-2")}>
            {b.warning ? <><Warning size={14} weight="fill" aria-hidden />{b.warning}</> : null}
          </span>
          {b.text}
        </span>
        <button type="button" className={link} title="Show every step of this run in full" onClick={() => setLedgerView("master")}>
          Review
        </button>
        <button type="button" className={link} title="Stop the run now" onClick={() => void stop()}>
          Stop
        </button>
      </div>
      <div className="bg-muted h-1 overflow-hidden rounded-full" role="progressbar" aria-label="Spend against the estimate" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(b.share * 100)}>
        <div className={cn("h-full rounded-full transition-[width]", b.warning ? "bg-amber-500" : "bg-brand")} style={{ width: `${b.share * 100}%` }} />
      </div>
    </div>
  )
}
