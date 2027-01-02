// Client state: sessions, the open thread, the live run, and the WS feed.
// The stream updates a live assistant message in place; when POST /v1/agent
// resolves it is replaced by the authoritative turn record.
import { create } from "zustand"
import { refreshAgentIdentity } from "./agent-identity"
import {
  answerAgent,
  getSettings,
  listMcp,
  getLocalTasks,
  listModels,
  type LocalTasks,
  pendingAsk,
  projectsApi,
  setModelsShown,
  sendAgent,
  sessionsApi,
  steerAgent,
  stopAgent,
  type AgentResponse,
  type EngineModel,
  type EngineRun,
  type EngineSession,
  type EngineUsage,
  type McpServer,
  type ProjectDetail,
  type ProjectSummary,
  type ModelFavorite,
} from "./api"
import { foldParked, newSessionId, type ParkedRun } from "./parallel"
import { applyStreamEvent, eventTarget, keepShownIds, msgsFromRuns, partsFromResponse, runInfo, uid, type Msg, type PartData } from "./runs"
import { confirmAction } from "./confirm"
import { announceAsk, announceNotice, announceRunEnded } from "./shell"
import { ACTION_MS, dismissToast, NOTE_MS, pushToast, updateToast } from "./toasts"
import { createStreamDeltaBatcher, type AskOption, type AskQuestion, type StreamEvent } from "./streaming"
import { nameIn } from "@/agent-identity"

export interface PendingAsk {
  sessionId: string
  id: string
  question: string
  options?: AskOption[]
  multiSelect?: boolean
  /** several questions in one card, answered as one line each */
  questions?: AskQuestion[]
  detail?: string
  detailKind?: "diff"
  /** "approval": Allow / Skip of a step; drawn inside that step when it is on screen (A4) */
  kind?: "approval" | "question"
  toolCallId?: string
}

export interface Banner {
  kind: "error" | "info"
  text: string
  /** one button beside Dismiss, e.g. "Undo" */
  action?: { label: string; run: () => void }
}

/** A session's model spend: tokens over every run, and the price of the runs
 *  whose model has one. unpriced: some run has no known price (or predates
 *  spend tracking), so cost is a floor, not the total. */
export interface SessionSpend {
  tokens: number
  cost: number
  unpriced: boolean
}

export function sessionSpend(runs: readonly EngineRun[]): SessionSpend | null {
  let tokens = 0
  let cost = 0
  let unpriced = false
  let any = false
  for (const r of runs) {
    if (r.type !== "run") continue
    if (!r.spend) {
      unpriced = true
      continue
    }
    any = true
    tokens += r.spend.input + r.spend.output + r.spend.cacheRead + r.spend.cacheWrite
    if (r.spend.cost === null) unpriced = true
    else cost += r.spend.cost
  }
  return any ? { tokens, cost, unpriced } : null
}

/** The context the chat's last run sent, so a reopened chat shows its meter too. */
export function lastUsage(runs: readonly EngineRun[]): EngineUsage | null {
  for (let i = runs.length - 1; i >= 0; i--) {
    const r = runs[i]
    if (r?.type === "compact") return null
    // a failed call reports zeros: the chat is as full as the call before it left it
    if (r?.type === "run" && r.usage && r.usage.input + r.usage.cacheRead > 0) return r.usage
  }
  return null
}

/** Session key of a chat that has no id yet. */
const NEW_KEY = "new"
/** Where the picks maps keep the last model and reasoning picked in a project's chats: a new chat
 *  there starts on them (the project's own default counts only until the first pick). The prefix
 *  cannot be a session id, so the key never meets a chat's own. */
const lastPickKey = (projectId: string): string => `project:${projectId}`

export interface AgentState {
  sessions: EngineSession[]
  sessionId: string | null
  msgs: Msg[]
  /** the open chat has a run going (several chats can run at once; the others are in `sessions`) */
  running: boolean
  /** chats whose run finished while another chat was open, until opened */
  unseen: Record<string, true>
  banner: Banner | null
  ask: PendingAsk | null
  /** the id of the ask a step card in the reply is drawing (StepApproval): the bar above the
   *  composer then only points to it */
  askInStep: string | null
  /** corrections sent during a run that the model has not read yet (message id + text) */
  steerPending: { id: string; text: string }[]
  /** the run that works now reads messages sent to it; a quick answer and an Assistant task do not */
  corrections: boolean
  models: EngineModel[]
  /** a short list of models is chosen (Settings > Models or the picker's stars) */
  modelsFiltered: boolean
  /** The quick switch from Settings: offered first by the picker. */
  favorites: ModelFavorite[]
  /** star a model into the short list, or take it out */
  setModelShown: (ref: string, shown: boolean) => Promise<void>
  /** the global pick, used by chats outside a project */
  model: string | null
  reasoning: string
  /** per-chat model/reasoning picks inside projects, keyed by session id
   *  ("new" for a chat not created yet); a project's default is never
   *  overwritten by a pick in a chat */
  sessionModels: Record<string, string>
  sessionReasoning: Record<string, string>
  projects: ProjectSummary[]
  refreshProjects: () => Promise<void>
  /** full detail per project id, for the context line and the project settings */
  projectDetails: Record<string, ProjectDetail>
  loadProject: (id: string, force?: boolean) => Promise<ProjectDetail | null>
  setProjectDetail: (d: ProjectDetail) => void
  /** the project whose settings popup is open (ProjectSettings.tsx), or none */
  projectDialog: string | null
  /** project a not-yet-created chat will start in */
  draftProject: string | null
  /** opens the project's settings popup */
  openProject: (id: string) => void
  /** closes the project popup: back to the chat */
  showChat: () => void
  /** the open chat's permission mode (each chat keeps its own; a new chat starts with the last pick) */
  mode: "normal" | "plan" | "accept"
  /** permission mode per chat, keyed by session id ("new" for a chat not created yet) */
  sessionModes: Record<string, AgentState["mode"]>
  wsDown: boolean
  usage: EngineUsage | null
  /** the open session's totals over every run that reported them */
  spend: SessionSpend | null
  mcp: McpServer[]
  sidebarOpen: boolean
  /** desktop sidebar visibility — the user's pick, persisted; mobile keeps
   *  the transient drawer (sidebarOpen) */
  sidebarPinned: boolean
  setSidebarPinned: (pinned: boolean) => void
  /** a "from memory" mark under a message asks the memory panel to open this entry */
  memoryRequest: { file: string; text: string; scope?: string } | null
  openMemory: (req: { file: string; text: string; scope?: string } | null) => void
  init: () => Promise<void>
  refreshSessions: () => Promise<void>
  /** forget that a chat finished while another was open, without opening it (the mailbox "Dismiss") */
  markSeen: (id: string) => void
  refreshMcp: () => Promise<void>
  open: (id: string) => Promise<void>
  reloadCurrent: () => Promise<void>
  editAt: (at: number, text: string) => Promise<void>
  newChat: (project?: string) => void
  /** bumps after a checkpoint is restored, so open lists of them reload */
  checkpointsRev: number
  /** checkpoint ids whose run was undone, to mark the line under the message */
  undone: Record<string, true>
  /** put an app's code back to a checkpoint, then say so in the banner with an Undo */
  restoreCheckpoint: (app: string, id: string, markUndone?: string, data?: { files: string[]; hashes?: Record<string, string> }) => Promise<boolean>
  /** bumps whenever a draft is put in the new chat's composer from outside it */
  draftSeed: number
  /** start a new chat with `text` already in its composer */
  newChatWith: (text: string) => void
  /** a skill chip under a message asks the memory panel to open this skill */
  skillRequest: { scope: string; name: string; file?: string } | null
  openSkill: (req: { scope: string; name: string; file?: string } | null) => void
  /** `runMode` overrides the run bar's pick for this one message ("Ask again in Agent mode"). */
  send: (text: string, images?: Array<{ data: string; mimeType: string }>, urls?: string[], runMode?: RunMode) => Promise<void>
  stop: () => Promise<void>
  answer: (text: string) => Promise<void>
  rename: (id: string, title: string) => Promise<void>
  archive: (id: string, archived: boolean) => Promise<void>
  /** move a chat into a project, or out of one (null) */
  move: (id: string, project: string | null) => Promise<void>
  remove: (id: string) => Promise<void>
  /** chats deleted from the list whose file waits for the Undo toast to end */
  hidden: Record<string, true>
  /** ask, take the chat out of the list, and remove it for good once the Undo toast ends */
  askDelete: (id: string) => Promise<void>
  compact: () => Promise<void>
  setModel: (m: string) => void
  setReasoning: (r: string) => void
  setMode: (m: AgentState["mode"]) => void
  /** how the next message runs: one quick answer, or the agent with its tools (#621); the last pick sticks */
  runMode: RunMode
  /** the modes a model on this computer answers, whatever model is picked here (#625) */
  localTasks: LocalTasks
  setRunMode: (m: RunMode) => void
  /** Assistant's call budget for the next messages; the last pick sticks */
  assistantCalls: AssistantCalls
  setAssistantCalls: (n: AssistantCalls) => void
  /** how a reply's steps show: plain-words cards, or the raw log (Master view); the last pick sticks */
  ledgerView: LedgerView
  /** the running run's spend so far and its agreed estimate, for the budget bar (A5); null between runs */
  liveSpend: { cost: number | null; tokens: number; calls: number; estimate: number | null } | null
  setLedgerView: (v: LedgerView) => void
  setSidebar: (open: boolean) => void
  setBanner: (b: Banner | null) => void
}

