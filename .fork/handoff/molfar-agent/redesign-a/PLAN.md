# Molfar agent page: Foundation + variant A (UI plan)

Written 2026-12-14 from the owner's decision in the redesign thread. Status: PLAN, no code yet.
Builds on branch `claude/molfar-run-modes-621` (the engine's `runMode`, #621 step 1); the run mode
controls themselves are #627. English only: `client-agent/` has no locales.

## Where this comes from
- A UX inventory of `client-agent/` as built (40 problems with file:line evidence). It is kept outside the
  repo; every problem it found that this plan fixes is restated below with its evidence.
- A design doc with three variants, and HTML mockups (desktop A, phone, nested popups, sketches B and C).
  Both are private pages of the owner; they are not copied here.
- The owner's choice: Foundation + variant A first. Variant B (project as context, Ctrl+K) is the direction
  after it. From variant C keep two ideas: a run report with Undo, and picking the mode by what you want done.
- The owner's two extra wishes:
  1. A **step ledger** in the chat that marks what the agent did, with a **"Master view"** that shows the same
     run as a console log (tokens, cached input, the prompt in the Inspector). Plain words by default, the
     console for people who want it. Molfar must not read as a harsh code tool.
  2. **Nested popups instead of long panels and side drawers**, as in the Roleplay app's World DM and Game setup:
     a popup is a grid of cards, each card names one area and shows its current value ("When it runs: every 5
     replies, next in 4"); a click opens that area in a popup on top; closing it goes back to the cards.
     Details never pile up into one wall of text.

## Principles
- Not a re-skin. Every change below either removes a click, shows a state that is hidden today, or moves a
  control to where the person looks when they need it.
- One container pattern for settings: card-grid popup + nested popup. On a phone the same popups open as
  bottom sheets. Side drawers stay only for the chat list on a phone.
- Run settings live in one place (the run bar). Chat-wide state lives in the header. What a run did lives in
  the reply (the ledger).
- No information only in a tooltip: anything in a `title` today gets a tap-able popover.

## Part 1. Foundation (small fixes, do first, each its own commit)
| # | Change | Where | Evidence today |
|---|---|---|---|
| F1 | Delete chat asks first (in-app confirm, not `window.confirm`) and offers Undo for 10 s; the file is removed only after the toast ends | `thread-list.aui.tsx` row menu, `store.ts` delete action, server route unchanged | `store.ts:774-783`, `src/server/app.ts:2986-2994` |
| F2 | A stopped run says "Stopped" under the reply | `store.ts` send end, reply footer (`RunInfo.tsx`) | `api.ts:115` `stopped` never read |
| F3 | Permission mode per chat, like model and reasoning; names: "Works on its own" (normal), "Asks before commands" (accept), "Only plans" (plan); one-line help under each | `store.ts` (`sessionModes` beside `sessionModels`), `Header.tsx:163-172` | mode is global, `store.ts:236-239, 858-861`; "Accept" reads as auto-accept |
| F4 | New chat stays in the current project; "New chat" without a project is a second item | `Sidebar.tsx:96,344`, `SlashCommands.tsx:250`, `store.ts:587-597` | inventory 4 |
| F5 | Chat title editable in the header (click to rename) | `Header.tsx:379` | inventory 10 |
| F6 | Cost, context and spend explanations open on tap (popover), not only on hover | `RunInfo.tsx:39-48`, `thread.aui.tsx:414-420`, `Header.tsx:301` | inventory 12 |
| F7 | Human step labels while running ("Reading a file", "Changing settings") instead of raw tool names; a failed step is named in the folded summary | `chain-of-thought.tsx` summary | inventory 16, 17 |
| F8 | Banners become a toast stack: each message stays until read, a long error opens in full | `App.tsx:359`, `store.ts` `set({banner})` call sites | inventory 18, 19 |
| F9 | A link to the shell's Settings where a tooltip says "set it in Settings" | `thread.aui.tsx:417`, `Header.tsx:19-22`, `shell.ts` | inventory 6 |
| F10 | One in-app confirm component replaces every `window.confirm` | `Checkpoints.tsx:159`, `ProjectSections.tsx:490,585,838`, `MemoryPanel.tsx:486,500` | inventory 28, 40 |

F1 and F2 are bugs; file them as `bug` issues for the Tuesday batch if they are not built first.

## Part 2. Variant A
### A1. The run bar (one place for run settings)
- Where: a single row directly above the composer, desktop and phone. Holds: Mode (Quick / Assistant / Agent,
  #627), Model + reasoning, Permissions (F3 names), and a "Runs on: this machine / remote" note when it applies.
- Removes the model picker from the header and the mode picker from the composer (`Header.tsx:238-283, 381`).
- Each chip opens a small popup with the choices and one line of help per choice. Mode choices say the cost in
  calls ("1 call", "1-2 calls", "many calls"): this is variant C's "choose by what you want done".
- Phone: the chips scroll sideways in one row; a tap opens a bottom sheet "How should Molfar work?" with mode
  and permissions together, and the line "Applies to this chat. The next message uses it."
- States: disabled chips while a run is going (with a popover saying why), Assistant shows "soon" until #627.

### A2. A slimmer header
- Desktop: project switcher "Vertep ▾" › chat title (F5) · context meter · Inbox bell · ⋯. The project popup
  lists projects, "Move this chat here", "New chat here", "Project settings…" (first step of variant B).
- Phone: one row (≡ · project over title · Inbox · ⋯). The Chat|Project tab row and the strip go: project opens
  from the project name. Saves about 80 px (inventory 35).
- The second context ring in the composer goes; one meter in the header (inventory 20). Project context is said
  once, in the header (inventory 21).

### A3. The step ledger and Master view (the owner's wish 1)
- Where: inside each assistant reply, in place of the closed ChainOfThought fold (`thread.aui.tsx:663-669`,
  `chain-of-thought.tsx`).
- Steps view (default): one card per step group, in plain words: "Looked around" (reads and searches folded into
  one line with a count), "Changed the header" (the diff visible, not folded), "Checked the build · failed" with
  Retry. A step that waits for the person carries the approval itself (A4). Errors are named on the card.
- Master view: the same run as a monospace log: tool name, arguments, duration, tokens per model call (input,
  cached, output), with a link "prompt in Inspector →" that opens the Inspector filtered to this run.
- Toggle: "Steps / Master view" at the top of a reply's ledger. Owner (2026-12-14): the last choice sticks; a
  chat opened next shows the view that was picked last (one localStorage value, updated on every toggle).
- Data: everything needed is already in the stream (`streaming.ts` events, `runs.ts` parts). Step grouping is
  client code: consecutive read-only tools fold into "Looked around"; each write is its own step.
- The same marks show for other agent actions in the chat (memory saved, skill changed, checkpoint made) as small
  ledger lines, so the chat tells what happened without opening anything.

### A4. Approvals inside the step
- Today every approval is an ask card above the composer, far from the step that waits (`src/agent/tools.ts:1020-1039`,
  `AskBar.tsx`). Engine change: give the ask payload a `kind: "approval" | "question"` and the step's tool call id.
- The client draws an approval in the waiting step card: what will run or change, the diff or command, and
  Allow / Skip and explain / Allow edits in this chat. Questions stay in the AskBar.
- The sidebar keeps the amber "waiting" mark; the open chat's ledger card says "waiting for you".

### A5. Budget bar
- Today the engine has `run_budget` (a cost preview the agent calls before a big run, writes wait for a yes) and
  per-run spend in RunInfo, but no live cap. The bar shows spend so far against the run's estimate from
  `run_budget` when there is one: "80% of the estimate · $0.40 of $0.50", with Review (opens the ledger in Master
  view) and Stop. Without an estimate it shows nothing.
- Owner (2026-12-14): only the estimate, no hard cap.

### A6. Inbox split from memory
- The Mailbox leaves the Memory dialog (`MemoryPanel.tsx:690-699`) and becomes the Inbox bell in the header:
  proposals waiting for a yes, and chats that finished while the person was away. The memory badge stops counting
  finished chats (inventory 7).

### A7. Card-grid popups (the owner's wish 2)
- **Memory and skills**: a grid of cards: About you (N notes), <project> memory (N), Skills (N, M changed),
  My commands (N), Templates (N), Prompt inspector (last 50). A card opens its editor as a nested popup with
  search, rows and actions. Closing returns to the cards. Project ids show as titles (inventory 23).
- **Project settings**: the project page's sections (Instructions, Memory, Files, Skills, Checkpoints...) become
  cards in one popup with their current value; the full-page view and the pane go (inventory 25-27, 37).
  Editing project memory no longer throws the person out of the project.
  Owner (2026-12-14): the full project page goes. In the sidebar a project row gets a gear button that opens this
  settings popup; a plain click on the project expands its recent chats under it (like a folder), and a chat
  click opens that chat. The gear is always visible (not hover-only), so it works on touch.
- **Run settings**: the run bar chips (A1) are small popups of the same family.
- Shared component: `CardGridDialog` (cards with icon, title, value line) + `NestedDialog` (title, back, body),
  built on `components/ui/dialog.tsx`; bottom sheet under 768 px. Back closes the top popup only; Esc likewise.

### A8. Run report with Undo (from variant C)
- Under a finished reply: "Changed 3 files · memory +1 · 2 questions · $0.04 [What changed] [Undo]".
  Undo uses checkpoints where they exist (apps); for memory and skills it reverts through the confirmed tools.
  Where nothing can be undone, the button is not shown.

## Reused pieces
`components/ui/dialog.tsx`, `popover.tsx`, `command.tsx` (later Ctrl+K), `badge.tsx`; `code-diff.tsx` for diffs
in step cards; `Checkpoints.tsx` logic for Undo; `context-display.tsx` for the single meter.

## Keep (from the inventory's constraints)
Several chats run at once and the sidebar shows running / waiting / finished; one ask at a time; steering mid-run
stays; unsent drafts per chat; the page runs inside the shell's iframe; guide tips target `data-guide`
attributes: every moved control updates `guide/tips.ts` and the guide pages in `builtin-skills/vertep-guide/pages/`
in the same change (CLAUDE.md), then `bun scripts/skill-digests.ts`.

## Build order (each step a commit, pushed for the owner to try with `Molfar-Vertep.bat dev`)
1. F1, F2, F10 (confirm component), F8 toasts.
2. F3 per-chat permissions + new names, F4, F5, F6, F7, F9.
3. A1 run bar + A2 header (with #627's mode control), phone sheet.
4. A3 ledger with Master view, A4 approvals (engine `kind` field + tests).
5. A6 Inbox, A7 card-grid popups (Memory and skills first, then project settings).
6. A8 run report with Undo, A5 budget bar (estimate only).
7. Guide pages and handbook page `engine-agent.md` for every step above.

## Checks
- Per step: `bun run typecheck`, `bun run test`, `bun run build:client`, biome on touched files.
- UI: `ux-review` before building each part and before done; `browser-check` in dark, light and 390 px. The cloud
  has no browser, so the browser check runs on the owner's desktop or laptop; until then every step says
  "not checked in a browser".

## Open questions for the owner
Answered 2026-12-14: budget is the estimate only; Master view follows the last choice; the project full page goes
(gear opens settings, a click lists the project's recent chats). Long instructions edit in a full-screen nested popup.
None open.
