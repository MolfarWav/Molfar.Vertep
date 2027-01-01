// Settings > Connections and models: text models that run on this computer (#625). Three tiers, one button to download,
// a test, and which tasks they do on this device. The files and the download are the engine's: this screen only asks and
// shows, and can be closed without stopping anything.
import { type ReactNode, useCallback, useEffect, useState } from "react"
import { type GenLocalModel, type GenLocalStatus, type GenRole, type GenTest, localGenApi } from "./api"
import { getLocale, tr } from "./i18n/index"
import { Button } from "./ui/button"
import { cn } from "./ui/cn"
import { Select } from "./ui/select"

const num = (n: number, digits = 0) => n.toLocaleString(getLocale(), { maximumFractionDigits: digits })
const size = (bytes: number) => (bytes < 1e9 ? tr("{n} MB", { n: num(Math.max(1, bytes / 1e6)) }) : tr("{n} GB", { n: num(bytes / 1e9, 1) }))
/** Memory the way systems count it (a "16 GB" computer has 16 of these); files are counted in round thousands, as sites do. */
const mem = (bytes: number) => size((bytes / 2 ** 30) * 1e9)
const eta = (sec: number | null) => (sec === null ? "" : sec < 60 ? tr("less than a minute left") : tr("about {n} min left", { n: String(Math.round(sec / 60)) }))
const messageOf = (e: unknown) => (e instanceof Error ? e.message : String(e))

const TIERS: { id: GenLocalModel["tier"]; title: () => string; tasks: () => string }[] = [
  { id: "light", title: () => tr("Light models"), tasks: () => tr("Questions about the app, sorting, short notes.") },
  { id: "medium", title: () => tr("Medium models"), tasks: () => tr("Also small edits and filling in fields from a text.") },
  { id: "powerful", title: () => tr("Powerful models"), tasks: () => tr("Longer texts and harder requests, on a computer with much memory.") },
]
const ROLES: { id: GenRole; label: () => string }[] = [
  { id: "quick", label: () => tr("Molfar: Quick answer") },
  { id: "assistant", label: () => tr("Molfar: Assistant") },
  { id: "background", label: () => tr("Background tasks of apps") },
]
const AS_BEFORE = ""

function Chip({ tone, children }: { tone: "good" | "plain"; children: string }) {
  return <span className={cn("rounded-full border px-2 py-0.5 text-12 font-medium", tone === "good" ? "border-success text-success" : "border-line text-ink-muted")}>{children}</span>
}

/** What a test on this computer measured, in one line. */
function testLine(t: GenTest): string {
  const sec = (ms: number) => num(ms / 1000, 1)
  return [
    tr("Tested here: {right} of {total} details right", { right: t.fieldsRight, total: t.fieldsTotal }),
    tr("first word after {n} s", { n: sec(t.warmFirstMs) }) + (t.coldFirstMs !== null ? ` (${tr("{n} s with loading", { n: sec(t.coldFirstMs) })})` : ""),
    t.tokensPerSec ? tr("{n} tokens per second", { n: num(t.tokensPerSec, 1) }) : "",
    t.peakBytes ? tr("up to {ram} of memory", { ram: mem(t.peakBytes) }) : "",
  ].filter(Boolean).join(" · ")
}