function patchLive(msgs: Msg[], liveId: string, fn: (parts: PartData[]) => PartData[]): Msg[] {
  return msgs.map((m) => (m.id === liveId ? { ...m, parts: fn(m.parts) } : m))
}

/** Persisted UI preferences. Reading or writing localStorage THROWS where a
 *  browser blocks site data (private windows, "block all cookies", an
 *  embedded frame), and these run while the store is being created — an
 *  unguarded read there takes the whole UI down before it renders. */
const prefs = {
  get(key: string): string | null {
    try {
      return localStorage.getItem(key)
    } catch {
      return null
    }
  },
  set(key: string, value: string): void {
    try {
      localStorage.setItem(key, value)
    } catch {
      // preference is session-only; nothing here is worth failing an action for
    }
  },
}

const MODES: AgentState["mode"][] = ["normal", "plan", "accept"]
const storedMode = (): AgentState["mode"] => {
  const v = prefs.get("agent-ui-mode")
  return MODES.find((m) => m === v) ?? "normal"
}
const MODES_KEY = "agent-ui-session-modes"
function storedModes(): Record<string, AgentState["mode"]> {
  const out: Record<string, AgentState["mode"]> = {}
  for (const [k, v] of Object.entries(readMap(MODES_KEY))) {
    const m = MODES.find((x) => x === v)
    if (m) out[k] = m
  }
  return out
}
/** How a message runs (#621): quick answers from the guide (a page pick, then the answer) with no tools;
 *  assistant runs one task from the engine's registry (today: change one file picked with @, shown
 *  as a diff to approve); agent is the full run. */
export type RunMode = "quick" | "assistant" | "agent"
const RUN_MODE_KEY = "agent-ui-run-mode"
/** The Assistant task the run bar sends. One task today; the registry is the engine's. */
export const ASSISTANT_TASK = "file.edit@2"
/** Most model calls one Assistant message may make, as the person picks them in the mode menu:
 *  a bigger budget lets a long change go in steps instead of stopping halfway. Each value shows
 *  as its range ("1-2" is one call, two with a repair). The engine takes only these. */
export const ASSISTANT_CALLS = [2, 3, 5, 7] as const
export type AssistantCalls = (typeof ASSISTANT_CALLS)[number]
const ASSISTANT_CALLS_KEY = "agent-ui-assistant-calls"
const storedAssistantCalls = (): AssistantCalls => {
  const n = Number(prefs.get(ASSISTANT_CALLS_KEY))
  return (ASSISTANT_CALLS as readonly number[]).includes(n) ? (n as AssistantCalls) : 2
}
const storedRunMode = (): RunMode => {
  const v = prefs.get(RUN_MODE_KEY)
  return v === "quick" || v === "assistant" ? v : "agent"
}
/** Steps shows a reply's work in plain words; Master view shows the raw tool log. One value for every chat. */
export type LedgerView = "steps" | "master"
const LEDGER_VIEW_KEY = "agent-ui-ledger-view"
const storedLedgerView = (): LedgerView => (prefs.get(LEDGER_VIEW_KEY) === "master" ? "master" : "steps")
/** The shell's language (two letters), for the guide sections a quick answer reads. */
const pageLang = (): string | undefined => {
  try {
    const v = (localStorage.getItem("molfar-lang") || "").slice(0, 2).toLowerCase()
    return /^[a-z]{2}$/.test(v) ? v : undefined
  } catch {
    return undefined
  }
}

/** The mode a chat opens with: its own pick, else the last pick anywhere (the default for new chats). */
const modeOf = (modes: Record<string, AgentState["mode"]>, key: string): AgentState["mode"] => modes[key] ?? storedMode()

/** The open thread is remembered so a reload — the rebuild reload the app does
 *  to itself included — lands back in the conversation instead of a blank new
 *  chat, taking the composer draft keyed to that thread with it. */
const rememberSession = (id: string | null): void => prefs.set("agent-ui-session", id ?? "")

function readMap(key: string): Record<string, string> {
  try {
    const v: unknown = JSON.parse(prefs.get(key) ?? "{}")
    if (!v || typeof v !== "object" || Array.isArray(v)) return {}
    return Object.fromEntries(Object.entries(v).filter((e): e is [string, string] => typeof e[1] === "string"))
  } catch {
    return {}
  }
}

const writeMap = (key: string, map: Record<string, string>): void => prefs.set(key, JSON.stringify(map))

