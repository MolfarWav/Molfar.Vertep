// A project's settings as one popup (redesign A7; it replaces the project pane and the full project page).
// Apps are projects of their own folder; free projects live in projects/<name>. What is put here reaches
// every chat started in the project. The popup is a grid of cards (instructions, memory, skills,
// checkpoints, files, default model, chats), each with its current value; a card opens its section in a
// nested popup. The sidebar's gear, the header's project name and the composer's project chip open it.
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { cn, shortModelName } from "@/lib/utils"
import { ArrowSquareOut, ChatCircle, Cpu, FileText, Flag, Lightning, Notebook, Plus } from "@phosphor-icons/react"
import { useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import type { ProjectDetail } from "./api"
import { CardGrid, GridCard, NestedDialog, SHEET } from "./components/card-grid"
import { MemoryPanel } from "./MemoryPanel"
import {
  CheckpointsCtx,
  CheckpointsSection,
  ChatsSection,
  DefaultModelSection,
  FilesSection,
  InstructionsSection,
  LayoutCtx,
  MemorySection,
  ProjectActions,
  SkillsSection,
  agoLabel,
  memoryNotes,
  useCheckpoints,
  type TabId,
} from "./ProjectSections"
import { inShell, openShellApp } from "./shell"
import { ProjectIcon, TagBadge } from "./Sidebar"
import { useAgent } from "./store"

/** `apps/<id>` or `projects/<name>`: the folder a project id stands for */
export function projectFolder(id: string): string {
  return id.startsWith("app:") ? `apps/${id.slice(4)}` : `projects/${id.replace(/^project:/, "")}`
}

type Section = Exclude<TabId, "overview"> | "model" | "chats"

const TITLES: Record<Section, string> = {
  instructions: "Instructions",
  memory: "Memory",
  skills: "Skills",
  checkpoints: "Checkpoints",
  files: "Files",
  model: "Default model",
  chats: "Chats in this project",
}

const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`

function useProject(id: string) {
  const detail = useAgent((s) => s.projectDetails[id])
  const summary = useAgent((s) => s.projects.find((p) => p.id === id))
  const loadProject = useAgent((s) => s.loadProject)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let live = true
    void loadProject(id, true).then((d) => live && setFailed(!d))
    return () => {
      live = false
    }
  }, [id, loadProject])
  return { detail, failed, title: detail?.title ?? summary?.title ?? id }
}

function OpenAppButton({ detail, className }: { detail: ProjectDetail; className?: string }): ReactNode {
  if (detail.kind !== "app" || !inShell()) return null
  return (
    <Button variant="outline" className={cn("border-link/50 text-link hover:bg-link/10 hover:text-link", className)} onClick={() => openShellApp(detail.id.replace(/^app:/, ""))}>
      <ArrowSquareOut /> Open {detail.title}
    </Button>
  )
}

/** The cards, each with what is in its section now. */
function Cards({ detail, open }: { detail: ProjectDetail; open: (s: Section) => void }): ReactNode {
  const models = useAgent((s) => s.models)
  const chats = useAgent((s) => s.sessions.filter((c) => c.project === detail.id && !c.archived).length)
  const cps = useContext(CheckpointsCtx)
  const app = detail.kind === "app"
  const lines = detail.instructions.trim() ? detail.instructions.trim().split("\n") : []
  const notes = memoryNotes(detail).length
  const model = detail.model ? models.find((m) => `${m.provider}/${m.modelId}` === detail.model) : null
  const last = cps.list?.[0]
  return (
    <CardGrid data-guide="agent.project-tabs">
      <GridCard
        icon={<FileText />}
        title="Instructions"
        value={lines.length ? `${plural(lines.length, "line")} · ${lines[0]}` : "Not written yet"}
        data-guide="agent.section.instructions"
        onClick={() => open("instructions")}
      />
      <GridCard icon={<Notebook />} title="Memory" value={notes ? plural(notes, "note") : "Nothing yet"} data-guide="agent.section.memory" onClick={() => open("memory")} />
      <GridCard
        icon={<Lightning />}
        title="Skills"
        value={detail.skills.length ? `${detail.skills.length} · ${detail.skills.slice(0, 3).map((s) => s.name).join(", ")}` : "None yet"}
        data-guide="agent.section.skills"
        onClick={() => open("skills")}
      />
      {app ? (
        <GridCard
          icon={<Flag />}
          title="Checkpoints"
          value={cps.list === null ? "…" : last ? `${cps.list.length} · last ${agoLabel(last.at)}` : "None yet"}
          data-guide="agent.section.checkpoints"
          onClick={() => open("checkpoints")}
        />
      ) : null}
      <GridCard
        icon={<FileText />}
        title="Files"
        value={detail.fileList.length ? plural(detail.fileList.length, "file") : "None yet, drop or upload"}
        data-guide="agent.section.files"
        onClick={() => open("files")}
      />
      <GridCard
        icon={<Cpu />}
        title="Default model"
        value={detail.model ? (model ? shortModelName(model.label) : detail.model) : "User default"}
        data-guide="agent.section.model"
        onClick={() => open("model")}
      />
      <GridCard icon={<ChatCircle />} title="Chats" value={chats ? plural(chats, "chat") : "No chats yet"} data-guide="agent.section.chats" onClick={() => open("chats")} />
    </CardGrid>
  )
}

function SectionBody({ detail, section }: { detail: ProjectDetail; section: Section }): ReactNode {
  if (section === "instructions") return <InstructionsSection key={detail.instructions} detail={detail} mode="tab" />
  if (section === "memory") return <MemorySection detail={detail} mode="tab" />
  if (section === "skills") return <SkillsSection detail={detail} mode="tab" />
  if (section === "checkpoints") return detail.kind === "app" ? <CheckpointsSection detail={detail} mode="tab" /> : null
  if (section === "files") return <FilesSection detail={detail} mode="tab" />
  if (section === "model") return <DefaultModelSection detail={detail} />
  return <ChatsSection detail={detail} />
}

function Body({ id }: { id: string }): ReactNode {
  const { detail, failed, title } = useProject(id)
  const cps = useCheckpoints(detail ?? null)
  const newChat = useAgent((s) => s.newChat)
  const [section, setSection] = useState<Section | null>(null)
  // a section that leads to another one ("+N more") opens it in place of itself
  const ctx = useMemo(() => ({ layout: "popup" as const, openId: null, toggle: () => {}, goTab: (t: TabId) => setSection(t === "overview" ? null : t) }), [])
  if (!detail)
    return (
      <>
        <DialogTitle className="font-heading text-lg font-normal">{title}</DialogTitle>
        <DialogDescription>{failed ? "This project could not be loaded. It may have been deleted." : "Loading…"}</DialogDescription>
      </>
    )
  const app = detail.kind === "app"
  return (
    <LayoutCtx.Provider value={ctx}>
      <CheckpointsCtx.Provider value={cps}>
        <div className="flex min-w-0 items-center gap-3 pe-8">
          <span className="bg-card grid size-11 shrink-0 place-items-center rounded-xl border">
            <ProjectIcon project={detail} className="text-2xl [&]:size-6" />
          </span>
          <div className="min-w-0 flex-1">
            <DialogTitle className="font-heading flex min-w-0 items-center gap-2 text-lg leading-tight font-normal">
              <span className="truncate">{detail.title}</span>
              <TagBadge tag={detail.tag} />
            </DialogTitle>
            <p className="text-muted-foreground truncate font-mono text-xs">{projectFolder(detail.id)}</p>
          </div>
        </div>
        <DialogDescription>
          {app ? "The app's folder is its project: what you put here reaches every chat started in it." : "What you put here reaches every chat started in this project."}
        </DialogDescription>
        <div className="flex flex-wrap gap-2">
          <Button className="bg-brand text-brand-foreground hover:bg-brand/90 rounded-full px-4" onClick={() => newChat(detail.id)}>
            <Plus /> New chat in {detail.title}
          </Button>
          <OpenAppButton detail={detail} />
        </div>
        <Cards detail={detail} open={setSection} />
        <ProjectActions detail={detail} />
        {/* memory and skill editors open over this popup, as its children (one MemoryPanel on the page at a time) */}
        <MemoryPanel bare />
        <NestedDialog open={section !== null} onClose={() => setSection(null)} title={section ? TITLES[section] : ""} wide={section === "instructions"}>
          {section ? <SectionBody detail={detail} section={section} /> : null}
        </NestedDialog>
      </CheckpointsCtx.Provider>
    </LayoutCtx.Provider>
  )
}

/** Mounted once on the page; `openProject(id)` opens it, `showChat()` closes it. */
export function ProjectSettingsDialog(): ReactNode {
  const id = useAgent((s) => s.projectDialog)
  const close = useAgent((s) => s.showChat)
  return (
    <Dialog open={id !== null} onOpenChange={(next) => (next ? undefined : close())}>
      <DialogContent className={cn("content-start sm:max-w-2xl", SHEET)} data-testid="project-settings">
        {id ? <Body key={id} id={id} /> : null}
      </DialogContent>
    </Dialog>
  )
}
