# #573: a character's own agenda (plan, 2026-12-02)

Status (2026-12-02, later): steps 1 to 4 are built on Roleplay branch `claude/agenda-573` (see `.fork/STATE.md`, "#573 a character's own plans BUILT"); step 5, the bench, is not run. Written as: plan, no code yet. Owner decisions of 2026-12-02: the sensor keeps it, in the call it already makes; a group or narrator chat can switch between "the people in focus (up to three)" and "everyone present"; Meanwhile is a later, separate step; `claude/user-away` (`userGone`) was rebased and merged first (Roleplay PR 243, in `main`, not yet in a release).

## What the four test chats show (read in the owner's workspace; the chats stay there, nothing is copied into a repo)

The test is a card the reply model writes before the story (`<vm_agenda>`: far / now / next / where I stand with the player), a regex that shows it dimmed and another that keeps only the newest in the prompt. Four chats carry it (a two-person scene, two single cards, a three-person group).

- It holds. `far` stays put for the whole chat (a career, a degree, a shop), `now` and `next` follow the scene, and the line about the player changes with the story. Zero extra calls; about 60 to 80 words a reply.
- It is not free of the old problem. In the two-person chat, `next` is about the player in all three samples taken (the character plans to back the player's character up, or to stay close to them); in the group chat all three characters' `next` is to get into the player's character's house. The prompt says "`next` is never seeking the player unless the story gave a reason of their own"; the model obeys only when the story gives it nothing better to do.
- It stalls. One single-card chat shows the same `next` (a routine errand of the shop) three replies in a row, which is right when nothing happened, but nothing tells the card to move on after a time.
- It is written by the reply model, so it costs reply tokens, depends on the preset and is invisible in the Dashboard; a chat that continues another does not carry it.

So the idea works, and what a bigger version adds is: it lives in the Dashboard (visible, editable, carried over, independent of the preset), it has structure (own threads with a goal, a horizon and a finish line) and the guards sit in code.

## Past work swept (so nothing is redone)

- #461 (open): a repeated demand loops through sensor `goal`, an open thread and the insert. The agenda must not become a second place for that loop: the guards below copy its lesson (a thing a character keeps asking is not a thread that stays fresh by itself).
- #401 (open): the sensor split into specialists. The agenda is one more key of the one call now; if #401 lands it becomes a specialist.
- #449 (closed): Meanwhile. Later step: an arc's clock could be moved by off-screen events. Not in this version.
- #450 (open): growth as a per-story layer through the inbox. Related but apart: growth changes who a character is; an agenda says what they want this week.
- #574 / #575: pairs of characters. An agenda may name another character; the pair line already tells how they stand.
- Roleplay `claude/user-away` (`userGone`): merged, the base for "all threads while the player is away".

## Design

### Data (in the snapshot, like threads, so a swipe restores it)
`snapshot.agenda[<character>] = [ thread ]`, up to 3 open threads per character (a closed one goes to the history list, 10 kept):

    { id: "g1", text, doneWhen, horizon: "today" | "week" | "arc", step,   // step: the very next own step, with where and when (at most 20 words)
      involvesUser: false,  // true when it is about the player's character; at most one open thread per character may be
      clock?: { size: 4 | 6 | 8, filled },   // arcs only, the same segments as World DM fronts
      origin: "card" | "story" | "player", born, touched, status: "open" | "done" | "dropped" }

A card seeds up to two threads for a character the first time they are on the Dashboard: `molfar_profile.goals` (`life` and `unfinished` become arcs, `shortTerm` a week thread, `career` an arc, `growth` and `relationships` not at all). A character with no profile (a narrator's cast) gets none; the sensor opens threads when the scene shows what they want.

### The sensor (one more key of the same call)
- A new optional key `agenda`, asked only while the switch is on, only for the characters that count (see "Whose"). The Previous state lists each such character's open threads (id, text, doneWhen, step) so the sensor updates, not reinvents. Report: `{ "<Name>": { "open": [ {id|null, text, doneWhen, horizon, step, involvesUser} ], "done": [id], "dropped": [id], "tick": [id] } }`, empty when the new messages change nothing. Cost: about 150 to 200 more input tokens and 60 to 150 answer tokens a call, measured before release.
- Rules in the prompt, short: a thread is what the character wants for themselves, not what the story wants from them; a new one only when the text shows a want that fits none of the open ones; `done` only when the text finishes it; `step` moves on when it was done or can no longer happen and stays when nothing happened; nothing about the player's character unless the thread is about them.
- Guards in code (the prompt asks, the code enforces; the lesson of #461 and of the four chats):
  1. At most 3 open threads a character, at most one with `involvesUser`; a second one is dropped and logged.
  2. A thread or step that names the player's character or says "user" while `involvesUser` is false is forced to `involvesUser: true` (so rule 1 applies).
  3. A new thread whose words overlap an open one by more than half is a re-statement: it updates the old one.
  4. Stagnation: a "today" thread untouched for 8 turns becomes "week", a "week" thread untouched for 30 turns is dropped as stale (to the history); nothing moves while the player is away unless the story moved it.
  5. A clock ticks at most once a turn, only on an arc, and a full clock does not close it: it shows "ready", the player or the story decides.
  6. The same step text for the same thread is not counted as progress.

### The reply
- A block "[Own agenda: <Name> wants ...; next: ...; this week: ...]" after the pair line, in words. The lead thread (today first, then week, then arc) always; all open threads of a character while `userGone` is set (the player's character is away) and a line "the people here follow their own agenda". Only a thread with `involvesUser` may mention the player. About 60 tokens a character; the room is a new reserve row "dashboard agenda" (`insertCeiling` and the engine's fallback table together, `docs/COUPLINGS.md`).
- A narrator card or a group: the characters in focus (up to three, as the reply's own blocks), or everyone present when the owner's switch says so.

### Whose (the owner's "1 and 2, switchable")
Setting "Agenda for": "the people in focus" (default; the speaker, or up to three the turn is about) or "everyone present". The sensor key and the reply block follow the same rule; the rest of the cast keeps its threads, they are only not updated or shown that turn.

### A switch and a log (the rule for everything under test)
- Settings > Dashboard > Agenda: the switch (off by default for the first release, said so in the CHANGELOG and the guide), "Agenda for", the two ages (8 and 30 turns).
- A log in the Dashboard settings, newest first, the last 60 lines: turn, who, thread, what happened (opened, stepped, done, dropped, ticked, demoted, expired, blocked) and why (the guard that fired, or "the text shows it"). It is the tool to judge the test chats.
- The owner's preset block `vm_agenda` stays as it is: with the Dashboard switch on, the two would say the same thing twice, so the guide says to turn the preset toggle off when comparing.

## UI plan (text, no mocks; walked with the ux-review skill before building, and again before done)

Words first (ux-review, "understand"): the player never sees the word "agenda". The box is **Own plans** (uk: Власні плани), with the hint "What this character wants for themselves, apart from you." A row says **Next step** and **Done when**; the horizons are **Today**, **This week** and **Long-term** (not "arc"); marks are **From the card**, **About you**, **Set by you**. The feature is called agenda in code, the log and the docs only.

Find: the Person tab of the Dashboard (the strip, the phone sheet and the full view), the box right after Quests, for the character already chosen in the switcher: no new place to learn. The journal box gets one line, "Wants: <lead plan>", under the thought. The switch and the scope live in the Dashboard settings with the other Dashboard switches; the box itself says "Own plans are off" and links to that setting when they are, so nobody has to guess.
Use: nothing to do for most players (off by default for the first release, on and automatic once chosen). Hand edit is optional: Add, Edit, Done, Drop, "about you".

Layout variants (one line each, pick marked):
- A (pick). A Box "Own plans" under Quests, 1 to 3 rows. Same look as Quests and the notebook, nothing new to learn; costs vertical space on the narrow views, where it sits behind the existing Person scroll.
- B. A second tab inside the Quests box ("Quests | Own plans"). Saves space, but hides the new thing behind a tab nobody opens, and mixes the story’s threads with a person’s own.
- C. Only the journal line, no box. Cheapest, but nothing to edit, no horizon, no clock.

Reused: `Box`, `TitleBar`, the thread rows and add form of `dash-threads.tsx`, the fronts clock segments of the World DM panel, the dialog and the overlay-route pattern of `dash-relations.tsx` (an edit is a record in the notes overlay anchored to the message key, so a re-read keeps it and a swipe takes it off). New: only the row layout (a horizon chip, two short lines and marks) and the settings group; the existing thread row has no horizon, no done-when and no clock.

Each row: horizon chip, the text, Next step, Done when, marks, the clock of a long-term plan. Controls: Edit (text, done when, horizon, about-you switch), Done, Drop; Add at the foot opens the same form. A button that commits (Save) is the filled one, Cancel is ghost.

States: off (one line and the link); on and empty ("The sensor writes this as the story shows what <name> wants." + Add); one to three plans; finished ones behind "Show finished"; a character in a group with no plan yet; the log in the settings; saving (the pair editor’s "Saving…"); an error in plain words above the Save bar. Phone: rows stack, the form is a bottom sheet, targets 40 px, no hover-only control. Ukrainian strings checked at 390 px.

Kept: nothing existing is removed or moved; Quests and the journal stay as they are.

## Build order (each step ships green)
1. Data and sensor: the snapshot field, the card seed, the sensor key and rules (a new default sensor prompt version only when the switch is on: the key is asked in an addendum like `USER_GONE_RULE`, so no past-default churn), the guards and the log, tests with scripted reports and a replay of the guard cases above.
2. The reply block, the reserve row, `userGone`, tests.
3. The route for hand edits, the Agenda box, the journal line, the settings (switch, scope, ages, log), strings in `en` and `uk`, `ux-review` and a browser run (dark, light, 390 px, Ukrainian).
4. Docs: Roleplay guide page and Help article, CHANGELOG, DATA-FORMATS, COUPLINGS; here the handbook page and STATE.
5. A bench: the sensor with the agenda key on invented scenes (cost in tokens, how often a model reports a sensible thread, how often a guard fires) on the owner's usual models; the owner's four test chats are not sent anywhere unless he says so.

## Open points
- Seeding more than from `goals` (for example from the card text by one model call) is out of this version.
- The preset `vm_agenda` and this feature overlap on purpose, for comparison; when the Dashboard one proves itself, the preset block can go.
- Off by default for the first release; the owner decides when it becomes default.