const without = <V>(map: Record<string, V>, key: string): Record<string, V> => {
  if (!(key in map)) return map
  const { [key]: _gone, ...rest } = map
  return rest
}

type ModelView = Pick<
  AgentState,
  "sessions" | "sessionId" | "draftProject" | "projects" | "model" | "reasoning" | "sessionModels" | "sessionReasoning" | "models"
>

/** The project the current chat belongs to: the open session's own, or the
 *  one a new chat was started in. */
export function currentProjectId(s: Pick<AgentState, "sessions" | "sessionId" | "draftProject">): string | null {
  if (!s.sessionId) return s.draftProject
  const row = s.sessions.find((x) => x.sessionId === s.sessionId)
  // a chat the list has not caught up with yet is the one just started
  return row ? (row.project ?? null) : s.draftProject
}

/** The project a "New chat" press starts in: the one on screen (its page or one of its chats). */
export function hereProjectId(s: Pick<AgentState, "sessions" | "sessionId" | "draftProject" | "projectDialog">): string | null {
  return s.projectDialog ?? currentProjectId(s)
}

/** New chat in the project the person is in; `newChat()` alone starts one outside any project. */
export function newChatHere(): void {
  const s = useAgent.getState()
  s.newChat(hereProjectId(s) ?? undefined)
}

/** The model the pickers show as current when none is picked: the first shown one. */
export function firstShownRef(models: EngineModel[]): string | null {
  const m = models.find((x) => x.shown)
  return m ? `${m.provider}/${m.modelId}` : null
}

/** The model the current chat runs on: a pick made in this chat, else the
 *  project's default, else the global pick. Outside a project, the global pick. */
export function effectiveModel(s: ModelView): string | null {
  const pid = currentProjectId(s)
  if (!pid) return s.model
  const project = s.projects.find((p) => p.id === pid)
  return s.sessionModels[s.sessionId ?? NEW_KEY] ?? project?.model ?? s.model
}

/** Reasoning level for the current chat, same order as the model. A level the
 *  effective model does not offer (a project default switched to another
 *  model) falls back to that model's first one. */
export function effectiveReasoning(s: ModelView): string {
  const pid = currentProjectId(s)
  let r = s.reasoning
  if (pid) {
    const project = s.projects.find((p) => p.id === pid)
    r = s.sessionReasoning[s.sessionId ?? NEW_KEY] ?? project?.reasoning ?? s.reasoning
  }
  const ref = effectiveModel(s)
  const mdl = ref ? s.models.find((x) => `${x.provider}/${x.modelId}` === ref) : undefined
  if (mdl && r && !mdl.reasoningLevels.includes(r)) return mdl.reasoningLevels[0] ?? ""
  return r
}

/** The model on this computer that answers in the mode picked now, or null. */
export function localTaskModel(s: { runMode: RunMode; localTasks: LocalTasks; models: EngineModel[] }): string | null {
  const id = s.runMode === "quick" || s.runMode === "assistant" ? s.localTasks[s.runMode] : null
  return id ? (s.models.find((m) => m.provider === "this-computer" && m.modelId === id)?.label ?? id) : null
}
function refreshLocalTasks(): void {
  getLocalTasks().then((localTasks) => useAgent.setState({ localTasks })).catch(() => undefined)
}

let liveId: string | null = null

/** How long a deleted chat can be brought back before its file is removed. */
const DELETE_UNDO_MS = 10_000
/** Chats deleted in the list whose Undo time is still running. Leaving the page deletes them now:
 *  the person meant it, and a chat that came back after a reload would look like a failed delete. */
const pendingDeletes = new Set<string>()
if (typeof window !== "undefined") {
  window.addEventListener("pagehide", () => {
    for (const id of pendingDeletes) sessionsApi.removeOnLeave(id)
    pendingDeletes.clear()
  })
}

/** Runs of chats the user left while they went on (#69), kept so opening the chat again
 *  shows the live progress. Not reactive: only the chat list's marks come from the engine. */
const parked = new Map<string, ParkedRun>()
/** The banner while a dropped model call is asked again; the run's end takes it away. */
const RETRY_NOTE = "The model's connection dropped. Trying again"
const isRetryNote = (b: Banner | null): boolean => !!b && b.text.startsWith(RETRY_NOTE)

/** The chat list has been read once: later lists can tell what changed. */
let seenList = false
/** Chats this page holds a POST /v1/agent open for: it settles their run itself. */
const inflight = new Set<string>()
/** Chats whose run this page has settled from that POST while the socket may still bring the run's last
 *  words: they are in the answer already, and would show as a second reply. Until the run's "end". */
const settled = new Set<string>()
/** The same race the other way: the "end" came before the POST's answer, so no more words follow it. */
const endedFirst = new Set<string>()
/** The POST of this chat's run is answered: from here the run's own events say nothing new. */
function settleRun(sid: string): void {
  inflight.delete(sid)
  if (!endedFirst.delete(sid)) settled.add(sid)
}

const UNSEEN_KEY = "agent-ui-unseen"
function storedUnseen(): Record<string, true> {
  try {
    const v: unknown = JSON.parse(prefs.get(UNSEEN_KEY) ?? "[]")
    return Array.isArray(v) ? Object.fromEntries(v.filter((x): x is string => typeof x === "string").map((id) => [id, true as const])) : {}
  } catch {
    return {}
  }
}
const saveUnseen = (map: Record<string, true>): void => prefs.set(UNSEEN_KEY, JSON.stringify(Object.keys(map).slice(-50)))

/** The chat being left keeps its run: the stream goes on filling a parked copy. */
function parkOpenRun(): void {
  const s = useAgent.getState()
  if (s.running && s.sessionId && inflight.has(s.sessionId)) {
    streamDeltaBatcher.flush()
    const now = useAgent.getState()
    parked.set(s.sessionId, { msgs: now.msgs, liveId, steerPending: now.steerPending, spend: now.spend, usage: now.usage, corrections: now.corrections })
  }
  liveId = null
}

/** A run ended in a chat: the open one settles, any other waits to be looked at. */
function runEnded(sid: string): void {
  const st = useAgent.getState()
  if (st.sessionId === sid) {
    // a run this page did not start (a reload, another tab): nothing here settles it
    if (st.running && !inflight.has(sid)) {
      streamDeltaBatcher.flush()
      useAgent.setState({ running: false, steerPending: [] })
      liveId = null
      void st.reloadCurrent()
    }
  } else if (!st.unseen[sid]) {
    const unseen = { ...st.unseen, [sid]: true as const }
    saveUnseen(unseen)
    useAgent.setState({ unseen })
  }
  void st.refreshSessions()
}

