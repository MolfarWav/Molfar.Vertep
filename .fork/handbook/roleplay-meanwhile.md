# Meanwhile: life off screen (the rules, the routes, one model call per pass; Litopys reads the events as facts)
Verified at: molfar.vertep-roleplay branch `claude/issue-sweep-2` (4.233.0) for the spread by relation and talkativeness (`tieFactor`, `talkFactor`, #564), read in code and by tests, no real model; molfar.vertep-roleplay bd488088 (main, Roleplay 4.218.0) for rumours round groups and places, read in code, by tests, in a browser with a fake model and with three real models; molfar.vertep-roleplay 147277d1 (main, Roleplay 4.212.0) for the news queue, the window and "who has heard of it", read in code, by tests, in a browser with a fake model and with three real models; molfar.vertep-roleplay 48390c8d (main, Roleplay 4.209.0) for meetings, the mood effect and what an absent person agreed to (#675), read in code, by tests, in a browser with a fake model and by a bench of the meeting on three real models; molfar.vertep-roleplay 5e260a68 (main, Roleplay 4.208.0) for own plans, effects and who an absent person is (#675), read in code, by tests, in a browser with a fake model and by a bench of the plan step on three real models; molfar.vertep-roleplay 169f30b4 (branch claude/dm-scenes, after 4.204.2) for what a card says of an absent person (`cardLines`), read in code; molfar.vertep-roleplay c821567c (main, Roleplay 4.169.0); rumours, proof, news letters and the feed (#449 round 2) at molfar.vertep-roleplay branch claude/rumours-449; the model row at molfar.vertep-roleplay branch claude/model-sources-509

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
- `src/lib/meanwhile.ts` `triggerMeanwhile`: the pass after a reply, called from `src/lib/store.ts` after the World DM run; the switch is remembered ten minutes so a chat with it off makes no plugin call. `src/components/world/meanwhile-window.tsx` `MeanwhileWindow` (Now, Rumours, Settings, Log), `meanwhile-text.ts` (its words). It opens from the chat's Tools (`chat-tools.tsx`), the Dashboard's `MeanwhileBox` (`src/components/dashboard/dash-meanwhile.tsx`: the open Dashboard, the Quests tab, a pin of `dash-pins.tsx` that is off by default), the DM sheet, the World page, and the button of a reply that told news (`src/components/chat/meanwhile-note.tsx`). Every place renders its own window inside its own tree, because the open Dashboard traps the focus.

- `plugins/meanwhile/plugin.js` `rollPlan`, `leadPlan`, `planTask` (#675): one absent person with an open plan of their own a pass, never the same twice in a row when there is a choice; a roll of 100 (up to 50 the step works out, up to 75 it meets trouble, above that nothing); the line that asks the model to write it. The answer marks one event with `plan: true` and `next`; `buildEvents` turns that into `plan { who, id, outcome, got, next }`.
- `plugins/meanwhile/plugin.js` `byPerson`, `tieWords`, `whereabouts`, `cardAbout`, `cardGoal` (#675): who an absent person is for the pass: a sentence of the card, what they want (their Dashboard plan, else the profile's goals), three closest ties, where an off-screen move left them until the scene shows them again.
- `plugins/meanwhile/plugin.js` `effectsView` (#675): the effects with names and "counted" for the card, only under Everything.
- `plugins/meanwhile/plugin.js` `standing`, `meetPairs`, `rollMeeting`, `meetTask` (#675): where events left each absent person (forgotten once the scene shows them), the pairs at one place with no event together lately, one pair a pass and its roll (up to 60 they meet), the line that asks the model to write it. The log entry's `meet` has who, where, the roll and whether it was written.
- The agreements themselves belong to the Dashboard (`roleplay-dashboard.md`); Meanwhile holds the switch (`agreements` in its config), tells the pass what an absent person agreed to (`agreed`), and gives the card the number of open ones.

## Who counts the effects (#675)
Meanwhile writes no other plugin's file. An event made while `effects` is on carries `applies: true`; each reader counts it once at the reading it does anyway and keeps the number of the last one (`mwSeen`) in its own rewindable state.
- `plugins/world/plugin.js` `applyOffscreen`: `front_clock` moves the front one segment. `offscreenInput` tells the DM what happened, never a secret event; the DM itself updates the records of who moved or healed.
- `plugins/relations/plugin.js` `applyOffscreenPairs`: `relation` as a pair event (closer +6, cooler -6, break -20), both sides, not a side set by hand. `applyOffscreenPlans`: the step, the clock of a long plan, a line in `agendaLog`.
- `plugins/relations/plugin.js` `applyOffscreenMoods`: `mood` sets the absent person's mood and what it came from (`chars[name].moodFrom`; for a secret event only that they keep it to themselves). The first reading that finds them in the scene clears the cause.
- `npc_moved` is read back by Meanwhile's own next pass (`whereabouts`).

## Data
`meanwhile/config.json` and `meanwhile/state/<chatId>.json` (events, passes, log, usage); shapes in Roleplay `docs/DATA-FORMATS.md`, "Meanwhile". The pass reads `dashboard/state/<chatId>.json` (snapshots, `personIds`), `registry/<chatId>.json`, `world/state/<chatId>.json` (fronts, people and `regIds`) and the chat files.

- `src/components/world/meanwhile-window.tsx`: the "Meanwhile model" row of its Settings tab (a picker that writes `model` through `PUT /meanwhile/config`; empty = the chain below), added for Molfar.Vertep#509 (Roleplay claude/model-sources-509).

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

## News into the scene (the queue)
- Why: most events never reached a prompt, above all in a chat with one card, since a fact waits for a knower to speak. With the facts alone 3 of 60 replies told the news; with the queue 60 of 60 (three models, English and Ukrainian; 5 of them only a part). No secret came out in 36 replies.
- `plugins/meanwhile/plugin.js` `llmRequest` (priority 36: before `agents`, 40, which puts the roles of the request right): `settleOffers`, then the offer already made to this reply (a swipe gets the same one) or `pickNews`; `newsBlock` is the note, placed before the newest message that is not a system one.
- `newsCandidates`: the way it can come: `witness` (somebody here took part or saw it), `hearsay` (a carrier of the rumour), `murmur` (the talk of this place, or of a group at home here), `trace` (this place), `word` (somebody away who knows the player), `talk` (public). Somebody asleep brings nothing. A secret only when the player pulled it.
- `pickNews`: pulled, then the hold for a fight or an intimate scene, then retry, asked (the player's own line names somebody in it), then the gap and the dice (`NEWS_RATES`: usual 3 and 60, rare 8 and 40). `rollFrom` makes the roll out of the reply's key, so a swipe rolls the same.
- An offer is tied to the key of the reply BEFORE the one it is made to. The verdict is the sensor's: `plugins/relations` `newsOffered`, `newsRule`, `snapshot.news`; with no word from it `soundsIn` compares the words. Two tries, then it stays off screen; 40 replies old, it is let go.
- `actRoute` (`POST /meanwhile/act`): pull, fade, yes, back, drop, restore, without (write the reply again with no news), apart (this person is not the player).
- The reserve is 420 tokens (`insertCeiling`, and `hookInsertTable` of the engine plugin); an ordinary note took 160 to 185. The chat's Prompt board can switch it off (`plugin:meanwhile`).
- An event may carry an earlier one on (`continues`, at most three steps); only the last of a chain is offered, with a line of what came before.

## If you change X, also touch Y
- How an offer is tied to a reply: `replyBefore` here and `newsOffered` in `plugins/relations` (Roleplay `docs/COUPLINGS.md`, "News from off screen").
- Event fields or effect types: `cleanEvent`, `cleanEffect`, the prompt's rules in `SYSTEM`, `spoilerView`, `factDraft`, Roleplay `docs/DATA-FORMATS.md`.
- Who may take part: the checks in `peopleList` and the "player never knows" line in `factDraft`; `test/rp-meanwhile.test.ts` guards both.

## Rumours (S3), letters (M3), the Social feed (M4)
- One model call a pass still: `runRoute` rolls the rumours first (`planRumours`, `host.random` in tests, else `Math.random`), stashes the plan, puts `rumourTasks` into the request, and after the answer `applyRumours` keeps only the steps whose words came back. A plain hop passes the teller's own words; a twist and a birth need the model's.
- The spread roll (#564): `planRumours(..., tie, talk)` multiplies the visibility's chance by the teller's talkativeness (`talkFactor`: 0.5 + the card's introvert_extrovert spectrum / 100, 1 with none) and the warmest tie the teller has to a possible listener (`tieFactor`: from the Dashboard edge's feel and ties, 0.4 to 2), clamped to `SPREAD_MIN`..`SPREAD_CAP` (5..95); the listener is then drawn by tie weight (`pickWeighted`, the same draws as before when the weights are equal). `gatherInput` builds both from `last.edges` and the cards' `molfar_soul` spectra; the roll log adds base/talk/tie when the chance changed.
- Chances (of 100): spread public 60, local 45, secret 25 a carrier a pass, at most 2 hops a rumour a pass; twist 30 a hop; birth 35 a pass (one at most, when a candidate has a teller out of the scene); truth true 55, twisted 30, false 15; fade after 4 quiet passes; 6 rumours, 24 carriers, 4 circles.
- A carrier in the scene does not spread; nobody in the scene hears; never the player's character. Every roll goes into the log entry's `rumours.rolls`.
- In a reply (`meanwhileRumours`): a version is a fact known to its carriers, `rumour: true`; `factLineOf` writes it as hearsay for one voice and adds "(untrue)" / "(garbled)" for a reply that voices several; the "who knows what" note skips rumour facts. A carrier of a true version is laid into `suspectedBy` of the `about` fact (`mw:m3` or `f12`), in memory.
- Letters (M3): the client asks `GET /meanwhile/news`, `candidatesFor` puts news after the idle chats, the Letters plugin reads the item itself (`newsItem`, read only) and refuses with `no-news` when it is gone, secret or not the card's; after a letter the client posts `/meanwhile/told`, and the overlay adds the player's name to the event's knowers or to the told version's.
- Feed (M4): local and public events and rumours not about a secret, the newest 50 of all chats; Social's profiles plugin copies the items for its profiles (Social page `social-profiles-import`).

## Rumours round groups and places (#564)
- Why not only `members`: neither the World DM's prompt nor its answer has the field, so it is filled by hand or by the cast deck, that is almost never. So `circlesOf` finds who belongs in code: `members`, a card tag `group:`/`faction:`, a person's record that names the circle or the other way round (`namesCircle`: every word of the name in one sentence, a one-word lower-case name does not count), and for a place whoever `standing` leaves there.
- `planRumours` with `circles` and `scenePlace`: one roll a rumour a pass (`CIRCLE`: public 55, local 35, a secret has no chance at all) for one carrier and one circle of theirs; `tells` is the hit, `joins` are people of a circle who have not heard yet and are not in the scene (no roll). Who heard it in a circle has `via` and does not roll alone: one of them speaks for the circle. The place the scene is in is not told (the player would have been there); the person the rumour is about never hears it.
- Hearers become ordinary `carriers`, so letters, the feed, suspicion and the knowledge map need nothing new. Litopys writes `heardBy` ("people of X") for a reply that voices several.
- `places` of a circle is kept in the rumour (`circles[].places`), so the reply hook reads no world file.
- A changed version: the model is asked for a GARBLED one that contradicts the words. "One detail changed" gave back the same words or only added to them; the same words now keep the truth they had (`toldTruth`).
- Switch: config `rumourCircles`, on by default; off, a stored circle is not overheard either.
- Measured on three real models (an invented story, en and uk): the words for a place came back 18 of 18, really changed 16 of 18; a rumour overheard at the place reached the reply 30 of 30 (5 of them partly by the judge), never as a certain fact, one new named speaker; the sensor agreed 30 of 30. Without the note 0 of 36.

## Traps
- A person in the scene is found through the Dashboard's `personIds` (name to registry id) first, then by name or alias in plain lower case; a name the Dashboard never resolved and the registry spells otherwise is missed.
- The per-card switch is `offCards` (card ids) in `meanwhile/config.json`, global to all chats; no card field was added. For a person who is not the card's main character the pass gets up to 140 characters of what the card says of them (`cardLines`, a copy of the World's); for the main character the first full sentence (`cardAbout`), nothing when the card is a "Name: X" sheet.
- `inCombat` is never passed: a fight does not stop a pass yet.
- An event's `where` may be free words; only an `l#` id is checked against the registry.
- `reconcile` marks events `undone` and keeps them: the caller must retire their facts, then call `dropUndone`, or the facts outlive the swipe.
- A model that thinks can answer with nothing or stop in the middle of the list; both are asked once more with more room.
- The World DM's note about a person (`now`) stays as it was until the DM runs again, so a person can be replayed in the same moment. Giving each person their newest off-screen event too was tried on 2026-11-28 and did not lower replays (13% against 12.7% of about 240 events each), so it was left out.
- The prompt offers no `item_moved`: it lists no things, so an item id could only be made up and the whole event was dropped. The code still accepts one.
- An effect that changes a person (`npc_moved`, `injury_healed`) takes someone in `who` or `witnesses`; before Roleplay 4.169.0 only `who`, which dropped "the herbalist sets his leg".
- An event without `applies` (made before #675, or with "Events change the world" off) never counts, also when the switch is turned on later.
- An event follows a reply, so the Dashboard's reading of that same reply does not know it: it counts one reading later. A chat with the World DM off never moves a front; one with the Dashboard off never has a pass at all.
- A meeting needs two events that put both people at the same registry place (`l#`): a place in free words never makes a pair. A pass that may write only one event and has a plan's step to write rolls no meeting.
- A plan needs Own plans on in the Dashboard; with them off the switch says so and no roll is made.
- A next step that names the player is not taken by the Dashboard: after a done step the sensor finds a new one, after trouble the old one stays.
- `item_moved` has no reader (the prompt does not offer it either).
- A pass needs Dashboard snapshots; a chat with the Dashboard off is never due (`no-dashboard`).

- The plan of a pass is stashed between the two halves of the route; a state that changed in between (a swipe) is settled again before the plan is applied, and a hop to someone who already carries the rumour is skipped.
- A rumour about a Litopys fact names the fact by id (`f12`): a fact the worker later supersedes keeps the rumour pointing at the old id (its suspicion then lands nowhere).
- `writeFeed` reads every chat's state file after each pass: fine for tens of chats, not built for thousands.
- (#693, Roleplay 4.214.0) A branch gets a copy of `meanwhile/state` cut at the branch message (`forkStory` in `plugins/engine/plugin.js`); `writeFeed` keeps one item of an event that a chat and its branch both hold.

## Tests that guard it
`test/rp-meanwhile.test.ts` (the checks, `dueReason`, rollback, state and config, the prompt and the reader, the fact and the spoiler view), `test/rp-meanwhile-routes.test.ts` (a pass end to end on a fake host: retry, log, cooldown, rollback, spoilers), `test/rp-meanwhile-news.test.ts` (the queue, the verdict, the player's say), `test/rp-meanwhile-window.test.tsx` (the window's words and buttons), `test/rp-meanwhile-audit.test.ts` (who has heard, the player's double), `test/rp-meanwhile-client.test.ts` (the trigger, the cached switch, the card's lines, both languages), `test/rp-meanwhile-rumours.test.ts` (the rolls, the words, rollback, the view, a pass end to end), `test/rp-meanwhile-circles.test.ts` (who belongs to a group or place, the telling, a swipe, overhearing, a pass end to end), `test/rp-meanwhile-rumour-memory.test.ts` (rumours in a reply, the suspicion), `test/rp-meanwhile-letters.test.ts` (news, the letter, told, the feed), `test/rp-offscreen-effects.test.ts` (#675: the roll, the step, the counting in both readers, a swipe, old events, secrets, the two copies of `offscreenEvents`).

## Not verified
- The news queue in a long real play: the measurement was one reply each on invented scenes; how often news comes over hundreds of replies is only the rule (a gap of 3 and 60 of 100).
- #675 in a long real play: how often two people end up at one place. The meeting itself was written in 6 of 6 calls (three models, English and Ukrainian).
- #675 in a long real play: how often a plan moves in practice, and whether the DM brings the news in well. The step itself was written in 12 of 12 calls (three models, English and Ukrainian, both outcomes).
- The owner's own chats with the 2026-11-28 changes. `.fork/bench/meanwhile.ts` (engine repo) runs the real route over several passes on an invented story with real models. An older bench with five models on an invented world (22 calls, English and Ukrainian) is in the engine repo `.fork/handoff/meanwhile-449/bench/`: every answer parsed, 53 of 53 events passed the rules, no one in the scene or the player in `who`; one empty answer from a reasoning model.
- The prompt's size: an estimate of about 4 characters a token, 544 to 558 tokens on the test input, not measured with the inspector.
