// Settings > Speech: the model that speaks on this computer. One button downloads it; then its voices are here, and a new
// one can be made from a recording. The files and the download are the engine's: this screen only asks and shows.
import { useCallback, useEffect, useRef, useState } from "react"
import { cn } from "./ui/cn"
import { Button, IconButton } from "./ui/button"
import { IconSmall } from "./ui/icon"
import { Select } from "./ui/select"
import { localSpeechApi, speechApi, type LocalSpeechStatus, type LocalVoice, type VoiceWarning } from "./api"
import { getLocale, tr } from "./i18n/index"
import { recordingToWav } from "./recording"

const mb = (bytes: number) => tr("{n} MB", { n: String(Math.max(1, Math.round(bytes / 1e6))) })
const eta = (sec: number | null) => (sec === null ? "" : sec < 60 ? tr("less than a minute left") : tr("about {n} min left", { n: String(Math.round(sec / 60)) }))
const messageOf = (e: unknown) => (e instanceof Error ? e.message : String(e))

/** A line to listen to, in the voice's language: the interface's own language may be one the model does not speak. */
const SAMPLES: Record<string, string> = {
  en: "Hello! This is how I sound. Nice to meet you.",
  de: "Hallo! So klinge ich. Schön, dich kennenzulernen.",
  es: "¡Hola! Así sueno yo. Encantado de conocerte.",
  fr: "Bonjour ! Voilà ma voix. Ravi de te rencontrer.",
  it: "Ciao! Questa è la mia voce. Piacere di conoscerti.",
  ko: "안녕하세요! 제 목소리예요. 만나서 반가워요.",
  pt: "Olá! Esta é a minha voz. Prazer em conhecer.",
  zh: "你好！这就是我的声音。很高兴认识你。",
}
const LANGUAGES = Object.keys(SAMPLES)

function languageName(code: string): string {
  try { return new Intl.DisplayNames([getLocale()], { type: "language" }).of(code) ?? code } catch { return code }
}

function warningText(w: VoiceWarning): string {
  if (w === "short") return tr("The recording is short: with 5 to 8 seconds the voice is closer.")
  if (w === "long") return tr("The recording is long, so speech starts later.")
  if (w === "transcript" || w === "timing") return tr("The text may not match what is said. Check every word.")
  return tr("The recording has noise or an echo, and the voice will have it too.")
}

