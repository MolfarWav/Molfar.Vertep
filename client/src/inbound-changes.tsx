// Changes that external apps ask for (#626): the owner reads what would change on a card and decides. The engine keeps
// the requests in memory and takes a decision only from this page (src/mcp/inbound/changes.ts). Nothing here says yes
// by itself: no "apply all", no "always".
import { useEffect, useMemo, useState, useSyncExternalStore } from "react"
import { inboundMcpApi, type InboundChange, type InboundChanges, type InboundDecision } from "./api"
import { TabCount } from "./app-notices"
import { getLocale, tr } from "./i18n/index"
import { showAppSystemNotice, notifyEnabled, notifyPermission } from "./notice"
import { appNoticeMode } from "./notice-rules"
import { diffText, foldSame, hiddenCount, showHidden, type Piece } from "./text-diff"
import { Button } from "./ui/button"
import { cn } from "./ui/cn"
import { Dialog, ModalDialog } from "./ui/dialog"
import { IconSmall } from "./ui/icon"

// ---------- one list for the header, the dialog and Settings ----------

const LOOK_MS = 15_000
let state: InboundChanges = { asking: false, requests: [] }
const listeners = new Set<() => void>()
const setState = (next: InboundChanges) => {
  state = next
  for (const fn of listeners) fn()
}
const subscribe = (fn: () => void) => {
  listeners.add(fn)
  return () => void listeners.delete(fn)
}
export const useInboundChanges = (): InboundChanges => useSyncExternalStore(subscribe, () => state)
export const waitingChanges = (s: InboundChanges): InboundChange[] => s.requests.filter((r) => r.state === "waiting")
/** Look again now: Settings calls it after a switch was turned. */
export const refreshInboundChanges = (): Promise<void> => inboundMcpApi.changes().then(setState).catch(() => undefined)

/** Asks the engine while some app may ask (or something is undecided); otherwise only when the page comes back. */
function useLook(enabled: boolean): void {
  const s = useInboundChanges()
  const busy = s.asking || waitingChanges(s).length > 0
  useEffect(() => {
    if (!enabled) {
      setState({ asking: false, requests: [] })
      return
    }
    void refreshInboundChanges()
    const onShow = () => {
      if (document.visibilityState === "visible") void refreshInboundChanges()
    }
    document.addEventListener("visibilitychange", onShow)
    window.addEventListener("focus", onShow)
    return () => {
      document.removeEventListener("visibilitychange", onShow)
      window.removeEventListener("focus", onShow)
    }
  }, [enabled])
  useEffect(() => {
    if (!enabled || !busy) return
    const timer = setInterval(() => void refreshInboundChanges(), LOOK_MS)
    return () => clearInterval(timer)
  }, [enabled, busy])
}

// ---------- words ----------

/** "profile.identity.homeTown" as a person reads it. */
const spaced = (id: string) => id.replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase()

export function fieldLabel(field: string): string {
  const core: Record<string, string> = {
    "core.description": tr("Description"),
    "core.personality": tr("Personality"),
    "core.scenario": tr("Scenario"),
    "core.first_mes": tr("First message"),
    "core.mes_example": tr("Example dialogue"),
    "core.system_prompt": tr("System prompt override"),
    "core.post_history_instructions": tr("Post-history instructions"),
    "core.creator_notes": tr("Creator notes"),
  }
  const [group, ...rest] = field.split(".")
  return core[field] ?? (group === "profile" ? tr("Profile: {field}", { field: rest.map(spaced).join(", ") }) : field)
}
const titleOf = (r: InboundChange) => `${r.characterName}${r.subjectName ? ` (${r.subjectName})` : ""}`
const clock = (at: number) => new Date(at).toLocaleTimeString(getLocale(), { timeStyle: "short" })

function outcome(r: InboundChange): string {
  if (r.state === "applied") return tr("Applied")
  if (r.state === "undone") return tr("The old text is back")
  if (r.state === "expired") return tr("Not decided in time. Nothing was changed.")
  if (r.state === "refused") return r.reason === "access-ended" ? tr("The app may not ask any more. Nothing was changed.") : tr("Refused")
  if (r.reason === "card-changed") return tr("The card changed after the app asked. Nothing was written.")
  if (r.reason === "not-kept") return tr("The card did not hold the text as shown here, so it was put back. Check the card.")
  return tr("Roleplay refused this change. Nothing was written.")
}

// ---------- the diff ----------

function Text(props: { text: string; changed?: boolean }) {
  return showHidden(props.text, props.changed).map((part, i) =>
    typeof part === "string" ? (
      // a changed line end would show as nothing at all
      <span key={i}>{props.changed ? part.replace(/\n/g, "↵\n") : part}</span>
    ) : (
      <span key={i} className="mx-px rounded-[3px] border border-warning bg-warning-soft px-1 font-mono text-12 text-ink">{part.code}</span>
    ),
  )
}

const REMOVED = "rounded-[2px] bg-danger-soft text-danger line-through"
const ADDED = "rounded-[2px] bg-[color-mix(in_srgb,var(--c-success)_16%,transparent)] text-success underline decoration-1 underline-offset-2"

