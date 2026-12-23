# Meanwhile: life off screen (the rules, the routes, one model call per pass; Litopys reads the events as facts)
Verified at: molfar.vertep-roleplay 169f30b4 (branch claude/dm-scenes, after 4.204.2) for what a card says of an absent person (`cardLines`), read in code; molfar.vertep-roleplay c821567c (main, Roleplay 4.169.0); rumours, proof, news letters and the feed (#449 round 2) at molfar.vertep-roleplay branch claude/rumours-449; the model row at molfar.vertep-roleplay branch claude/model-sources-509

## What it does
- People who are not in the scene act while time passes, and what they did becomes knowledge (#449). M1a is the rules as pure exported functions; M1b adds the routes (`handleRoute`), one model call per due pass, a log, and the World sheet's card with the switch. M2a: Litopys reads the kept events as facts for each reply (below). The journal line (M2b), letters and Social are not built.
- Design and decisions: engine repo `.fork/handoff/meanwhile-449/DESIGN.md`.

## Owners
- `plugins/meanwhile/plugin.js` `cleanEvent`: one event from the model's object, or the reason it fails. Nothing is repaired.
- `plugins/meanwhile/plugin.js` `buildEvents`: numbers the survivors (`m1`...), at most `k`, drops a repeated `what`.
- `plugins/meanwhile/plugin.js` `registryIndex`, `presentIds`: the registry's entities with merges followed; who stands in the scene: through the Dashboard's `personIds`, then by name, alias or id in plain lower case.
- `plugins/meanwhile/plugin.js` `dueReason`: whether a pass is due: switch on, not in a fight, at least `minReplies` replies after the cursor, then a new scene (`scene.new` in a Dashboard snapshot after the cursor) or a story-clock jump of `clockHours`.
- `plugins/meanwhile/plugin.js` `reconcile`, `dropUndone`, `recordPass`: rollback by message key; the cursor goes back to the newest pass still on the line.
- `plugins/meanwhile/plugin.js` `buildPrompt`, `parseEvents`: the request text (lists capped) and the reader of the answer.
- `plugins/meanwhile/plugin.js` `factDraft`: the Litopys fact an event becomes; `spoilerView`: what the panel may show.
- `plugins/meanwhile/plugin.js` `cleanConfig`, `cleanState`, `emptyState`.
- `plugins/meanwhile/plugin.js` `handleRoute`, `runRoute` (two passes: ask, then read the answer; one retry for an empty, cut-off or rate-limited answer), `stateRoute`, `configRoute`, `gatherInput` (what a pass reads), `modelFor` (the model chain), `settle` (rollback on every read).
- `plugins/meanwhile/plugin.js` `planRumours`, `rumourTasks`, `rumourTexts`, `applyRumours` (S3): the code's rolls (spread, twist, birth, truth, fade) before the call, the lines asking the model for the words, the words read back, the state after; `tiesOf`, `factCandidates`: who may tell whom, and the Litopys facts a rumour may be about (read only); `reconcileRumours`, `cleanRumour`, `rumourView`: rollback, the stored shape, what the panel may show.
- `plugins/meanwhile/plugin.js` `newsOf`, `markTold`, `newsRoute`, `toldRoute` (M3): what a card that is away could write the player about (`GET /meanwhile/news`), and the mark that a letter told it (`POST /meanwhile/told`).
- `plugins/meanwhile/plugin.js` `feedOf`, `writeFeed` (M4): the data file `<data>/meanwhile/feed.json` for Social, rewritten after a pass, a rollback and a config change.
- `plugins/litopys/plugin.js` `meanwhileRumours`: a rumour's versions as facts `mr:<id>:<n>` for the carriers, and the suspicion a true version brings; laid by `withMeanwhile` with the events.
- `src/lib/meanwhile.ts` `triggerMeanwhile`: the pass after a reply, called from `src/lib/store.ts` after the World DM run; the switch is remembered ten minutes so a chat with it off makes no plugin call. `src/components/world/world-meanwhile.tsx` `MeanwhileCard`: the card in the World sheet and the World section's Overview (mounted in `world-controls.tsx`).

## Data
`meanwhile/config.json` and `meanwhile/state/<chatId>.json` (events, passes, log, usage); shapes in Roleplay `docs/DATA-FORMATS.md`, "Meanwhile". The pass reads `dashboard/state/<chatId>.json` (snapshots, `personIds`), `registry/<chatId>.json`, `world/state/<chatId>.json` (fronts, people and `regIds`) and the chat files.

- `src/components/world/world-meanwhile.tsx`: the card's "Meanwhile model" row (a picker that writes `model` through `PUT /meanwhile/config`; empty = the chain below), added for Molfar.Vertep#509 (Roleplay claude/model-sources-509).

## When a model is called
One call per due pass under the key `meanwhile` (`meanwhile_retry` for the one retry: an empty answer, a rate limit, or an answer cut in the middle of its list, the last with 6000 tokens), model from `modelFor`: its own, the World's, the sensor's, Litopys', the chat's, the app's. `max_tokens` 1500, 6000 on the retry; no reasoning field.

## How the events reach a reply (M2a)
- A plugin cannot call another, and a second writer of `litopys/chats/<id>.json` would skip `saveChatFile`, so the events are never stored there. `plugins/litopys/plugin.js` `meanwhileFacts` reads `meanwhile/state/<chatId>.json` (only while `meanwhile/config.json` has `enabled: true`; active events, the newest 30) and builds facts with id `mw:<event id>`, `knownBy` = canonical names of who and witnesses (never the player's), `secret` for a secret event; `withMeanwhile` lays them over the record in memory.
- Call sites in Litopys: `llmRequest` (the reply; a chat with no record yet gets a blank one), `firedRoute`, `traceRoute`, `carriesRoute`. `castKnowledgeFor` skips an event nobody in the scene knows, so a narrator is not told it.
- Who gets one is the ordinary rule of `buildInsert`: a reply by a person who knows, or a reply that voices several when someone who knows is in the scene (Dashboard `present`). A swipe marks the event undone in the Meanwhile state and the next read drops it, so the fact leaves with it.
- Not read by the Dashboard's leak check, not listed in the Library's Facts tab or the "Who knows" map.

## The character's journal (M2b)
A stored journal line was NOT built (it would spoil secrets in a panel the player reads, needs a second writer of `dashboard/state`, and repeats the Litopys fact). Instead the wide Dashboard's `JournalBox` reads `/meanwhile/state` and lists the events whose `who` names the focused character (`awayEvents`: equal names or equal first word), as the spoiler setting allows (Nothing: no section). The phone Dashboard has no Journal box.

## Flow
1. After a reply `triggerMeanwhile` asks (only with the switch on, one pass at a time per chat); `dueReason` decides from the Dashboard's snapshots. A failed pass waits ten minutes (`lastFailAt`), "Run a pass now" (`force`) skips the wait.
2. `gatherInput` -> `buildPrompt` -> model -> `parseEvents` -> `buildEvents` -> `recordPass` and a log line.
3. Every read first calls `settle` (`reconcile` on the chat's line, then `dropUndone`).

## If you change X, also touch Y
- Event fields or effect types: `cleanEvent`, `cleanEffect`, the prompt's rules in `SYSTEM`, `spoilerView`, `factDraft`, Roleplay `docs/DATA-FORMATS.md`.
- Who may take part: the checks in `peopleList` and the "player never knows" line in `factDraft`; `test/rp-meanwhile.test.ts` guards both.

## Rumours (S3), letters (M3), the Social feed (M4)
- One model call a pass still: `runRoute` rolls the rumours first (`planRumours`, `host.random` in tests, else `Math.random`), stashes the plan, puts `rumourTasks` into the request, and after the answer `applyRumours` keeps only the steps whose words came back. A plain hop passes the teller's own words; a twist and a birth need the model's.
- Chances (of 100): spread public 60, local 45, secret 25 a carrier a pass, at most 2 hops a rumour a pass; twist 30 a hop; birth 35 a pass (one at most, when a candidate has a teller out of the scene); truth true 55, twisted 30, false 15; fade after 4 quiet passes; 6 rumours, 12 carriers.
- A carrier in the scene does not spread; nobody in the scene hears; never the player's character. Every roll goes into the log entry's `rumours.rolls`.
- In a reply (`meanwhileRumours`): a version is a fact known to its carriers, `rumour: true`; `factLineOf` writes it as hearsay for one voice and adds "(untrue)" / "(garbled)" for a reply that voices several; the "who knows what" note skips rumour facts. A carrier of a true version is laid into `suspectedBy` of the `about` fact (`mw:m3` or `f12`), in memory.
- Letters (M3): the client asks `GET /meanwhile/news`, `candidatesFor` puts news after the idle chats, the Letters plugin reads the item itself (`newsItem`, read only) and refuses with `no-news` when it is gone, secret or not the card's; after a letter the client posts `/meanwhile/told`, and the overlay adds the player's name to the event's knowers or to the told version's.
- Feed (M4): local and public events and rumours not about a secret, the newest 50 of all chats; Social's profiles plugin copies the items for its profiles (Social page `social-profiles-import`).

## Traps
- A person in the scene is found through the Dashboard's `personIds` (name to registry id) first, then by name or alias in plain lower case; a name the Dashboard never resolved and the registry spells otherwise is missed.
- The per-card switch is `offCards` (card ids) in `meanwhile/config.json`, global to all chats; no card field was added. A card character's `goal` is empty (the Dashboard journal is not read yet), so the model sees the name and, for a person who is not the card's main character, up to 140 characters of what the card says of them (`cardLines`, a copy of the World's).
- `inCombat` is never passed: a fight does not stop a pass yet.
- An event's `where` may be free words; only an `l#` id is checked against the registry.
- `reconcile` marks events `undone` and keeps them: the caller must retire their facts, then call `dropUndone`, or the facts outlive the swipe.
- A model that thinks can answer with nothing or stop in the middle of the list; both are asked once more with more room.
- The World DM's note about a person (`now`) stays as it was until the DM runs again, so a person can be replayed in the same moment. Giving each person their newest off-screen event too was tried on 2026-11-28 and did not lower replays (13% against 12.7% of about 240 events each), so it was left out.
- The prompt offers no `item_moved`: it lists no things, so an item id could only be made up and the whole event was dropped. The code still accepts one.
- An effect that changes a person (`npc_moved`, `injury_healed`) takes someone in `who` or `witnesses`; before Roleplay 4.169.0 only `who`, which dropped "the herbalist sets his leg".
- Nothing applies the effects yet: they are kept with the event and shown only under the Everything spoiler setting.
- A pass needs Dashboard snapshots; a chat with the Dashboard off is never due (`no-dashboard`).

- The plan of a pass is stashed between the two halves of the route; a state that changed in between (a swipe) is settled again before the plan is applied, and a hop to someone who already carries the rumour is skipped.
- A rumour about a Litopys fact names the fact by id (`f12`): a fact the worker later supersedes keeps the rumour pointing at the old id (its suspicion then lands nowhere).
- `writeFeed` reads every chat's state file after each pass: fine for tens of chats, not built for thousands.

## Tests that guard it
`test/rp-meanwhile.test.ts` (the checks, `dueReason`, rollback, state and config, the prompt and the reader, the fact and the spoiler view), `test/rp-meanwhile-routes.test.ts` (a pass end to end on a fake host: retry, log, cooldown, rollback, spoilers), `test/rp-meanwhile-client.test.ts` (the trigger, the cached switch, the card's lines, both languages), `test/rp-meanwhile-rumours.test.ts` (the rolls, the words, rollback, the view, a pass end to end), `test/rp-meanwhile-rumour-memory.test.ts` (rumours in a reply, the suspicion), `test/rp-meanwhile-letters.test.ts` (news, the letter, told, the feed).

## Not verified
- The owner's own chats with the 2026-11-28 changes. `.fork/bench/meanwhile.ts` (engine repo) runs the real route over several passes on an invented story with real models. An older bench with five models on an invented world (22 calls, English and Ukrainian) is in the engine repo `.fork/handoff/meanwhile-449/bench/`: every answer parsed, 53 of 53 events passed the rules, no one in the scene or the player in `who`; one empty answer from a reasoning model.
- The prompt's size: an estimate of about 4 characters a token, 544 to 558 tokens on the test input, not measured with the inspector.
