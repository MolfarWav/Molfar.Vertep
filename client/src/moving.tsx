// "Phone and other devices": asks what the person wants and opens the screen that does it (Sync, Server, Backup).
// It moves nothing itself: a move needs two copies of Molfar Vertep, and Sync already shows progress and choices.
import { useEffect, useState, type ReactNode } from "react"
import { Button } from "./ui/button"
import { cn } from "./ui/cn"
import { Dialog, ModalDialog } from "./ui/dialog"
import { Icon } from "./ui/icon"
import { tr } from "./i18n/index"

export type MovingWay = "wifi" | "phone" | "move" | "bring"
const MOVING_EVENT = "vertep:moving"
const RELEASES = "https://github.com/MolfarWav/Molfar.Vertep/releases/latest"

/** Open the dialog from anywhere in the shell; `way` is the row that starts open. */
export const openMoving = (way?: MovingWay): void => {
  window.dispatchEvent(new CustomEvent(MOVING_EVENT, { detail: way ?? null }))
}

/** The desktop app: it can open the folder another copy on this computer keeps its chats in. */
const inDesktopApp = / Electron\//.test(navigator.userAgent)
const onPhone = /Android|iPhone|iPod/.test(navigator.userAgent)

function Row(props: { title: string; summary: string; open: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <li className={cn("rounded-lg border", props.open ? "border-line-focus" : "border-line")}>
      <button
        type="button"
        className="flex min-h-[52px] w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-hover"
        aria-expanded={props.open}
        onClick={props.onToggle}
      >
        <span className="min-w-0 flex-1">
          <span className="block text-14 font-medium leading-5 text-ink">{props.title}</span>
          <span className="block text-12 leading-4 text-ink-muted">{props.summary}</span>
        </span>
        <span className="shrink-0 text-ink"><Icon name={props.open ? "chevron-down" : "chevron-right"} /></span>
      </button>
      {props.open ? <div className="flex flex-col gap-3 px-3 pb-3 pt-1 text-13 leading-5 text-ink">{props.children}</div> : null}
    </li>
  )
}

function Steps(props: { steps: string[] }) {
  return (
    <ol className="flex flex-col gap-1.5">
      {props.steps.map((s, i) => (
        <li key={s} className="flex gap-2">
          <span className="w-4 shrink-0 text-right text-ink-muted">{i + 1}.</span>
          <span className="min-w-0 flex-1 break-words">{s}</span>
        </li>
      ))}
    </ol>
  )
}

const Note = (props: { children: ReactNode }) => <p className="text-12 leading-4 text-ink-muted">{props.children}</p>

/** For the settings tabs that do one of the ways: "is this the one I need?" */
export const MovingLink = (props: { way?: MovingWay }) => (
  <div>
    <Button variant="outline" size="small" onClick={() => openMoving(props.way)}>{tr("Which way do I need?")}</Button>
  </div>
)