function Same(props: { text: string }) {
  const [open, setOpen] = useState(false)
  // a stretch with something invisible in it stays in sight
  const fold = open || hiddenCount(props.text) ? null : foldSame(props.text)
  if (!fold) return <span className="text-ink-muted"><Text text={props.text} /></span>
  return (
    <span className="text-ink-muted">
      <Text text={fold.head} />
      <button
        type="button"
        className="mx-1 cursor-pointer rounded-[4px] border border-line bg-base px-1.5 text-12 text-ink hover:bg-hover max-md:my-1 max-md:min-h-[40px] max-md:px-3"
        onClick={() => setOpen(true)}
      >
        {tr("… {n} unchanged characters …", { n: fold.hidden.length })}
      </button>
      <Text text={fold.tail} />
    </span>
  )
}

function Box(props: { title?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      {props.title ? <span className="text-12 font-medium text-ink">{props.title}</span> : null}
      <div dir="auto" className="select-text whitespace-pre-wrap break-words rounded-lg border border-line bg-panel px-3 py-2 text-13 leading-6 text-ink [overflow-wrap:anywhere]">{props.children}</div>
    </div>
  )
}

/** Before and after, whole: the page has no inner scroll, so the buttons under it come after everything that changes. */
export function TextDiffView(props: { before: string; after: string }) {
  const diff = useMemo(() => diffText(props.before, props.after), [props.before, props.after])
  const hidden = hiddenCount(props.after)
  const draw = (p: Piece, i: number) =>
    p.kind === "same" ? <Same key={i} text={p.text} /> : p.kind === "removed" ? <del key={i} className={REMOVED}><Text text={p.text} changed /></del> : <ins key={i} className={ADDED}><Text text={p.text} changed /></ins>
  return (
    <div className="flex flex-col gap-2">
      <p className="text-12 text-ink-muted">
        {!props.before ? tr("The field is empty now.") : diff.rewritten ? tr("Almost the whole text is replaced.") : null}{" "}
        {tr("Characters added: {added}, removed: {removed}.", { added: diff.added, removed: diff.removed })}
      </p>
      {hidden ? (
        <p className="flex items-start gap-1.5 rounded-lg border border-warning bg-warning-soft px-3 py-2 text-12 leading-4 text-ink">
          <span className="mt-px shrink-0 text-warning"><IconSmall name="info" /></span>
          {tr("The new text has characters you would not see: {n}. They stand below as codes, such as U+200B.", { n: hidden })}
        </p>
      ) : null}
      {diff.rewritten ? (
        <>
          <Box title={tr("Now")}><span className="text-danger"><Text text={props.before} /></span></Box>
          <Box title={tr("After")}><span className="text-success"><Text text={props.after} /></span></Box>
        </>
      ) : (
        <Box>{diff.pieces.map(draw)}</Box>
      )}
    </div>
  )
}

// ---------- the dialog ----------

