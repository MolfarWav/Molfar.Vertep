// Which inspector entries belong to the open agent chat (#621: quick answers too).
import type { InspectorSummary } from "./api.js"

/** A request of the open chat, in any run mode (older entries carry only source and sessionId). */
export function inChat(entry: Pick<InspectorSummary, "source" | "sessionId" | "runMode" | "chatId">, chatId: string | null): boolean {
  if (!chatId) return false
  if (entry.runMode) return (entry.chatId ?? entry.sessionId) === chatId
  return entry.source === "agent" && entry.sessionId === chatId
}
