# #449 round 2: rumours (S3), what suspicion still lacks (S2), letters (M3), the Social feed (M4)

Written 2026-11-29. Owner's answers (AskUserQuestion, 2026-11-29): all four pieces in this round; the player starting a
rumour comes later; the player sees rumours like Meanwhile events (the same spoiler setting, default Hints); the leftovers
branch was merged first (Roleplay 4.170.0). Round 1 (S1, M1, M2) is in `DESIGN.md` beside this file and in the handbook page
`roleplay-meanwhile.md`.

## What already exists (do not rebuild)
- Suspicion per fact (#416): Litopys facts carry `knownBy` and `suspectedBy`; the chapter worker adds names with
  `{op:"knows", id, knownBy|suspectedBy}`; the reply's "Who knows what" note says a suspect may hint or probe, never act as if
  certain; `factLineOf` marks a suspected fact; the Library's "Who knows" map shows a question mark.
- Off-screen events reach replies as facts laid over the Litopys record in memory (`meanwhileFacts`, id `mw:<event id>`).
  The Meanwhile plugin never writes Litopys files; it may read them.

## S3 rumours

### Shape (`meanwhile/state/<chatId>.json`, new list `rumours`)
`{ id: "r1", about: "m3" | "f12", aboutText, subject: person id, source: person id, truth: "true" | "twisted" | "false",
   text, carriers: [{ who, from, text, key, at }], born: { key, at }, lastSpreadKey, status: "active" | "faded" | "undone" }`
- `about`: a Meanwhile event (`m#`) or a Litopys fact (`f#`, read from `litopys/chats/<id>.json`, read only).
- `text`: the version the source tells. A carrier keeps the version they heard (`carriers[].text`), which a twist may change.
- Every carrier entry is tied to the pass key it happened in, so a swipe takes back births and hops like events.

### When things happen (all inside the existing pass: still ONE model call per pass)
Order in a pass: code rolls first, then one call carries the events and the rumour texts the rolls asked for.
1. **Spread (code, no model):** for each active rumour, each carrier rolls once; on a hit the rumour passes to one tie of the
   carrier who has not heard it. Chance: public 60, local 45, secret 25 (the `about`'s visibility; a Litopys fact: 45, a secret
   fact 25). Ties: people who appear together in an active event (who or witnesses), or who are both knowers of one fact.
   Nobody in the scene, never the player's character. At most 2 hops a rumour a pass.
2. **Twist (code rolls, model writes):** each hop rolls 30 to twist; a twisted hop asks the model for a changed version.
3. **Birth (code rolls, model writes):** at most one a pass, chance 35, when there is a candidate: an active event that is
   local or public, or a secret event or Litopys secret fact with a knower out of the scene. Source: a knower out of the
   scene. Truth rolled: true 55, twisted 30, false 15. The model writes the source's words for that truth.
4. **Fade (code):** a rumour with no hop in 4 passes fades. At most 6 active rumours, 12 carriers each.
Every roll goes into the pass's log with its number (owner's rule: a log of who, why, dice).
If the model leaves out a requested text, that birth or twist is dropped and the log says so; nothing is invented by code.

### Model request (added to the pass prompt only when a roll asked for it)
"Rumours to write" lines: `new r?: about m3 ("<what>"), told by p2, truth: twisted -> write what p2 says, changing one
important detail` / `twist r1 (now: "<text>") passed from p4 to p5 -> write what p5 heard, one detail changed`. Answer gains
`"rumours":[{"id":"new"|"r1","text":"..."}]`. Text 12 to 200 characters, the story's language.

### How it reaches replies (Litopys overlay, like `meanwhileFacts`)
- Each carrier group of one version becomes a belief-like fact `mr:<rumour id>:<n>` with `rumour: true`, `knownBy` the carriers
  of that version, `holder` text, `prov` the teller. `factLineOf`: in a carrier's own reply "X has heard a rumour (from Y), not
  sure it is true: ..."; in a reply that voices several, the same plus "(untrue)" or "(garbled)" when it is not true.
- S2 link: a carrier of a TRUE rumour is laid into `suspectedBy` of the `about` fact (Meanwhile event or Litopys fact) in
  memory, unless they know it; a carrier whose teller "can prove it" (below) is laid into `knownBy`.

## S2 leftovers
- **"Can prove it":** `provenBy` on a Litopys fact (names), beside `suspectedBy`. The chapter worker's KNOWING rule asks for it
  ("holds proof: a letter, a photo, a witness"), the `knows` op takes `provenBy`; `factLineOf` and the "Who knows what" note say
  "(X can prove it)"; the Library's fact editor edits it like `suspectedBy`; the map shows a distinct mark. Data format change:
  Roleplay `docs/DATA-FORMATS.md`, Litopys facts.
- **Per-turn updates** ("notices" / "is told" from the Dashboard sensor every turn): NOT built in this round. Every reply's
  sensor prompt would grow and the sensor cannot name Litopys facts by id. The chapter worker updates suspicion at each scene's
  end, and rumours now move it off screen. To be decided after the owner plays with this round (issue comment).