export function LocalModels({ onChanged }: { onChanged: () => void }) {
  const [st, setSt] = useState<GenLocalStatus | null>(null)
  const [open, setOpen] = useState<boolean | null>(null)
  const [busy, setBusy] = useState(false)
  const [testing, setTesting] = useState<string | null>(null)
  const [asking, setAsking] = useState<string | null>(null)
  const [err, setErr] = useState("")

  useEffect(() => { localGenApi.status().then(setSt).catch((e) => setErr(messageOf(e))) }, [])

  // a running download is the engine's: ask how far it is once a second, also after the window was closed and opened again
  const running = !!st?.job
  useEffect(() => {
    if (!running) return
    const t = setInterval(() => {
      localGenApi.status().then((r) => { setSt(r); if (!r.job) onChanged() }).catch(() => undefined)
    }, 1000)
    return () => clearInterval(t)
  }, [running, onChanged])

  const act = useCallback(async (run: () => Promise<GenLocalStatus>, changes = false) => {
    setBusy(true)
    setErr("")
    try {
      setSt(await run())
      if (changes) onChanged()
    } catch (e) {
      setErr(messageOf(e))
      localGenApi.status().then(setSt).catch(() => undefined)
    } finally {
      setBusy(false)
    }
  }, [onChanged])

  if (!st) return err ? <div className="text-12 text-danger" role="alert">{err}</div> : null
  const ready = st.models.filter((m) => m.state === "ready")
  const shown = open ?? (ready.length > 0 || running || !!st.lastError || st.models.some((m) => m.state === "partial"))
  const canRun = st.supported || ready.length > 0
  // one start for a newcomer: the smallest model, where it fits
  const first = ready.length || running ? null : st.models.find((m) => m.fit === "fits") ?? null
  const test = (id: string) => {
    setTesting(id)
    void act(() => localGenApi.test(id)).finally(() => setTesting(null))
  }

  return (
    <section className="flex flex-col gap-2 rounded-lg border border-line p-3" aria-labelledby="local-models-title" data-testid="local-models">
      <div className="flex items-center gap-2">
        <h3 id="local-models-title" className="flex-1 text-13 font-medium text-ink">{tr("On this computer (optional)")}</h3>
        {canRun ? <Button variant="neutral" touch aria-expanded={shown} onClick={() => setOpen(!shown)}>{shown ? tr("Hide") : tr("Show the models")}</Button> : null}
      </div>
      <p className="text-12 leading-4 text-ink-muted">{tr("A small model can answer here: it is free, and the text never leaves this computer. It is weaker and slower than a cloud model.")}</p>
      {!canRun ? <p className="text-12 leading-4 text-ink-muted">{tr("This system cannot run a text model of its own. The connections below work as before.")}</p> : null}
      {err ? <div className="text-12 leading-4 text-danger" role="alert">{err}</div> : null}

      {canRun && shown ? (
        <>
          {ready.length ? <Tasks st={st} ready={ready} busy={busy} act={act} /> : null}
          <p className="text-12 leading-4 text-ink-muted">
            {st.computer.freeDiskBytes !== null
              ? tr("This computer has {ram} of memory and {disk} free on the disk.", { ram: mem(st.computer.ramBytes), disk: size(st.computer.freeDiskBytes) })
              : tr("This computer has {ram} of memory.", { ram: mem(st.computer.ramBytes) })}
            {st.program.installed ? null : ` ${tr("With the first model the engine also downloads llama.cpp, the program that runs it ({size}, once).", { size: size(st.program.downloadBytes) })}`}
          </p>
          {st.program.installed && (st.program.update || st.program.previousBytes !== null || st.job?.model === "program" || st.lastError?.model === "program") ? <ProgramRow st={st} busy={busy} act={act} /> : null}
          {TIERS.map((t) => (
            <div key={t.id} className="flex flex-col gap-2 pt-1">
              <div>
                <h4 className="text-13 font-medium text-ink">{t.title()}</h4>
                <p className="text-12 leading-4 text-ink-muted">{t.tasks()}</p>
              </div>
              {st.models.filter((m) => m.tier === t.id).map((m) => (
                <ModelCard
                  key={m.id}
                  m={m}
                  st={st}
                  recommended={first?.id === m.id}
                  lighter={st.models.find((x) => x.fit === "fits" && x.sizeBytes < m.sizeBytes)?.title ?? null}
                  busy={busy}
                  testing={testing}
                  confirming={asking === m.id}
                  act={act}
                  onTest={() => test(m.id)}
                  onAsk={setAsking}
                />
              ))}
            </div>
          ))}
        </>
      ) : null}
    </section>
  )
}

type Act = (run: () => Promise<GenLocalStatus>, changes?: boolean) => Promise<void>

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
      <span className="text-12 text-ink sm:w-56 sm:shrink-0">{label}</span>
      {children}
    </div>
  )
}

/** Which tasks the models do on this device, and how they run. */
function Tasks({ st, ready, busy, act }: { st: GenLocalStatus; ready: GenLocalModel[]; busy: boolean; act: Act }) {
  const title = (id: string) => st.models.find((m) => m.id === id)?.title ?? id
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-line bg-panel p-3">
      <h4 className="text-13 font-medium text-ink">{tr("Tasks on this device")}</h4>
      {ROLES.map((r) => {
        const now = st.roles[r.id] ?? AS_BEFORE
        // a chosen model that is gone stays in the list, so the choice can be seen and changed
        const ids = [AS_BEFORE, ...ready.map((m) => m.id), ...(now && !ready.some((m) => m.id === now) ? [now] : [])]
        return (
          <Row key={r.id} label={r.label()}>
            <Select className="w-full max-sm:h-[40px]! sm:flex-1" disabled={busy} options={ids} current={now} value={(x) => x} label={(x) => (x === AS_BEFORE ? tr("As before, no model here") : title(x))} onSelect={(x) => void act(() => localGenApi.setRoles({ [r.id]: x || null }))} />
          </Row>
        )
      })}
      <p className="text-12 leading-4 text-ink-muted">{tr("If the model here fails, the task fails too: the text is never sent to the cloud instead. This choice stays on this device.")}</p>
      <div className="mt-1 flex flex-col gap-2 border-t border-line pt-3">
        <Row label={tr("Context (a longer one takes more memory)")}>
          <Select className="w-full max-sm:h-[40px]! sm:flex-1" disabled={busy} options={[...st.contexts]} current={st.settings.context} value={String} label={(n) => tr("{n} tokens", { n: num(n) })} onSelect={(n) => n && void act(() => localGenApi.setSettings({ context: n }), true)} />
        </Row>
        {st.program.gpu ? (
          <Row label={tr("Runs on")}>
            <Select className="w-full max-sm:h-[40px]! sm:flex-1" disabled={busy} options={["cpu", "auto"] as const as unknown as ("cpu" | "auto")[]} current={st.settings.gpu} value={(x) => x} label={(x) => (x === "cpu" ? tr("Processor only") : tr("Graphics card, as much as fits"))} onSelect={(x) => x && void act(() => localGenApi.setSettings({ gpu: x }))} />
          </Row>
        ) : null}
        <p className="text-12 leading-4 text-ink-muted">
          {tr("The first answer is slow, because the model has to be loaded. After ten idle minutes it leaves the memory.")}
          {st.usage.answers ? ` ${tr("Since the engine started: {n} answers here, {tokens} tokens, free.", { n: num(st.usage.answers), tokens: num(st.usage.input + st.usage.output) })}` : ""}
        </p>
      </div>
    </div>
  )
}

