import { ModelSelector, type ModelOption } from "@/components/assistant-ui/elements/model-selector.aui"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Brain, CaretDown, DotsThree, Eye, Folder, GearSix, MagnifyingGlass, Question, ShieldCheck, SidebarSimple } from "@phosphor-icons/react"
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react"
import { focusSidebarSearch } from "./Sidebar"
import { modelShowsCost } from "@/lib/cost-display"
import { compactTokens, usd } from "@/lib/format"
import { CommandItem } from "@/components/ui/command"
import { currentProjectId, effectiveModel, effectiveReasoning, useAgent } from "./store"
import { Inspector } from "./Inspector"
import { openHelp, panel } from "./guide/events"
import { Inbox } from "./Inbox"
import { RunLocationLine } from "./RunLocation"
import { MemoryPanel } from "./MemoryPanel"
import { InfoRows, InfoTip, SettingsLink } from "./InfoTip"
import { inShell, openShellSettings } from "./shell"
import { cn, shortModelName } from "@/lib/utils"

type PickerOption = ModelOption & { group: string; shown: boolean }

/** The composer's model picker: the quick switch from Settings first (the starred models, under
 *  their own names), then the models shown in the pickers, grouped by connection. A search also
 *  finds the hidden ones, behind one row. Which models show and which are starred is set in
 *  Settings > Connections and models only. */
export function ModelPicker({ wide = false }: { wide?: boolean }): ReactNode {
  const models = useAgent((s) => s.models)
  const favorites = useAgent((s) => s.favorites)
  const model = useAgent(effectiveModel)
  const setModel = useAgent((s) => s.setModel)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [showHidden, setShowHidden] = useState(false)

  const options = useMemo<PickerOption[]>(
    () =>
      models
        .map((m) => ({
          id: `${m.provider}/${m.modelId}`,
          // Keep the full provider label searchable when the button is truncated.
          // a quick-switch name wins, in the list and on the button
          name: favorites.find((f) => f.ref === `${m.provider}/${m.modelId}`)?.name || shortModelName(m.label),
          keywords: [m.provider, m.connectionName ?? "", m.label],
          group: m.connectionName ?? m.provider,
          shown: m.shown,
        }))
        .sort((a, b) => a.group.localeCompare(b.group) || a.name.localeCompare(b.name)),
    [models, favorites],
  )
  if (!options.length) return null
  const first = models.find((m) => m.shown)
  const firstShown = first ? `${first.provider}/${first.modelId}` : undefined

  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const hit = (o: PickerOption) => words.every((w) => `${o.name} ${o.id} ${o.group}`.toLowerCase().includes(w))
  // the chosen model stays in the list even when it is hidden
  const visible = options.filter((o) => (o.shown || o.id === model) && hit(o))
  const hiddenHits = words.length ? options.filter((o) => !o.shown && o.id !== model && hit(o)) : []
  const quick = favorites
    .map((f) => {
      const o = options.find((x) => x.id === f.ref)
      return o ? { ...o, name: f.name || o.name } : null
    })
    .filter((o): o is PickerOption => !!o && hit(o))
  const quickIds = new Set(quick.map((o) => o.id))
  const listed = (showHidden ? [...visible, ...hiddenHits].sort((a, b) => a.group.localeCompare(b.group) || a.name.localeCompare(b.name)) : visible).filter((o) => !quickIds.has(o.id))
  const groups: Array<[string, PickerOption[]]> = quick.length ? [["★ Quick switch", quick]] : []
  for (const o of listed) {
    const last = groups.at(-1)
    if (last && last[0] === o.group) last[1].push(o)
    else groups.push([o.group, [o]])
  }
  const multi = new Set(options.map((o) => o.group)).size > 1

  return (
    <ModelSelector.Root
      models={options}
      // nothing picked yet: the engine runs the first model the pickers offer,
      // in its own order, so name that one
      value={model ?? firstShown}
      onValueChange={setModel}
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) {
          setQuery("")
          setShowHidden(false)
        }
      }}
    >
      <ModelSelector.Trigger
        data-guide="agent.model"
        variant="ghost"
        size="sm"
        className={cn("h-8 min-w-0 shrink gap-1 rounded-full px-2 [&>span]:truncate [&>span]:gap-1.5", wide ? "max-w-full" : "max-w-60")}
      />
      <ModelSelector.Content align="start" className="w-80">
        <ModelSelector.Search
          value={query}
          onValueChange={(v) => {
            setQuery(v)
            setShowHidden(false)
          }}
        />
        <ModelSelector.List className="max-h-[min(60vh,26rem)]">
          <ModelSelector.Empty>{hiddenHits.length ? "No shown models match." : "No models found."}</ModelSelector.Empty>
          {groups.map(([group, items]) => (
            <ModelSelector.Group key={group} heading={multi || quick.length ? group : undefined}>
              {items.map((o) => (
                <ModelSelector.Item key={`${group}:${o.id}`} model={o}>
                  <span className="flex min-w-0 flex-1 items-center gap-2">
                    <span className={cn("truncate font-medium", !o.shown && "text-muted-foreground")}>{o.name}</span>
                  </span>
                </ModelSelector.Item>
              ))}
            </ModelSelector.Group>
          ))}
          {hiddenHits.length && !showHidden ? (
            <ModelSelector.Group forceMount>
              <CommandItem forceMount value="__show-hidden" onSelect={() => setShowHidden(true)} className="text-muted-foreground rounded-lg ps-3 text-xs">
                Show {hiddenHits.length} more hidden {hiddenHits.length === 1 ? "model" : "models"}
              </CommandItem>
            </ModelSelector.Group>
          ) : null}
          {inShell() ? (
            <ModelSelector.Group forceMount>
              <CommandItem
                forceMount
                value="__settings"
                data-testid="models-in-settings"
                onSelect={() => {
                  setOpen(false)
                  openShellSettings("api", model ?? undefined)
                }}
                className="text-muted-foreground rounded-lg ps-3 text-xs"
              >
                <GearSix size={14} aria-hidden />
                Choose which models show, in Settings
              </CommandItem>
            </ModelSelector.Group>
          ) : null}
        </ModelSelector.List>
      </ModelSelector.Content>
    </ModelSelector.Root>
  )
}

