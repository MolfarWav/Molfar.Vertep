// A figure whose explanation opens on tap as well as on hover: a `title` alone never shows on a
// phone, and on a desktop it vanishes when the pointer moves. Also the one place that links to
// the shell's Settings when an explanation says "set it in Settings".
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { GearSix } from "@phosphor-icons/react"
import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import { inShell, openShellSettings, type ShellSettingsTab } from "./shell"

export function InfoTip({
  trigger,
  children,
  label,
  className,
  testId,
  "data-guide": guide,
  side = "top",
  align = "end",
}: {
  trigger: ReactNode
  children: ReactNode
  /** What the figure is, for a screen reader ("Context 30 percent full"). */
  label: string
  className?: string
  testId?: string
  /** The guide's target name, as on any other element (the guide's tests read it from the JSX). */
  "data-guide"?: string
  side?: "top" | "bottom"
  align?: "start" | "center" | "end"
}): ReactNode {
  return (
    <Popover>
      <PopoverTrigger
        openOnHover
        delay={400}
        render={
          <button
            type="button"
            aria-label={label}
            data-testid={testId}
            data-guide={guide}
            className={cn("hover:text-foreground cursor-help rounded text-left focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none", className)}
          />
        }
      >
        {trigger}
      </PopoverTrigger>
      <PopoverContent side={side} align={align} className="w-[min(20rem,calc(100vw-2rem))] gap-2 text-xs" data-testid={testId ? `${testId}-info` : undefined}>
        {children}
      </PopoverContent>
    </Popover>
  )
}

/** Label/value rows inside an InfoTip. */
export function InfoRows({ rows }: { rows: readonly (readonly [string, string])[] }): ReactNode {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 tabular-nums">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-muted-foreground">{k}</dt>
          <dd className="text-right">{v}</dd>
        </div>
      ))}
    </dl>
  )
}

/** "Set a price in Settings": a button that opens the shell's Settings there, or plain words
 *  when this page is open on its own (no shell to ask). */
export function SettingsLink({ tab, model, children }: { tab: ShellSettingsTab; model?: string; children: string }): ReactNode {
  if (!inShell()) return <p className="text-muted-foreground">{children} in Vertep's Settings.</p>
  return (
    <button
      type="button"
      className="text-link hover:bg-muted -mx-1 flex items-center gap-1.5 self-start rounded px-1 py-0.5 font-medium"
      data-testid="open-settings"
      onClick={() => openShellSettings(tab, model)}
    >
      <GearSix size={14} aria-hidden />
      {children} in Settings
    </button>
  )
}
