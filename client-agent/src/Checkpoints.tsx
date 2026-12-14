// Checkpoints on the chat side: the confirm text shared with the project settings,
// and the change summary the run report under an assistant message uses (RunReport.tsx).
import type { RunCheckpoint } from "./api"

/** What a restore says before it runs; `later`: newer runs changed the app too.
 *  `data`: the data files a run's Undo puts back with the code. */
export const restoreConfirm = (app: string, label: string, later = false, data: string[] = [], dataCount = data.length): string => {
  const what = data.length ? "code and the data files the run changed" : "code"
  const names = data.slice(0, 5).map((p) => p.replace(new RegExp(`^apps/${app}/data/`), ""))
  const listed = data.length
    ? ` Data files put back: ${names.join(", ")}${dataCount > names.length ? ` and ${dataCount - names.length} more` : ""}. Other data, chats and uploads stay.`
    : " Data, chats and uploads stay."
  return `Put ${app}'s ${what} back to "${label}"?${listed} The current state is saved first, so you can undo this.${later ? " Later changes to this app are undone too." : ""}`
}

/** "2 files", "3 data files", or both: what the run changed in the app. */
export function runChangeSummary(cp: RunCheckpoint): string {
  const plural = (n: number, what: string) => `${n} ${what}${n === 1 ? "" : "s"}`
  const parts = []
  if (cp.changed) parts.push(plural(cp.changed, "file"))
  const data = cp.dataCount ?? cp.data?.length ?? 0
  if (data) parts.push(plural(data, "data file"))
  return parts.join(" · ")
}