export function MovingHost(props: { isAdmin: boolean; onSettings: (tab: "sync" | "server" | "backup") => void }) {
  const [shown, setShown] = useState(false)
  const [way, setWay] = useState<MovingWay | null>(null)
  // fixed when the dialog opens, so opening a row does not move it
  const [order, setOrder] = useState<MovingWay[]>([])
  useEffect(() => {
    const on = (e: Event) => {
      const asked = (e as CustomEvent<MovingWay | null>).detail ?? (onPhone ? "bring" : null)
      setWay(asked)
      setOrder(asked === "bring" ? ["bring", "wifi", "phone", "move"] : ["wifi", "phone", "move", "bring"])
      setShown(true)
    }
    window.addEventListener(MOVING_EVENT, on)
    return () => window.removeEventListener(MOVING_EVENT, on)
  }, [])
  const go = (tab: "sync" | "server" | "backup") => {
    setShown(false)
    props.onSettings(tab)
  }
  const row = (id: MovingWay) => ({ open: way === id, onToggle: () => setWay(way === id ? null : id) })
  // the names of the buttons as this language shows them
  const names = { push: tr("Push"), pull: tr("Pull"), sync: tr("Sync"), devices: tr("Sync devices"), server: tr("Server"), lan: tr("Allow other devices on my network") }
  const openSync = <div><Button variant="primary" size="normal" onClick={() => go("sync")}>{tr("Open Sync")}</Button></div>

  const rows: Record<MovingWay, ReactNode> = {
    wifi: (
      <Row key="wifi" {...row("wifi")} title={tr("Play on my phone while the computer is on")} summary={tr("The same chats. There is nothing to move.")}>
        <Steps steps={[
          tr("On the computer, open Settings, “{server}” and switch on “{lan}”. A QR code appears.", names),
          tr("Point the phone's camera at the code. The phone and the computer must be on the same Wi-Fi."),
          tr("Sign in on the phone with the same name and password."),
        ]} />
        {onPhone ? null : props.isAdmin
          ? <div><Button variant="primary" size="normal" onClick={() => go("server")}>{tr("Show me the switch")}</Button></div>
          : <Note>{tr("Only an administrator of this Molfar Vertep can switch it on.")}</Note>}
      </Row>
    ),
    phone: (
      <Row key="phone" {...row("phone")} title={tr("Play on my phone without the computer")} summary={tr("Android. The phone gets its own copy, and Sync carries the chats.")}>
        <Steps steps={[
          tr("On the phone, install the Android app (the .apk file on the download page) and create an account in it."),
          tr("On the computer, open “{sync}”, sign in with Google and press “{push}”.", names),
          tr("On the phone, open “{sync}”, sign in with the same Google account and press “{pull}”.", names),
          tr("Later: “{push}” where you stop playing, “{pull}” where you go on.", names),
        ]} />
        <Note>{tr("There is no app for iPhone. An iPhone can open Molfar Vertep from your computer over Wi-Fi.")}</Note>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {openSync}
          <a href={RELEASES} target="_blank" rel="noreferrer noopener" className="text-13 text-accent hover:underline">{tr("Download page")}</a>
        </div>
      </Row>
    ),
    move: (
      <Row key="move" {...row("move")} title={tr("Move my chats to another computer")} summary={tr("Or to another copy on this one. Works for a profile of any size.")}>
        <Steps steps={[
          tr("Here, open “{sync}” and sign in with Google, or choose a folder that both copies can open.", names),
          tr("To take your API keys along, switch them on under “{travels}” and set a passphrase.", { travels: tr("What travels") }),
          tr("Press “{push}” and wait until it is done.", names),
          tr("In the other copy, connect the same Google account or folder and press “{pull}”.", names),
        ]} />
        <Note>{tr("Nothing is removed here. From then on each copy has its own new chats, until you sync again.")}</Note>
        {openSync}
      </Row>
    ),
    bring: (
      <Row key="bring" {...row("bring")} title={tr("Bring my chats here")} summary={tr("From another device or another copy of Molfar Vertep.")}>
        {inDesktopApp ? (
          <p className="rounded-md border border-line bg-panel p-2.5">
            {tr("Are the chats on this computer, in a copy you start with Molfar-Vertep.bat? Right-click the Molfar Vertep icon by the clock and choose “Move chats here from another copy…”. The app moves them itself.")}
          </p>
        ) : null}
        <Steps steps={[
          tr("Where your chats are now, open the account menu, “{devices}”. Sign in with Google and press “{push}”.", names),
          tr("Here, open “{sync}” and sign in with the same Google account.", names),
          tr("Press “{pull}”. Your apps, chats and settings appear here.", names),
        ]} />
        <Note>{tr("Do it before you install apps here, and it asks you nothing. If it does ask which version to keep, choose the synced one.")}</Note>
        <div className="flex flex-wrap items-center gap-2">
          {openSync}
          <Button variant="ghost" size="normal" onClick={() => go("backup")}>{tr("I have a backup file")}</Button>
        </div>
      </Row>
    ),
  }
  return (
    <ModalDialog open={shown} onClose={() => setShown(false)}>
      <Dialog size="large" title={tr("Phone and other devices")}>
        <div data-moving className="flex min-h-0 min-w-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain p-4 font-normal">
          <p className="text-13 text-ink-muted">{tr("What do you want to do?")}</p>
          <ul className="flex flex-col gap-2">{order.map((id) => rows[id])}</ul>
        </div>
      </Dialog>
    </ModalDialog>
  )
}