export const useAgent = create<AgentState>()((set, get) => {
  return {
    sessions: [],
    sessionId: null,
    msgs: [],
    running: false,
    banner: null,
    ask: null, askInStep: null, steerPending: [], corrections: true,
    unseen: storedUnseen(),
    models: [],
    modelsFiltered: false,
    favorites: [],
    model: prefs.get("agent-ui-model"),
    reasoning: prefs.get("agent-ui-reasoning") ?? "",
    sessionModels: readMap("agent-ui-session-models"),
    sessionReasoning: readMap("agent-ui-session-reasoning"),
    projects: [],
    projectDetails: {},
    projectDialog: null,
    draftProject: null,
    draftSeed: 0,
    checkpointsRev: 0,
    undone: {},
    mode: modeOf(storedModes(), prefs.get("agent-ui-session") || NEW_KEY),
    runMode: storedRunMode(),
    localTasks: { quick: null, assistant: null },
    assistantCalls: storedAssistantCalls(),
    ledgerView: storedLedgerView(),
    liveSpend: null,
    sessionModes: storedModes(),
    wsDown: false,
    usage: null,
    spend: null,
    mcp: [],
    sidebarOpen: false,
    sidebarPinned: prefs.get("agent-ui-sidebar") !== "closed",
    memoryRequest: null,

    init: async () => {
      refreshLocalTasks()
      try {
        const [settings, list] = await Promise.all([getSettings(), listModels()])
        set({
          models: list.models,
          modelsFiltered: list.filtered,
          favorites: list.favorites,
          model: get().model ?? settings.model ?? null,
          reasoning: get().reasoning || settings.reasoning || "",
        })
      } catch (e) {
        set({ banner: { kind: "error", text: e instanceof Error ? e.message : String(e) } })
      }
      await Promise.all([get().refreshSessions(), get().refreshMcp(), get().refreshProjects()])
      const last = prefs.get("agent-ui-session")
      if (last && !get().sessionId && get().sessions.some((x) => x.sessionId === last)) await get().open(last)
    },

    refreshSessions: async () => {
      try {
        // a chat deleted in the list waits for its Undo time: it stays out of every list until then
        const hidden = get().hidden
        const sessions = (await sessionsApi.list()).filter((x) => !hidden[x.sessionId])
        // a chat that is not open began to wait for an answer: the shell may tell the user
        if (seenList) {
          const open = get().sessionId
          for (const row of sessions) {
            if (row.waiting && row.sessionId !== open && !get().sessions.find((x) => x.sessionId === row.sessionId)?.waiting) {
              announceNotice({ kind: "ask", chatId: row.sessionId, text: row.title?.trim() ?? "" })
            }
          }
        }
        seenList = true
        set({ sessions })
        // the open chat shows a run another page started: it is over when the engine says so
        const st = get()
        const row = st.sessions.find((x) => x.sessionId === st.sessionId)
        if (st.running && st.sessionId && !inflight.has(st.sessionId) && row && !row.running) runEnded(st.sessionId)
      } catch {
        // an unauthed or down engine keeps the list it had; the banner says why
      }
    },

    refreshProjects: async () => {
      try {
        set({ projects: await projectsApi.list() })
      } catch {
        // the sidebar keeps the list it had
      }
    },

    loadProject: async (id, force) => {
      const cached = get().projectDetails[id]
      if (cached && !force) return cached
      try {
        const d = await projectsApi.get(id)
        set((st) => ({ projectDetails: { ...st.projectDetails, [id]: d } }))
        return d
      } catch {
        return cached ?? null
      }
    },

    setProjectDetail: (d) => set((st) => ({ projectDetails: { ...st.projectDetails, [d.id]: d } })),

    openProject: (id) => set({ projectDialog: id, sidebarOpen: false }),
    showChat: () => set({ projectDialog: null }),

    refreshMcp: async () => {
      try {
        set({ mcp: await listMcp() })
      } catch {
        // MCP status is decoration; never block the chat on it
      }
    },

    markSeen: (id) => {
      const unseen = without(get().unseen, id)
      if (unseen === get().unseen) return
      saveUnseen(unseen)
      set({ unseen })
    },

    open: async (id) => {
      // the chat being left keeps working; its run is parked until it is opened again
      parkOpenRun()
      streamDeltaBatcher.reset()
      rememberSession(id)
      const unseen = without(get().unseen, id)
      if (unseen !== get().unseen) saveUnseen(unseen)
      const back = parked.get(id)
      if (back) {
        parked.delete(id)
        liveId = back.liveId
        set({
          sessionId: id,
          mode: modeOf(get().sessionModes, id),
          draftProject: null,
          projectDialog: null,
          msgs: back.msgs.slice(),
          running: true,
          liveSpend: null,
          steerPending: back.steerPending,
          corrections: back.corrections !== false,
          spend: back.spend as SessionSpend | null,
          usage: back.usage as EngineUsage | null,
          unseen,
          banner: null,
          ask: null,
          sidebarOpen: false,
        })
        void syncPendingAsk(true)
        return
      }
      set({ sessionId: id, mode: modeOf(get().sessionModes, id), draftProject: null, projectDialog: null, msgs: [], running: false, usage: null, unseen, banner: null, ask: null, steerPending: [], sidebarOpen: false })
      try {
        const [r] = await Promise.all([sessionsApi.get(id), get().refreshSessions()])
        if (get().sessionId === id) {
          // a run another page started goes on: show it as working, the engine says when it ends
          const going = get().sessions.find((x) => x.sessionId === id)?.running === true && !inflight.has(id)
          const done = msgsFromRuns(r.runs ?? [])
          // the run that is going has no record yet: its message and a bubble for the stream to fill,
          // shaped as a run of this page would be, so the thread does not read them as another branch
          if (going && r.inflight) {
            liveId = uid("live")
            done.push({ id: uid("m"), role: "user", parts: [{ kind: "text", text: r.inflight }] }, { id: liveId, role: "assistant", parts: [], streaming: true })
          }
          set({ msgs: done, spend: sessionSpend(r.runs ?? []), usage: lastUsage(r.runs ?? []), running: going, corrections: r.corrections !== false })
        }
        // a run of this chat may be waiting for an answer (a reloaded page does not know)
        void syncPendingAsk(true)
      } catch (e) {
        set({ banner: { kind: "error", text: e instanceof Error ? e.message : String(e) } })
      }
    },

    /** Refetch the open session so message ids match the engine's run records. */
    reloadCurrent: async () => {
      const sid = get().sessionId
      if (!sid) return
      try {
        const r = await sessionsApi.get(sid)
        // the person sent the next message before this answer came: that run's messages are not on disk
        // yet, and its own end reloads the chat
        if (get().sessionId === sid && !get().running) set({ msgs: keepShownIds(get().msgs, msgsFromRuns(r.runs ?? [])), spend: sessionSpend(r.runs ?? []), usage: lastUsage(r.runs ?? []) })
      } catch {
        // keep the local view; the stream already showed the run
      }
    },

    /** Edit/regenerate: drop the run at `at` and resend `text` as a new run. */
    editAt: async (at, text) => {
      const s = get()
      if (!s.sessionId || s.running || !text.trim()) return
      try {
        await sessionsApi.truncate(s.sessionId, at)
      } catch (e) {
        set({ banner: { kind: "error", text: e instanceof Error ? e.message : String(e) } })
        return
      }
      await get().reloadCurrent()
      await get().send(text)
    },

    restoreCheckpoint: async (app, id, markUndone, data) => {
      try {
        const r = await projectsApi.restoreCheckpoint(`app:${app}`, id, data)
        const files = r.changed.length === 1 ? "1 file" : `${r.changed.length} files`
        const deps = r.depsChanged ? nameIn(". Reinstall dependencies: ask Molfar to run app_deps") : ""
        const kept = r.keptData?.length ? `. Left as they are, edited since the run: ${r.keptData.slice(0, 3).map((p) => p.replace(/^apps\/[^/]+\/data\//, "")).join(", ")}${r.keptData.length > 3 ? ` and ${r.keptData.length - 3} more` : ""}` : ""
        set((st) => ({
          checkpointsRev: st.checkpointsRev + 1,
          undone: markUndone ? { ...st.undone, [markUndone]: true } : st.undone,
          banner: {
            kind: "info",
            text: `Restored ${files} of ${app} to "${r.checkpoint.label}"${deps}${kept}`,
            action: { label: "Undo", run: () => void get().restoreCheckpoint(app, r.before.id) },
          },
        }))
        return true
      } catch (e) {
        set({ banner: { kind: "error", text: e instanceof Error ? e.message : String(e) } })
        return false
      }
    },

    skillRequest: null,
    openSkill: (req) => set({ skillRequest: req }),

    newChatWith: (text) => {
      // the composer keeps unsent text under a per-thread key; "new" is the chat not created yet
      prefs.set("molfar.agent.draft.new", text)
      get().newChat()
      set((st) => ({ draftSeed: st.draftSeed + 1 }))
    },

    newChat: (project) => {
      parkOpenRun()
      streamDeltaBatcher.reset()
      rememberSession(null)
      // copies: a new chat in a project gets the "new" key set below
      const sessionModels = { ...without(get().sessionModels, NEW_KEY) }
      const sessionReasoning = { ...without(get().sessionReasoning, NEW_KEY) }
      const sessionModes = without(get().sessionModes, NEW_KEY)
      // a new chat in a project starts on the model and reasoning last picked there
      const lastModel = project ? sessionModels[lastPickKey(project)] : undefined
      const lastReasoning = project ? sessionReasoning[lastPickKey(project)] : undefined
      if (lastModel) sessionModels[NEW_KEY] = lastModel
      if (lastReasoning !== undefined) sessionReasoning[NEW_KEY] = lastReasoning
      writeMap("agent-ui-session-models", sessionModels)
      writeMap("agent-ui-session-reasoning", sessionReasoning)
      writeMap(MODES_KEY, sessionModes)
      set({
        sessionId: null,
        sessionModes,
        mode: storedMode(),
        draftProject: project ?? null,
        projectDialog: null,
        sessionModels,
        sessionReasoning,
        msgs: [],
        spend: null,
        usage: null,
        running: false,
        banner: null,
        ask: null, steerPending: [],
        sidebarOpen: false,
      })
    },

    send: async (text, images, urls, runModeOnce) => {
      const s = get()
      const runMode = runModeOnce ?? s.runMode
      if (s.running && s.sessionId) {
        const live = uid("live")
        const steerId = uid("m")
        streamDeltaBatcher.flush()
        const prev = liveId
        liveId = live
        set({
          // the bubble the correction interrupts stops streaming; the run goes on in a new one
          msgs: [...s.msgs.map((m) => (m.id === prev ? { ...m, streaming: false } : m)), { id: steerId, role: "user", parts: [{ kind: "text", text }] }, { id: live, role: "assistant", parts: [], streaming: true }],
          steerPending: [...s.steerPending, { id: steerId, text }],
          ...(images?.length ? { banner: { kind: "info", text: nameIn("Pictures can't be added while Molfar is working; only the text was sent.") } } : {}),
        })
        try {
          await steerAgent(s.sessionId, text)
        } catch (e) {
          // it did not reach the run: out of the thread and back into the box, so the words are not lost
          if (get().sessionId === s.sessionId) {
            if (liveId === live && prev) {
              liveId = prev
              set((st) => {
                const since = st.msgs.find((m) => m.id === live)?.parts ?? []
                return {
                  msgs: st.msgs.filter((m) => m.id !== live && m.id !== steerId).map((m) => (m.id === prev ? { ...m, parts: [...m.parts, ...since], streaming: true } : m)),
                  steerPending: st.steerPending.filter((p) => p.id !== steerId),
                }
              })
            }
            backToComposer(s.sessionId, text)
          }
          set({ banner: { kind: "error", text: e instanceof Error ? e.message : String(e) } })
        }
        return
      }
      streamDeltaBatcher.reset()
      // a new chat gets its id now, so the run can go on after the user leaves the chat
      const fresh = !s.sessionId
      const sid = s.sessionId ?? newSessionId()
      const project = fresh ? currentProjectId(s) : null
      // none picked: the model the header shows (the first shown), so what runs is what it says
      const model = effectiveModel(s) ?? firstShownRef(s.models) ?? undefined
      const reasoning = effectiveReasoning(s) || undefined
      const userMsg: Msg = {
        id: uid("m"),
        role: "user",
        parts: [{ kind: "text", text }],
        images: urls?.length ? urls : undefined,
      }
      const id = uid("live")
      liveId = id
      inflight.add(sid)
      settled.delete(sid)
      endedFirst.delete(sid)
      if (fresh) {
        rememberSession(sid)
        adoptSessionKey(sid)
      }
      set({
        sessionId: sid,
        msgs: [...s.msgs, userMsg, { id, role: "assistant", parts: [], streaming: true }],
        running: true,
        corrections: runMode === "agent",
        liveSpend: null,
        banner: null,
        usage: null,
      })
      try {
        const res: AgentResponse = await sendAgent({
          message: text,
          sessionId: sid,
          ...(project ? { project } : {}),
          model,
          reasoning,
          mode: s.mode,
          ...(runMode === "quick" ? { runMode, lang: pageLang() } : {}),
          ...(runMode === "assistant" ? { runMode, task: ASSISTANT_TASK, assistantCalls: s.assistantCalls } : {}),
          images: images?.length ? images : undefined,
        })
        settleRun(sid)
        if (get().sessionId === sid) {
          streamDeltaBatcher.reset()
          const finalParts = partsFromResponse(res)
          set((st) => ({
            msgs: st.msgs.map((m) => (m.id === id ? { ...m, parts: finalParts, streaming: false, ...(res.checkpoints?.length ? { checkpoints: res.checkpoints } : {}), ...runInfo(res) } : m)),
            running: false,
            steerPending: [],
            usage: res.usage ?? null,
            banner: res.error
              ? { kind: "error", text: res.error }
              : res.autoCompacted
                ? { kind: "info", text: "Context auto-compacted" }
                : isRetryNote(st.banner)
                  ? null
                  : st.banner,
          }))
          liveId = null
          void get().refreshSessions()
          void get()
            .reloadCurrent()
            .then(() => {
              // a quick answer that failed leaves no record: its question goes back into the box
              if (!res.error || get().sessionId !== sid || get().running) return
              const asked = [...get().msgs].reverse().find((m) => m.role === "user")?.parts[0]
              if (asked?.kind !== "text" || asked.text !== text) backToComposer(sid, text)
            })
        } else {
          // the user went to another chat: the run record on disk is the whole answer
          parked.delete(sid)
          runEnded(sid)
        }
      } catch (e) {
        settleRun(sid)
        const msg = e instanceof Error ? e.message : String(e)
        if (get().sessionId === sid) {
          streamDeltaBatcher.flush()
          set((st) => ({
            msgs: patchLive(st.msgs, id, () => {
              const partial = st.msgs.find((m) => m.id === id)?.parts ?? []
              return [...partial, { kind: "text", text: `\n\n**Failed:** ${msg}` } satisfies PartData]
            }),
            running: false,
            steerPending: [],
            banner: { kind: "error", text: msg },
          }))
          liveId = null
          void get().refreshSessions()
        } else {
          parked.delete(sid)
          runEnded(sid)
        }
      }
    },

    stop: async () => {
      const sid = get().sessionId
      if (!sid) return
      try {
        await stopAgent(sid)
      } catch {
        // the run POST resolves with stopped:true either way
      }
    },

    answer: async (text) => {
      const a = get().ask
      if (!a) return
      set({ ask: null })
      try {
        await answerAgent(a.sessionId, a.id, text)
      } catch (e) {
        // the question timed out or was closed while the card was still up: the words are
        // still meant for Molfar, so during a run they go as a correction (#73)
        if (/no pending question/i.test(e instanceof Error ? e.message : String(e)) && get().running) {
          await get().send(text)
          return
        }
        set({ banner: { kind: "error", text: e instanceof Error ? e.message : String(e) } })
      }
    },

    rename: async (id, title) => {
      try {
        await sessionsApi.rename(id, title)
        set({ sessions: get().sessions.map((x) => (x.sessionId === id ? { ...x, title } : x)) })
      } catch (e) {
        set({ banner: { kind: "error", text: e instanceof Error ? e.message : String(e) } })
      }
    },

    archive: async (id, archived) => {
      try {
        await sessionsApi.archive(id, archived)
        set({ sessions: get().sessions.map((x) => (x.sessionId === id ? { ...x, archived } : x)) })
      } catch (e) {
        set({ banner: { kind: "error", text: e instanceof Error ? e.message : String(e) } })
      }
    },

    move: async (id, project) => {
      try {
        await sessionsApi.move(id, project)
        // the list is the source of truth for a chat's project: the sidebar
        // grouping, the header chip and the model default all follow it
        await get().refreshSessions()
      } catch (e) {
        set({ banner: { kind: "error", text: e instanceof Error ? e.message : String(e) } })
      }
    },

    remove: async (id) => {
      try {
        await sessionsApi.remove(id)
        const rest = get().sessions.filter((x) => x.sessionId !== id)
        const sessionModels = without(get().sessionModels, id)
        const sessionReasoning = without(get().sessionReasoning, id)
        const sessionModes = without(get().sessionModes, id)
        writeMap("agent-ui-session-models", sessionModels)
        writeMap("agent-ui-session-reasoning", sessionReasoning)
        writeMap(MODES_KEY, sessionModes)
        parked.delete(id)
        const unseen = without(get().unseen, id)
        if (unseen !== get().unseen) saveUnseen(unseen)
        set({ sessions: rest, sessionModels, sessionReasoning, sessionModes, unseen })
        if (get().sessionId === id) {
          rememberSession(null)
          set({ sessionId: null, msgs: [], spend: null })
        }
      } catch (e) {
        set({ banner: { kind: "error", text: e instanceof Error ? e.message : String(e) } })
      }
    },

    hidden: {},

    askDelete: async (id) => {
      const s = get()
      const row = s.sessions.find((x) => x.sessionId === id)
      if (row?.running || (s.sessionId === id && s.running)) {
        set({ banner: { kind: "error", text: "This chat is still working. Press Stop first, then delete it." } })
        return
      }
      const title = row?.title?.trim() || "Untitled"
      const ok = await confirmAction({
        title: `Delete "${title}"?`,
        body: "The chat and all its messages are removed. You can undo it for 10 seconds.",
        confirm: "Delete chat",
        destructive: true,
      })
      if (!ok) return
      const wasOpen = get().sessionId === id
      set((st) => ({ hidden: { ...st.hidden, [id]: true }, sessions: st.sessions.filter((x) => x.sessionId !== id) }))
      if (wasOpen) get().newChat(row?.project ?? undefined)
      pendingDeletes.add(id)
      pushToast({
        kind: "info",
        text: `Deleted "${title}"`,
        ttl: DELETE_UNDO_MS,
        action: { label: "Undo", run: () => undefined },
        onEnd: (how) => {
          pendingDeletes.delete(id)
          const show = () => set((st) => ({ hidden: without(st.hidden, id) }))
          if (how === "action") {
            show()
            void get().refreshSessions()
            if (wasOpen && !get().sessionId) void get().open(id)
            return
          }
          // remove() takes the row out of the list; on failure the chat comes back with the error
          void get().remove(id).finally(show)
        },
      })
    },

    compact: async () => {
      const sid = get().sessionId
      if (!sid || get().running) return
      try {
        const r = await sessionsApi.compact(sid)
        if (r.sessionId !== sid) {
          // the folded chat carries on under a new id: keep this chat's picks
          const { sessionModels, sessionReasoning } = get()
          const m = sessionModels[sid]
          const re = sessionReasoning[sid]
          if (m) updateMaps({ sessionModels: { ...sessionModels, [r.sessionId]: m } })
          if (re) updateMaps({ sessionReasoning: { ...sessionReasoning, [r.sessionId]: re } })
          const mo = get().sessionModes[sid]
          if (mo) updateMaps({ sessionModes: { ...get().sessionModes, [r.sessionId]: mo } })
        }
        await get().refreshSessions()
        await get().open(r.sessionId)
        set({ banner: { kind: "info", text: `Compacted ${r.runsBefore} runs` } })
      } catch (e) {
        set({ banner: { kind: "error", text: e instanceof Error ? e.message : String(e) } })
      }
    },

    setModel: (m) => {
      const s = get()
      const mdl = s.models.find((x) => `${x.provider}/${x.modelId}` === m)
      const pid = currentProjectId(s)
      if (pid) {
        // inside a project the pick belongs to this chat; the project keeps its default, and the
        // next new chat of the project starts on this pick
        const key = s.sessionId ?? NEW_KEY
        updateMaps({ sessionModels: { ...s.sessionModels, [key]: m, [lastPickKey(pid)]: m } })
        const now = effectiveReasoning(get())
        if (mdl && !mdl.reasoningLevels.includes(now)) {
          const level = mdl.reasoningLevels[0] ?? ""
          updateMaps({ sessionReasoning: { ...get().sessionReasoning, [key]: level, [lastPickKey(pid)]: level } })
        }
        return
      }
      prefs.set("agent-ui-model", m)
      set({ model: m })
      if (mdl && !mdl.reasoningLevels.includes(get().reasoning)) {
        const def = mdl.reasoningLevels[0] ?? ""
        prefs.set("agent-ui-reasoning", def)
        set({ reasoning: def })
      }
    },

    setModelShown: async (ref, shown) => {
      try {
        await setModelsShown([ref], shown)
        const list = await listModels()
        set({ models: list.models, modelsFiltered: list.filtered, favorites: list.favorites })
      } catch (e) {
        set({ banner: { kind: "error", text: e instanceof Error ? e.message : String(e) } })
      }
    },

    setReasoning: (r) => {
      const s = get()
      const pid = currentProjectId(s)
      if (pid) {
        updateMaps({ sessionReasoning: { ...s.sessionReasoning, [s.sessionId ?? NEW_KEY]: r, [lastPickKey(pid)]: r } })
        return
      }
      prefs.set("agent-ui-reasoning", r)
      set({ reasoning: r })
    },

    setRunMode: (m) => {
      prefs.set(RUN_MODE_KEY, m)
      set({ runMode: m })
    },

    setAssistantCalls: (n) => {
      prefs.set(ASSISTANT_CALLS_KEY, String(n))
      set({ assistantCalls: n })
    },

    setLedgerView: (v) => {
      prefs.set(LEDGER_VIEW_KEY, v)
      set({ ledgerView: v })
    },

    setMode: (m) => {
      // this chat keeps the pick; the next new chat starts with it too
      prefs.set("agent-ui-mode", m)
      updateMaps({ sessionModes: { ...get().sessionModes, [get().sessionId ?? NEW_KEY]: m } })
      set({ mode: m })
    },

    setSidebar: (open) => set({ sidebarOpen: open }),
    setSidebarPinned: (pinned) => {
      prefs.set("agent-ui-sidebar", pinned ? "open" : "closed")
      set({ sidebarPinned: pinned })
    },
    openMemory: (req) => set({ memoryRequest: req }),
    setBanner: (b) => set({ banner: b }),
  }
})

