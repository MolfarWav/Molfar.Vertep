import {
  AssistantRuntimeProvider,
  CompositeAttachmentAdapter,
  SimpleImageAttachmentAdapter,
  useExternalStoreRuntime,
  type AppendMessage,
  type Attachment,
  type AttachmentAdapter,
  type CompleteAttachment,
  type PendingAttachment,
  type ThreadMessageLike,
} from "@assistant-ui/react"
import { Thread } from "@/components/assistant-ui/elements/thread.aui"
import { useEffect, useMemo, type ReactNode } from "react"
import type { ReadonlyJSONObject } from "assistant-stream/utils"
import { Dialog } from "@base-ui/react/dialog"
import { X } from "@phosphor-icons/react"
import { Button } from "@/components/ui/button"
import { Header } from "./Header"
import { GuideHost } from "./guide/guide-host"
import { GuidePlace } from "./guide/place"
import { ProjectSettingsDialog } from "./ProjectSettings"
import { Sidebar, SidebarRail } from "./Sidebar"
import { MolfarAvatar } from "./MolfarAvatar"
import { agentName } from "./agent-identity"
import { OtherChatsStrip } from "./OtherChats"
import { ConfirmHost } from "./confirm"
import { ToastStack } from "./toasts"
import { rowMark } from "./parallel"
import { newChatHere, useAgent } from "./store"
import { AgentToolFallback, toolConfig } from "./tools"
import { visibleParts, type Msg } from "./runs"
import { CHAT_FILE_ACCEPT, chatFileProblem, uploadChatFile } from "./api"

/**
 * A text file or document attached in the composer is saved in the workspace
 * as soon as it is picked (the tile shows a spinner, or what went wrong), and
 * the message carries it as "@uploads/<day>/<name>": the engine reads it in
 * like any mentioned file, a big JSON as its outline, so a 300 KB card does
 * not fill the model's window.
 */
class ChatFileAttachmentAdapter implements AttachmentAdapter {
  accept = CHAT_FILE_ACCEPT
  private paths = new Map<string, string>()

  async *add({ file }: { file: File }): AsyncGenerator<PendingAttachment, void> {
    const base = { id: crypto.randomUUID(), type: "document" as const, name: file.name, contentType: file.type || "text/plain", file }
    const problem = chatFileProblem(file)
    if (problem) {
      yield { ...base, status: { type: "incomplete", reason: "error", message: problem } }
      return
    }
    yield { ...base, status: { type: "running", reason: "uploading", progress: 0 } }
    try {
      const saved = await uploadChatFile(file)
      this.paths.set(base.id, saved.path)
      yield { ...base, status: { type: "requires-action", reason: "composer-send" } }
    } catch (e) {
      yield { ...base, status: { type: "incomplete", reason: "error", message: (e as Error).message } }
    }
  }

  async send(attachment: PendingAttachment): Promise<CompleteAttachment> {
    const path = this.paths.get(attachment.id)
    if (!path) throw new Error(`${attachment.name} was not attached: remove it and try again`)
    this.paths.delete(attachment.id)
    return { ...attachment, status: { type: "complete" }, content: [{ type: "text", text: `@${path}` }] }
  }

  async remove(attachment: Attachment): Promise<void> {
    this.paths.delete(attachment.id)
  }
}

const chatFiles = new ChatFileAttachmentAdapter()

/** Takes every file, so one the chat cannot use (a PDF, a zip) gets a tile
 *  that names it and says why, instead of being dropped without a word: the
 *  composer refuses a file the adapter's `accept` does not list, silently. */
class ChatAttachments extends CompositeAttachmentAdapter {
  constructor() {
    super([new SimpleImageAttachmentAdapter(), chatFiles])
    this.accept = "*"
  }
  override add(state: { file: File }) {
    try {
      return super.add(state)
    } catch {
      return chatFiles.add(state)
    }
  }
  override async remove(attachment: Attachment) {
    try {
      await super.remove(attachment)
    } catch {
      await chatFiles.remove(attachment)
    }
  }
}

