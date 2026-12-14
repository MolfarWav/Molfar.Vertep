// Notes and errors as a stack of toasts under the header (redesign plan F8). The old strip held
// one banner: a second message replaced the first before it was read, and a long error was cut
// to one line with the rest in a tooltip. Here each message keeps its place: errors stay until
// dismissed, notes leave by themselves (not while the pointer is on them), a long text opens in full.
import { Info, WarningCircle, X } from "@phosphor-icons/react"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { create } from "zustand"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard"

/** Why a toast left: the person closed it, its time ran out, or its action button was pressed. */
export type ToastEnd = "dismissed" | "expired" | "action"

export interface Toast {
  id: string
  kind: "error" | "info"
  text: string
  /** one button beside the close one, e.g. "Undo"; pressing it also closes the toast */
  action?: { label: string; run: () => void }
  /** ms on screen; null: until the person closes it */
  ttl: number | null
  /** called once when the toast leaves, whichever way */
  onEnd?: (how: ToastEnd) => void
}

/** More than this many and the oldest note goes first (errors only when nothing else can). */
const MAX = 4
/** A text longer than this, or with line breaks, gets "Show all". */
const LONG = 160

export const NOTE_MS = 6000
export const ACTION_MS = 12000

let seq = 0

export const useToasts = create<{ list: Toast[] }>(() => ({ list: [] }))

export function pushToast(t: Omit<Toast, "id"> & { id?: string }): string {
  const id = t.id ?? `t${Date.now().toString(36)}${(seq++).toString(36)}`
  let list = [...useToasts.getState().list.filter((x) => x.id !== id), { ...t, id }]
  while (list.length > MAX) {
    const drop = list.find((x) => x.kind === "info") ?? list[0]
    if (!drop) break
    list = list.filter((x) => x !== drop)
    drop.onEnd?.("expired")
  }
  useToasts.setState({ list })
  return id
}

/** Change a toast in place (a retry note counting up), keeping its place in the stack. */
export function updateToast(id: string, patch: Partial<Omit<Toast, "id">>): boolean {
  const list = useToasts.getState().list
  if (!list.some((x) => x.id === id)) return false
  useToasts.setState({ list: list.map((x) => (x.id === id ? { ...x, ...patch } : x)) })
  return true
}

export function dismissToast(id: string, how: ToastEnd = "dismissed"): void {
  const t = useToasts.getState().list.find((x) => x.id === id)
  if (!t) return
  useToasts.setState({ list: useToasts.getState().list.filter((x) => x.id !== id) })
  t.onEnd?.(how)
}

const isLong = (text: string): boolean => text.length > LONG || text.includes("\n")

function ToastCard({ t, onOpen, retry }: { t: Toast; onOpen: (t: Toast) => void; retry?: () => void }): ReactNode {
  const [hover, setHover] = useState(false)
  // time left survives a hover: the clock stops while the pointer is on the toast
  const left = useRef(t.ttl)
  useEffect(() => {
    left.current = t.ttl
  }, [t.ttl])
  useEffect(() => {
    if (left.current === null || hover) return
    const started = Date.now()
    const timer = window.setTimeout(() => dismissToast(t.id, "expired"), left.current)
    return () => {
      window.clearTimeout(timer)
      if (left.current !== null) left.current = Math.max(800, left.current - (Date.now() - started))
    }
  }, [hover, t.id])
  const error = t.kind === "error"
  const Icon = error ? WarningCircle : Info
  return (
    <div
      role={error ? "alert" : "status"}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
      onFocusCapture={() => setHover(true)}
      onBlurCapture={() => setHover(false)}
      className={`bg-popover text-popover-foreground pointer-events-auto flex items-start gap-2 rounded-xl border p-2.5 text-sm shadow-lg ${error ? "border-destructive/40" : ""}`}
      data-testid="toast"
      data-kind={t.kind}
    >
      <Icon size={16} className={`mt-0.5 shrink-0 ${error ? "text-destructive" : "text-muted-foreground"}`} aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="line-clamp-3 break-words">{t.text}</p>
        {t.action || retry || isLong(t.text) ? (
          <div className="mt-1.5 flex flex-wrap gap-3 text-xs">
            {t.action ? (
              <button
                type="button"
                className="font-medium underline underline-offset-2"
                onClick={() => {
                  t.action?.run()
                  dismissToast(t.id, "action")
                }}
              >
                {t.action.label}
              </button>
            ) : null}
            {retry ? (
              <button type="button" className="font-medium underline underline-offset-2" onClick={retry}>
                Retry
              </button>
            ) : null}
            {isLong(t.text) ? (
              <button type="button" className="underline underline-offset-2" onClick={() => onOpen(t)}>
                Show all
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
      <Button variant="ghost" size="icon-xs" aria-label="Dismiss" className="shrink-0" onClick={() => dismissToast(t.id)}>
        <X />
      </Button>
    </div>
  )
}

/** The stack, top right under the header; `retry` adds a Retry button to errors (the connection is down). */
export function ToastStack({ retry }: { retry?: () => void }): ReactNode {
  const list = useToasts((s) => s.list)
  const [full, setFull] = useState<Toast | null>(null)
  const { isCopied, copyToClipboard } = useCopyToClipboard()
  return (
    <>
      <section
        aria-label="Notifications"
        className="pointer-events-none fixed top-14 right-3 z-40 flex w-[min(24rem,calc(100%-1.5rem))] flex-col gap-2"
        data-testid="toast-stack"
      >
        {list.map((t) => (
          <ToastCard key={t.id} t={t} onOpen={setFull} retry={t.kind === "error" ? retry : undefined} />
        ))}
      </section>
      <Dialog open={!!full} onOpenChange={(open) => { if (!open) setFull(null) }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{full?.kind === "error" ? "Error" : "Note"}</DialogTitle>
            <DialogDescription className="text-foreground max-h-[60vh] overflow-y-auto font-mono text-xs break-words whitespace-pre-wrap">
              {full?.text}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => full && copyToClipboard(full.text)}>
              {isCopied ? "Copied" : "Copy"}
            </Button>
            <Button onClick={() => setFull(null)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
