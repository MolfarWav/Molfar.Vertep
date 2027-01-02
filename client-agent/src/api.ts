import type { Mentionable } from "./file-mentions.js"
import type { StreamEvent } from "./streaming.js"
import { nameIn } from "./agent-identity.js"

// Engine HTTP client. Cookie-authenticated (same-origin); errors surface as
// readable messages, never "[object Object]".

export interface EngineSession {
  sessionId: string
  runs: number
  lastAt: number | null
  title?: string | null
  archived?: boolean
  /** project id ("app:<id>" | "project:<name>") the chat belongs to (where it
   *  started, or where it was last moved) */
  project?: string | null
  /** a run holds the chat right now (the engine knows, so a reloaded page or another tab sees it too) */
  running?: boolean
  /** the run waits for the user's answer to a question card */
  waiting?: boolean
}

export interface EngineTool {
  name: string
  ok: boolean
  summary?: string
  /** the result beyond the summary, when there is more of it */
  output?: string
  diff?: string
  args?: Record<string, unknown>
}

export interface EngineTurn {
  thinking?: string
  thinkingMs?: number
  text?: string
  tools: EngineTool[]
}

export interface EngineUsage {
  input: number
  output: number
  cacheRead: number
}

export interface EngineRun {
  type: "run" | "compact" | "rename"
  at: number
  user?: string
  assistant?: string
  /** Attached images as asset URLs (kept on the run so history shows them). */
  images?: string[]
  tools?: EngineTool[]
  turns?: EngineTurn[]
  thinking?: string
  thinkingMs?: number
  usage?: EngineUsage
  /** every model call of the run, summed; older runs do not carry it */
  spend?: RunSpend
  /** skills the agent loaded in this run, with the estimated token cost of each */
  skills?: RunSkill[]
  /** memory entries the run looked up (memory_search hits), for the "from memory" marks */
  memory?: RunMemory[]
  /** messages the user sent while the run worked, each after `turn` turns */
  steers?: { text: string; turn: number }[]
  title?: string
  summary?: string
  checkpoints?: RunCheckpoint[]
  /** the person pressed Stop during this run */
  stopped?: boolean
  /** the model call failed: what the chat showed (#627) */
  error?: string
  /** "quick": a quick answer with no tools; "assistant": one scoped task (#621) */
  runMode?: "quick" | "assistant"
  /** an Assistant run: the task and how it ended */
  task?: string
  outcome?: AssistantOutcome
  /** a quick answer or a task that said the request needs Agent mode */
  needsAgent?: boolean
}

/** How an Assistant task ended (#621): written after the person's yes, turned down, shown only
 *  (the chat only plans), handed to Agent, or failed before a change was ready. */
export type AssistantOutcome = "applied" | "rejected" | "previewed" | "needsAgent" | "answered" | "failed"

/** What one run used across its model calls; cost in USD, null when the
 *  model has no known price. */
export interface RunSpend {
  input: number
  output: number
  cacheRead: number
  cacheWrite: number
  cost: number | null
  /** model calls (steps) the run made; older runs do not carry it */
  calls?: number
  /** tool calls the run made (#627); older runs do not carry it */
  toolCalls?: number
  /** estimated shares of the input over all calls (issue #101); older runs do not carry it */
  split?: { prompt: number; tools: number; earlier: number; steps: number; results: number; sent: number }
}

/** A skill loaded with skill_load during a run; `file` is set when one extra
 *  file of the skill was read instead of its SKILL.md. */
export interface RunSkill {
  name: string
  scope?: string
  file?: string
  tokens: number
}

/** A memory entry a run found with memory_search: its file (workspace-relative,
 *  e.g. `.memory/MEMORY.md`), the entry text, and its date when it has one. */
export interface RunMemory {
  /** "global", "app:<id>" or "project:<name>" */
  scope?: string
  file: string
  text: string
  date?: string
}

export interface AgentResponse {
  sessionId: string
  finalText: string
  turns: EngineTurn[]
  toolTrace: EngineTool[]
  thinking?: string
  thinkingMs?: number
  usage?: EngineUsage
  autoCompacted?: boolean
  spend?: RunSpend
  skills?: RunSkill[]
  memory?: RunMemory[]
  stopped?: boolean
  error?: string
  checkpoints?: RunCheckpoint[]
  /** "quick": one answer with no tools; "assistant": one scoped task (#621); left out for an Agent run */
  runMode?: "quick" | "assistant"
  task?: string
  outcome?: AssistantOutcome
  /** a quick answer or a task that says the request needs Agent mode; finalText says why */
  needsAgent?: boolean
}

