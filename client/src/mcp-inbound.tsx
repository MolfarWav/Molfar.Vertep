// Settings > MCP servers, the other direction (#626): which apps on this computer may read this account,
// and ask for changes of cards (the owner decides each one: inbound-changes.tsx).
import { useState } from "react"
import { InboundChangesDialog, refreshInboundChanges, useInboundChanges, waitingChanges } from "./inbound-changes"
import { inboundMcpApi, type InboundClient, type InboundState } from "./api"
import { getLocale, tr } from "./i18n/index"
import { useResource } from "./use-resource"
import { Button } from "./ui/button"
import { Select } from "./ui/select"

const DAYS = [1, 7, 30, 90]
const daysLabel = (n: number) => (n === 1 ? tr("1 day") : tr("{n} days", { n }))
const when = (at: number) => new Date(at).toLocaleString(getLocale(), { dateStyle: "medium", timeStyle: "short" })

/** The two ways to hand an app its line: a config block, and a terminal command. Neither holds a secret. */
function snippets(c: InboundClient) {
  const desktop = JSON.stringify({ mcpServers: { "molfar-vertep": { command: c.command, args: c.args } } }, null, 2)
  const code = `claude mcp add --transport stdio molfar-vertep -- ${[c.command, ...c.args].map((a) => (/^[A-Za-z0-9_\-./]+$/.test(a) ? a : `"${a}"`)).join(" ")}`
  return { desktop, code }
}

function Snippet(props: { title: string; hint: string; text: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between gap-2">
        <span className="text-12 font-medium text-ink">{props.title}</span>
        <Button touch
          variant="neutral"
          size="small"
          onClick={() => {
            void navigator.clipboard?.writeText(props.text).then(() => {
              setCopied(true)
              setTimeout(() => setCopied(false), 1500)
            })
          }}
        >
          {copied ? tr("Copied") : tr("Copy")}
        </Button>
      </div>
      <p className="text-12 leading-4 text-ink-muted">{props.hint}</p>
      <pre className="max-h-48 select-all overflow-auto whitespace-pre-wrap break-all rounded-lg border border-line bg-panel px-3 py-2 font-mono text-12 text-ink">{props.text}</pre>
    </div>
  )
}

function ClientRow(props: { client: InboundClient; open: boolean; busy: boolean; onToggle: () => void; onRemove: () => Promise<void>; onMayAsk: (on: boolean) => void }) {
  const [asking, setAsking] = useState(false)
  const c = props.client
  const expired = Date.now() >= c.expiresAt
  const text = props.open ? snippets(c) : null
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-line px-3 py-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="min-w-0 flex-1 basis-48">
          <span className="block truncate text-13 text-ink">{c.name}</span>
          <span className="block text-12 leading-4 text-ink-muted">
            {c.lorebooks ? tr("Reads cards and lorebooks") : tr("Reads cards")}
            {" · "}
            <span className={expired ? "text-danger" : ""}>{expired ? tr("expired {date}", { date: when(c.expiresAt) }) : tr("until {date}", { date: when(c.expiresAt) })}</span>
            {" · "}
            {c.lastUsedAt ? tr("last used {date}", { date: when(c.lastUsedAt) }) : tr("not used yet")}
          </span>
        </span>
        {asking ? (
          <>
            <Button touch variant="danger" size="normal" onClick={() => void props.onRemove()}>{tr("Remove access")}</Button>
            <Button touch variant="neutral" size="normal" onClick={() => setAsking(false)}>{tr("Cancel")}</Button>
          </>
        ) : (
          <>
            <Button touch variant="neutral" size="normal" aria-expanded={props.open} onClick={props.onToggle}>{props.open ? tr("Hide setup") : tr("Setup")}</Button>
            <Button touch variant="neutral" size="normal" onClick={() => setAsking(true)}>{tr("Remove access")}</Button>
          </>
        )}
      </div>
      <label className="flex items-start gap-2 text-13 text-ink max-md:min-h-[40px]">
        <input
          type="checkbox"
          className="mt-0.5 size-4 shrink-0 accent-[var(--c-contrast)]"
          checked={c.changes === true}
          disabled={props.busy || (expired && c.changes !== true)}
          onChange={(e) => props.onMayAsk(e.currentTarget.checked)}
        />
        <span>
          {tr("May ask to change cards")}
          <span className="block text-12 leading-4 text-ink-muted">{tr("One text field at a time. You see the old and the new text here and decide.")}</span>
        </span>
      </label>
      {asking ? <p className="text-12 text-ink-muted">{tr("The app stops reading at once. To give access again, add it anew.")}</p> : null}
      {text ? (
        <div className="flex flex-col gap-3 border-t border-line pt-2">
          <Snippet title="Claude Desktop" hint={tr("Settings > Developer > Edit Config: add this to the file, then restart Claude Desktop.")} text={text.desktop} />
          <Snippet title="Claude Code" hint={tr("Run this in a terminal. Other MCP apps take the same command and arguments.")} text={text.code} />
          <p className="text-12 text-ink-muted">{tr("Molfar Vertep has to be running while the app reads.")}</p>
        </div>
      ) : null}
    </div>
  )
}

