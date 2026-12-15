// The run bar: one row above the composer with everything that decides how the next message
// runs (variant A1): how much Molfar does (quick answer or the agent), the model and its
// reasoning, and the chat's permissions. The header keeps only what is about the chat itself.
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Lightning, Robot, Sparkle } from "@phosphor-icons/react"
import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import { ModeSelect, ModelPicker, PhoneComposerChip, ReasoningSelect, useIsDesktop } from "./Header"
import { RunLocationChip } from "./RunLocation"
import { type RunMode, useAgent } from "./store"

/** The three ways to run, cheapest first. Assistant runs one task from the engine (#621): today it
 *  changes one file you pick with @. The call counts are what each mode costs, so the choice is by
 *  what you want done. */
export const RUN_MODE_INFO = {
  quick: { label: "Quick answer", cost: "1 call", help: "Answers from the guide and what it knows. No tools, no files, no history." },
  assistant: { label: "Assistant", cost: "1-2 calls", help: "Changes one file you pick with @. You see the change and approve it before it is written." },
  agent: { label: "Agent", cost: "many calls", help: "Works in your workspace: reads, changes and checks files, apps and settings." },
} as const

const ICON = { quick: Lightning, assistant: Sparkle, agent: Robot } as const

export function RunModeSelect({ className }: { className?: string }): ReactNode {
  const runMode = useAgent((s) => s.runMode)
  const setRunMode = useAgent((s) => s.setRunMode)
  const Icon = ICON[runMode]
  return (
    <Select
      items={(["quick", "assistant", "agent"] as const).map((m) => ({ label: RUN_MODE_INFO[m].label, value: m }))}
      value={runMode}
      onValueChange={(v) => {
        if (v === "quick" || v === "assistant" || v === "agent") setRunMode(v as RunMode)
      }}
    >
      <SelectTrigger
        className={cn("h-8 shrink-0 gap-1 rounded-full border-0 bg-transparent px-1.5 text-xs", className)}
        aria-label="How Molfar runs the next message"
        data-guide="agent.run-mode"
        data-testid="run-mode"
      >
        <Icon size={14} className="text-muted-foreground" aria-hidden />
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="w-72" side="top" alignItemWithTrigger={false}>
        {(["quick", "assistant", "agent"] as const).map((m) => (
          <SelectItem key={m} value={m} className="text-xs">
            <span className="flex flex-col gap-0.5">
              <span className="flex items-center gap-1.5 font-medium">
                {RUN_MODE_INFO[m].label}
                <span className="text-muted-foreground font-normal">· {RUN_MODE_INFO[m].cost}</span>
              </span>
              <span className="text-muted-foreground text-[11px] leading-4 whitespace-normal">{RUN_MODE_INFO[m].help}</span>
            </span>
          </SelectItem>
        ))}
        <div className="text-muted-foreground border-t px-2 pt-1.5 pb-1 text-[11px] leading-4">Applies from the next message, in every chat.</div>
      </SelectContent>
    </Select>
  )
}

export function RunBar(): ReactNode {
  const desktop = useIsDesktop()
  const running = useAgent((s) => s.running)
  return (
    <div
      className="flex min-w-0 [scrollbar-width:none] items-center gap-1 overflow-x-auto px-1 pb-1"
      role="group"
      aria-label="How the next message runs"
      data-guide="agent.run-bar"
      data-testid="run-bar"
    >
      <RunModeSelect />
      {desktop ? (
        <>
          <div className="flex min-w-0 shrink items-center"><ModelPicker /></div>
          <RunLocationChip />
          <ReasoningSelect />
          <ModeSelect />
        </>
      ) : (
        <PhoneComposerChip />
      )}
      {running ? <span className="text-muted-foreground ms-auto shrink-0 ps-2 text-[11px]">Changes apply to the next message</span> : null}
    </div>
  )
}
