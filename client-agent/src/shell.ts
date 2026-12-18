// The agent page runs in the shell's frame; a few things it asks the shell to do.

/** True when the page sits in the shell (not opened on its own at /agent). */
export const inShell = (): boolean => window.parent !== window

/** Tell the shell a question waits for an answer (or that none does): it shows a popup when
 *  this page is not on screen. The answer itself is always given here. */
export function announceAsk(ask: { id: string; question: string; chatId: string } | null): void {
  if (!inShell()) return
  window.parent.postMessage(
    { __molfarAgent: "ask", open: ask !== null, ...(ask ? { id: ask.id, chatId: ask.chatId, question: ask.question.slice(0, 300) } : {}) },
    location.origin,
  )
}

/** Tell the shell something happened in a chat the user may not be looking at: a question waits
 *  ("ask"), a run finished ("done") or failed ("error"). The shell decides whether to say it. */
export function announceNotice(n: { kind: "ask" | "done" | "error"; chatId: string; text: string }): void {
  if (!inShell()) return
  window.parent.postMessage({ __molfarAgent: "notice", kind: n.kind, chatId: n.chatId, text: n.text.slice(0, 200) }, location.origin)
}

/** Tell the shell a run ended: it may have changed a file the shell shows (a colour theme, say), so the
 *  shell reads those again. Said for every run, seen or not. */
export function announceRunEnded(): void {
  if (!inShell()) return
  window.parent.postMessage({ __molfarAgent: "run-ended" }, location.origin)
}

/** The user's first click or key in this page: the shell may ask the browser for its permission to
 *  show notifications now (a click in a frame counts as a gesture for the page that holds it). */
export function relayFirstGesture(): void {
  if (!inShell()) return
  const tell = () => {
    window.removeEventListener("pointerdown", tell, true)
    window.removeEventListener("keydown", tell, true)
    window.parent.postMessage({ __molfarAgent: "gesture" }, location.origin)
  }
  window.addEventListener("pointerdown", tell, true)
  window.addEventListener("keydown", tell, true)
}

/** Switch the shell to an app's tab (the project settings' "Open app"). */
export function openShellApp(appId: string): void {
  if (inShell()) window.parent.postMessage({ __molfarAgent: "open-app", appId }, location.origin)
}

/** The shell's Settings tabs this page may open: connections and models, Molfar, memory. */
export type ShellSettingsTab = "api" | "agent" | "memory"

/** Open the shell's Settings on a tab, unfolded at one model (`provider/modelId`) when given.
 *  Does nothing on the page opened on its own: check `inShell()` before offering it. */
export function openShellSettings(tab: ShellSettingsTab, model?: string): void {
  if (inShell()) window.parent.postMessage({ __molfarAgent: "open-settings", tab, ...(model ? { model } : {}) }, location.origin)
}