/** Put words that did not get through back into a chat's message box, before anything typed since. */
function backToComposer(sessionId: string, text: string): void {
  const key = `molfar.agent.draft.${sessionId}`
  const typed = prefs.get(key)?.trim()
  prefs.set(key, typed && typed !== text.trim() ? `${text}\n${typed}` : text)
  useAgent.setState((st) => ({ draftSeed: st.draftSeed + 1 }))
}

function updateMaps(patch: Partial<Pick<AgentState, "sessionModels" | "sessionReasoning" | "sessionModes">>): void {
  if (patch.sessionModels) writeMap("agent-ui-session-models", patch.sessionModels)
  if (patch.sessionReasoning) writeMap("agent-ui-session-reasoning", patch.sessionReasoning)
  if (patch.sessionModes) writeMap(MODES_KEY, patch.sessionModes)
  useAgent.setState(patch)
}

/** The engine names a new chat only when it answers: the picks made before
 *  that move from the "new" key to the real id. */
function adoptSessionKey(id: string): void {
  const { sessionModels, sessionReasoning, sessionModes } = useAgent.getState()
  const patch: Partial<Pick<AgentState, "sessionModels" | "sessionReasoning" | "sessionModes">> = {}
  const mo = sessionModes[NEW_KEY]
  if (mo) patch.sessionModes = { ...without(sessionModes, NEW_KEY), [id]: sessionModes[id] ?? mo }
  const m = sessionModels[NEW_KEY]
  if (m) patch.sessionModels = { ...without(sessionModels, NEW_KEY), [id]: sessionModels[id] ?? m }
  const r = sessionReasoning[NEW_KEY]
  if (r !== undefined) patch.sessionReasoning = { ...without(sessionReasoning, NEW_KEY), [id]: sessionReasoning[id] ?? r }
  if (patch.sessionModels || patch.sessionReasoning || patch.sessionModes) updateMaps(patch)
}

