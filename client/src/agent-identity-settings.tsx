// Settings > Molfar > "Name and portrait" (#662): what the built-in agent is called and what it looks
// like. The engine keeps both in the workspace (identity/); the pages follow through agent-identity.ts.
import { useRef, useState } from "react"
import { agentIdentityApi, type AgentIdentityInfo } from "./api"
import { DEFAULT_AGENT_NAME, setAgentIdentity, useAgentIdentity } from "./agent-identity"
import { tr } from "./i18n/index"
import { MolfarAvatar } from "./molfar-avatar"
import { Button } from "./ui/button"

const FIELD =
  "min-w-0 flex-1 rounded-lg border border-line bg-panel px-3 py-1.5 text-13 text-ink outline-none placeholder:text-ink-faint focus:border-line-focus"

/** The side of the saved portrait. Large enough for the biggest place it is drawn, small enough to keep a backup light. */
const PORTRAIT_SIDE = 256

/** A picture cropped to a centred square and scaled down: WebP where the browser makes it, PNG otherwise. */
async function squarePortrait(file: File): Promise<{ data: string; mimeType: string }> {
  const bitmap = await createImageBitmap(file).catch(() => null)
  if (!bitmap) throw new Error(tr("That file is not a picture the browser can read."))
  const side = Math.min(bitmap.width, bitmap.height)
  const canvas = document.createElement("canvas")
  canvas.width = PORTRAIT_SIDE
  canvas.height = PORTRAIT_SIDE
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error(tr("That file is not a picture the browser can read."))
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, PORTRAIT_SIDE, PORTRAIT_SIDE)
  bitmap.close()
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.9))
  if (!blob) throw new Error(tr("That file is not a picture the browser can read."))
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let binary = ""
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return { data: btoa(binary), mimeType: blob.type || "image/png" }
}

export function AgentIdentitySection() {
  const identity = useAgentIdentity()
  const [draft, setDraft] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState("")
  const [msg, setMsg] = useState("")
  const fileRef = useRef<HTMLInputElement>(null)
  const shown = draft ?? identity.name ?? ""
  const dirty = draft !== null && draft.trim() !== (identity.name ?? "")

  const apply = (info: AgentIdentityInfo) => setAgentIdentity({ name: info.name, av: info.hasAvatar ? info.avatarVersion : null })

  const run = async (job: () => Promise<AgentIdentityInfo>, done: string) => {
    setBusy(true)
    setErr("")
    setMsg("")
    try {
      apply(await job())
      setDraft(null)
      setMsg(done)
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  const pick = (file: File | undefined) => {
    if (fileRef.current) fileRef.current.value = ""
    if (!file) return
    void run(async () => {
      const { data, mimeType } = await squarePortrait(file)
      return agentIdentityApi.uploadAvatar(data, mimeType)
    }, tr("Picture saved."))
  }

  return (
    <div className="flex flex-col gap-3">
      <div>
        <h3 className="text-13 font-medium text-ink">{tr("Name and portrait")}</h3>
        <p className="text-12 text-ink-muted">
          {tr("Give the built-in agent your own name and picture. The name shows across the app and in notifications, and the agent answers to it.")}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <MolfarAvatar size={56} />
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="neutral" size="normal" disabled={busy} onClick={() => fileRef.current?.click()}>
            {tr("Change picture")}
          </Button>
          {identity.av !== null ? (
            <Button variant="ghost" size="normal" disabled={busy} onClick={() => void run(() => agentIdentityApi.removeAvatar(), tr("Default picture is back."))}>
              {tr("Use the default picture")}
            </Button>
          ) : null}
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={(e) => pick(e.currentTarget.files?.[0])} />
        </div>
      </div>
      <p className="text-11 text-ink-faint">{tr("The picture is cropped to a square and kept at 256 px.")}</p>
      <label className="flex flex-col gap-1 text-12 text-ink-muted">
        {tr("Name")}
        <div className="flex flex-wrap items-center gap-2">
          <input
            className={`${FIELD} max-w-[320px]`}
            value={shown}
            maxLength={24}
            placeholder={DEFAULT_AGENT_NAME}
            onChange={(e) => setDraft(e.currentTarget.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && dirty && !busy) void run(() => agentIdentityApi.setName(shown), tr("Name saved."))
            }}
          />
          <Button variant="neutral" size="normal" disabled={!dirty || busy} onClick={() => void run(() => agentIdentityApi.setName(shown), tr("Name saved."))}>
            {tr("Save name")}
          </Button>
          {identity.name !== null || (draft !== null && draft !== "") ? (
            <Button variant="ghost" size="normal" disabled={busy} onClick={() => void run(() => agentIdentityApi.setName(""), tr("Default name is back."))}>
              {tr("Use the default name")}
            </Button>
          ) : null}
        </div>
      </label>
      <p className="text-11 text-ink-faint">{tr("Up to 24 characters: letters, digits, spaces and . , ' _ - ! ?")}</p>
      {msg ? <div className="text-12 text-success">{msg}</div> : null}
      {err ? <div className="text-12 text-danger">{err}</div> : null}
    </div>
  )
}
