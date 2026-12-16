import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  BookOpenText,
  ChatsCircle,
  File as FileIcon,
  GlobeHemisphereWest,
  IdentificationCard,
  MagnifyingGlass,
  Robot,
  Scroll,
  SlidersHorizontal,
  User,
  UsersThree,
} from "@phosphor-icons/react"
import { ComposerPrimitive, unstable_useTriggerPopoverScopeContextOptional } from "@assistant-ui/react"
import type { Unstable_TriggerAdapter } from "@assistant-ui/core"
import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import { agentFiles, agentMentionables } from "./api"
import { filePathDirective, fileTriggerAdapter, type Mentionable, type MentionFilter } from "./file-mentions"
import { useScrollHighlightIntoView } from "./trigger-popover"

/**
 * "@" in the composer picks a file out of the workspace, or a thing of an app
 * (a character, lorebook, preset, persona, group, world, agent, chat or
 * Chronicle record) by its name, so a request can name one instead of
 * describing it and hoping. A picked thing is its file: the message says
 * `@<path>` either way, and the engine attaches what that path is. The engine
 * does the searching (/v1/agent/files and /v1/agent/mentions), which keeps a
 * workspace of any size to one bounded walk.
 *
 * The trigger adapter is synchronous and the search is not, so `search` answers
 * from what was last fetched and starts the fetch for what was just typed;
 * results land a moment later and the popover re-renders. `isLoading` tells the
 * popover to say so in the meantime.
 *
 * The search line on top shows what was typed after "@": the text stays in the
 * composer, so the arrow keys and Enter keep working on the list. The chips
 * under it narrow the list to one kind.
 */

const ICON_CLASS = "text-muted-foreground shrink-0 self-center"

/** How each kind reads in a row and on its chip. */
const KINDS: Record<MentionFilter, { row: string; chip: string; Icon: typeof User }> = {
  character: { row: "character", chip: "Characters", Icon: User },
  lorebook: { row: "lorebook", chip: "Lorebooks", Icon: BookOpenText },
  preset: { row: "preset", chip: "Presets", Icon: SlidersHorizontal },
  persona: { row: "persona", chip: "Personas", Icon: IdentificationCard },
  group: { row: "group", chip: "Groups", Icon: UsersThree },
  world: { row: "world", chip: "Worlds", Icon: GlobeHemisphereWest },
  agent: { row: "agent", chip: "Agents", Icon: Robot },
  chat: { row: "chat", chip: "Chats", Icon: ChatsCircle },
  chronicle: { row: "Chronicle", chip: "Chronicle", Icon: Scroll },
  file: { row: "file", chip: "Files", Icon: FileIcon },
}

const FILTERS: readonly (MentionFilter | null)[] = [null, "character", "lorebook", "preset", "persona", "group", "world", "agent", "chat", "chronicle", "file"]

function kindIcon(kind: string): ReactNode {
  const Icon = (KINDS as Record<string, (typeof KINDS)[MentionFilter] | undefined>)[kind]?.Icon ?? FileIcon
  return <Icon size={14} className={ICON_CLASS} />
}

function kindLabel(kind: string): string {
  return (KINDS as Record<string, (typeof KINDS)[MentionFilter] | undefined>)[kind]?.row ?? kind
}

/** The search line and the kind chips. Pressing a chip must not take focus
 *  from the composer, or the popover closes and the typed text is lost.
 *  The popover renders its children in place while the list is closed, so
 *  anything that is not a popover primitive has to hide itself. */
function MentionsHeader({ only, setOnly }: { only: MentionFilter | null; setOnly: (k: MentionFilter | null) => void }): ReactNode {
  const scope = unstable_useTriggerPopoverScopeContextOptional()
  if (!scope?.open) return null
  const { query } = scope
  return (
    <div className="bg-popover sticky -top-1 z-10 -mx-1 -mt-1 mb-1 border-b px-2 pt-2 pb-1.5" data-testid="mention-search">
      <div className="flex items-center gap-2 px-0.5 text-sm">
        <MagnifyingGlass size={14} className="text-muted-foreground shrink-0" aria-hidden />
        {query ? (
          <span className="truncate">{query}</span>
        ) : (
          <span className="text-muted-foreground truncate">Type after @ to search by name</span>
        )}
      </div>
      <div className="mt-1.5 flex gap-1 overflow-x-auto pb-0.5" role="group" aria-label="Show only">
        {FILTERS.map((k) => (
          <button
            key={k ?? "all"}
            type="button"
            aria-pressed={only === k}
            data-filter={k ?? "all"}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setOnly(k)}
            className={cn(
              "shrink-0 rounded-full border px-2 py-0.5 text-xs whitespace-nowrap outline-none",
              only === k ? "bg-accent text-accent-foreground border-transparent" : "text-muted-foreground hover:bg-accent/60",
            )}
          >
            {k === null ? "All" : KINDS[k].chip}
          </button>
        ))}
      </div>
    </div>
  )
}