// ---- WS feed: text deltas + lifecycle events for the live run ----

let retry = 0

let askPoll: number | undefined

export function connectWs(): void {
  if (askPoll === undefined) {
    // cheap while nothing runs (syncPendingAsk returns before any request)
    askPoll = window.setInterval(() => {
      void syncPendingAsk()
      // a socket that dropped a run's last event must not leave a chat "working" for good
      if (useAgent.getState().sessions.some((x) => x.running)) void useAgent.getState().refreshSessions()
    }, 5000)
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") void syncPendingAsk(true)
    })
  }
  const proto = location.protocol === "https:" ? "wss:" : "ws:"
  let seenBuild: number | null = null
  let reloadPending = false
  const ws = new WebSocket(`${proto}//${location.host}/v1/ws`)
  ws.onopen = () => {
    retry = 0
    useAgent.setState({ wsDown: false })
    // the old socket's last words are not coming any more
    settled.clear()
    void syncPendingAsk(true)
  }
  ws.onclose = () => {
    useAgent.setState({ wsDown: true })
    const wait = Math.min(15000, 1000 * 2 ** retry++)
    setTimeout(connectWs, wait)
  }
  ws.onmessage = (ev) => {
    let msg: { type?: string; build?: number; payload?: { sessionId?: string; delta?: string; ev?: StreamEvent; state?: string; failed?: boolean } }
    try {
      msg = JSON.parse(ev.data as string)
    } catch {
      return
    }
    if (msg.type === "hello") {
      if (typeof msg.build === "number") {
        if (seenBuild === null) seenBuild = msg.build
        else if (msg.build !== seenBuild) {
          reloadPending = true
          if (document.visibilityState === "visible") location.reload()
          else
            document.addEventListener(
              "visibilitychange",
              () => {
                if (document.visibilityState === "visible" && reloadPending) location.reload()
              },
              { once: true },
            )
        }
      }
      return
    }
    if (msg.type === "agent_identity_changed") {
      // the name or portrait changed (this device or another): the page follows
      void refreshAgentIdentity()
      return
    }
    if (msg.type === "connections_changed") {
      // engine-side connection change (added key, new endpoint): the model
      // catalog is stale. The engine emits after discovery finished, so the
      // re-pull lands the fresh list immediately.
      refreshLocalTasks()
      listModels()
        .then((list) => useAgent.setState({ models: list.models, modelsFiltered: list.filtered, favorites: list.favorites }))
        .catch(() => undefined)
      return
    }
    const st = useAgent.getState()
    // the chats tool archived, renamed, moved or deleted chats: the list follows
    if (msg.type === "agent_sessions") {
      void st.refreshSessions()
      return
    }
    const payload = msg.payload
    if (!payload) return
    if (msg.type === "agent_run") {
      // a run of any chat began or ended: the chat list's marks come from the engine
      if (payload.sessionId && payload.state === "end") {
        announceRunEnded()
        const sid = payload.sessionId
        if (!settled.delete(sid) && inflight.has(sid)) endedFirst.add(sid)
        const kind = payload.failed ? "error" : "done"
        runEnded(sid)
        // the shell tells the user when they are not looking; a new chat has no title in the list until it is read again
        void useAgent.getState().refreshSessions().then(() => {
          announceNotice({ kind, chatId: sid, text: useAgent.getState().sessions.find((x) => x.sessionId === sid)?.title?.trim() ?? "" })
        })
      } else void st.refreshSessions()
      return
    }
    if (payload.sessionId && settled.has(payload.sessionId)) return
    if (payload.sessionId !== st.sessionId) {
      // a chat the user left keeps its run: the stream goes on filling the parked copy
      const left = payload.sessionId ? parked.get(payload.sessionId) : undefined
      if (left) {
        if (msg.type === "agent_delta" && payload.delta) foldParked(left, { type: "text", delta: payload.delta })
        else if (msg.type === "agent_event" && payload.ev) foldParked(left, payload.ev)
      }
      // a question appeared or was answered there: the list's "needs you" mark follows
      if (msg.type === "agent_event" && (payload.ev?.type === "ask_user" || payload.ev?.type === "ask_user_done")) void st.refreshSessions()
      return
    }
    if (msg.type === "agent_delta" && payload.delta) {
      streamDeltaBatcher.enqueue({ type: "text", delta: payload.delta })
    } else if (msg.type === "agent_event" && payload.ev) {
      const e = payload.ev
      if (e.type === "spend") {
        useAgent.setState({ liveSpend: { cost: e.cost ?? null, tokens: e.tokens ?? 0, calls: e.calls ?? 0, estimate: e.estimate ?? null } })
        return
      }
      if (e.type === "thinking") {
        streamDeltaBatcher.enqueue({ type: "thinking", delta: e.delta })
      } else {
        streamDeltaBatcher.flush()
      }
      if (e.type === "thinking_end" || e.type === "tool_start" || e.type === "tool_end" || e.type === "ask_user" || e.type === "ask_user_done" || e.type === "steer_landed" || e.type === "retry") {
        foldStream(e)
      }
    }
  }
}