const attachments = new ChatAttachments()

function toThreadMessage(m: Msg): ThreadMessageLike {
  if (m.role === "user") {
    const content: ThreadMessageLike["content"] = [
      ...(m.images ?? []).map((image) => ({ type: "image" as const, image })),
      ...m.parts.map((p) => ({ type: "text" as const, text: p.kind === "text" ? p.text : "" })),
    ]
    return { id: m.id, role: "user", content }
  }
  return {
    id: m.id,
    role: "assistant",
    ...(m.streaming ? { status: { type: "running" as const } } : {}),
    content: visibleParts(m).map((p) => {
      if (p.kind === "think") return { type: "reasoning" as const, text: p.text }
      if (p.kind === "text") return { type: "text" as const, text: p.text }
      // engine tool args arrive from JSON.parse — display-only cast at this boundary
      return {
        type: "tool-call" as const,
        toolCallId: p.callId,
        toolName: p.name,
        args: p.args as ReadonlyJSONObject,
        isError: p.state === "error",
        ...(p.state === "running"
          ? {}
          : { result: { ok: p.state === "ok", summary: p.summary, output: p.output, diff: p.diff } }),
      }
    }),
  }
}

interface SendImage {
  data: string
  mimeType: string
  url: string
}

function extractSend(message: AppendMessage): { text: string; images?: SendImage[] } {
  let text = ""
  for (const c of message.content) if (c.type === "text") text += c.text
  const images: SendImage[] = []
  const files: string[] = []
  for (const a of message.attachments ?? [])
    for (const c of a.content)
      if (c.type === "image" && typeof c.image === "string" && c.image.startsWith("data:")) {
        const m = /^data:([^;]+);base64,(.*)$/s.exec(c.image)
        if (m?.[1] && m[2]) images.push({ mimeType: m[1], data: m[2], url: c.image })
      } else if (c.type === "text" && c.text.startsWith("@")) files.push(c.text)
  // each "@path" on a line of its own: a mention starts after whitespace
  if (files.length) text = text.trim() ? `${text.trimEnd()}\n\n${files.join("\n")}` : files.join("\n")
  return { text, images: images.length ? images : undefined }
}

/** The run (its `at`, the engine truncate target) of a user message: its runAt, else the u<at> id.
 *  Ids shown during a live run stay after it settles (keepShownIds), so the id alone may not say. */
function runAtFromId(id: string | null | undefined): number | null {
  if (!id) return null
  const m = useAgent.getState().msgs.find((x) => x.id === id)
  if (m) return m.role === "user" && m.runAt !== undefined ? m.runAt : null
  if (id[0] !== "u") return null
  const at = Number(id.slice(1))
  return Number.isFinite(at) ? at : null
}