export function InboundAccess() {
  const state = useResource(() => inboundMcpApi.get())
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState("")
  const [days, setDays] = useState(30)
  const [lorebooks, setLorebooks] = useState(true)
  const [open, setOpen] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState("")
  const data = state.data
  const changes = useInboundChanges()
  const waiting = waitingChanges(changes).length
  const [reviewing, setReviewing] = useState(false)

  const run = async (work: () => Promise<InboundState>): Promise<InboundState | null> => {
    setBusy(true)
    setErr("")
    try {
      // a change answers with the new state
      const next = await work()
      state.mutate(next)
      void refreshInboundChanges()
      return next
    } catch (e) {
      setErr((e as Error).message)
      return null
    } finally {
      setBusy(false)
    }
  }

  const add = async () => {
    const next = await run(() => inboundMcpApi.add({ name: name.trim(), days, lorebooks }))
    if (!next) return
    setAdding(false)
    setName("")
    setOpen(next.added ?? null)
  }

  return (
    <section className="flex flex-col gap-2 border-t border-line pt-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-13 font-medium text-ink">{tr("Access for external apps")}</h3>
        <p className="text-12 leading-4 text-ink-muted">{tr("An app on this computer, such as Claude Desktop or Claude Code, can read your character cards through Molfar Vertep. It changes nothing by itself.")}</p>
        <p className="text-12 leading-4 text-ink-muted">{tr("What it reads goes to that app's model provider, which may charge you. Chats, memory and keys are never shared.")}</p>
      </div>

      {data ? (
        <>
          <label className="flex min-h-10 items-center gap-2 text-13 text-ink">
            <input
              type="checkbox"
              className="size-4 accent-[var(--c-contrast)]"
              checked={data.enabled}
              disabled={busy}
              onChange={(e) => {
                const on = e.currentTarget.checked
                void run(() => inboundMcpApi.setEnabled(on))
              }}
            />
            {tr("Allow external apps to read")}
          </label>
          {!data.appInstalled ? <p className="text-12 text-warning">{tr("Install the Roleplay app to have cards to read.")}</p> : null}
          {!data.enabled && data.clients.length ? <p className="text-12 text-warning">{tr("Switched off: the apps below cannot read now.")}</p> : null}

          {waiting || changes.requests.length ? (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-line bg-panel px-3 py-2">
              <span className="min-w-0 flex-1 basis-40 text-13 text-ink">{waiting ? tr("Changes that wait for you: {n}", { n: waiting }) : tr("No change waits for you. The ones of the last hour can still be seen.")}</span>
              <Button touch variant={waiting ? "primary" : "neutral"} size="normal" onClick={() => setReviewing(true)}>{waiting ? tr("Review") : tr("Show")}</Button>
            </div>
          ) : null}

          {data.clients.map((c) => (
            <ClientRow
              key={c.id}
              client={c}
              open={open === c.id}
              busy={busy}
              onMayAsk={(on) => void run(() => inboundMcpApi.setMayAsk(c.id, on))}
              onToggle={() => setOpen(open === c.id ? null : c.id)}
              onRemove={async () => { await run(() => inboundMcpApi.remove(c.id)) }}
            />
          ))}
          {data.enabled && !data.clients.length && !adding ? (
            <div className="rounded-lg border border-dashed border-line px-3 py-4 text-center text-13 text-ink-faint">{tr("No apps added yet. Add one to get the line it needs to connect.")}</div>
          ) : null}

          {adding ? (
            <form
              className="flex flex-col gap-2 rounded-lg border border-line p-3"
              onSubmit={(e) => {
                e.preventDefault()
                if (name.trim() && !busy) void add()
              }}
            >
              <label className="flex flex-col gap-1 text-12 text-ink-muted">
                {tr("Name of the external app")}
                <input
                  className="min-w-0 rounded-lg border border-line bg-panel px-3 py-2 text-13 text-ink outline-none placeholder:text-ink-faint focus:border-line-focus"
                  placeholder={tr("e.g. Claude Desktop")}
                  maxLength={60}
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.currentTarget.value)}
                />
              </label>
              <div className="flex items-center justify-between gap-2 text-12 text-ink-muted">
                {tr("Access lasts")}
                <Select<number> options={DAYS} current={days} value={(n) => String(n)} label={daysLabel} onSelect={(n) => setDays(n ?? 30)} />
              </div>
              <label className="flex min-h-10 items-center gap-2 text-13 text-ink">
                <input type="checkbox" className="size-4 accent-[var(--c-contrast)]" checked={lorebooks} onChange={(e) => setLorebooks(e.currentTarget.checked)} />
                {tr("Let it read lorebooks too")}
              </label>
              <div className="flex gap-2">
                <Button touch type="submit" variant="primary" size="normal" disabled={busy || !name.trim()}>{tr("Add app")}</Button>
                <Button touch type="button" variant="neutral" size="normal" onClick={() => setAdding(false)}>{tr("Cancel")}</Button>
              </div>
            </form>
          ) : data.enabled ? (
            <Button touch variant="neutral" size="normal" icon="plus" className="w-fit" onClick={() => setAdding(true)}>{tr("Add app")}</Button>
          ) : null}
        </>
      ) : null}
      {/* inside this dialog, so Escape closes the review and not Settings */}
      <InboundChangesDialog open={reviewing} onClose={() => setReviewing(false)} />
      {err || state.error ? <p className="text-12 text-danger">{err || String(state.error)}</p> : null}
    </section>
  )
}