const streamDeltaBatcher = createStreamDeltaBatcher(
  (events) => foldStreamBatch(events),
  {
    schedule: (callback) => window.setTimeout(callback, 40),
    cancel: (handle) => window.clearTimeout(handle),
  },
)

function foldStreamBatch(events: StreamEvent[]): void {
  if (!events.length) return
  if (!liveId) liveId = uid("live")
  const target = liveId
  useAgent.setState((st) => {
    const exists = st.msgs.some((m) => m.id === target)
    const msgs = exists ? st.msgs : [...st.msgs, { id: target, role: "assistant" as const, parts: [], streaming: true }]
    // words or a tool after a retry note: the model answers again, so the note is done
    const answering = events.some((e) => e.type === "text" || e.type === "tool_start")
    return {
      msgs: events.reduce((all, event) => patchLive(all, eventTarget(all, target, event), (parts) => applyStreamEvent(parts, event)), msgs),
      ...(answering && isRetryNote(st.banner) ? { banner: null } : {}),
    }
  })
}

function showAsk(ev: StreamEvent): void {
  const sessionId = useAgent.getState().sessionId
  if (!sessionId) return
  useAgent.setState({
    ask: {
      sessionId,
      id: ev.id ?? uid("ask"),
      question: ev.question ?? "",
      options: ev.options,
      multiSelect: ev.multiSelect,
      questions: ev.questions,
      detail: ev.detail,
      detailKind: ev.detailKind,
      kind: ev.kind,
      toolCallId: ev.toolCallId,
    },
  })
}

