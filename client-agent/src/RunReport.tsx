// The run report under a finished reply (redesign A8): one line that says what the run changed,
// "Changed 3 files · memory +1 · 2 questions", with What changed (the list) and Undo. Undo puts an app
// back through the checkpoint taken before the run and forgets the memory entries the run saved; a run
// with nothing it can undo gets no Undo. It replaces the older one-line-per-app checkpoint row.
import { useAuiState } from "@assistant-ui/react"
import { useState, type ReactNode } from "react"
import { memoryApi } from "./api"
import { restoreConfirm, runChangeSummary } from "./Checkpoints"
import { confirmAction } from "./confirm"
import { type MemoryChange, plural, reportLine, runReport } from "./run-report"
import type { Msg } from "./runs"
import { useAgent } from "./store"

/** The undone mark for a memory entry; kept in the store's `undone` beside checkpoint ids. */
const memoryKey = (msgId: string, m: MemoryChange): string => `mem:${msgId}:${m.scope}:${m.line}`

const scopeName = (scope: string): string => (scope === "global" ? "your memory" : scope.replace(/^app:/, "").replace(/^project:/, ""))

export function RunReport(): ReactNode {
  const id = useAuiState((s) => s.message.id)
  const msgs = useAgent((s) => s.msgs)
  const undone = useAgent((s) => s.undone)
  const restore = useAgent((s) => s.restoreCheckpoint)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const at = msgs.findIndex((m) => m.id === id)
  const msg: Msg | undefined = at < 0 ? undefined : msgs[at]
  if (msg?.role !== "assistant" || msg.streaming) return null
  const r = runReport(msg.parts, msg.checkpoints)
  const line = reportLine(r)
  if (!line) return null
  const apps = r.checkpoints.filter((cp) => !undone[cp.id])
  const entries = r.memory.filter((m) => !m.replaced && !undone[memoryKey(msg.id, m)])
  const undoable = r.checkpoints.length > 0 || r.memory.some((m) => !m.replaced)
  const allUndone = undoable && !apps.length && !entries.length
  const later = (app: string) => msgs.slice(at + 1).some((m) => m.checkpoints?.some((c) => c.app === app))

  const undo = async () => {
    const what = [
      ...apps.map((cp) => restoreConfirm(cp.app, cp.label, later(cp.app), cp.data, cp.dataCount)),
      ...(entries.length ? [`Forget ${plural(entries.length, "memory entry", "memory entries")} this run saved: ${entries.map((m) => `"${m.line.slice(2)}"`).join(", ")}.`] : []),
    ]
    const ok = await confirmAction({ title: "Undo what this run changed?", body: what.join("\n\n"), confirm: "Undo changes" })
    if (!ok) return
    setBusy(true)
    try {
      for (const cp of apps) await restore(cp.app, cp.id, cp.id, cp.data?.length ? { files: cp.data, hashes: cp.dataHash } : undefined)
      for (const m of entries) {
        try {
          await memoryApi.forget(m.scope, m.line, m.topic)
          useAgent.setState((s) => ({ undone: { ...s.undone, [memoryKey(msg.id, m)]: true } }))
        } catch (e) {
          useAgent.getState().setBanner({ kind: "error", text: `Could not forget "${m.line.slice(2)}": ${(e as Error).message}` })
        }
      }
    } finally {
      setBusy(false)
    }
  }

  const link = "text-link hover:text-foreground font-medium underline underline-offset-2 disabled:opacity-50"
  return (
    <div className="text-muted-foreground ms-2 grid gap-1 pt-1 text-xs" data-testid="run-report" data-guide="agent.run-checkpoints">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
        <span>{line}</span>
        <button type="button" className={link} aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? "Hide changes" : "What changed"}
        </button>
        {allUndone ? (
          <span>Undone</span>
        ) : undoable && (apps.length || entries.length) ? (
          <button type="button" className={link} disabled={busy} onClick={() => void undo()}>
            Undo
          </button>
        ) : null}
      </p>
      {open ? (
        <ul className="grid gap-0.5 ps-1" data-testid="run-report-details">
          {r.checkpoints.map((cp) => (
            <li key={cp.id}>
              {cp.app}: {runChangeSummary(cp) || "changed"}
              {undone[cp.id] ? " · undone" : ""}
            </li>
          ))}
          {r.files.slice(0, 8).map((f) => (
            <li key={f} className="truncate font-mono">
              {f}
            </li>
          ))}
          {r.files.length > 8 ? <li>and {r.files.length - 8} more files</li> : null}
          {r.memory.map((m) => (
            <li key={`${m.scope}|${m.line}`}>
              Remembered in {scopeName(m.scope)}: {m.line.slice(2)}
              {m.replaced ? " (replaced an older entry; undo it in Memory and skills)" : undone[memoryKey(msg.id, m)] ? " · forgotten" : ""}
            </li>
          ))}
          {r.removed.map((m) => (
            <li key={`gone|${m.scope}|${m.line}`}>
              Removed from {scopeName(m.scope)}: {m.line.slice(2)}
            </li>
          ))}
          {r.skills.map((s) => (
            <li key={s}>Skill saved: {s} (edit or delete it in Memory and skills)</li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
