// The desktop program is updated apart from the engine, so a new engine may run inside an old window. What such a window
// cannot do is said here, with the way to a newer one, instead of being tried.
import { Button } from "./ui/button"
import { Dialog, ModalDialog } from "./ui/dialog"
import { tr } from "./i18n/index"
import { desktopVersion, OVER_SINCE } from "./desktop-version"

const RELEASES = "https://github.com/MolfarWav/Molfar.Vertep/releases/latest"

export function OldDesktopDialog(props: { open: boolean; onClose: () => void }) {
  return (
    <ModalDialog open={props.open} onClose={props.onClose}>
      <Dialog title={tr("Update the Molfar Vertep window")}>
        <div className="flex min-w-0 flex-col gap-3 p-4 text-13 leading-5 text-ink">
          <p>{tr("An app can stand over your other windows from version {needed} of the desktop program. This one is {version}: the program updates separately from what runs inside it.", { needed: OVER_SINCE, version: desktopVersion(navigator.userAgent) ?? "?" })}</p>
          <p>{tr("Right-click the Molfar Vertep icon in the tray and choose “Check for a newer window…”, or download the installer. Your chats and settings stay.")}</p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="neutral" size="normal" onClick={props.onClose}>{tr("Later")}</Button>
            <Button variant="contrast" size="normal" onClick={() => { window.open(RELEASES, "_blank", "noopener"); props.onClose() }}>{tr("Open the download page")}</Button>
          </div>
        </div>
      </Dialog>
    </ModalDialog>
  )
}