export function LocalSpeech() {
  const [st, setSt] = useState<LocalSpeechStatus | null>(null)
  const [voices, setVoices] = useState<LocalVoice[]>([])
  const [voice, setVoice] = useState("")
  const [busy, setBusy] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [making, setMaking] = useState(false)
  const [asking, setAsking] = useState(false)
  const [note, setNote] = useState<string[]>([])
  const [err, setErr] = useState("")

  const loadVoices = useCallback(() => speechApi.localVoices().then(setVoices).catch(() => undefined), [])
  useEffect(() => {
    localSpeechApi.status().then(setSt).catch((e) => setErr(messageOf(e)))
  }, [])
  const ready = st?.state === "ready"
  useEffect(() => { if (ready) void loadVoices() }, [ready, loadVoices])

  // a running download is the engine's: ask how far it is once a second, also after the window was closed and opened again
  const running = !!st?.job
  useEffect(() => {
    if (!running) return
    const t = setInterval(() => { localSpeechApi.status().then(setSt).catch(() => undefined) }, 1000)
    return () => clearInterval(t)
  }, [running])

  const act = async (run: () => Promise<void>) => {
    setBusy(true)
    setErr("")
    setNote([])
    try { await run() } catch (e) { setErr(messageOf(e)) } finally { setBusy(false) }
  }

  if (!st) return err ? <div className="text-12 text-danger" role="alert">{err}</div> : null
  const job = st.job
  const pct = job && job.totalBytes > 0 ? Math.min(100, Math.floor((job.doneBytes / job.totalBytes) * 100)) : 0
  const chosen = voices.find((v) => v.id === voice) ?? voices[0]

  const listen = async () => {
    if (!chosen) return
    setPlaying(true)
    setErr("")
    try {
      const r = await speechApi.speak({ text: SAMPLES[chosen.language.slice(0, 2)] ?? SAMPLES.en!, provider: "local", voice: chosen.id })
      await new Audio(r.dataUrl).play()
    } catch (e) {
      setErr(messageOf(e))
    } finally {
      setPlaying(false)
    }
  }

  return (
    <section className="flex flex-col gap-2 rounded-lg border border-line p-3" aria-labelledby="local-speech-title">
      <h3 id="local-speech-title" className="text-13 font-medium text-ink">{tr("On this computer (optional)")} · {st.title}</h3>
      <p className="text-12 leading-4 text-ink-muted">
        {tr("Speaks English, German, Spanish, French, Italian, Portuguese, Korean and Chinese without the internet, also in a voice made from your recording. For other languages use the Edge voices.")}
      </p>
      {st.supported || ready ? (
        <p className="text-12 text-ink-muted">
          {tr("{disk} on disk · about {ram} of memory while it works · {license} licence", { disk: mb(st.diskBytes), ram: tr("{n} MB", { n: String(st.ramMb) }), license: st.license.replace(/ Licen[sc]e/, "") })}
          {" · "}
          <a className="underline" href={st.licenseUrl} target="_blank" rel="noreferrer">{tr("Licence terms")}</a>
        </p>
      ) : (
        <p className="text-12 leading-4 text-ink-muted">{tr("This system cannot run the speech model. The other voices work as before.")}</p>
      )}

      {job ? (
        <>
          <div className="h-2 overflow-hidden rounded-full bg-pressed" role="progressbar" aria-label={tr("Download progress")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
            <div className={cn("h-full rounded-full bg-accent", job.phase === "verify" && "animate-pulse")} style={{ width: `${pct}%` }} />
          </div>
          <p className="text-12 text-ink-muted" aria-live="polite">
            {[tr("{done} of {total}", { done: String(Math.round(job.doneBytes / 1e6)), total: mb(job.totalBytes) }), eta(job.etaSec)].filter(Boolean).join(" · ")}
          </p>
          <div className="flex">
            <Button variant="neutral" touch disabled={busy} onClick={() => void act(async () => { await localSpeechApi.cancel(); setSt(await localSpeechApi.status()) })}>{tr("Cancel")}</Button>
          </div>
        </>
      ) : ready ? (
        <>
          <div className="flex items-center gap-2">
            <Select
              className="flex-1"
              placeholder={tr("Voice")}
              options={voices.map((v) => v.id)}
              current={chosen?.id}
              value={(id) => id}
              label={(id) => { const v = voices.find((x) => x.id === id); return v ? `${v.name} · ${languageName(v.language)}` : id }}
              onSelect={(id) => id && setVoice(id)}
            />
            {chosen?.own ? (
              <IconButton
                icon={<IconSmall name="outline-xmark" />}
                variant="ghost-muted"
                touch
                title={tr("Delete the voice")}
                aria-label={tr("Delete the voice")}
                disabled={busy}
                onClick={() => {
                  if (!window.confirm(`${tr("Delete the voice")}: ${chosen.name}?`)) return
                  void act(async () => { await localSpeechApi.removeVoice(chosen.id); await loadVoices() })
                }}
              />
            ) : null}
            <Button variant="neutral" touch disabled={playing || !chosen} onClick={() => void listen()}>{playing ? tr("Testing…") : tr("Listen")}</Button>
          </div>
          {note.length ? <div className="flex flex-col gap-1 text-12 leading-4 text-ink" role="status">{note.map((n) => <p key={n}>{n}</p>)}</div> : null}
          {making ? (
            <NewVoice
              onCancel={() => setMaking(false)}
              onMade={(v, warnings) => {
                setMaking(false)
                setVoice(v.id)
                setNote([tr("The voice is ready."), ...new Set(warnings.map(warningText))])
                void loadVoices()
              }}
            />
          ) : asking ? (
            <div className="flex flex-col gap-2">
              <p className="text-12 text-ink">{tr("Delete {model}? Your own voices stay, and you can download it again.", { model: st.title })}</p>
              <div className="flex flex-wrap gap-2">
                <Button variant="danger" touch disabled={busy} onClick={() => void act(async () => {
                  const r = await localSpeechApi.remove()
                  setAsking(false)
                  setSt(r)
                  setNote([])
                })}>{tr("Delete")}</Button>
                <Button variant="neutral" touch onClick={() => setAsking(false)}>{tr("Keep")}</Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" touch onClick={() => { setNote([]); setMaking(true) }}>{tr("Make a voice from a recording")}</Button>
              <Button variant="ghost" touch onClick={() => setAsking(true)}>{tr("Delete (frees {size})", { size: mb(st.diskBytes) })}</Button>
            </div>
          )}
        </>
      ) : st.supported ? (
        <>
          {st.lastError ? <p className="text-12 leading-4 text-danger" role="alert">{tr("The download stopped: {error}", { error: st.lastError })}</p> : null}
          <div className="flex">
            <Button variant="primary" touch className="w-full sm:w-auto" disabled={busy} onClick={() => void act(async () => setSt(await localSpeechApi.download()))}>
              {st.state === "partial" ? tr("Continue the download") : tr("Download")}
            </Button>
          </div>
        </>
      ) : null}
      {err ? <div className="text-12 text-danger" role="alert">{err}</div> : null}
    </section>
  )
}

const field = "w-full rounded-md border border-line bg-panel px-2.5 py-1.5 text-13 text-ink outline-none placeholder:text-ink-faint focus:border-accent"

function NewVoice(props: { onCancel: () => void; onMade: (voice: LocalVoice, warnings: VoiceWarning[]) => void }) {
  const [name, setName] = useState("")
  const [language, setLanguage] = useState("en")
  const [transcript, setTranscript] = useState("")
  const [sound, setSound] = useState<{ wav: string; seconds: number; url: string } | null>(null)
  const [recorder, setRecorder] = useState<MediaRecorder | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState("")
  const file = useRef<HTMLInputElement>(null)
  const mic = useRef<MediaRecorder | null>(null)
  // the microphone never stays open behind a closed form
  useEffect(() => () => { mic.current?.stream.getTracks().forEach((t) => t.stop()) }, [])

  const take = async (blob: Blob) => {
    setErr("")
    try { setSound(await recordingToWav(blob)) } catch { setSound(null); setErr(tr("This file could not be read as sound.")) }
  }
  const record = async () => {
    setErr("")
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const r = new MediaRecorder(stream)
      const chunks: Blob[] = []
      r.ondataavailable = (e) => chunks.push(e.data)
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        setRecorder(null)
        void take(new Blob(chunks, { type: r.mimeType }))
      }
      r.start()
      mic.current = r
      setRecorder(r)
    } catch {
      setErr(tr("The microphone is not available here. Choose a file instead."))
    }
  }
  const make = async () => {
    if (!sound) return
    setBusy(true)
    setErr("")
    try {
      const r = await localSpeechApi.addVoice({ name, language, transcript, audio: sound.wav })
      props.onMade(r.voice, r.warnings)
    } catch (e) {
      setErr(messageOf(e))
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-2 border-t border-line pt-3">
      <h4 className="text-13 font-medium text-ink">{tr("Make a voice from a recording")}</h4>
      <p className="text-12 leading-4 text-ink-muted">{tr("One person, little noise, 5 to 8 seconds. Only use a voice you have the right to use.")}</p>
      <div className="flex flex-wrap items-center gap-2">
        <input ref={file} type="file" accept="audio/*" className="hidden" onChange={(e) => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ""; if (f) void take(f) }} />
        <Button variant="neutral" touch disabled={busy || !!recorder} onClick={() => file.current?.click()}>{tr("Choose a file")}</Button>
        {recorder
          ? <Button variant="danger" touch onClick={() => recorder.stop()}>{tr("Stop recording")}</Button>
          : <Button variant="neutral" touch disabled={busy} onClick={() => void record()}>{tr("Record")}</Button>}
        {sound ? <audio controls src={sound.url} className="h-9 min-w-0 flex-1" /> : null}
      </div>
      <input className={field} placeholder={tr("Voice name")} aria-label={tr("Voice name")} maxLength={60} value={name} onChange={(e) => setName(e.currentTarget.value)} />
      <Select placeholder={tr("Language of the recording")} options={LANGUAGES} current={language} value={(x) => x} label={(x) => languageName(x)} onSelect={(x) => x && setLanguage(x)} />
      <textarea className={cn(field, "min-h-16 resize-y")} placeholder={tr("Every word said in the recording")} aria-label={tr("Every word said in the recording")} maxLength={1000} value={transcript} onChange={(e) => setTranscript(e.currentTarget.value)} />
      {err ? <div className="text-12 text-danger" role="alert">{err}</div> : null}
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" touch disabled={busy || !sound || !name.trim() || !transcript.trim()} onClick={() => void make()}>{busy ? tr("Making the voice…") : tr("Make the voice")}</Button>
        <Button variant="ghost" touch disabled={busy} onClick={props.onCancel}>{tr("Cancel")}</Button>
      </div>
    </div>
  )
}
