// "Links to Settings and Molfar" on an app's page on Home, for an app that is not official here (#783; engine side:
// src/apps/shell-access.ts). Official apps have these links anyway; an edited copy or an app of one's own never can,
// so the user may open them by hand. Only the shell's own actions: no engine settings, no keys.
import { useState } from "react"
import { api } from "./api"
import { tr } from "./i18n/index"

export function ShellAccessSwitch(props: { appId: string; on: boolean; onChanged: () => unknown }) {
  // what the user just picked, until the app list says the same
  const [picked, setPicked] = useState<boolean | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState("")
  const save = async (granted: boolean) => {
    setPicked(granted)
    setBusy(true)
    setErr("")
    try {
      await api("PUT", `/v1/apps/${encodeURIComponent(props.appId)}/shell-access`, { granted })
      await props.onChanged()
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
    } finally {
      setPicked(null)
      setBusy(false)
    }
  }
  return (
    <div className="flex flex-col gap-1 border-b border-line px-4 py-3">
      <label className="flex items-center gap-2 text-13 text-ink max-md:min-h-10">
        <input
          type="checkbox"
          className="size-4 shrink-0 accent-[var(--c-contrast)]"
          data-testid="shell-access"
          checked={picked ?? props.on}
          disabled={busy}
          onChange={(e) => void save(e.currentTarget.checked)}
        />
        {tr("Links to Settings and Molfar")}
      </label>
      <p className="pl-6 text-12 leading-4 text-ink-muted">
        {tr("The app may open Settings and your other apps, show you notifications, and put a draft in Molfar's message box, which only you can send. It cannot see your keys or change settings. Turn this on for an app you trust, such as your own edited copy.")}
      </p>
      {err ? <p className="pl-6 text-12 text-danger">{err}</p> : null}
    </div>
  )
}
