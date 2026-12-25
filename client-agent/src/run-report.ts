// What a finished run changed, read off its tool steps and checkpoints (redesign A8): the data behind
// the run report under a reply (RunReport.tsx). Kept free of React so tests can import it.
import type { RunCheckpoint } from "./api.js"
import type { PartData, ToolPartData } from "./runs.js"

/** Tools that write a file; their `path` argument is the file. */
const FILE_TOOLS = new Set(["write_file", "edit_file", "json_set"])

export interface MemoryChange {
  scope: string
  topic: string | null
  /** the saved line as the file holds it ("- ...") */
  line: string
  /** it replaced an older entry: forgetting it would not bring that one back, so it is not undone */
  replaced: boolean
}

/** An entry the run removed with the user's yes (#731); like a replaced one, it is not brought back by Undo. */
export interface MemoryRemoval {
  scope: string
  line: string
}

export interface RunReportData {
  files: string[]
  /** files the checkpoints count (shell writes included), at least `files.length` */
  fileCount: number
  checkpoints: RunCheckpoint[]
  memory: MemoryChange[]
  removed: MemoryRemoval[]
  skills: string[]
  questions: number
}

const toolText = (p: ToolPartData): string => [p.summary, p.output].filter(Boolean).join("\n")
const str = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.trim() : null)

/** What one finished run changed, read off its tool steps and checkpoints. */
export function runReport(parts: readonly PartData[], checkpoints: readonly RunCheckpoint[] = []): RunReportData {
  const files = new Set<string>()
  const memory: MemoryChange[] = []
  const removed: MemoryRemoval[] = []
  const skills: string[] = []
  let questions = 0
  for (const p of parts) {
    if (p.kind !== "tool" || p.state !== "ok") continue
    if (FILE_TOOLS.has(p.name)) {
      const path = str(p.args.path)
      if (path) files.add(path)
    } else if (p.name === "ask_user") {
      questions += 1
    } else if (p.name === "memory_propose") {
      const text = toolText(p)
      const m = /^Saved to [^\n]+?: (- [^\n]+)$/m.exec(text)
      if (m?.[1]) memory.push({ scope: str(p.args.scope) ?? "global", topic: str(p.args.topic), line: m[1], replaced: /\nReplaced: /.test(text) })
      const gone = /^Removed from [^\n]+?: (- [^\n]+)$/m.exec(text)
      if (gone?.[1]) removed.push({ scope: str(p.args.scope) ?? "global", line: gone[1] })
    } else if (p.name === "skill_propose" || p.name === "skill_edit") {
      const name = str(p.args.name)
      if (name && /^Saved /.test(toolText(p)) && !skills.includes(name)) skills.push(name)
    }
  }
  const counted = checkpoints.reduce((n, cp) => n + (cp.changed ?? 0) + (cp.dataCount ?? cp.data?.length ?? 0), 0)
  return { files: [...files], fileCount: Math.max(files.size, counted), checkpoints: [...checkpoints], memory, removed, skills, questions }
}

export const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`

/** "Changed 3 files · memory +1 · skill saved · 2 questions"; empty when the run changed nothing. */
export function reportLine(r: RunReportData): string {
  const parts: string[] = []
  if (r.fileCount) parts.push(`Changed ${plural(r.fileCount, "file")}`)
  if (r.memory.length) parts.push(`memory +${r.memory.length}`)
  if (r.removed.length) parts.push(`memory −${r.removed.length}`)
  if (r.skills.length) parts.push(r.skills.length === 1 ? "skill saved" : `${r.skills.length} skills saved`)
  if (!parts.length) return ""
  if (r.questions) parts.push(plural(r.questions, "question"))
  return parts.join(" · ")
}
