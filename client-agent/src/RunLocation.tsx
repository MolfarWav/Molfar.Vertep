// The run bar's "where it runs" chip (#627): local, cloud or not known, from trusted model data.
import { Cloud, Desktop, Question } from "@phosphor-icons/react"
import type { ReactNode } from "react"
import { InfoTip } from "./InfoTip"
import { RUN_LOCATION_INFO, locationKey, runLocation } from "./run-location"
import { effectiveModel, firstShownRef, localTaskModel, useAgent } from "./store"

const ICON = { local: Desktop, remote: Cloud, unknown: Question } as const

function useRunLocation(): "local" | "remote" | "unknown" {
  return useAgent((s) => (localTaskModel(s) ? "local" : locationKey(runLocation(s.models, effectiveModel(s) ?? firstShownRef(s.models)))))
}

/** Said when this device gives the picked mode to a model of its own: then the model beside it is not the one that answers. */
function useLocalTaskNote(): string | null {
  const model = useAgent(localTaskModel)
  const mode = useAgent((s) => (s.runMode === "quick" ? "Quick answer" : "Assistant"))
  return model ? `${mode} runs on ${model}, the model chosen for it in Settings > Connections and models, and not on the model picked here.` : null
}

/** Desktop: a small chip beside the model; tap or hover explains it. */
export function RunLocationChip(): ReactNode {
  const key = useRunLocation()
  const note = useLocalTaskNote()
  const own = useAgent(localTaskModel)
  const Icon = ICON[key]
  const info = RUN_LOCATION_INFO[key]
  return (
    <InfoTip
      className="text-muted-foreground flex h-8 shrink-0 items-center gap-1 rounded-full px-1.5 text-xs"
      label={`Where the model runs: ${info.label}`}
      testId="run-location"
      data-guide="agent.run-location"
      align="start"
      trigger={
        <>
          <Icon size={14} aria-hidden />
          <span>{own ?? (key === "unknown" ? "Not known" : info.label)}</span>
        </>
      }
    >
      <p className="font-medium">{info.label}</p>
      <p className="text-muted-foreground">{info.help}</p>
      {note ? <p className="text-muted-foreground">{note}</p> : null}
    </InfoTip>
  )
}

/** Phone: one line inside the model sheet, so the bar keeps only the mode and the model. */
export function RunLocationLine(): ReactNode {
  const key = useRunLocation()
  const note = useLocalTaskNote()
  const Icon = ICON[key]
  const info = RUN_LOCATION_INFO[key]
  return (
    <div className="text-muted-foreground flex items-start gap-1.5 border-t pt-2 text-xs" data-testid="run-location-line">
      <Icon size={14} className="mt-0.5 shrink-0" aria-hidden />
      <span>
        <span className="text-foreground font-medium">{info.label}.</span> {info.help}{note ? ` ${note}` : ""}
      </span>
    </div>
  )
}
