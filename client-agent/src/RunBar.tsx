// The run bar: one row above the composer with everything that decides how the next message
// runs (variant A1): how much Molfar does (quick answer or the agent), the model and its
// reasoning, and the chat's permissions. The header keeps only what is about the chat itself.
import { Select as SelectPrimitive } from "@base-ui/react/select"
import { SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { CaretRight, Check, Lightning, Robot, Sparkle } from "@phosphor-icons/react"
import { type ReactNode, useState } from "react"
import { cn } from "@/lib/utils"
import { ModeSelect, ModelPicker, PhoneComposerChip, ReasoningSelect, useIsDesktop } from "./Header"
import { RunLocationChip } from "./RunLocation"
import { ASSISTANT_CALLS, type AssistantCalls, type RunMode, useAgent } from "./store"
import { nameIn } from "@/agent-identity"

/** The three ways to run, cheapest first. Assistant runs one task from the engine (#621): today it
 *  works on up to three files you pick with @. The call counts are what each mode costs, so the
 *  choice is by what you want done; Assistant's count is the budget picked beside it. */
export const RUN_MODE_INFO = {
  quick: { label: "Quick answer", cost: "2 calls", help: "Answers from the guide and what it knows. No tools, no files, no history." },
  assistant: { label: "Assistant", cost: "1-2 calls", help: "Works on up to 3 files you pick with @: changes one (you approve the change first) or answers about them." },
  agent: { label: "Agent", cost: "many calls", help: "Works in your workspace: reads, changes and checks files, apps and settings." },
} as const

/** How each Assistant budget reads: one call, the rest for steps of a long change and repairs. */
export const ASSISTANT_CALLS_INFO: Record<AssistantCalls, { label: string; help: string }> = {
  2: { label: "1-2 calls", help: "One change or answer; one repair if the reply is unusable." },
  3: { label: "2-3 calls", help: "Room for a change in two steps." },
  5: { label: "3-5 calls", help: "Longer changes: a card section by section." },
  7: { label: "5-7 calls", help: "The biggest jobs. Each call is paid." },
}

const ICON = { quick: Lightning, assistant: Sparkle, agent: Robot } as const

/** Assistant's call budget: buttons, not items, so picking one keeps the menu and the mode. */
function AssistantCallsPicker({ className }: { className?: string }): ReactNode {
  const calls = useAgent((s) => s.assistantCalls)
  const setCalls = useAgent((s) => s.setAssistantCalls)
  return (
    <div className={cn("flex flex-col gap-1", className)} data-testid="assistant-calls">
      <div className="text-muted-foreground px-1 text-[11px] leading-4">Most calls per message</div>
      <div className="flex flex-col gap-0.5" role="radiogroup" aria-label="Most calls per Assistant message">
        {ASSISTANT_CALLS.map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={calls === n}
            data-calls={n}
            // the menu keeps focus on its list; a press here must not close it or pick a mode
            onPointerDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.stopPropagation()
              setCalls(n)
            }}
            className={cn(
              "hover:bg-accent hover:text-accent-foreground flex w-full flex-col rounded-md px-2 py-1 text-left text-xs outline-none focus-visible:ring-1",
              calls === n && "bg-accent text-accent-foreground",
            )}
          >
            <span className="flex items-center gap-1.5 font-medium">
              {ASSISTANT_CALLS_INFO[n].label}
              {calls === n ? <Check size={12} aria-hidden /> : null}
            </span>
            <span className="text-muted-foreground text-[11px] leading-4 whitespace-normal">{ASSISTANT_CALLS_INFO[n].help}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

export function RunModeSelect({ className }: { className?: string }): ReactNode {
  const runMode = useAgent((s) => s.runMode)
  const setRunMode = useAgent((s) => s.setRunMode)
  const calls = useAgent((s) => s.assistantCalls)
  const desktop = useIsDesktop()
  // the row under the pointer or the keyboard: the budget opens beside Assistant while it is
  // the one looked at, and stays while Assistant is the mode
  const [looking, setLooking] = useState<RunMode | null>(null)
  const showCalls = (looking ?? runMode) === "assistant"
  const Icon = ICON[runMode]
  const cost = (m: RunMode) => (m === "assistant" ? ASSISTANT_CALLS_INFO[calls].label : RUN_MODE_INFO[m].cost)
  return (
    <SelectPrimitive.Root
      items={(["quick", "assistant", "agent"] as const).map((m) => ({ label: RUN_MODE_INFO[m].label, value: m }))}
      value={runMode}
      onValueChange={(v) => {
        if (v === "quick" || v === "assistant" || v === "agent") setRunMode(v as RunMode)
      }}
      onOpenChange={(open) => {
        if (!open) setLooking(null)
      }}
    >
      <SelectTrigger
        className={cn("h-8 shrink-0 gap-1 rounded-full border-0 bg-transparent px-1.5 text-xs", className)}
        aria-label={nameIn("How Molfar runs the next message")}
        data-guide="agent.run-mode"
        data-testid="run-mode"
      >
        <Icon size={14} className="text-muted-foreground" aria-hidden />
        <SelectValue />
      </SelectTrigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Positioner side="top" sideOffset={4} align="start" alignItemWithTrigger={false} className="isolate z-50">
          <SelectPrimitive.Popup
            data-slot="select-content"
            className={cn(
              "bg-popover text-popover-foreground ring-foreground/10 data-open:fade-in-0 data-open:zoom-in-95 data-closed:fade-out-0 data-closed:zoom-out-95 data-open:animate-in data-closed:animate-out relative z-50 flex max-h-[min(32rem,var(--available-height))] origin-(--transform-origin) overflow-y-auto rounded-[var(--radius-surface,var(--radius-lg))] ring-1 outline-none",
              desktop ? "flex-row" : "w-[min(20rem,calc(100vw-1rem))] flex-col",
            )}
          >
            <div className={cn("flex flex-col", desktop && "w-72")}>
              <SelectPrimitive.List className="flex scroll-my-1 flex-col gap-0.5 p-1">
                {(["quick", "assistant", "agent"] as const).map((m) => (
                  <SelectItem key={m} value={m} className="text-xs" onPointerEnter={() => setLooking(m)} onFocus={() => setLooking(m)}>
                    <span className="flex flex-col gap-0.5">
                      <span className="flex items-center gap-1.5 font-medium">
                        {RUN_MODE_INFO[m].label}
                        <span className="text-muted-foreground font-normal">· {cost(m)}</span>
                        {m === "assistant" ? <CaretRight size={12} className="text-muted-foreground ms-auto hidden md:block" aria-hidden /> : null}
                      </span>
                      <span className="text-muted-foreground text-[11px] leading-4 whitespace-normal">{RUN_MODE_INFO[m].help}</span>
                    </span>
                  </SelectItem>
                ))}
              </SelectPrimitive.List>
              {!desktop && showCalls ? <AssistantCallsPicker className="border-t px-1 pt-1.5 pb-1" /> : null}
              <div className="text-muted-foreground border-t px-2 pt-1.5 pb-1 text-[11px] leading-4">Applies from the next message, in every chat.</div>
            </div>
            {desktop && showCalls ? <AssistantCallsPicker className="w-48 border-s p-1.5" /> : null}
          </SelectPrimitive.Popup>
        </SelectPrimitive.Positioner>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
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
      {/* a narrow bar has no room for it beside the model's name; the menus say it */}
      {running ? <span className="text-muted-foreground ms-auto hidden lg:inline shrink-0 ps-2 text-[11px]">Changes apply to the next message</span> : null}
    </div>
  )
}
