// One in-app confirm instead of window.confirm: the browser's box looks foreign inside the shell's
// frame, cannot say which button deletes, and blocks the page. confirmAction() opens the dialog
// and resolves with the person's answer; ConfirmHost is mounted once by App.
import type { ReactNode } from "react"
import { create } from "zustand"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"

export interface ConfirmOptions {
  title: string
  /** one or two plain sentences: what happens and what can be brought back */
  body?: string
  /** the button that does it, named after the act ("Delete chat"), not "OK" */
  confirm: string
  cancel?: string
  /** red confirm button for an act that removes something */
  destructive?: boolean
}

interface Pending extends ConfirmOptions {
  resolve: (ok: boolean) => void
}

const useConfirm = create<{ req: Pending | null }>(() => ({ req: null }))

/** Ask before an act; resolves true only on the confirm button. A second ask closes the first as "no". */
export function confirmAction(opts: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    useConfirm.getState().req?.resolve(false)
    useConfirm.setState({ req: { ...opts, resolve } })
  })
}

function settle(ok: boolean): void {
  const req = useConfirm.getState().req
  if (!req) return
  useConfirm.setState({ req: null })
  req.resolve(ok)
}

export function ConfirmHost(): ReactNode {
  const req = useConfirm((s) => s.req)
  return (
    <Dialog open={!!req} onOpenChange={(open) => { if (!open) settle(false) }}>
      <DialogContent showCloseButton={false} data-testid="confirm-dialog">
        <DialogHeader>
          <DialogTitle>{req?.title}</DialogTitle>
          {req?.body ? <DialogDescription className="whitespace-pre-line">{req.body}</DialogDescription> : null}
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => settle(false)}>
            {req?.cancel ?? "Cancel"}
          </Button>
          <Button variant={req?.destructive ? "destructive" : "default"} autoFocus onClick={() => settle(true)} data-testid="confirm-yes">
            {req?.confirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
