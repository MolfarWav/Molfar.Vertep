// "Show my saved keys" (engine side: src/key-view.ts). Keys are write-only unless the user turns this on with their
// password; then every place in Settings that has a saved key gets "Show saved key". One key at a time, and it goes
// away again by itself.
import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { api } from "./api"
import { tr } from "./i18n/index"
import { Button } from "./ui/button"
import { cn } from "./ui/cn"

export type KeyKind = "connection" | "speech" | "image" | "provider"
interface KeyView { enabled: boolean; /** a key for web search is saved */ webSearch: boolean }

/** How long a key stays on screen. */
const SHOWN_MS = 60_000
const URL_BASE = "/v1/settings/key-view"

// one state for every place that shows it: turning it on beside one key turns it on everywhere
let view: KeyView | null = null
const listeners = new Set<() => void>()
const setView = (next: KeyView) => {
  view = next
  for (const fn of listeners) fn()
}
const load = () => api<KeyView>("GET", URL_BASE).then(setView).catch(() => undefined)

export function useKeyView(): KeyView | null {
  const current = useSyncExternalStore((fn) => {
    listeners.add(fn)
    return () => listeners.delete(fn)
  }, () => view)
  useEffect(() => void load(), [])
  return current
}
export const reloadKeyView = load

async function switchKeyView(enabled: boolean, password?: string): Promise<void> {
  await api("PUT", URL_BASE, { enabled, ...(password !== undefined ? { password } : {}) })
  setView({ webSearch: view?.webSearch ?? false, enabled })
}

const messageOf = (e: unknown) => (e instanceof Error ? e.message : String(e))
const boxClass = "min-w-0 flex-1 rounded-lg border border-line bg-panel px-3 py-2 text-13 text-ink outline-none placeholder:text-ink-muted focus:border-line-focus"

/** Plain http to another machine: whoever shares the network can read what the page receives. */
const openNetwork = () => location.protocol === "http:" && !/^(localhost|127\.\d+\.\d+\.\d+|\[::1\])$/.test(location.hostname)

/** The password question that turns the switch on. */
function TurnOn(props: { action: string; onDone: () => void; onCancel: () => void }) {
  const [password, setPassword] = useState("")
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState("")
  const submit = async () => {
    setBusy(true)
    setErr("")
    try {
      await switchKeyView(true, password)
      props.onDone()
    } catch (e) {
      const why = messageOf(e)
      setErr(why === "Incorrect password" ? tr("Incorrect password") : why)
      setBusy(false)
    }
  }
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-line p-3" data-testid="key-view-turn-on">
      <p className="text-12 leading-4 text-ink-muted">
        {tr("Your saved keys are hidden. After you turn this on, anyone at a browser where you are signed in can read and copy them, on every device that opens Molfar Vertep. Apps, plugins and Molfar do not get them.")}
      </p>
      {openNetwork() ? <p className="text-12 leading-4 text-warning">{tr("This page is open over plain http, so a key you show here crosses your network unencrypted.")}</p> : null}
      <div className="flex flex-wrap items-center gap-2">
        <input
          className={cn(boxClass, "basis-48")}
          type="password"
          autoComplete="current-password"
          placeholder={tr("Your Molfar Vertep password")}
          aria-label={tr("Your Molfar Vertep password")}
          value={password}
          disabled={busy}
          onChange={(e) => setPassword(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || !password || busy) return
            e.preventDefault()
            void submit()
          }}
        />
        <Button variant="neutral" size="small" touch disabled={busy || !password} onClick={() => void submit()}>{props.action}</Button>
        <Button variant="ghost-muted" size="small" touch disabled={busy} onClick={props.onCancel}>{tr("Cancel")}</Button>
      </div>
      {err ? <p className="text-12 text-danger">{err}</p> : null}
    </div>
  )
}

/** "Show saved key" under a key field. Render it only where a key is saved. */
export function SavedKey(props: { kind: KeyKind; id: string }) {
  const on = useKeyView()
  const [asking, setAsking] = useState(false)
  const [key, setKey] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [err, setErr] = useState("")
  const box = useRef<HTMLInputElement>(null)
  const enabled = on?.enabled === true

  useEffect(() => {
    if (key === null) return
    const t = window.setTimeout(() => setKey(null), SHOWN_MS)
    return () => window.clearTimeout(t)
  }, [key])
  // turned off elsewhere on the page, or another key is meant now
  useEffect(() => setKey(null), [enabled, props.kind, props.id])

  const reveal = async () => {
    setErr("")
    try {
      setKey((await api<{ key: string }>("POST", `${URL_BASE}/reveal`, { kind: props.kind, id: props.id })).key)
    } catch (e) {
      setErr(messageOf(e))
      // the switch may have been turned off in another browser
      void load()
    }
  }
  const copy = async () => {
    try {
      // not there over plain http: the key is then selected, ready for Ctrl+C
      await navigator.clipboard.writeText(key ?? "")
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      box.current?.focus()
      box.current?.select()
    }
  }

  if (!on) return null
  if (asking && !enabled) return <TurnOn action={tr("Turn on and show")} onCancel={() => setAsking(false)} onDone={() => { setAsking(false); void reveal() }} />
  return (
    <div className="flex flex-col gap-1">
      {key === null ? (
        <Button variant="ghost-muted" size="small" touch className="self-start" data-testid="show-saved-key" onClick={() => (enabled ? void reveal() : setAsking(true))}>
          {tr("Show saved key")}
        </Button>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <input ref={box} readOnly className={cn(boxClass, "basis-48 font-mono text-12")} aria-label={tr("Saved key")} data-testid="saved-key" value={key} onFocus={(e) => e.currentTarget.select()} />
          <Button variant="neutral" size="small" touch onClick={() => void copy()}>{copied ? tr("Copied") : tr("Copy")}</Button>
          <Button variant="ghost-muted" size="small" touch onClick={() => setKey(null)}>{tr("Hide")}</Button>
        </div>
      )}
      {err ? <p className="text-12 text-danger">{err}</p> : null}
    </div>
  )
}

/** The switch itself, at the end of "Connections and models". */
export function KeyViewSection() {
  const on = useKeyView()
  const [asking, setAsking] = useState(false)
  const [err, setErr] = useState("")
  if (!on) return null
  return (
    <section className="flex flex-col gap-2 border-t border-line pt-4" data-testid="key-view">
      <label className="flex items-center gap-2 text-13 font-medium text-ink max-md:min-h-10">
        <input
          type="checkbox"
          className="size-4 shrink-0 accent-[var(--c-contrast)]"
          checked={on.enabled}
          onChange={(e) => {
            setErr("")
            if (e.currentTarget.checked) setAsking(true)
            else void switchKeyView(false).catch((x: unknown) => setErr(messageOf(x)))
          }}
        />
        {tr("Let me see my saved keys")}
      </label>
      <p className="pl-6 text-12 leading-4 text-ink-muted">
        {tr("Adds \"Show saved key\" where a key is saved: when you edit a connection or an image server, next to a speech endpoint and under Web search. Subscription sign-ins have no key to show.")}
      </p>
      {asking && !on.enabled ? <TurnOn action={tr("Turn on")} onCancel={() => setAsking(false)} onDone={() => setAsking(false)} /> : null}
      {err ? <p className="text-12 text-danger">{err}</p> : null}
    </section>
  )
}
