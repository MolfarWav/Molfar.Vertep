// The Inbox (redesign A6): what waits for the person, split out of "Memory and skills". Proposals Molfar left for
// later (memory entries, skills) and chats that finished while another one was open. The bell's number counts both;
// the brain button no longer counts anything. The list itself is MailboxTab.
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import { Bell } from "@phosphor-icons/react"
import { useEffect, useState, type ReactNode } from "react"
import { GUIDE_PANEL_EVENT } from "./guide/events"
import { MailboxTab, useFinishedCount } from "./MailboxTab"
import { startMailboxPolling, useMailbox } from "./mailbox"
import { useAgent } from "./store"
import { nameIn } from "@/agent-identity"

export function Inbox({ caption }: { caption?: string } = {}): ReactNode {
  const [open, setOpen] = useState(false)
  const waiting = useMailbox((s) => s.items.length) + useFinishedCount()
  useEffect(() => startMailboxPolling(), [])
  useEffect(() => {
    if (open) void useMailbox.getState().refresh()
  }, [open])
  // "Open" on a finished chat switches chats: the inbox steps aside
  const sessionId = useAgent((s) => s.sessionId)
  const [shownFor, setShownFor] = useState(sessionId)
  if (shownFor !== sessionId) {
    setShownFor(sessionId)
    setOpen(false)
  }
  // the guide's "Show me" opens and closes this dialog
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ name: string; open: boolean }>).detail
      if (d.name === "inbox") setOpen(d.open)
    }
    window.addEventListener(GUIDE_PANEL_EVENT, on)
    return () => window.removeEventListener(GUIDE_PANEL_EVENT, on)
  }, [])
  const label = waiting ? `Inbox, ${waiting} waiting` : "Inbox"
  return (
    <>
      <Button
        variant="ghost"
        size={caption ? "default" : "icon"}
        aria-label={label}
        title={label}
        data-guide="agent.inbox"
        data-testid="inbox-button"
        onClick={() => setOpen(true)}
        className={cn(caption ? "relative h-12 w-14 shrink-0 flex-col gap-0.5 px-0 text-[10px] leading-3 font-normal" : "relative size-9 shrink-0")}
      >
        <Bell size={18} weight={waiting ? "fill" : "regular"} />
        {caption}
        {waiting ? (
          <span className="bg-primary text-primary-foreground absolute top-0.5 right-0.5 flex min-w-4 items-center justify-center rounded-full px-1 text-[10px] leading-4 font-semibold" data-testid="inbox-badge">
            {waiting}
          </span>
        ) : null}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Inbox</DialogTitle>
            <DialogDescription>
              {nameIn("What waits for you: memory entries and skills Molfar suggested for later, and chats that finished while you were in another one.")}
            </DialogDescription>
          </DialogHeader>
          <MailboxTab onChanged={() => undefined} />
        </DialogContent>
      </Dialog>
    </>
  )
}