/** Ask the engine whether this chat's run waits for an answer and show the card if the page
 *  does not have it: the card event can be lost (a dropped socket, a hidden tab), and the run
 *  would then sit blocked until the engine's 10 minute timeout (#76). */
export async function syncPendingAsk(anyTime = false): Promise<void> {
  const st = useAgent.getState()
  // on a timer only while this page believes a run is going; on a reconnect or a return to
  // the tab always (a reloaded page does not know the engine's run is still waiting)
  if (!st.sessionId || st.ask || (!anyTime && !st.running)) return
  try {
    const { ev } = await pendingAsk(st.sessionId)
    const now = useAgent.getState()
    if (ev?.id && !now.ask && now.sessionId === st.sessionId) showAsk(ev)
  } catch {
    // the next tick tries again
  }
}

function foldStream(ev: StreamEvent): void {
  const store = useAgent.getState()
  if (ev.type === "retry") {
    // the words of the broken call go; a note says why the page waits
    foldStreamBatch([ev])
    useAgent.setState({ banner: { kind: "info", text: `${RETRY_NOTE} (${ev.attempt ?? 1} of ${ev.of ?? 1}): ${ev.error ?? ""}`.trim() } })
    return
  }
  if (ev.type === "steer_landed") {
    const at = store.steerPending.findIndex((p) => p.text === ev.text)
    if (at >= 0) useAgent.setState({ steerPending: store.steerPending.filter((_, i) => i !== at) })
    return
  }
  if (ev.type === "ask_user") {
    showAsk(ev)
    return
  }
  if (ev.type === "ask_user_done") {
    // a late "done" for an earlier card must not close the one on screen
    if (!ev.id || !store.ask || store.ask.id === ev.id) useAgent.setState({ ask: null })
    return
  }
  foldStreamBatch([ev])
}

// the shell shows a popup for a waiting question while this page is hidden behind another tab
let announcedAsk: string | null = null
useAgent.subscribe((st) => {
  const id = st.ask?.id ?? null
  if (id === announcedAsk) return
  announcedAsk = id
  announceAsk(st.ask ? { id: st.ask.id, question: st.ask.question, chatId: st.ask.sessionId } : null)
})

// Many places set the one `banner`; each message becomes its own toast, so a second one no longer
// hides the first. A note cleared by the code (the retry note once the model answers) leaves with
// it; an error stays until the person closes it.
const bannerToast = new WeakMap<Banner, string>()
useAgent.subscribe((st, prev) => {
  if (st.banner === prev.banner) return
  const old = prev.banner
  const oldId = old ? bannerToast.get(old) : undefined
  const b = st.banner
  if (!b) {
    if (old && oldId && old.kind === "info") dismissToast(oldId, "expired")
    return
  }
  // a retry note counting up is the same toast
  if (old && oldId && isRetryNote(old) && isRetryNote(b) && updateToast(oldId, { text: b.text })) {
    bannerToast.set(b, oldId)
    return
  }
  const id = pushToast({
    kind: b.kind,
    text: b.text,
    ttl: b.kind === "error" || isRetryNote(b) ? null : b.action ? ACTION_MS : NOTE_MS,
    ...(b.action ? { action: b.action } : {}),
    onEnd: () => {
      if (useAgent.getState().banner === b) useAgent.setState({ banner: null })
    },
  })
  bannerToast.set(b, id)
})