export default function App(): ReactNode {
  const msgs = useAgent((s) => s.msgs)
  const running = useAgent((s) => s.running)
  const sessionId = useAgent((s) => s.sessionId)
  const sessions = useAgent((s) => s.sessions)
  const unseen = useAgent((s) => s.unseen)
  const sidebarOpen = useAgent((s) => s.sidebarOpen)
  const setSidebar = useAgent((s) => s.setSidebar)
  const sidebarPinned = useAgent((s) => s.sidebarPinned)
  const projectDialog = useAgent((s) => s.projectDialog)
  const wsDown = useAgent((s) => s.wsDown)

  useEffect(() => {
    const media = window.matchMedia("(min-width: 768px)")
    const closeDrawer = () => { if (media.matches) setSidebar(false) }
    media.addEventListener("change", closeDrawer)
    return () => media.removeEventListener("change", closeDrawer)
  }, [setSidebar])

  const messages = useMemo(() => msgs.map(toThreadMessage), [msgs])
  const threads = useMemo(
    () => sessions.filter((s) => !s.archived).map((s) => ({ status: "regular" as const, id: s.sessionId, title: s.title?.trim() || "Untitled", custom: { lastAt: s.lastAt, mark: rowMark(s, sessionId, unseen) } })),
    [sessions, sessionId, unseen],
  )
  const archivedThreads = useMemo(
    () => sessions.filter((s) => s.archived).map((s) => ({ status: "archived" as const, id: s.sessionId, title: s.title?.trim() || "Untitled", custom: { lastAt: s.lastAt } })),
    [sessions],
  )
  const runtime = useExternalStoreRuntime({
    isRunning: running,
    messages,
    convertMessage: (m) => m,
    adapters: {
      attachments,
      threadList: {
        threadId: sessionId ?? undefined,
        threads,
        archivedThreads,
        onSwitchToNewThread: () => newChatHere(),
        onSwitchToThread: (id: string) => useAgent.getState().open(id),
        onRename: (id: string, title: string) => useAgent.getState().rename(id, title),
        onArchive: (id: string) => useAgent.getState().archive(id, true),
        onUnarchive: (id: string) => useAgent.getState().archive(id, false),
        onDelete: (id: string) => useAgent.getState().askDelete(id),
      },
    },
    onNew: async (message) => {
      const { text, images } = extractSend(message)
      if (!text) return
      await useAgent.getState().send(
        text,
        images?.map(({ data, mimeType }) => ({ data, mimeType })),
        images?.map(({ url }) => url),
      )
    },
    onCancel: async () => {
      await useAgent.getState().stop()
    },
    onEdit: async (message) => {
      const { text } = extractSend(message)
      const source = (message as { sourceId?: string }).sourceId
      const at = runAtFromId(source) ?? runAtFromId(message.parentId)
      if (at !== null) await useAgent.getState().editAt(at, text)
    },
    onReload: async (parentId) => {
      const at = runAtFromId(parentId)
      if (at === null) return
      const original = useAgent.getState().msgs.find((m) => m.role === "user" && m.runAt === at)
      const text = original?.parts.find((p) => p.kind === "text")
      if (text && text.kind === "text") await useAgent.getState().editAt(at, text.text)
    },
  })


  // where the guide's tours belong: the project popup or the chat
  const guidePlace = projectDialog ? "agent.project" : "agent.chat"

  return (
    <AssistantRuntimeProvider runtime={runtime} config={toolConfig}>
      <GuidePlace place={guidePlace} />
      <GuideHost />
      <div className="bg-background text-foreground flex h-dvh overflow-hidden">
        <aside
          aria-label="Conversations"
          className={`bg-sidebar text-sidebar-foreground hidden shrink-0 flex-col border-r md:flex ${sidebarPinned ? "w-64" : "w-14"}`}
        >
          {sidebarPinned ? (
            <>
              <div className="font-heading flex h-12 shrink-0 items-center gap-2 px-4 text-base font-normal">
                <MolfarAvatar size={24} />
                {agentName()}
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto p-2"><Sidebar /></div>
            </>
          ) : (
            <SidebarRail />
          )}
        </aside>
        <Dialog.Root open={sidebarOpen} onOpenChange={setSidebar}>
          <Dialog.Portal>
            <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/40" />
            <Dialog.Popup finalFocus={() => document.getElementById("agent-sidebar-toggle")} className="bg-sidebar text-sidebar-foreground fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col border-r outline-none">
              <div className="flex h-14 shrink-0 items-center justify-between px-4">
                <Dialog.Title className="text-sm font-semibold">Conversations</Dialog.Title>
                <Dialog.Close render={<Button variant="ghost" size="icon" aria-label="Close sidebar" />}><X size={18} /></Dialog.Close>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto p-2"><Sidebar /></div>
            </Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>
        <main className="flex min-h-0 min-w-0 flex-grow flex-col overflow-hidden">
          <Header />
          <OtherChatsStrip />
          <Thread components={{ ToolFallback: AgentToolFallback }} />
        </main>
      </div>
      <ProjectSettingsDialog />
      <ConfirmHost />
      <ToastStack retry={wsDown ? () => void useAgent.getState().reloadCurrent() : undefined} />
    </AssistantRuntimeProvider>
  )
}
