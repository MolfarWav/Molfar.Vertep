import { ArrowElbowDownLeft, HandPalm } from "@phosphor-icons/react"
import { useAuiState } from "@assistant-ui/react"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { cn } from "@/lib/utils"
import { DiffBlock } from "./AskBar"
import { useAgent } from "./store"

/** The call id of the step that waits for an approval, if any (A4). */
const useWaitingCallId = (): string | null =>
  useAgent((s) => (s.ask?.kind === "approval" && s.ask.toolCallId ? s.ask.toolCallId : null))

/** True when one of these parts of the message is the step that waits for an approval:
 *  the ledger groups open themselves and say "Waiting for you". */
export function useApprovalIn(indices: readonly number[]): boolean {
  const id = useWaitingCallId()
  return useAuiState((s) => {
    if (!id) return false
    return indices.some((i) => {
      const p = s.message.parts[i]
      return p?.type === "tool-call" && p.toolCallId === id
    })
  })
}

/** What typed words mean to the step's tool. Most engine approvals read anything but their own
 *  "yes" label as a no and pass the words to the model; two read them differently: memory_propose
 *  saves the typed text as the note, run_budget goes on with it as guidance. */
interface OwnWords {
  link: string
  placeholder: string
  submit: string
}
const SKIP_AND_EXPLAIN: OwnWords = { link: "Skip and explain…", placeholder: "Why not, or what to do instead", submit: "Skip" }
const KEEP_AND_EXPLAIN: OwnWords = { link: "Keep and explain…", placeholder: "Why keep it?", submit: "Keep" }
const OWN_WORDS: Record<string, OwnWords> = {
  memory_propose: { link: "Change the wording…", placeholder: "The note as it should be saved", submit: "Save" },
  run_budget: { link: "Answer in your own words…", placeholder: "Your answer", submit: "Send" },
}
/** `labels`: the card's own answers. memory_propose also asks to remove a note (Remove, Later, Keep), and there
 *  is no wording to change on that card: typed words go back to the model. */
export const ownWordsFor = (tool: string, labels: readonly string[] = []): OwnWords =>
  tool === "memory_propose" && labels.includes("Remove") ? KEEP_AND_EXPLAIN : (OWN_WORDS[tool] ?? SKIP_AND_EXPLAIN)

/** Scroll the reply's approval card into view (the bar above the composer points to it). */
export function showStepApproval(askId: string): void {
  const el = document.querySelector(`[data-step-approval="${CSS.escape(askId)}"]`)
  el?.scrollIntoView({ block: "center", behavior: "smooth" })
  el?.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true })
}

/**
 * An approval drawn inside the step that waits on it (redesign A4): what will run or change (the
 * command, or the diff), the engine's choices with the first as the main one, and a line for the
 * person's own words ("Skip and explain" for most steps, see OWN_WORDS). Questions (ask_user) stay in
 * the bar above the composer.
 */
export function StepApproval({ toolCallId, toolName }: { toolCallId: string; toolName: string }): ReactNode {
  const ask = useAgent((s) => (s.ask?.kind === "approval" && s.ask.toolCallId === toolCallId ? s.ask : null))
  const answer = useAgent((s) => s.answer)
  const [explain, setExplain] = useState(false)
  const [draft, setDraft] = useState("")
  const input = useRef<HTMLInputElement>(null)
  const askId = ask?.id ?? null

  // the bar above the composer stops drawing the card while this one is on screen
  useEffect(() => {
    if (!askId) return
    useAgent.setState({ askInStep: askId })
    return () => {
      if (useAgent.getState().askInStep === askId) useAgent.setState({ askInStep: null })
    }
  }, [askId])
  useEffect(() => {
    if (explain) input.current?.focus()
  }, [explain])

  if (!ask) return null
  const options = ask.options?.length ? ask.options : [{ label: "Allow" }, { label: "Skip" }]
  const words = ownWordsFor(toolName, options.map((o) => o.label))
  const send = (text: string): void => {
    const t = text.trim()
    if (t) void answer(t)
  }

  return (
    <div
      data-step-approval={ask.id}
      data-testid="step-approval"
      role="group"
      aria-label="Waiting for your approval"
      className="my-1.5 flex flex-col gap-2 rounded-lg border border-amber-500/40 bg-amber-500/5 p-2.5"
    >
      <div className="flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-300">
        <HandPalm aria-hidden size={14} weight="fill" />
        Waiting for you
      </div>
      <p className="text-sm font-medium whitespace-pre-wrap">{ask.question}</p>
      {ask.detail ? (
        ask.detailKind === "diff" ? (
          <DiffBlock text={ask.detail} />
        ) : (
          <pre className="bg-muted/40 max-h-[30vh] overflow-auto rounded-lg px-2.5 py-1.5 font-mono text-xs whitespace-pre-wrap">{ask.detail}</pre>
        )
      ) : null}
      <div className="flex flex-wrap items-center gap-1.5">
        {options.map((o, i) => (
          <button
            key={o.label}
            type="button"
            title={o.description}
            onClick={() => send(o.label)}
            className={cn(
              "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
              i === 0 ? "bg-brand text-brand-foreground hover:bg-brand/90" : "border-border hover:bg-accent border",
            )}
          >
            {o.label}
          </button>
        ))}
        {explain ? null : (
          <button
            type="button"
            onClick={() => setExplain(true)}
            className="text-muted-foreground hover:text-foreground px-1.5 py-1.5 text-xs underline-offset-2 hover:underline"
          >
            {words.link}
          </button>
        )}
      </div>
      {options.some((o) => o.description) ? (
        <ul className="text-muted-foreground flex flex-col gap-0.5 text-xs">
          {options
            .filter((o) => o.description)
            .map((o) => (
              <li key={o.label}>
                <span className="text-foreground font-medium">{o.label}</span>: {o.description}
              </li>
            ))}
        </ul>
      ) : null}
      {explain ? (
        <form
          className="flex gap-1.5"
          onSubmit={(e) => {
            e.preventDefault()
            send(draft)
          }}
        >
          <input
            ref={input}
            value={draft}
            placeholder={words.placeholder}
            onChange={(e) => setDraft(e.target.value)}
            className="border-input bg-background min-w-0 flex-1 rounded-lg border px-2.5 py-1.5 text-sm outline-none"
          />
          <button
            type="submit"
            title={words.submit}
            disabled={!draft.trim()}
            className="bg-brand text-brand-foreground hover:bg-brand/90 flex items-center gap-1.5 rounded-lg px-2.5 text-xs disabled:opacity-50"
          >
            {words.submit}
            <ArrowElbowDownLeft size={14} />
          </button>
        </form>
      ) : null}
    </div>
  )
}
