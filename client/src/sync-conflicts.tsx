import { useState } from "react"
import { Button } from "./ui/button"
import { Icon } from "./ui/icon"
import { tr } from "./i18n/index"

export type ConflictGroup = { id: string; app: string | null; label: string; title?: string; appName?: string; section: string; kind: string; files: string[]; parts?: string[]; versions?: { mine: string | null; theirs: string | null } }
export type Choice = "mine" | "theirs"

/** The order folders are listed in inside a section. */
const KINDS = ["chats", "characters", "personas", "profiles", "presets", "lorebooks", "databank", "regex", "memory", "world", "dashboard", "forum", "city", "life", "agents", "stickers", "projects", "notes", "settings", "connections", "plugins", "files", "code", "other"]

function kindName(kind: string): string {
  const names: Record<string, string> = {
    chats: tr("Chats"),
    characters: tr("Characters"),
    personas: tr("Personas"),
    profiles: tr("Profiles"),
    presets: tr("Presets"),
    lorebooks: tr("Lorebooks"),
    databank: tr("Data Bank"),
    regex: tr("Regex scripts"),
    memory: tr("Memory"),
    world: tr("World"),
    dashboard: tr("Dashboard"),
    forum: tr("Forum and clubs"),
    city: tr("City"),
    life: tr("Character life"),
    agents: tr("Agents and tools"),
    stickers: tr("Stickers"),
    projects: tr("Projects"),
    notes: tr("Memory, skills and notes"),
    settings: tr("Settings"),
    connections: tr("Connections and API keys"),
    plugins: tr("Plugins"),
    files: tr("Files and pictures"),
    code: tr("App code"),
  }
  return names[kind] ?? tr("Other")
}

type Folder = { key: string; kind: string; groups: ConflictGroup[] }
type Section = { key: string; name: string; folders: Folder[] }

const sectionRank = (key: string) => ["app:roleplay", "app:social"].indexOf(key) + 1 || (key.startsWith("app:") ? 3 : key === "molfar" ? 4 : 5)

function sectionsOf(conflicts: ConflictGroup[]): Section[] {
  const sections = new Map<string, Section>()
  for (const g of conflicts) {
    let s = sections.get(g.section)
    if (!s) {
      const name = g.section === "molfar" ? "Molfar" : g.section === "engine" ? tr("Engine settings") : g.appName || g.section.slice("app:".length)
      s = { key: g.section, name, folders: [] }
      sections.set(g.section, s)
    }
    let f = s.folders.find((x) => x.kind === g.kind)
    if (!f) {
      f = { key: `${g.section}/${g.kind}`, kind: g.kind, groups: [] }
      s.folders.push(f)
    }
    f.groups.push(g)
  }
  for (const s of sections.values()) s.folders.sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind))
  return [...sections.values()].sort((a, b) => sectionRank(a.key) - sectionRank(b.key) || a.name.localeCompare(b.name))
}

/** The two answers, for one thing or for a whole folder. */
function Pick(props: { value: Choice | undefined; onPick: (c: Choice) => void; of: string }) {
  return (
    <div className="flex gap-1 shrink-0">
      {(["mine", "theirs"] as const).map((c) => {
        const label = c === "mine" ? tr("Mine") : tr("Synced")
        return (
          <Button key={c} variant={props.value === c ? "contrast" : "outline"} size="small" touch aria-pressed={props.value === c} aria-label={`${label}: ${props.of}`} onClick={() => props.onPick(c)}>{label}</Button>
        )
      })}
    </div>
  )
}

/** What a chat's choice covers besides the chat itself, in the folders' words. */
const partNames = (parts: string[]) => [...parts].sort((a, b) => KINDS.indexOf(a) - KINDS.indexOf(b)).map(kindName).join(", ")