const capitalize = (l: string): string => (l[0]?.toUpperCase() ?? "") + l.slice(1)

/** Reasoning level of the current chat's model, next to the model picker.
 *  Hidden while the model has no levels to choose from. */
export function ReasoningSelect(): ReactNode {
  const models = useAgent((s) => s.models)
  const model = useAgent(effectiveModel)
  const reasoning = useAgent(effectiveReasoning)
  const setReasoning = useAgent((s) => s.setReasoning)
  // no model picked: the engine runs the first shown one
  const current = model ? models.find((m) => `${m.provider}/${m.modelId}` === model) : models.find((m) => m.shown)
  const levels = current?.reasoning ? current.reasoningLevels : []
  if (!levels.length) return null
  return (
    <Select
      items={levels.map((l) => ({ label: capitalize(l), value: l }))}
      value={levels.includes(reasoning) ? reasoning : null}
      onValueChange={(v) => {
        if (v) setReasoning(v)
      }}
    >
      <SelectTrigger className="h-8 shrink-0 gap-1 rounded-full border-0 bg-transparent px-1.5 text-xs" aria-label="Reasoning">
        <SelectValue placeholder="Reasoning" />
      </SelectTrigger>
      <SelectContent>
        {levels.map((l) => (
          <SelectItem key={l} value={l} className="text-xs">
            {capitalize(l)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/** Permission modes in plain words. "Accept" read as "accepts everything" while it means the
 *  opposite (it asks before each command), so the names say what the person will see. */
export const MODE_LABEL = { normal: "Works on its own", accept: "Asks before commands", plan: "Only plans" } as const

/** What each permission mode does, as the engine runs it (src/agent/agent.ts, tools.ts): normal plans
 *  big changes first and runs commands; accept skips the plan step and asks before each shell
 *  command; plan is read-only. */
export const MODE_HELP = {
  normal: "Plans big changes first, then edits files and runs commands without asking.",
  accept: "No plan step. Shows each shell command and waits for your yes.",
  plan: "Only reads and plans. Changes nothing.",
} as const

const MODE_ORDER = ["normal", "accept", "plan"] as const

export function ModeSelect({ className }: { className?: string }): ReactNode {
  const mode = useAgent((s) => s.mode)
  const setMode = useAgent((s) => s.setMode)
  return (
    <Select
      items={MODE_ORDER.map((m) => ({ label: MODE_LABEL[m], value: m }))}
      value={mode}
      onValueChange={(v) => {
        const next = MODE_ORDER.find((m) => m === v)
        if (next) setMode(next)
      }}
    >
      <SelectTrigger
        className={cn("h-8 shrink-0 gap-1 rounded-full border-0 bg-transparent px-1.5 text-xs", className)}
        aria-label="Permissions for this chat"
        data-guide="agent.mode"
      >
        <ShieldCheck size={14} className="text-muted-foreground" aria-hidden />
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="w-72" side="top" alignItemWithTrigger={false}>
        {MODE_ORDER.map((m) => (
          <SelectItem key={m} value={m} className="text-xs">
            <span className="flex flex-col gap-0.5">
              <span className="font-medium">{MODE_LABEL[m]}</span>
              <span className="text-muted-foreground text-[11px] leading-4 whitespace-normal">{MODE_HELP[m]}</span>
            </span>
          </SelectItem>
        ))}
        <div className="text-muted-foreground border-t px-2 pt-1.5 pb-1 text-[11px] leading-4">Applies to this chat. A new chat starts with your last pick.</div>
      </SelectContent>
    </Select>
  )
}

/** The window is at the desktop layout (md and up). One header renders at a time, so the
 *  inspector and memory panel are never mounted twice. */
export function useIsDesktop(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia("(min-width: 768px)")
      m.addEventListener("change", cb)
      return () => m.removeEventListener("change", cb)
    },
    () => window.matchMedia("(min-width: 768px)").matches,
    () => true,
  )
}

/** The model the chat runs and its short name (the starred name wins); none picked: the first shown. */
export function useCurrentModel(): { name: string | null; contextWindow: number | null } {
  const models = useAgent((s) => s.models)
  const favorites = useAgent((s) => s.favorites)
  const model = useAgent(effectiveModel)
  const m = model ? models.find((x) => `${x.provider}/${x.modelId}` === model) : models.find((x) => x.shown)
  if (!m) return { name: null, contextWindow: null }
  const ref = `${m.provider}/${m.modelId}`
  return { name: favorites.find((f) => f.ref === ref)?.name || shortModelName(m.label), contextWindow: m.contextWindow }
}

/** The phone run bar's second chip: model · reasoning · permissions, one sheet for all three. */
export function PhoneComposerChip(): ReactNode {
  const { name } = useCurrentModel()
  const models = useAgent((s) => s.models)
  const model = useAgent(effectiveModel)
  const reasoning = useAgent(effectiveReasoning)
  const mode = useAgent((s) => s.mode)
  const running = useAgent((s) => s.running)
  const current = model ? models.find((m) => `${m.provider}/${m.modelId}` === model) : models.find((m) => m.shown)
  const hasLevels = !!current?.reasoning && current.reasoningLevels.includes(reasoning)
  return (
    <Popover>
      <PopoverTrigger
        render={<Button variant="ghost" size="sm" className="h-9 min-w-0 max-w-full shrink justify-start gap-1 rounded-full px-2.5 text-xs font-normal" aria-label="Model, reasoning and permissions" data-guide="agent.mode agent.model" />}
      >
        <span className="truncate font-medium">{name ?? "Model"}</span>
        {hasLevels ? <span className="text-muted-foreground shrink-0">· {capitalize(reasoning)}</span> : null}
        <span className="text-muted-foreground shrink-0">· {MODE_LABEL[mode]}</span>
        <CaretDown size={12} className="shrink-0" />
      </PopoverTrigger>
      <PopoverContent align="start" side="top" className="grid w-[min(20rem,calc(100vw-2rem))] gap-2">
        <div className="text-muted-foreground text-xs">Model</div>
        <ModelPicker wide />
        {current?.reasoning && current.reasoningLevels.length ? (
          <>
            <div className="text-muted-foreground text-xs">Reasoning</div>
            <div className="flex"><ReasoningSelect /></div>
          </>
        ) : null}
        <div className="text-muted-foreground text-xs">Permissions</div>
        <div className="flex"><ModeSelect /></div>
        {running ? <div className="text-muted-foreground text-xs">Changes apply to the next message.</div> : null}
        <RunLocationLine />
      </PopoverContent>
    </Popover>
  )
}


/** 3.6k, 32k (no trailing ".0"), for the one context counter. */
const ctxTokens = (n: number): string => compactTokens(n).replace(/\.0(?=[kM]$)/, "")

/** Context fill of the last run against the model's window, as in the composer's ring:
 *  `context 38k of 128k · 30%` and a thin bar; amber from 75 %, red from 90 %. Hidden while unknown. */
export function ContextMeter({ compact = false }: { compact?: boolean }): ReactNode {
  const usage = useAgent((s) => s.usage)
  const { contextWindow } = useCurrentModel()
  if (!usage || !contextWindow) return null
  const used = usage.input + usage.cacheRead
  const ratio = used / contextWindow
  const pct = Math.round(ratio * 100)
  const tone = ratio >= 0.9 ? "destructive" : ratio >= 0.75 ? "amber" : "normal"
  return (
    <InfoTip
      data-guide="agent.context"
      testId="context-meter"
      side="bottom"
      label={`Context ${pct} percent full`}
      className={cn("flex shrink-0 items-center gap-2 text-xs tabular-nums", tone === "destructive" ? "text-destructive" : tone === "amber" ? "text-amber-500" : "text-muted-foreground")}
      trigger={
        <>
          <span className={cn("bg-muted h-1 w-14 overflow-hidden rounded-full", compact && "hidden")} aria-hidden>
            <span
              className={cn("block h-full rounded-full", tone === "destructive" ? "bg-destructive" : tone === "amber" ? "bg-amber-500" : "bg-linear-to-r from-link to-amber-400")}
              style={{ width: `${Math.min(100, pct)}%` }}
            />
          </span>
          <span className={compact ? "" : "text-foreground"}>
            context {ctxTokens(used)} of {ctxTokens(contextWindow)} · {pct}%
          </span>
        </>
      }
    >
      <p className="font-medium">How full the model's memory of this chat is</p>
      <p className="text-muted-foreground">
        The last model call sent {used.toLocaleString()} of the {contextWindow.toLocaleString()} tokens this model can take at once ({pct}%). The whole chat,
        its tools and the prompt all count.
      </p>
      {ratio >= 0.75 ? (
        <p>Near the top the model starts to forget the start of the chat. Compact the conversation (the button beside the composer) or start a new chat.</p>
      ) : null}
    </InfoTip>
  )
}

/** What the whole chat has cost: tokens over every model call of every run, and the price where
 *  the model has one. A tap explains why it is far more than the context meter, and where to set
 *  a missing price. */
export function ChatSpend({ className }: { className?: string }): ReactNode {
  const spend = useAgent((s) => s.spend)
  const model = useAgent(effectiveModel)
  const showCost = useAgent((s) => modelShowsCost(s.models, effectiveModel(s)))
  if (!spend) return null
  const priced = showCost && spend.cost > 0
  const label = `chat ${compactTokens(spend.tokens)} tok${priced ? ` · ${spend.unpriced ? "≥" : ""}${usd(spend.cost)}` : ""}`
  return (
    <InfoTip className={cn("tabular-nums whitespace-nowrap", className)} label={`This chat so far: ${label}`} testId="chat-spend" trigger={label}>
      <p className="font-medium">What this chat has used so far</p>
      <InfoRows
        rows={[
          ["Tokens", spend.tokens.toLocaleString()],
          ...(priced ? ([["Cost", `${spend.unpriced ? "at least " : ""}${usd(spend.cost)}`]] as const) : []),
        ]}
      />
      <p className="text-muted-foreground">
        Every model call of every run counts. A run with tool steps sends the chat again at each step, so this grows much faster than the context meter.
      </p>
      {showCost && !priced ? (
        <>
          <p>This model has no known price, so the cost is not shown.</p>
          <SettingsLink tab="api" model={model ?? undefined}>Set its price</SettingsLink>
        </>
      ) : showCost && spend.unpriced ? (
        <>
          <p>Some runs used a model with no known price, so the real cost is higher.</p>
          <SettingsLink tab="api">Set model prices</SettingsLink>
        </>
      ) : null}
    </InfoTip>
  )
}

/** Green dot while the live connection holds; a red dot and "Offline" when it does not. */
export function ConnectionDot(): ReactNode {
  const wsDown = useAgent((s) => s.wsDown)
  return wsDown ? (
    <span className="text-destructive flex shrink-0 items-center gap-1.5 text-xs font-medium" role="status">
      <span className="bg-destructive size-2 rounded-full" />
      Offline
    </span>
  ) : (
    <span role="status" aria-label="Connected" title="Connected" className="flex size-4 shrink-0 items-center justify-center">
      <span className="size-2 rounded-full bg-emerald-500" />
    </span>
  )
}

export function SidebarToggle(): ReactNode {
  const sidebarOpen = useAgent((s) => s.sidebarOpen)
  const sidebarPinned = useAgent((s) => s.sidebarPinned)
  const toggleSidebar = () => {
    const state = useAgent.getState()
    if (window.matchMedia("(min-width: 768px)").matches) state.setSidebarPinned(!sidebarPinned)
    else state.setSidebar(!sidebarOpen)
  }
  return (
    <Button id="agent-sidebar-toggle" variant="ghost" size="icon" className="size-9 shrink-0" aria-label="Toggle sidebar" onClick={toggleSidebar}>
      <SidebarSimple size={18} />
    </Button>
  )
}

function useHeaderProject() {
  const sessionId = useAgent((s) => s.sessionId)
  const title = useAgent((s) => s.sessions.find((item) => item.sessionId === sessionId)?.title)
  const project = useAgent((s) => {
    const id = currentProjectId(s)
    return id ? (s.projects.find((p) => p.id === id) ?? null) : null
  })
  return { title: title?.trim() || "New chat", project }
}

/** The open chat's title: a click turns it into a field. Enter or leaving the field saves,
 *  Escape keeps the old name. A chat with no messages yet has no file to rename, so its
 *  "New chat" stays plain text. */
function ChatTitle({ className }: { className?: string }): ReactNode {
  const sessionId = useAgent((s) => s.sessionId)
  const rename = useAgent((s) => s.rename)
  const { title } = useHeaderProject()
  // the field belongs to one chat: opening another drops the half-typed name
  const [edit, setEdit] = useState<{ id: string; text: string } | null>(null)
  const draft = edit && edit.id === sessionId ? edit.text : null
  const input = useRef<HTMLInputElement>(null)
  // Enter and Escape already settled it: a blur from the field going away must not save again
  const settled = useRef(false)
  const editing = draft !== null
  useEffect(() => {
    if (editing) input.current?.select()
  }, [editing])
  if (!sessionId) return <span className={cn("truncate", className)}>{title}</span>
  if (draft === null)
    return (
      <button
        type="button"
        className={cn("hover:bg-muted -mx-1 truncate rounded px-1 text-left", className)}
        title="Rename this chat"
        aria-label={`Chat title: ${title}. Click to rename`}
        data-testid="chat-title"
        onClick={() => {
          settled.current = false
          setEdit({ id: sessionId, text: title })
        }}
      >
        {title}
      </button>
    )
  const save = () => {
    if (settled.current) return
    settled.current = true
    const next = draft.trim()
    setEdit(null)
    if (next && next !== title) void rename(sessionId, next)
  }
  return (
    <input
      ref={input}
      value={draft}
      aria-label="Chat title"
      data-testid="chat-title-input"
      maxLength={200}
      className={cn("border-input bg-background min-w-0 rounded border px-1 outline-none focus-visible:ring-2 focus-visible:ring-ring/50", className)}
      onChange={(e) => setEdit({ id: sessionId, text: e.target.value })}
      onBlur={save}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault()
          save()
        } else if (e.key === "Escape") {
          e.preventDefault()
          settled.current = true
          setEdit(null)
        }
      }}
    />
  )
}

/** One row of the ⋯ menu. */
function MenuRow({ icon, label, hint, onClick, pressed }: { icon: ReactNode; label: string; hint?: string; onClick: () => void; pressed?: boolean }): ReactNode {
  return (
    <button
      type="button"
      role="menuitem"
      aria-pressed={pressed}
      className="hover:bg-muted focus-visible:bg-muted flex min-h-9 w-full items-center gap-2.5 rounded-md px-2 text-start text-sm outline-none pointer-coarse:min-h-11"
      onClick={onClick}
    >
      <span className="text-muted-foreground shrink-0 [&_svg]:size-[18px]">{icon}</span>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {hint ? <span className="text-muted-foreground shrink-0 text-xs">{hint}</span> : null}
    </button>
  )
}

/** The header's ⋯ (redesign A2): what is used now and then leaves the header row. The dialogs stay
 *  mounted in the header without buttons (`bare`), so a skill chip or a memory mark still opens them.
 *  The button carries the guide names of what moved in here, so a tip about them points at it. */
function MoreMenu({ phone = false }: { phone?: boolean }): ReactNode {
  const [open, setOpen] = useState(false)
  const { project } = useHeaderProject()
  // the project popup mounts its own memory panel, so its editors open as its children
  const projectOpen = useAgent((s) => s.projectDialog !== null)
  const run = (fn: () => void) => () => {
    setOpen(false)
    fn()
  }
  return (
    <>
      <Inspector bare />
      {projectOpen ? null : <MemoryPanel bare />}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger render={<Button variant="ghost" size="icon" className="size-9 shrink-0" aria-label="More" title="More" data-guide="agent.more agent.memory agent.inspector agent.help" data-testid="header-more" />}>
          <DotsThree size={20} weight="bold" />
        </PopoverTrigger>
        <PopoverContent align="end" className="w-64 gap-0.5 p-1.5" role="menu" aria-label="More">
          {phone ? (
            <div className="grid gap-1 px-2 pt-1 pb-2 text-xs">
              <ContextMeter compact />
              <ChatSpend className="text-muted-foreground w-fit" />
            </div>
          ) : null}
          <MenuRow icon={<Brain />} label="Memory and skills" onClick={run(() => panel("memory", true))} />
          <MenuRow icon={<Eye />} label="Prompt inspector" onClick={run(() => panel("inspector", true))} />
          {phone ? null : <MenuRow icon={<MagnifyingGlass />} label="Search chats" onClick={run(focusSidebarSearch)} />}
          {project ? <MenuRow icon={<GearSix />} label={`Project settings: ${project.title}`} onClick={run(() => useAgent.getState().openProject(project.id))} /> : null}
          <MenuRow icon={<Question />} label="Help" onClick={run(openHelp)} />
        </PopoverContent>
      </Popover>
    </>
  )
}

/** Desktop: project › title · context · connection · Inbox · ⋯ */
function DesktopHeader(): ReactNode {
  const { project } = useHeaderProject()
  const openProject = useAgent((s) => s.openProject)
  return (
    <header className="flex h-12 shrink-0 items-center gap-2 px-3 md:px-4">
      <SidebarToggle />
      {project ? (
        <button
          type="button"
          className="text-muted-foreground hover:text-foreground flex min-w-0 max-w-[30%] shrink items-center gap-1.5 truncate text-sm"
          onClick={() => openProject(project.id)}
          title={`${project.title}: project settings`}
          data-guide="agent.project-settings"
        >
          {project.icon ? <span aria-hidden>{project.icon}</span> : <Folder size={14} aria-hidden />}
          <span className="truncate">{project.title}</span>
          <span aria-hidden>/</span>
        </button>
      ) : null}
      <div className="flex min-w-0 flex-1"><ChatTitle className="min-w-0 max-w-full text-sm font-medium" /></div>
      <div className="flex min-w-0 shrink-[2] items-center gap-2" role="group" aria-label="Chat status">
        <ContextMeter />
        <ConnectionDot />
        <div className="flex shrink-0 items-center">
          <Inbox />
          <MoreMenu />
        </div>
      </div>
    </header>
  )
}

/** Phone: one row, ≡ · project over the title · Inbox · ⋯. The model is in the run bar's chip; the
 *  context meter and the chat's spend are at the top of ⋯. The connection shows only when it is lost. */
function PhoneHeader(): ReactNode {
  const { project } = useHeaderProject()
  const openProject = useAgent((s) => s.openProject)
  const wsDown = useAgent((s) => s.wsDown)
  return (
    <header className="flex h-14 shrink-0 items-center gap-1 border-b px-2">
      <SidebarToggle />
      <div className="min-w-0 flex-1 px-1">
        {project ? (
          <button
            type="button"
            className="text-muted-foreground flex max-w-full items-center gap-1 truncate text-xs leading-4"
            onClick={() => openProject(project.id)}
            aria-label={`${project.title}: project settings`}
            data-guide="agent.project-settings"
          >
            {project.icon ? <span aria-hidden>{project.icon}</span> : null}
            <span className="truncate">{project.title}</span>
          </button>
        ) : null}
        <div className="flex min-w-0"><ChatTitle className="min-w-0 max-w-full text-sm leading-5 font-medium" /></div>
      </div>
      {wsDown ? <ConnectionDot /> : null}
      <Inbox />
      <MoreMenu phone />
    </header>
  )
}

export function Header(): ReactNode {
  return useIsDesktop() ? <DesktopHeader /> : <PhoneHeader />
}