/** The folder part, dimmed beside the name. "" for a file at the root. */
function dirOf(rel: string): string {
  const at = rel.lastIndexOf("/")
  return at < 0 ? "" : rel.slice(0, at)
}

export function FileMentions(): ReactNode {
  const popoverRef = useScrollHighlightIntoView()
  const [files, setFiles] = useState<string[]>([])
  const [named, setNamed] = useState<Mentionable[]>([])
  const [loading, setLoading] = useState(false)
  const [only, setOnly] = useState<MentionFilter | null>(null)
  const onlyRef = useRef<MentionFilter | null>(null)
  const lastKey = useRef<string | null>(null)
  const lastQuery = useRef("")
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const fetchFor = useCallback((q: string) => {
    lastQuery.current = q
    const kind = onlyRef.current
    const key = `${kind ?? ""}|${q}`
    if (lastKey.current === key) return
    lastKey.current = key
    clearTimeout(timer.current)
    setLoading(true)
    timer.current = setTimeout(() => {
      // both lists are asked together; one failing must not blank the other.
      // With one kind picked, the engine returns more of that kind.
      void Promise.all([
        kind === null || kind === "file" ? agentFiles(q).catch(() => null) : Promise.resolve(null),
        kind === "file" ? Promise.resolve(null) : agentMentionables(q, kind ?? undefined).catch(() => null),
      ])
        .then(([names, items]) => {
          // a slower earlier query must not overwrite a later one
          if (lastKey.current !== key) return
          if (names) setFiles(names)
          if (items) setNamed(items)
        })
        .finally(() => {
          if (lastKey.current === key) setLoading(false)
        })
    }, 120)
  }, [])

  const pick = useCallback(
    (k: MentionFilter | null) => {
      onlyRef.current = k
      setOnly(k)
      fetchFor(lastQuery.current)
    },
    [fetchFor],
  )

  // the unfiltered head of the list, ready before the first keystroke
  useEffect(() => {
    fetchFor("")
    return () => clearTimeout(timer.current)
  }, [fetchFor])

  const adapter = useMemo<Unstable_TriggerAdapter>(() => fileTriggerAdapter(files, fetchFor, named, only), [files, fetchFor, named, only])

  return (
    <ComposerPrimitive.Unstable_TriggerPopover
      char="@"
      adapter={adapter}
      isLoading={loading}
      ref={popoverRef}
      aria-label="Files, characters and other things of your apps"
      className="aui-trigger-popover bg-popover text-popover-foreground border-border absolute inset-x-2 bottom-full z-50 mb-2 max-h-80 min-h-11 overflow-y-auto overscroll-contain rounded-xl border p-1 shadow-lg"
    >
      <ComposerPrimitive.Unstable_TriggerPopover.Directive formatter={filePathDirective} />
      <MentionsHeader only={only} setOnly={pick} />
      <ComposerPrimitive.Unstable_TriggerPopoverItems>
        {(items) =>
          items.length ? (
            items.map((item, i) => (
              <ComposerPrimitive.Unstable_TriggerPopoverItem
                key={item.id}
                item={item}
                index={i}
                className="data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground flex w-full cursor-pointer items-baseline gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm outline-none"
              >
                {item.type === "file" ? (
                  <>
                    <FileIcon size={14} className="text-muted-foreground shrink-0 self-center" />
                    {/* the name is what you are looking for; the folder is only
                        there to tell two files of the same name apart */}
                    <span className="truncate font-medium">{item.label}</span>
                    <span className="text-muted-foreground/70 min-w-0 flex-1 truncate text-right text-xs">
                      {dirOf(item.description ?? item.id)}
                    </span>
                  </>
                ) : (
                  <>
                    {kindIcon(item.type)}
                    <span className="truncate font-medium">{item.label}</span>
                    <span className="text-muted-foreground/70 min-w-0 flex-1 truncate text-right text-xs">
                      {kindLabel(item.type)} · {String(item.metadata?.app ?? "")}
                    </span>
                  </>
                )}
              </ComposerPrimitive.Unstable_TriggerPopoverItem>
            ))
          ) : (
            <div className="text-muted-foreground px-2.5 py-2 text-xs">
              {loading ? "Searching…" : only === null ? "Nothing matches" : `No ${KINDS[only].chip.toLowerCase()} match`}
            </div>
          )
        }
      </ComposerPrimitive.Unstable_TriggerPopoverItems>
    </ComposerPrimitive.Unstable_TriggerPopover>
  )
}