## M3 letters
- A card character who is away and is in `who` or `witnesses` of a local or public event, or carries a rumour, becomes a letter
  candidate with `why: "meanwhile"` (`candidatesFor`, after idle ones; same limits, switch and cooldowns as every letter).
- The letters plugin reads the event or rumour from `meanwhile/state/<chatId>.json` (read only) and asks for a short note that
  tells the player about it in the character's voice (a rumour as hearsay). Never a secret event.
- Once the letter is written the event or rumour is marked `toldUser: <letter id>` by a Meanwhile route the client calls
  (plugins cannot call each other); from then the overlay adds the player's name to the fact's `knownBy` (or `suspectedBy` for
  a rumour that is not true). A letter deleted unread changes nothing back (the player did not read it, but it is simpler to
  keep: the issue comment says so).

## M4 Social feed
- Roleplay writes `meanwhile/feed.json`: the newest 50 public and local events and public rumours of all chats with Meanwhile
  on, each `{ id, chatId, at, kind: event | rumour, text, people: [names], cardIds, visibility }`. Never a secret event, never a
  rumour about one. Written by the Meanwhile plugin after each pass and on rollback.
- Social adds the path to `manifest.reads` (the user grants it once, like the import paths) and a switch per profile linked to
  a Roleplay card ("Hears news from Roleplay", off by default). A Social character who is that card, or whose card is among
  `cardIds`, may start a forum topic or a messenger line about one feed item, through the existing post flow (one per item,
  cap per day). Secret never enters; the feed holds none.

## UI plan (text; no mocks; ux-review before and after)
- **World sheet > Meanwhile card** (`world-meanwhile.tsx`): a "Rumours" fold under the events. Switch "Rumours spread"
  (config `rumours`, on by default; the whole of Meanwhile stays off by default). Rows: Nothing setting: no fold;
  Hints: "A rumour about <subject> is going round · N heard it"; Everything: the text, a truth chip (true / garbled / false),
  the source, the carriers in order with who told whom, and each version. The pass log lines gain the rolls (spread, twist,
  birth, fade with their numbers). Phone: the same fold, rows wrap, no table.
- **Library > Who knows map**: a cell of someone who only heard a rumour shows "~" with a tooltip "heard a rumour"; a cell
  with proof shows a filled mark with "can prove it". Legend line under the map gets both.
- **Library > fact editor** (`ledger-facts.tsx`): "Can prove it" names field next to "Suspects".
- **Letters**: a meanwhile letter looks like any letter; its inbox row says "news" instead of "a note".
- **Social profile**: one switch "Hears news from Roleplay" on a profile imported from a Roleplay card; the Updates/permissions
  dialog lists the new read path.

## Order and checks
S3 + S2 (one Roleplay branch `claude/rumours-449`), tests in `test/rp-meanwhile*.test.ts`, then M3, then M4 (Roleplay and
Social). Each: typecheck, targeted tests, browser check (dark, light, 390 px), one real-model run with
`.fork/bench/meanwhile.ts` extended to report rumours. Guide pages `meanwhile` and `litopys`, Help articles, handbook pages
`roleplay-meanwhile`, `roleplay-litopys`, `roleplay-letters-mailbox`, a Social page.

## ux-review, before building (2026-11-29)
- **Find:** rumours come from the same pass as the events, so they sit in the same card: World sheet (and the World section's
  Overview) > Meanwhile, between the Events fold and the Log fold. Two steps from the chat: World button, scroll to Meanwhile.
  The switch sits right under the Meanwhile switch, shown only while Meanwhile is on (like the spoiler row).
- **Understand:** switch "Rumours spread" with the `info` text: "People pass on what they heard of off-screen events and kept
  secrets. A rumour may change on the way, or be false. One pass of Meanwhile, no extra model call." Fold summary when closed:
  "2 going round · 7 heard" (or "None yet"). Hints rows say who it is about and how many heard it; the truth chip says
  "true" / "garbled" / "false" in words, never colour alone.
- **Use:** default on (Meanwhile itself is off by default), nothing to set. The log says each roll with its number.
- **Components:** `src/components/ui/section.tsx` (the card), `ui/setting-row.tsx` `SettingRow` (with `info`), `ui/switch.tsx`,
  `ui/fold.tsx` `Fold flat` (same as Events and Log), text sizes `text-caption`. Map: `src/components/library/ledger-knowledge.tsx`
  (cells), its legend. Fact editor: `ledger-facts.tsx`, a second names field built like Suspects (label, input, hint).
- **States:** Meanwhile off: no rumour rows at all; on with the rumour switch off: the fold shows "Off"; on, no rumours: "None
  yet: a rumour can start after a pass that kept an event"; Nothing spoiler: the fold is hidden like the events' text; Hints;
  Everything; a faded rumour shown muted with "faded"; an undone one gone. Phone 390: rows wrap, chips wrap below the text.
- **Variants considered:** (A) a fold in the Meanwhile card (picked: same spoilers, same log, one place); (B) its own card in
  the World sheet (one more card in a long sheet, and the switch would live apart from the pass that drives it); (C) rumours
  mixed into the event list with a marker (shorter, but a rumour has carriers and versions, an event does not).