function Progress({ st, busy, act }: { st: GenLocalStatus; busy: boolean; act: Act }) {
  const job = st.job
  if (!job) return null
  const pct = job.totalBytes > 0 ? Math.min(100, Math.floor((job.doneBytes / job.totalBytes) * 100)) : 100
  return (
    <>
      <div className="h-2 overflow-hidden rounded-full bg-pressed" role="progressbar" aria-label={tr("Download progress")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
        <div className={cn("h-full rounded-full bg-accent", job.phase !== "download" && "animate-pulse")} style={{ width: `${pct}%` }} />
      </div>
      <p className="text-12 text-ink-muted" aria-live="polite">
        {job.phase === "verify" ? tr("Checking the file…")
          : job.phase === "check" ? tr("The new version answers a test question before it replaces the old one…")
          : [tr("{done} of {total}", { done: size(job.doneBytes), total: size(job.totalBytes) }), eta(job.etaSec)].filter(Boolean).join(" · ")}
      </p>
      <div className="flex">
        <Button variant="neutral" touch disabled={busy} onClick={() => void act(async () => { await localGenApi.cancel(); return localGenApi.status() })}>{tr("Cancel")}</Button>
      </div>
    </>
  )
}

/** "Update", "Back" and "Delete the version before", for a model and for the program. */
function Versions({ id, update, previousBytes, off, act }: { id: string; update: boolean; previousBytes: number | null; off: boolean; act: Act }) {
  return (
    <>
      {update ? <Button variant="outline" touch disabled={off} onClick={() => void act(() => localGenApi.download(id))}>{tr("Update")}</Button> : null}
      {previousBytes !== null ? (
        <>
          <Button variant="ghost" touch disabled={off} onClick={() => void act(() => localGenApi.rollback(id))}>{tr("Use the other version")}</Button>
          <Button variant="ghost" touch disabled={off} onClick={() => void act(() => localGenApi.dropPrevious(id))}>{tr("Delete the other version (frees {size})", { size: size(previousBytes) })}</Button>
        </>
      ) : null}
    </>
  )
}

function ProgramRow({ st, busy, act }: { st: GenLocalStatus; busy: boolean; act: Act }) {
  const mine = st.job?.model === "program"
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-line bg-panel px-3 py-3">
      <p className="text-13 text-ink">{st.program.title} {st.program.version}{st.program.update && !mine ? <span className="text-12 text-ink-muted"> · {tr("There is a newer version.")}</span> : null}</p>
      {mine ? <Progress st={st} busy={busy} act={act} /> : (
        <>
          {st.lastError?.model === "program" ? <p className="text-12 leading-4 text-danger" role="alert">{tr("The download stopped: {error}", { error: st.lastError.message })}</p> : null}
          <div className="flex flex-wrap gap-2"><Versions id="program" update={st.program.update} previousBytes={st.program.previousBytes} off={busy || !!st.job} act={act} /></div>
        </>
      )}
    </div>
  )
}

