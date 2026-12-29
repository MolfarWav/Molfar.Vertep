// "Picture hosts" in an app's Plugins dialog (#758): the sites this app's pages may show pictures from, on top of what
// its plugins declare, a switch that closes the gate, and the pictures the engine refused lately with Allow on each.
import { useEffect, useState } from "react"
import { mediaHostsApi, type MediaHostsView } from "./api"
import { tr } from "./i18n/index"
import { Button } from "./ui/button"

export function MediaHostsPanel(props: { appId: string; inputClass: string }) {
  const [view, setView] = useState<MediaHostsView | null>(null)
  const [text, setText] = useState("")
  const [err, setErr] = useState("")
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let alive = true
    setView(null)
    mediaHostsApi.get(props.appId).then((v) => {
      if (!alive) return
      setView(v)
      setText(v.hosts.join(", "))
    }).catch((e: unknown) => alive && setErr(e instanceof Error ? e.message : String(e)))
    return () => { alive = false }
  }, [props.appId])

  const run = async (call: () => Promise<MediaHostsView>) => {
    setErr("")
    setBusy(true)
    try {
      const v = await call()
      setView(v)
      setText(v.hosts.join(", "))
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }
  const typed = text.split(",").map((h) => h.trim()).filter(Boolean)
  const changed = !!view && typed.join(",") !== view.hosts.join(",")

  if (!view) return err ? <p className="text-12 text-danger">{err}</p> : null
  const closed = view.mode === "closed"
  return (
    <div className="flex flex-col gap-1.5 border-b border-line pb-3" data-testid="media-hosts">
      <p className="text-11 font-medium uppercase tracking-wide text-ink-faint">{tr("Picture hosts")}</p>
      <p className="text-11 leading-4 text-ink-faint">
        {tr("Sites this app's pages may show pictures from, besides the ones its plugins list. The engine fetches them for the page, so each site learns your address when a picture loads.")}
      </p>
      <label className="flex items-center gap-2 text-12 text-ink">
        <input
          type="checkbox"
          checked={closed}
          disabled={busy}
          data-testid="media-hosts-closed"
          onChange={(e) => void run(() => mediaHostsApi.set(props.appId, { mode: e.currentTarget.checked ? "closed" : "allowlist" }))}
        />
        {tr("No pictures from other sites in this app")}
      </label>
      {!closed ? <>
          <div className="flex gap-1.5">
            <input
              className={props.inputClass}
              placeholder="i.example.com, *.example.org"
              value={text}
              disabled={busy}
              aria-label={tr("Your picture hosts, separated by commas")}
              onChange={(e) => setText(e.currentTarget.value)}
            />
            <Button variant="neutral" size="small" disabled={busy || !changed} onClick={() => void run(() => mediaHostsApi.set(props.appId, { hosts: typed }))}>
              {tr("Save")}
            </Button>
          </div>
          <p className="text-11 leading-4 text-ink-faint">{tr("An exact name, or \"*.example.com\" for all of its subdomains.")}</p>
          {view.fromPlugins.length ? <p className="text-11 leading-4 text-ink-faint">
              {tr("Its plugins already allow: {hosts}", { hosts: view.fromPlugins.slice(0, 12).join(", ") + (view.fromPlugins.length > 12 ? ` (+${view.fromPlugins.length - 12})` : "") })}
            </p> : null}
        </> : null}
      {view.refused.length ? <div className="flex flex-col gap-1 rounded-lg border border-warning/30 bg-warning-soft/10 p-2" data-testid="media-hosts-refused">
          <div className="flex items-center gap-2">
            <p className="flex-1 text-12 font-medium text-ink">{tr("Pictures that did not load")}</p>
            <Button variant="ghost-muted" size="small" disabled={busy} onClick={() => void run(() => mediaHostsApi.clearRefused(props.appId))}>{tr("Clear")}</Button>
          </div>
          {view.refused.map((r) => (
            <div key={r.host} className="flex items-center gap-2 text-12">
              <span className="min-w-0 flex-1 truncate font-mono text-ink">{r.host}</span>
              <span className="text-11 text-ink-faint">{tr("{count}× · {when}", { count: String(r.count), when: new Date(r.lastAt).toLocaleString() })}</span>
              <Button variant="neutral" size="small" disabled={busy} data-testid={`media-hosts-allow-${r.host}`} onClick={() => void run(() => mediaHostsApi.allow(props.appId, r.host))}>
                {tr("Allow")}
              </Button>
            </div>
          ))}
          {closed ? <p className="text-11 leading-4 text-ink-faint">{tr("Allow opens pictures from other sites again, from this host and the plugins' hosts.")}</p> : null}
        </div> : null}
      {err ? <p className="text-12 text-danger">{err}</p> : null}
    </div>
  )
}
