// Where the next message's model runs (#627): read from the engine's model list, which takes it
// from the model's endpoint. Auto and a model the list does not have are "not known": the engine
// picks the model when the message is sent, so the page cannot say ahead of time.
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
  unknown: { label: "Location not known", help: nameIn("Molfar picks the model when you send (Auto), or the model is not in the list, so where it runs is not known yet.") },
}

export const locationKey = (l: RunLocation): "local" | "remote" | "unknown" => l ?? "unknown"
