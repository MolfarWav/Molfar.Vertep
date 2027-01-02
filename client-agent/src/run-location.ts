// Where the next message's model runs (#627): read from the engine's model list, which takes it
// from the model's endpoint. With none picked it is the first shown model, the one the picker
// names and the send uses. A model the list does not have, or one with no endpoint, is "not known".
import type { EngineModel } from "./api.js"
import { nameIn } from "./agent-identity.js"

export type RunLocation = "local" | "remote" | null

export function runLocation(models: readonly Pick<EngineModel, "provider" | "modelId" | "location">[], model: string | null): RunLocation {
  if (!model) return null
  const m = models.find((x) => `${x.provider}/${x.modelId}` === model)
  return m?.location ?? null
}

export const RUN_LOCATION_INFO: Record<"local" | "remote" | "unknown", { label: string; help: string }> = {
  local: { label: "On this machine", help: "The model runs on your own computer or home network. Nothing leaves it, and there is no price." },
  remote: { label: "Cloud", help: nameIn("The model runs at the provider: the message, the files Molfar reads and the replies go over the internet.") },
  unknown: { label: "Location not known", help: "The model list does not say where this model runs." },
}

export const locationKey = (l: RunLocation): "local" | "remote" | "unknown" => l ?? "unknown"