/** An app a run changed, with the automatic checkpoint taken before the change. */
export interface RunCheckpoint {
  id: string
  app: string
  label: string
  /** code files changed in the app by the run */
  changed: number
  /** data files the run changed (git paths under apps/<id>/data/, a few of them); Undo puts them back too */
  data?: string[]
  /** how many data files changed in all */
  dataCount?: number
  /** each listed file's content hash as the run left it: Undo keeps a file edited since */
  dataHash?: Record<string, string>
}

export interface EngineModel {
  provider: string
  modelId: string
  label: string
  connectionName: string | null
  reasoning: boolean
  reasoningLevels: string[]
  contextWindow: number | null
  /** The pickers offer it (Settings > Models); every model is shown while
   *  nothing is chosen. */
  shown: boolean
  /** the model accepts image input */
  images: boolean
  /** the cost checks apply to it (off: the page shows no prices for its runs) */
  costChecks?: boolean
  /** where it runs, from its endpoint (#627); null or missing: not known */
  location?: "local" | "remote" | null
}

export interface McpServer {
  id: string
  type: string
  connected: boolean
  enabled: boolean
  tools?: number
  error?: string
}

export async function api<T>(method: string, p: string, body?: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(p, {
      method,
      headers: body !== undefined ? { "content-type": "application/json" } : undefined,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new Error("Connection lost. Is the engine running?")
  }
  const text = await res.text()
  let json: unknown = null
  try {
    json = text ? JSON.parse(text) : null
  } catch {
    json = null
  }
  if (!res.ok) {
    const errBody = (json as { error?: unknown } | null)?.error
    // an error carrying no message must still say something: an empty string
    // reaches the UI as a banner with nothing in it
    const msg =
      (typeof errBody === "string" ? errBody : (errBody as { message?: string } | undefined)?.message) ||
      `HTTP ${res.status}`
    throw new Error(msg)
  }
  return json as T
}

export const sessionsApi = {
  list: () => api<{ sessions: EngineSession[] }>("GET", "/v1/agent/sessions").then((r) => r.sessions ?? []),
  get: (id: string) => api<{ runs: EngineRun[]; inflight?: string; corrections?: boolean }>("GET", `/v1/agent/sessions/${encodeURIComponent(id)}`),
  remove: (id: string) => api("DELETE", `/v1/agent/sessions/${encodeURIComponent(id)}`),
  /** the page is closing: a delete that outlives it (keepalive), nothing to wait for */
  removeOnLeave: (id: string): void => {
    void fetch(`/v1/agent/sessions/${encodeURIComponent(id)}`, { method: "DELETE", keepalive: true }).catch(() => undefined)
  },
  rename: (id: string, title: string) =>
    api<{ ok: boolean }>("POST", `/v1/agent/sessions/${encodeURIComponent(id)}/rename`, { title }),
  archive: (id: string, archived: boolean) =>
    api<{ ok: boolean }>("POST", `/v1/agent/sessions/${encodeURIComponent(id)}/archive`, { archived }),
  move: (id: string, project: string | null) =>
    api<{ ok: boolean; project: string | null }>("POST", `/v1/agent/sessions/${encodeURIComponent(id)}/project`, { project }),
  truncate: (id: string, at: number) =>
    api<{ runs: number }>("POST", `/v1/agent/sessions/${encodeURIComponent(id)}/truncate`, { at }),
  compact: (id: string) =>
    api<{ sessionId: string; summary: string; runsBefore: number }>(
      "POST",
      `/v1/agent/sessions/${encodeURIComponent(id)}/compact`,
    ),
}

export interface SendInput {
  message: string
  sessionId?: string
  mode?: "normal" | "plan" | "accept"
  /** quick: one answer from the guide with no tools; assistant: one task from the engine's
   *  registry (`task`); left out: an Agent run */
  runMode?: "quick" | "assistant" | "agent"
  /** the Assistant task id, e.g. "file.edit@1" */
  task?: string
  /** Assistant's call budget (2, 3, 5 or 7); the engine checks it against the task. */
  assistantCalls?: number
  /** the page's language, for the guide sections of a quick answer */
  lang?: string
  model?: string
  reasoning?: string
  images?: Array<{ data: string; mimeType: string }>
  /** only honored for a new session (no sessionId) */
  project?: string
}

export function sendAgent(input: SendInput): Promise<AgentResponse> {
  return api("POST", "/v1/agent", input)
}

export function steerAgent(sessionId: string, message: string): Promise<void> {
  return api("POST", "/v1/agent/steer", { sessionId, message })
}

export function stopAgent(sessionId: string): Promise<{ ok: boolean }> {
  return api("POST", "/v1/agent/stop", { sessionId })
}

/** The question this chat's run is waiting on, if any (a card event can be lost on the way). */
export function pendingAsk(sessionId: string): Promise<{ ev: StreamEvent | null }> {
  return api("GET", `/v1/agent/pending?sessionId=${encodeURIComponent(sessionId)}`)
}

export function answerAgent(sessionId: string, id: string, answer: string): Promise<{ ok: boolean }> {
  return api("POST", "/v1/agent/answer", { sessionId, id, answer })
}

/** Every model, each marked shown or not, so the picker can offer the hidden
 *  ones on a search. filtered: false while nothing is chosen. */
export function listModels(): Promise<{ models: EngineModel[]; filtered: boolean; favorites: ModelFavorite[] }> {
  return api<{ models?: EngineModel[]; filtered?: boolean; favorites?: ModelFavorite[] }>("GET", "/v1/models?all=1").then((r) => ({
    models: r.models ?? [],
    filtered: r.filtered === true,
    favorites: Array.isArray(r.favorites) ? r.favorites : [],
  }))
}

/** The models on this computer that this device gives Quick answer and Assistant to (#625), by model id; null = none. */
export interface LocalTasks { quick: string | null; assistant: string | null }
export function getLocalTasks(): Promise<LocalTasks> {
  return api<{ roles: LocalTasks }>("GET", "/v1/generation/local/roles").then((r) => r.roles)
}

/** A starred model of the quick switch (set in the shell's Settings), with an optional name of its own. */
export interface ModelFavorite {
  ref: string
  name?: string
}

export function setModelsShown(refs: string[], shown: boolean): Promise<{ ok: boolean }> {
  return api("PUT", "/v1/models/shown", { refs, shown })
}

export function getSettings(): Promise<{ model: string | null; reasoning: string | null; memorySuggest?: boolean }> {
  return api("GET", "/v1/settings")
}

/** The switch for memory suggestions after a long task (on unless the user turned it off). */
export function setMemorySuggest(on: boolean): Promise<{ ok: boolean }> {
  return api("PUT", "/v1/settings", { memorySuggest: on })
}

export function listMcp(): Promise<McpServer[]> {
  return api<{ servers: McpServer[] }>("GET", "/v1/mcp").then((r) => r.servers ?? [])
}

/** Workspace files for the composer's "@" picker. The engine does the walking
 *  and the matching; `q` is a plain substring over the relative path. */
export async function agentFiles(q: string): Promise<string[]> {
  const r = await api<{ files?: string[] }>("GET", `/v1/agent/files?q=${encodeURIComponent(q)}`)
  return r.files ?? []
}

/** Characters, lorebooks and presets whose display name or id contains `q`. */
export async function agentMentionables(q: string, kind?: string): Promise<Mentionable[]> {
  const r = await api<{ items?: Mentionable[] }>("GET", `/v1/agent/mentions?q=${encodeURIComponent(q)}${kind ? `&kind=${encodeURIComponent(kind)}` : ""}`)
  return r.items ?? []
}

export interface UserCommand {
  name: string
  description: string
  body: string
}

/** The user's own prompts from commands/, shown in the composer as /<name>. */
export async function agentCommands(): Promise<UserCommand[]> {
  const r = await api<{ commands?: UserCommand[] }>("GET", "/v1/agent/commands")
  return r.commands ?? []
}

export interface AgentSkill {
  name: string
  description: string
  /** "global", "app:<id>" or "project:<name>" */
  scope: string
  file: string
  /** shipped with the engine, no workspace copy */
  builtin?: boolean
  /** a workspace copy replacing a built-in skill ("customized") */
  overrides?: boolean
}

/** One skill in full: the SKILL.md text and the extra files beside it. */
export interface AgentSkillDetail {
  file: string
  text: string
  builtin: boolean
  overrides: boolean
  files: string[]
}

/** One topic file beside a scope's core MEMORY.md. */
export interface MemoryTopic {
  topic: string
  file: string
  title?: string
  text: string
}

export interface ScopeMemory {
  file: string
  text: string
  topics: MemoryTopic[]
}

export interface MemoryHit {
  scope: string
  file: string
  date?: string
  text: string
  score: number
}

export interface AgentMemory {
  global: ScopeMemory
  apps: Array<{ id: string; scope?: string } & ScopeMemory>
  skills: AgentSkill[]
}

/** One proposal Molfar left in the mailbox (#175). */
export interface MailItem {
  id: string
  kind: "add" | "replace" | "retire" | "skill"
  scope: string
  scopeLabel: string
  entry?: string
  /** a skill item: what it is called, its one-line description, and the card text (the whole skill, or a diff when `diff`) */
  name?: string
  description?: string
  /** "Save" (new), "Update", or "Customize the built-in" */
  what?: string
  detail?: string
  diff?: boolean
  /** the app or project it was for is gone: it can only be skipped */
  gone?: boolean
  match?: string
  topic?: string
  /** the memory line a replace or retire touches; absent when it is not in memory any more */
  target?: string
  from: "after-run" | "later" | "unanswered"
  at: number
}

export const mailboxApi = {
  list: () => api<{ items: MailItem[] }>("GET", "/v1/agent/mailbox"),
  /** entry = the user's own wording of an add or replace */
  accept: (id: string, entry?: string) => api<{ ok: boolean; saved: boolean; text: string }>("POST", "/v1/agent/mailbox/accept", { id, ...(entry !== undefined ? { entry } : {}) }),
  skip: (id: string) => api<{ ok: boolean }>("POST", "/v1/agent/mailbox/skip", { id }),
  skipAll: () => api<{ ok: boolean }>("POST", "/v1/agent/mailbox/skip", { all: true }),
}

/** topic null / omitted = the core file */
export const memoryApi = {
  get: () => api<AgentMemory>("GET", "/v1/agent/memory"),
  add: (scope: string, entry: string, topic?: string | null) =>
    api<{ ok: boolean; line: string; file: string }>("POST", "/v1/agent/memory", { scope, entry, topic: topic ?? null }),
  forget: (scope: string, line: string, topic?: string | null) =>
    api<{ ok: boolean }>("POST", "/v1/agent/memory/forget", { scope, line, topic: topic ?? null }),
  move: (scope: string, line: string, from: string | null, to: string | null) =>
    api<{ ok: boolean; file: string }>("POST", "/v1/agent/memory/move", { scope, line, from, to }),
  search: (q: string) => api<{ hits: MemoryHit[] }>("GET", `/v1/agent/memory/search?q=${encodeURIComponent(q)}`),
  skill: (scope: string, name: string) =>
    api<AgentSkillDetail>("GET", `/v1/agent/skills/${encodeURIComponent(scope)}/${encodeURIComponent(name)}`),
  /** an extra file of a skill, e.g. references/table.md */
  skillFile: (scope: string, name: string, file: string) =>
    api<{ file: string; text: string }>("GET", `/v1/agent/skills/${encodeURIComponent(scope)}/${encodeURIComponent(name)}?file=${encodeURIComponent(file)}`),
  /** create or overwrite the workspace SKILL.md; for a built-in skill this makes the customized copy */
  saveSkill: (scope: string, name: string, description: string, body: string) =>
    api<{ ok: boolean; file: string }>("PUT", `/v1/agent/skills/${encodeURIComponent(scope)}/${encodeURIComponent(name)}`, { description, body }),
  deleteSkill: (scope: string, name: string) =>
    api<{ ok: boolean }>("DELETE", `/v1/agent/skills/${encodeURIComponent(scope)}/${encodeURIComponent(name)}`),
}

/** One request a model received, as the engine's prompt inspector keeps it
 *  (in engine memory only; a restart clears the list). */
export interface InspectorMessage {
  /** "user" | "assistant" | "toolResult" | "prompt" */
  role: string
  text: string
  tokens: number
  /** tool calls an assistant message made */
  toolCalls?: string[]
  /** the tool a result answers */
  toolName?: string
  truncated?: boolean
}

export interface InspectorUsage {
  input?: number
  output?: number
  cacheRead?: number
  cacheWrite?: number
  cost?: number
}

export interface InspectorSummary {
  /** the agent run mode that sent it (#621); absent for apps and helper calls */
  runMode?: "agent" | "quick" | "assistant"
  /** the agent chat it belongs to, for every run mode */
  chatId?: string
  id: string
  at: number
  /** "agent", "app:roleplay/engine", … */
  source: string
  sessionId?: string
  /** "provider/id" */
  model: string
  contextWindow?: number
  tools: { names: string[]; tokens: number; sizes?: number[] }
  /** estimated input tokens: system + messages + tool definitions */
  estimate: number
  ms?: number
  usage?: InspectorUsage
  stopReason?: string
  error?: string
  pending?: boolean
  messageCount: number
  preview: string
}

export interface InspectorEntry extends Omit<InspectorSummary, "messageCount" | "preview"> {
  params: Record<string, unknown>
  system: { text: string; tokens: number; truncated?: boolean }
  messages: InspectorMessage[]
  output?: { text: string; reasoning?: string; toolCalls?: string[] }
  sources?: {
    parts: { kind: string; label: string; detail?: string; tokens: number; located: boolean }[]
    spans: { msg: number; start: number; end: number; part: number }[]
    omitted: { kind: string; label: string; detail?: string; reason: string; tokens?: number }[]
    vars: { name: string; value: string; label?: string }[]
    unlabeled: number
  }
}

export const inspectorApi = {
  list: () => api<{ entries: InspectorSummary[] }>("GET", "/v1/inspector").then((r) => r.entries ?? []),
  get: (id: string) => api<InspectorEntry>("GET", `/v1/inspector/${encodeURIComponent(id)}`),
  clear: () => api<{ ok: boolean }>("DELETE", "/v1/inspector"),
}

export interface ProjectSummary {
  /** "app:<id>" | "project:<name>" */
  id: string
  kind: "app" | "free"
  name: string
  title: string
  /** emoji */
  icon: string | null
  /** "app" for apps, else e.g. "free" or "plugin" */
  tag: string
  /** "provider/id" */
  model: string | null
  reasoning: string | null
  files: number
  bytes: number
}

export interface ProjectFile {
  name: string
  type: "image" | "text"
  mime: string
  size: number
  modified: number
}

export interface ProjectDetail extends ProjectSummary {
  /** workspace-relative */
  paths: { instructions: string; files: string; memory: string }
  instructions: string
  /** markdown; entries are lines starting "- " */
  memory: string
  skills: AgentSkill[]
  fileList: ProjectFile[]
}

/** A named point an app's code can go back to (apps only). */
export interface Checkpoint {
  id: string
  app: string
  label: string
  oid: string
  at: number
  /** taken by the engine before a run's first change, not asked for */
  auto: boolean
}

export interface RestoreResult {
  checkpoint: Checkpoint
  /** the state just before the restore: restoring it undoes the restore */
  before: Checkpoint
  changed: string[]
  /** package.json differs: the app's dependencies need reinstalling */
  depsChanged: boolean
  /** data files left as they are because they changed after the run */
  keptData?: string[]
}

export interface ProjectUpdate {
  instructions?: string
  title?: string
  model?: string | null
  reasoning?: string | null
  icon?: string
  tag?: string
}

/** Raw-body requests (file upload, zip import): same error reading as api(). */
async function apiRaw<T>(method: string, p: string, body: Blob): Promise<T> {
  let res: Response
  try {
    res = await fetch(p, { method, body })
  } catch {
    throw new Error("Connection lost. Is the engine running?")
  }
  const text = await res.text()
  let json: unknown = null
  try {
    json = text ? JSON.parse(text) : null
  } catch {
    json = null
  }
  if (!res.ok) {
    const errBody = (json as { error?: unknown } | null)?.error
    const msg =
      (typeof errBody === "string" ? errBody : (errBody as { message?: string } | undefined)?.message) ||
      `HTTP ${res.status}`
    throw new Error(msg)
  }
  return json as T
}

const pidPath = (pid: string) => `/v1/projects/${encodeURIComponent(pid)}`

export const projectsApi = {
  list: () => api<{ projects: ProjectSummary[] }>("GET", "/v1/projects").then((r) => r.projects ?? []),
  get: (pid: string) => api<ProjectDetail>("GET", pidPath(pid)),
  create: (input: { title: string; icon?: string; tag?: string }) =>
    api<{ ok: boolean; id: string }>("POST", "/v1/projects", input),
  update: (pid: string, patch: ProjectUpdate) => api<ProjectDetail>("PUT", pidPath(pid), patch),
  remove: (pid: string) => api<{ ok: boolean }>("DELETE", pidPath(pid)),
  importZip: (zip: Blob, name?: string) =>
    apiRaw<{ ok: boolean; id: string }>("POST", `/v1/projects/import${name ? `?name=${encodeURIComponent(name)}` : ""}`, zip),
  putFile: (pid: string, file: File) =>
    apiRaw<{ ok: boolean; file: ProjectFile }>("PUT", `${pidPath(pid)}/files/${encodeURIComponent(file.name)}`, file),
  deleteFile: (pid: string, name: string) => api<{ ok: boolean }>("DELETE", `${pidPath(pid)}/files/${encodeURIComponent(name)}`),
  fileUrl: (pid: string, name: string) => `${pidPath(pid)}/files/${encodeURIComponent(name)}`,
  exportUrl: (pid: string) => `${pidPath(pid)}/export`,
  checkpoints: (pid: string) => api<{ checkpoints: Checkpoint[] }>("GET", `${pidPath(pid)}/checkpoints`).then((r) => r.checkpoints ?? []),
  createCheckpoint: (pid: string, label: string) => api<{ checkpoint: Checkpoint }>("POST", `${pidPath(pid)}/checkpoints`, { label }).then((r) => r.checkpoint),
  restoreCheckpoint: (pid: string, id: string, data?: { files: string[]; hashes?: Record<string, string> }) =>
    api<RestoreResult>("POST", `${pidPath(pid)}/checkpoints/${encodeURIComponent(id)}/restore`, data?.files.length ? { data: data.files, expect: data.hashes } : undefined),
}

/** Files the chat composer takes besides pictures: text the agent reads, and
 *  Word documents the engine turns into text. Kept in step with TEXT_EXT and
 *  DOC_EXT in src/agent/uploads.ts. */
const CHAT_FILE_EXT = [
  "md", "markdown", "txt", "text", "log", "json", "jsonl", "json5", "csv", "tsv", "yaml", "yml", "toml", "xml", "ini", "cfg", "conf", "env",
  "html", "htm", "css", "scss", "js", "mjs", "cjs", "ts", "tsx", "jsx", "vue", "svelte", "py", "rb", "go", "rs", "java", "kt", "c", "h", "cpp", "hpp", "cs",
  "php", "lua", "sh", "bash", "ps1", "bat", "cmd", "sql", "srt", "vtt", "ass", "rtf", "tex", "diff", "patch", "gm", "docx", "odt",
]
export const CHAT_FILE_ACCEPT = CHAT_FILE_EXT.map((e) => `.${e}`).join(",")
export const CHAT_FILE_MAX = 10 * 1024 * 1024

/** Why a file cannot be attached in the chat, or null when it can. */
export function chatFileProblem(file: File): string | null {
  const ext = file.name.includes(".") ? (file.name.split(".").pop() ?? "").toLowerCase() : ""
  if (!CHAT_FILE_EXT.includes(ext))
    return ext === "pdf"
      ? nameIn("Molfar cannot read a PDF yet: copy its text into the message")
      : nameIn("Molfar reads pictures, text files (txt, md, json, csv, yaml, code) and Word documents (docx, odt)")
  if (file.size > CHAT_FILE_MAX) return "over the 10 MB limit"
  return null
}

/** Save a file attached in the chat; the message then names it by its path. */
export const uploadChatFile = (file: File) =>
  apiRaw<{ ok: boolean; path: string; size: number }>("PUT", `/v1/agent/uploads/${encodeURIComponent(file.name)}`, file)

export const PROJECT_FILE_MAX = 10 * 1024 * 1024
const PROJECT_IMAGE_EXT = ["png", "jpg", "jpeg", "gif", "webp"]
const PROJECT_TEXT_EXT = [
  "md", "markdown", "txt", "log", "json", "jsonl", "csv", "tsv", "yaml", "yml", "toml", "xml",
  "html", "css", "js", "mjs", "ts", "tsx", "jsx", "py", "sh", "lua", "ini", "srt",
]
/** `accept` for the project file input */
export const PROJECT_FILE_ACCEPT = [...PROJECT_IMAGE_EXT, ...PROJECT_TEXT_EXT].map((e) => `.${e}`).join(",")

/** Why a file cannot go into a project, or null when it can. */
export function projectFileProblem(file: File): string | null {
  const ext = file.name.includes(".") ? (file.name.split(".").pop() ?? "").toLowerCase() : ""
  if (!PROJECT_IMAGE_EXT.includes(ext) && !PROJECT_TEXT_EXT.includes(ext))
    return `${file.name}: only images (png, jpg, gif, webp) and text files can be added`
  if (file.size > PROJECT_FILE_MAX) return `${file.name}: over the 10 MB limit`
  return null
}