function Waiting(props: { request: InboundChange; busy: boolean; decide: (d: InboundDecision) => void }) {
  const r = props.request
  const minutes = Math.max(1, Math.ceil((r.expiresAt - Date.now()) / 60_000))
  return (
    <section className="flex flex-col gap-3 rounded-lg border border-line p-3" data-change={r.id}>
      <div className="flex flex-col gap-0.5">
        <h3 className="text-14 font-semibold text-ink [overflow-wrap:anywhere]">{titleOf(r)}</h3>
        <p className="text-13 text-ink">{fieldLabel(r.field)}</p>
        <p className="text-12 leading-4 text-ink-muted">{tr("Asked by {app}. Waits for {n} more min.", { app: r.clientName, n: minutes })}</p>
      </div>
      <TextDiffView before={r.before} after={r.after} />
      {r.alsoRewrites.length ? (
        <p className="text-12 leading-4 text-ink-muted">{tr("The Profile writes these too, so they change with it: {fields}.", { fields: r.alsoRewrites.map((f) => fieldLabel(`core.${f}`)).join(", ") })}</p>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <Button touch variant="primary" size="large" disabled={props.busy} onClick={() => props.decide("apply")}>{tr("Apply this change")}</Button>
        <Button touch variant="neutral" size="large" disabled={props.busy} onClick={() => props.decide("refuse")}>{tr("Refuse")}</Button>
        <Button touch variant="outline" size="normal" disabled={props.busy} className="h-auto! min-h-8 whitespace-normal py-1 text-left max-md:min-h-[40px]!" onClick={() => props.decide("refuse-and-stop")}>{tr("Refuse and stop this app asking")}</Button>
      </div>
    </section>
  )
}

function Decided(props: { request: InboundChange; busy: boolean; undo: () => void }) {
  const r = props.request
  const applied = r.state === "applied"
  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-line py-2 first:border-t-0">
      <span className={cn("shrink-0", applied ? "text-success" : "text-ink-faint")}><IconSmall name={applied ? "circle-check" : r.state === "undone" ? "arrow-undo-down" : "circle-ban-sign"} /></span>
      <span className="min-w-0 flex-1 basis-40">
        <span className="block text-13 text-ink [overflow-wrap:anywhere]">{titleOf(r)} · {fieldLabel(r.field)}</span>
        <span className="block text-12 leading-4 text-ink-muted">{outcome(r)}{r.decidedAt ? ` · ${clock(r.decidedAt)}` : ""}</span>
        {r.detail ? <span className="block text-12 leading-4 text-ink-muted [overflow-wrap:anywhere]">{r.detail}</span> : null}
      </span>
      {r.undoUntil && Date.now() < r.undoUntil ? <Button touch variant="neutral" size="normal" icon="arrow-undo-down" disabled={props.busy} onClick={props.undo}>{tr("Undo")}</Button> : null}
    </div>
  )
}

export function InboundChangesDialog(props: { open: boolean; onClose: () => void }) {
  const s = useInboundChanges()
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState("")
  // one at a time: each gets its own look, and there is one Apply on the screen
  const [at, setAt] = useState(0)
  const waiting = waitingChanges(s)
  const shown = waiting[at] ?? waiting[0]
  const decided = s.requests.filter((r) => r.state !== "waiting" && r.state !== "applying")
  const decide = async (r: InboundChange, decision: InboundDecision) => {
    setBusy(true)
    setErr("")
    try {
      setState(await inboundMcpApi.decide(r.id, decision))
    } catch (e) {
      setErr((e as Error).message)
      await refreshInboundChanges()
    } finally {
      setBusy(false)
    }
  }
  return (
    <ModalDialog open={props.open} onClose={props.onClose}>
      <Dialog title={tr("Changes to review")} size="large" transition>
        <div className="flex min-h-0 flex-col gap-3 overflow-y-auto p-4">
          {waiting.length ? <p className="text-12 leading-4 text-ink-muted">{tr("Nothing changes until you apply it. Read the text first: an app can be misled by something it has read.")}</p> : null}
          {err ? <p role="alert" className="text-12 text-danger">{err}</p> : null}
          {waiting.length > 1 ? (
            <div className="flex items-center justify-between gap-2 text-13 text-ink">
              {tr("Change {i} of {n}", { i: waiting.indexOf(shown!) + 1, n: waiting.length })}
              <Button touch variant="neutral" size="normal" disabled={busy} onClick={() => setAt((waiting.indexOf(shown!) + 1) % waiting.length)}>{tr("Next change")}</Button>
            </div>
          ) : null}
          {shown ? <Waiting key={shown.id} request={shown} busy={busy} decide={(d) => void decide(shown, d)} /> : null}
          {!waiting.length ? <p className="rounded-lg border border-dashed border-line px-3 py-4 text-center text-13 text-ink-muted">{tr("Nothing waits for you. When an external app asks to change a card, you read the change here first.")}</p> : null}
          {decided.length ? (
            <section className="flex flex-col gap-1">
              <h3 className="text-13 font-medium text-ink">{tr("Decided in the last hour")}</h3>
              <div>{decided.map((r) => <Decided key={r.id} request={r} busy={busy} undo={() => void decide(r, "undo")} />)}</div>
            </section>
          ) : null}
        </div>
      </Dialog>
    </ModalDialog>
  )
}

/** The button in the bar (there only while something waits) and the dialog behind it. */
export function InboundChangesButton(props: { enabled: boolean }) {
  const s = useInboundChanges()
  const [open, setOpen] = useState(false)
  useLook(props.enabled)
  const waiting = waitingChanges(s)
  // told once per request, and only to a user who is in another window: that is where the asking app is
  const [told] = useState(() => new Set<string>())
  useEffect(() => {
    const fresh = waiting.filter((r) => !told.has(r.id))
    for (const r of fresh) told.add(r.id)
    const first = fresh[0]
    const mode = appNoticeMode({ appEnabled: true, systemEnabled: notifyEnabled(), permission: notifyPermission(), visible: document.visibilityState === "visible", focused: document.hasFocus(), appOnScreen: true })
    if (first && mode === "system") showAppSystemNotice({ appId: "external-apps", title: tr("{app} asks to change a card", { app: first.clientName }), text: `${titleOf(first)}: ${fieldLabel(first.field)}`, onOpen: () => setOpen(true) })
  }, [waiting, told])
  return (
    <>
      {waiting.length ? (
        <button
          className="flex h-[30px] shrink-0 cursor-pointer items-center gap-1.5 rounded-[3px] border border-line px-2 text-12 font-medium text-ink transition-colors hover:bg-hover"
          onClick={() => setOpen(true)}
          title={tr("Changes to review")}
          aria-label={tr("Changes to review")}
        >
          <IconSmall name="pencil-line" />
          <span className="max-md:hidden">{tr("Changes to review")}</span>
          <TabCount n={waiting.length} />
        </button>
      ) : null}
      <InboundChangesDialog open={open} onClose={() => setOpen(false)} />
    </>
  )
}