export function ConflictPanel(props: { conflicts: ConflictGroup[]; rev: number; settled: number; onResolve: (res: Record<string, Choice>) => void; onCancel: () => void; busy: boolean }) {
  const sections = sectionsOf(props.conflicts)
  const [choices, setChoices] = useState<Record<string, Choice>>({})
  // folders start closed; a single one has nothing to hide behind, and an app's
  // code shows the two versions the answer depends on
  const [open, setOpen] = useState<Record<string, boolean>>(() => {
    const folders = sections.flatMap((s) => s.folders)
    return Object.fromEntries(folders.filter((f) => folders.length === 1 || f.groups.some((g) => g.versions)).map((f) => [f.key, true]))
  })
  const left = props.conflicts.filter((g) => !choices[g.id]).length
  const choose = (groups: ConflictGroup[], c: Choice) => setChoices((cur) => ({ ...cur, ...Object.fromEntries(groups.map((g) => [g.id, c])) }))
  const nameOf = (g: ConflictGroup) => (g.id === "secrets.enc" ? tr("API keys and MCP settings") : g.title || g.label)

  return (
    <div className="rounded-lg border border-line p-3 flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h3 className="text-14 font-semibold text-ink">{tr("Changed on both devices")}</h3>
        <p className="text-12 text-ink-muted">{tr("Choose which version to keep. The one you do not keep is saved in the engine's data/backups/sync-conflicts folder for 30 days.")}</p>
        {props.settled > 0 && <p className="text-12 text-ink-muted">{tr("Service files the apps write by themselves are not listed: {n}. The newer version wins.", { n: props.settled })}</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        <span className="text-12 text-ink-muted self-center">{tr("For all:")}</span>
        <Button variant="outline" size="small" touch onClick={() => choose(props.conflicts, "mine")}>{tr("Keep mine")}</Button>
        <Button variant="outline" size="small" touch onClick={() => choose(props.conflicts, "theirs")}>{tr("Take the synced one")}</Button>
      </div>
      {sections.map((s) => (
        <div key={s.key} className="flex flex-col gap-1 min-w-0">
          <h4 className="text-13 font-semibold text-ink break-words">{s.name}</h4>
          {s.folders.map((f) => {
            const isOpen = !!open[f.key]
            const picked = f.groups.filter((g) => choices[g.id]).length
            const all = f.groups.every((g) => choices[g.id] === choices[f.groups[0]!.id]) ? choices[f.groups[0]!.id] : undefined
            const mixed = picked === f.groups.length && !all
            return (
              <div key={f.key} className="rounded-md border border-line min-w-0">
                <div className="flex flex-wrap items-center gap-x-1 pr-1 min-w-0">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpen((cur) => ({ ...cur, [f.key]: !isOpen }))}
                    className="flex min-h-10 min-w-0 flex-1 basis-24 items-center gap-2 rounded-md px-2 py-1 text-left transition-colors hover:bg-hover"
                  >
                    <span className="shrink-0 text-ink"><Icon name={isOpen ? "chevron-down" : "chevron-right"} /></span>
                    {/* the words wrap among themselves, so the two answers stay beside them on a phone */}
                    <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
                      <span className="min-w-0 break-words text-13 font-medium text-ink">{kindName(f.kind)}</span>
                      <span className="text-12 text-ink-muted">{f.groups.length}</span>
                      {mixed && <span className="text-12 text-ink-muted">{tr("mixed choice")}</span>}
                      {picked > 0 && picked < f.groups.length && <span className="text-12 text-ink-muted">{tr("{done} of {n} chosen", { done: picked, n: f.groups.length })}</span>}
                    </span>
                  </button>
                  <div className="ml-auto py-1">
                    <Pick value={all} onPick={(c) => choose(f.groups, c)} of={`${s.name}, ${kindName(f.kind)}`} />
                  </div>
                </div>
                {isOpen && (
                  <div className="flex flex-col border-t border-line px-2">
                    {f.groups.map((g) => (
                      <div key={g.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line py-2 last:border-b-0 min-w-0">
                        <div className="flex flex-col gap-0.5 min-w-0 flex-1 basis-24">
                          <span className="text-13 text-ink break-words">{nameOf(g)}</span>
                          {g.id !== "secrets.enc" && !g.versions && nameOf(g) !== g.label && <span className="text-12 text-ink-faint break-all">{g.label}</span>}
                          {g.versions && <span className="text-12 text-ink-muted break-words">{tr("Version on this device: {mine}. Synced: {theirs}. All of the app's code goes with your choice.", { mine: g.versions.mine ?? "?", theirs: g.versions.theirs ?? "?" })}</span>}
                          {g.parts && <span className="text-12 text-ink-muted break-words">{tr("Also covers: {list}", { list: partNames(g.parts) })}</span>}
                        </div>
                        <div className="ml-auto"><Pick value={choices[g.id]} onPick={(c) => choose([g], c)} of={nameOf(g)} /></div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="primary" size="normal" touch disabled={left > 0 || props.busy} onClick={() => props.onResolve(choices)}>{tr("Pull with these choices")}</Button>
        <Button variant="ghost" size="normal" touch disabled={props.busy} onClick={props.onCancel}>{tr("Cancel")}</Button>
        {left > 0 && <span className="text-12 text-ink-muted">{tr("Left to choose: {n}", { n: left })}</span>}
      </div>
    </div>
  )
}