function ModelCard(p: { m: GenLocalModel; st: GenLocalStatus; recommended: boolean; lighter: string | null; busy: boolean; testing: string | null; confirming: boolean; act: Act; onTest: () => void; onAsk: (id: string | null) => void }) {
  const { m, st, busy, act } = p
  const ready = m.state === "ready"
  const mine = st.job?.model === m.id
  const off = busy || !!st.job || p.testing !== null
  const ram = mem(m.estimatedRam)
  return (
    <div className={cn("flex flex-col gap-2 rounded-lg border bg-panel px-3 py-3", ready ? "border-success" : "border-line")} data-model={m.id}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-13 font-medium text-ink">{m.title}</span>
        {ready ? <Chip tone="good">{m.loaded ? tr("in the memory now") : tr("downloaded")}</Chip> : p.recommended ? <Chip tone="good">{tr("start with this one")}</Chip> : null}
        {mine ? <Chip tone="plain">{tr("downloading")}</Chip> : null}
      </div>
      <p className="text-12 leading-4 text-ink-muted">
        {ready ? tr("{size} on the disk · about {ram} of memory (our estimate)", { size: size(m.diskBytes), ram }) : tr("{size} to download · about {ram} of memory (our estimate)", { size: size(m.sizeBytes), ram })}
      </p>
      {m.fit === "no" ? (
        <p className="text-12 leading-4 text-warning" role="note">
          {tr("Too little memory: with other programs open, this computer ({ram}) will be very slow or the model will stop.", { ram: mem(st.computer.ramBytes) })}
          {p.lighter ? ` ${tr("Lighter: {model}.", { model: p.lighter })}` : ""}
        </p>
      ) : m.fit === "tight" ? <p className="text-12 leading-4 text-ink" role="note">{tr("It fits only just: close other programs first.")}</p> : null}

      {mine ? (
        <>
          <Progress st={st} busy={busy} act={act} />
          <p className="text-12 leading-4 text-ink-muted">{tr("You can close this window: the download goes on in the engine. If it stops, the next click continues from where it stopped.")}</p>
        </>
      ) : (
        <>
          {m.test ? (
            <p className="text-12 leading-4 text-ink">
              {m.test.validJson ? testLine(m.test) : tr("In the test it did not answer in the asked form: better give it no tasks.")}
              {m.testStale ? <span className="text-ink-muted"> {tr("Something changed since this test.")}</span> : null}
            </p>
          ) : null}
          {m.update ? <p className="text-12 text-ink-muted">{tr("There is a newer version.")}</p> : null}
          {m.state === "partial" ? <p className="text-12 text-ink-muted">{tr("The download was interrupted: {done} of {total}.", { done: size(m.downloadedBytes), total: size(m.sizeBytes) })}</p> : null}
          {st.lastError?.model === m.id ? <p className="text-12 leading-4 text-danger" role="alert">{tr("The download stopped: {error}", { error: st.lastError.message })}</p> : null}
          {p.confirming ? (
            <div className="flex flex-col gap-2">
              <p className="text-12 text-ink">{tr("Delete {model}? You can download it again.", { model: m.title })}</p>
              <div className="flex flex-wrap gap-2">
                <Button variant="danger" touch disabled={off} onClick={() => { p.onAsk(null); void act(() => localGenApi.remove(m.id), true) }}>{tr("Delete")}</Button>
                <Button variant="neutral" touch onClick={() => p.onAsk(null)}>{tr("Keep")}</Button>
              </div>
            </div>
          ) : ready ? (
            <div className="flex flex-wrap gap-2">
              <Button variant="neutral" touch disabled={off} onClick={p.onTest}>{p.testing === m.id ? tr("Testing…") : tr("Test")}</Button>
              {m.loaded ? <Button variant="ghost" touch disabled={off} onClick={() => void act(() => localGenApi.unload())}>{tr("Free the memory")}</Button> : null}
              <Versions id={m.id} update={m.update} previousBytes={m.previousBytes} off={off} act={act} />
              <Button variant="ghost" touch disabled={off} onClick={() => p.onAsk(m.id)}>{tr("Delete (frees {size})", { size: size(m.diskBytes) })}</Button>
            </div>
          ) : st.supported ? (
            <div className="flex">
              <Button variant={p.recommended || m.state === "partial" ? "primary" : "outline"} touch className="w-full sm:w-auto" disabled={off} onClick={() => void act(() => localGenApi.download(m.id))}>
                {m.state === "partial" ? tr("Continue the download") : tr("Download")}
              </Button>
            </div>
          ) : null}
          <details className="text-12 leading-4 text-ink-muted">
            <summary className="cursor-pointer py-1 max-sm:py-[12px]">{tr("Details")}</summary>
            <p className="pt-1">{tr("The publisher, {name}, says: {languages} languages, context up to {tokens} tokens. We have not measured this model; Test shows how it does here.", { name: m.publisher.name, languages: m.publisher.languages, tokens: num(m.publisher.contextTokens) })}</p>
            <p className="flex flex-wrap gap-x-3 gap-y-1 pt-1">
              <span>{m.quantization}</span>
              <a className="underline" href={m.licenseUrl} target="_blank" rel="noreferrer">{tr("Licence terms")}: {m.license}</a>
              <a className="underline" href={m.sourceUrl} target="_blank" rel="noreferrer">{tr("Where the file comes from")}</a>
            </p>
          </details>
        </>
      )}
    </div>
  )
}
