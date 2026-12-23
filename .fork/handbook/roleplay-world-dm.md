# World DM: the plugin that builds a world from the story and moves it during play
Verified at: molfar.vertep-roleplay fb625840 (branch claude/dm-scenes, after 4.204.2) for events that fit the scene (Owners, Data, Flow, What reaches the reply prompt, If you change X, Traps, Tests), read in code, by tests and in a browser with a fake model; molfar.vertep-roleplay branch claude/scene-links (after 4.204.2) for an event that waits for the player (`waitsForPlayer`), read in code and by tests; molfar.vertep-roleplay 167575b7 (main, Roleplay 4.189.0: events set up one reply ahead, #606; Owners, Data, Flow, Traps, Tests); molfar.vertep-roleplay eeebf5b2 (main, Roleplay 4.188.0: reach and knowledge rules, #605; Owners, Traps, Tests); molfar.vertep-roleplay branch claude/world-import-letter-reader (a world made by hand: importRoute, copyWorldLore, fromEntry, lorebookIds; Owners, Traps, Tests); molfar.vertep-roleplay branch claude/world-builder (the World builder, #569, phases 1 to 4 (a27dfe01, the fronts commit, c401ff53): routeTarget, adding to a saved world, the builder tabs, the fronts and events lists; Owners, Traps, Tests); molfar.vertep-roleplay branch claude/issue-388 (the deck line on the Start tab, #388); molfar.vertep-roleplay branch claude/secret-threads-545 (d8d67bd4: secret threads #545 and thread age #544: Owners, Data, Flow, What reaches the reply prompt, Traps, Tests); molfar.vertep-roleplay 0b560454 (main, Roleplay 4.156.2; Traps: the story view); molfar.vertep-roleplay branch claude/place-ref-514 (2a590939, Traps: the place ref); molfar.vertep-roleplay 151f6d93 (main, Roleplay 4.155.0; sections: Owners, Data, Flow, Traps, Tests, If you change X: the fan-service level, recent events, the shared reaction rule); 234f1599 (main, Roleplay 4.154.0; What reaches the reply prompt, the pause, the anime level, the life block); Traps e09c2ed; the rest at 91eec33

## What it does
- After a reply, a DM model reads the new part of the story and returns small JSON. Code turns it into the chat's world book: one record per person, place, group, thing or fact that matters beyond the scene.
- Fronts (factions, threats, powers) carry clocks. Above the chronicler level the clocks tick off screen, and a front's goal comes true when its clock is full.
- Events and dice reach the reply prompt through a hook that calls no model.
- A Start drafts a world from the cards or an interview; the player trims and accepts it.
- Swiping or deleting a reply rolls the world back to the snapshot taken before the run that read it.

## Owners
- `plugins/world/plugin.js`, `updateRoute`: the DM run; checks, model call, apply, tick, save.
- `plugins/world/plugin.js`, `dueReason`: code rule for when a run is due.
- `plugins/world/plugin.js`, `applyReport`: writes the model's add, update and retire ops as records.
- `plugins/world/plugin.js`, `loreBookEntries`, `matchLoreEntry`, `adoptLoreEntries`, `loreAsk`, `loreInput`, `bookMutes` (branch `claude/relations-world-people`, not released): a person's record speaks for their lorebook entry. By name only (title equals a name, or holds a name of two or more words; never a key; constant, secret and "Secret:" entries never match). The run prep gives the person `swapWith`, shows the DM the entry's text for up to 4 people it reads in full, and `applyReport` sets `swap: "on"` when that run wrote their text (the `lore` Set); `writeBook` then puts the entry in the book's `mutes`, which the engine's `activateWorldInfo` skips. Fail open: `swapTries` reaches 3 and the offers stop. The player's switch in the record form (`swap: "on" | "off"`, `applyFolk`) wins. A swapped bench person is not a `benchConstant` stub. Fields in `docs/DATA-FORMATS.md`; shown in the Records tab (`world-records.tsx`). Known gap: nothing checks that the rewritten text really carries the entry, so a DM that only appends one sentence mutes an entry whose voice it does not hold; the chip and the switch are the way back.
- `plugins/world/plugin.js`, `cleanEntity`: record shape; an unknown kind becomes `fact`.
- `plugins/world/plugin.js`, `benchEntries`, `applyBench`, `benchRoute`, `BENCH_SYSTEM` (#430 point 3, branch `claude/world-import-letter-reader`): the cast card's adopt reads the cards too (`benchEntries(fsx, meta, { cards: true })`: each card's description and scenario first, as entries with `card` and no `book`); a person from a card entry becomes a record with no `link`, and an existing record is never touched by one. A Start's bench step calls `benchEntries` without the option (its build sections already make people from the cards). The cast view's `loreCards` counts the cards; `world-cast.tsx` shows the button when entries or cards are there.
- `plugins/world/plugin.js`, `importRoute`, `importPreviewRoute`, `importKindsRoute`, `importEntries`, `recordFromEntry`, `copyWorldLore` (2026-12-05): a world made by hand. `POST /world/import` saves an empty world, or records made from a library lorebook's entries (`fromEntry`), into a new or a saved world; the entries left out are the world's general lore, kept as `lorebookIds`. `copyWorldLore` (called by `carryRoute`) copies that lore into the new chat's world book (`memo: "lore:<book>#<uid>"`). `GET /world/import` lists the entries; `POST /world/import/kinds` is the optional sorting call (build model, key `world_import`, at most 60 entries). `bookMutes` mutes a `fromEntry` entry; `adoptLoreEntries` never offers it for a swap.
- `src/components/world/world-lore-import.tsx`, `WorldLoreImport`: pick or upload a book (`importLorebookFiles`), a kind per entry, Sort with the DM, create or add. `src/components/world/world-start.tsx`, `MakeWays`: the New world tiles (With the DM, From a lorebook, Empty) and the Start tab's two. `src/components/world/world-detail.tsx`, `WorldLorebooks`: the world's lorebooks in Details, with Remove.
- `plugins/world/plugin.js`, `applyCarry`: wear and carry, used only when carrySource is `dm`.
- `plugins/world/plugin.js`, `applyLevel`: front add, tick and retire; the pending event; the deck card pick.
- `plugins/world/plugin.js`, `tickClocks`: code clock ticks, one d6 per active front.
- `plugins/world/plugin.js`, `clockStep`: maps a d6 to nothing, +1, or +1 and stirred.
- `plugins/world/plugin.js`, `clockStage`: the prompt's words for early, growing and late.
- `plugins/world/plugin.js`, `cleanFront`: front shape; clock kept between 0 and size.
- `plugins/world/plugin.js`, `cleanDeck`: deck cards, at most 24 kept.
- `plugins/world/plugin.js`, `deckRoute`: asks the build model for a new events deck.
- `plugins/world/plugin.js`, `startRoute`: begins a Start draft, then runs one build step per call.
- `plugins/world/plugin.js`, `draftRoute`: accepts or discards a draft.
- `plugins/world/plugin.js`, `llmRequest`: adds the event, dice and "World · here" to the reply.
- `plugins/world/plugin.js`, `rollFate`: one roll; a percent gate, then 2d6 plus a modifier.
- `plugins/world/plugin.js`, `pauseLeft`: replies left in the pause after a big event, counted from the message in `breath.after`.
- `plugins/world/plugin.js`, `breatherOf`: the pause length in force, the chat's `breather` over the profile's option (default 4).
- `plugins/world/plugin.js`, `LEVEL_RULES.fanservice`: the fan-service comedy level (#506): hard events, not in a fight, Dashboard threads (`THREAD_LEVELS`). Its rules, like anime's and chaos's since #506, name no stock examples: a list anchored small DM models on the same situation every chat.
- `plugins/world/plugin.js`, `LEVEL_SHARED`: also says an event names what happens, never how the characters take it; `HARD_EVENT` tells the reply to play the reaction from the cards and the bonds (#506). The DM sees carded names only, the reply model sees the cards and the Dashboard.
- `plugins/world/plugin.js`, `REACH_RULES`, `sharedRules`, `FROM_THE_SCENE`, `hardEventOf` (#605, 4.188.0): every level but `chaos` is told that an event needs a way in and that its people know only what they saw or were told; `chaos` keeps the old shared block and event note. `director` and `antagonist` also take most events from the scene. `eventInsert(event, template, base)` needs the level, or chaos gets the reach note. No example lists in these texts (#506).
- `plugins/world/plugin.js`, `SEED_EVENT`, `seedInsert`, `leadUpOf`, `awaitsLanding`, `LEAD_LEVELS` (#606, 4.189.0): a hard event takes two replies. `llmRequest` sends the set-up note and sets `event.seedAfter` (`sent` stays 0, no pause mark); the next request sends the event. `applyLevel` does not replace one that awaits landing, `levelInput` tells the run so, and `reconcile` redoes a stage whose reply is gone, each with its own swipe count (`seedSwiped`, `swiped`). The mark under the reply is a dice-log row `kind: "event"` with no text.
- `plugins/world/plugin.js`, `levelInput`: with `recent`, lists the last events the story showed and asks for a different kind (#506).
- `plugins/world/plugin.js`, `LEVEL_RULES.anime`: the anime fantasy level (#500); `FIGHT_LEVELS` (antagonist, anime, chaos) are the levels whose events and dice also come in a fight; `LEVEL_OPTIONS` gives a level its own option defaults (anime: `eventByClock` on).
- `plugins/world/plugin.js`, `lifeBlock`, `lifeTiers`, `LIFE_BY_LEVEL`: what each size of the life die means per level; the profile block `life` (three lines) overrides it, `lifeInsert(roll, block)` uses it.
- `plugins/world/plugin.js`, `SCENE_KINDS`, `MOODS`, `capOf`, `kindOf`: events that fit the scene (`settings.fit`, on by default, old chats too). A kind of scene has a mood (still, quiet, open, loud, none) with the largest event it carries; `capOf` lowers that to medium during the pause and, outside a loud scene and below `chaos`, in the first `BIG_FIRST` (8) replies or when nothing smaller came since the last big one (`signs`). `kindOf`: the player's pick, else the Dashboard's kind, else the DM's own rougher direction.
- `plugins/world/plugin.js`, `frameOf`, `frameInput`, `drawGives`, `drawLean`: before a run code draws (seeded, so a retry draws the same) the size or "none", what the event leaves to those present (`GIVES`), whose colour it takes (the story's type, a neighbour after two of its own) and, half the time, a person of the cards who has been away. It goes into the run's input, not into an editable prompt block.
- `plugins/world/plugin.js`, `fitRun`, `fitEvent`, `parkEvent`, `laterDue`: what becomes of the DM's event. Too big for the scene: a big one waits in `state.later`, a medium one is let go. A run is due again (reason `later`) once per scene that can carry it, and the DM keeps, rewords or drops it; after `LATER_MAX` (40) replies it is let go.
- `plugins/world/plugin.js`, `sizedInsert`, `fitEntrance`, `isBig`: a small event is a soft note, a medium one lands at once, only a big one is set up ahead and starts the pause. The life die and a returning person are made smaller to what the scene carries (`blind` cap), with the rolled size kept in `was`.
- `plugins/world/plugin.js`, `STORY_TYPES`, `storyOf`, `keptStory`, `storyInsert`, `LEAN_TEXT`: the story's type with its stakes and neighbours: the player's word, else what the DM read from the card, else what a run named; `storyFromTags` is only the guess until then. `LEAN_TEXT` says what a neighbouring type means at the scale of another story. Each type has `stakes` (how high trouble goes) and `how` (pace, what scenes notice, how trouble ends). A type the player picked is also asked for (`PICKED_REPLY`, `PICKED_DM`), and `readInForce` then drops how the DM thought the card is told.
- `plugins/world/plugin.js`, `loadGenres`, `genresRoute`, `cleanGenre`: the user's own genres, one list for every chat in the app's data (`GENRES_FILE`) (GET, POST, DELETE /world/genres). A chat keeps `story: { type: "own", own: { id, name, text } }`; `loadState` refreshes it from the list, deletion writes the last words into the chats that play it. The DM never names one by itself (`NAMED_TYPES`).
- `plugins/world/plugin.js`, `readRoute`, `readDue`, `readInput`, `readSystem`, `cleanRead`: POST /world/read, one model call per chat that reads the card, the scenario and the greeting into `state.read` (type, near, about, style). The player's edit (`by: "player"`, PUT /world/fit) is kept until they press "Read again". After two failed calls the next full run asks for the type instead (`storyHints`, `storyFromAnswer`).
- `src/hooks/use-story-read.ts`, `useStoryRead`: asks for that reading when a greeting has stayed open for 15 seconds; `src/lib/world.ts` `triggerWorldUpdate` asks after a reply when `readDue` is still true.
- `plugins/world/plugin.js`, `cardPeople`, `cardLines`: up to 6 people whom the cards name and who are not in the scene, with the card's own sentences, for a full run above chronicler. Nothing is stored. `cardLines` is copied in `plugins/meanwhile`.
- `plugins/world/plugin.js`, `fitRoute`, `fitView`: GET and PUT /world/fit; `src/components/world/world-fit.tsx`, `FitCard`, `withDraft`: the "Scene and story" card. `withDraft` lays unsaved picks over the engine's answer.
- `plugins/world/plugin.js`, `diceOutcome`: maps the total to miss, no but, yes but or full.
- `plugins/world/plugin.js`, `pushSnap`: stores the core state before a run changes it.
- `plugins/world/plugin.js`, `reconcile`: undoes runs whose message is gone; resends a lost event.
- `plugins/world/plugin.js`, `firstGone`: finds the oldest snapshot no longer on the chat's line.
- `plugins/world/plugin.js`, `eventLost`: says whether the reply that carried the event is gone.
- `plugins/world/plugin.js`, `undoFrom`: restores the core keys and keeps the player's own edits.
- `plugins/world/plugin.js`, `rollbackRoute`: POST /world/rollback, which calls settle.
- `plugins/world/plugin.js`, `routeTarget`: what a route works on, a chat (`chatId`) or a saved world of the library (`worldId`, #569, the World builder): state, `msgs` [] and `meta` {} for a world, and a `save` that writes it back. Used by `settingsRoute`, `stateRoute` (`viewOf`), `deckRoute`, `castRefillRoute`, `castCardsRoute`, `castRoute`. Records, peek, backgrounds, the draft and carry have their own worldId branches (older).
- `plugins/world/plugin.js`, `startTarget`: the target of Start, draft and accept; a draft file for a new world, and (#569) `begin` + `extend` or a `peek` of a saved world copies it into a draft file: accepting merges into the saved file (`from` and the folder kept) and removes the draft, discarding removes only the draft. `listBuilding` skips a draft whose world is saved.
- `src/components/world/world-detail.tsx`, `WorldDetail`: a saved world in the Worlds tab, the World builder (#569): Overview, World book, Places, Start, Backgrounds, Details; no Runs, no gate (`gated={false}`). The header counts follow the live view of the world (`useWorldLive` keyed by the world's id).
- `src/components/world/world-start.tsx`, `WorldExtend`: its Start tab: the deck line and the draft over the saved world (the same `BuildingWorldPanel` as a new world's).
- `src/lib/world.ts`, `isWorldKey`, `refOf`, `refQuery`: the id of a saved world (`w-...`) goes where a chat's id goes in the live store and in the settings, state, deck and cast calls; `WorldControls` and `CastCard` check `isWorldKey` and leave out what needs a run or a chat.
- `plugins/world/plugin.js`, `plansRoute`, `frontsRoute`, `deckCardsRoute`: GET /world/plans, PUT /world/fronts and PUT /world/deck/cards (#569), for a chat or a saved world through `routeTarget`. A front the player touched carries `by: "player"` and `at`; `undoFrom` keeps those, drops the ones in `frontsDropped`, and keeps the deck when `deckEditedAt` is after the snapshot.
- `src/components/world/world-plans.tsx`, `FrontsList`, `EventsList`: the lists behind the World book's Fronts and Events chips (`world-records.tsx`); in a chat they wait behind a per-session Show (`Gate`), in a saved world they open at once. The Overview's deck line (`DeckLine` with `onOpen`) and the Fronts tile open them.
- `plugins/world/plugin.js`, `cleanLore`, `entryOf`, `applyLore`, `bookRoute` (#569, phase 4): a record's `lore` (more keys with a rule, a scene filter, latch, sticky, order, ignoreBudget, folder, in the lorebook entry's field names) is cleaned, written into the world book entry and removed from it when cleared; `GET /world/book` returns the book the records make without saving it (the Try it box sends it to the engine's `wi-test`). The DM never writes `lore`.
- `src/components/world/world-record-lore.tsx`, `LoreFold`, `LoreTags`, `TryButton`, `FolderNames`: the record form's fold "When it comes up" (the lorebook editor's `KeyBlocks` and `SceneConditions` reused with a `LoreEntry`-shaped object), the tags on a card, and the dialog (`KeywordTest` with `engineBook`).
- `plugins/world/plugin.js`, `systemFor`: builds the DM system prompt from profile blocks and level rules.
- `plugins/world/plugin.js`, `applySecrets`, `secretRules`, `secretInput`, `sendSecretHint`, `secretsRoute`, `secretStatus`, `keepPlayerSecrets`: secret threads (#545): the DM ops, the prompt parts, the timed hint, the spoiler route, the spoiler-free status, player edits kept by a rollback. Sizes (#600, 4.186.0): `secretRules` tells the DM them in words; `cutWhole` keeps a text inside `SECRET_HINT_MAX` (320), `SECRET_SURFACED_LINE` (240), `SECRET_IDEA_MAX` (300) and cuts at a sentence or word end; `cleanSurfaced` drops a surfaced line already there (case, spacing, punctuation, yo). Before, a hint was cut at 200 characters mid-word and reached the story broken.
- `plugins/world/plugin.js`, `dashThreads`: open quests with "(open for N turns)" (#544).
- `src/components/world/world-secrets.tsx`, `SecretsCard`: the card, the spoiler, the log.
- `plugins/world/plugin.js`, `sweepCandidates`: lists places and things the book lacks.
- `plugins/tools/plugin.js`, `rollDice`: the roll_dice tool a model may call; separate from World's dice (two kinds on purpose; `docs/COUPLINGS.md`, "Two kinds of dice": roll_dice is unseeded and read by the model, World's check is seeded, rolled by code, and re-rolls on a swipe; the roll log is not rewound).
- `plugins/world/plugin.js`, `deckRoute` answers `short: true, min: 8` when fewer than `DECK_MIN` cards came back; the cards are kept either way (Roleplay branch `claude/handbook-findings`, 9fab294). `DECK_MIN` is a request in the prompt, not a limit.
- `src/lib/world.ts`, `triggerWorldUpdate`: client call after a reply.
- `src/lib/world.ts`, `rollbackWorld`: client call that asks the server to roll back.
- `src/lib/store.ts`, `rollbackWorld`: the store calls it on swipe, delete and regenerate.
- `src/components/world/world-start.tsx`, `DraftPanel`: the Start draft, its steps and accept.
- `src/components/world/world-records.tsx`, `WorldRecords`: the Records tab; player edits.
- `src/components/world/dice-log.tsx`, `DiceLog`: shows the roll log.
- `src/components/world/world-settings.tsx`, `WorldSettingsDialog`: level, cadence and other settings.

## Data
- `world/state/<chatId>.json`: settings, cursors (lastKey, levelKey), `entities` (ids like `n3`), `fronts` (ids `f1`), `event` (with `seedAfter` once set up, #606), `deck` (`[{ id: "e1", text }]`), `carry`, `clockReplies`, `log`, `usage`, `breath` (`{ after }`, the message the last big event's reply followed; not a core key), `recent` (`[{ text, at }]`, the last 5 events a run answered delivered for, #506; a core key).
- In the state file, events that fit the scene: `later`, `signs`, `quietRuns`, `pick`, `story`, `fitLog` (the last 40 lines, never an event's text); `event` and `recent` carry `size`, `gives`, `lean`. Only `later` and `quietRuns` are core keys. Shapes in `docs/DATA-FORMATS.md`.
- `world/snaps/<chatId>.json`: up to 8 snapshots `{ upTo, at, head, core }`.
- `world/dice/<chatId>.json`: the newest 60 rolls (also `kind: "secret"` rows, with no content).
- In the state file, secret threads (#545): `secrets`, `secretOrigins`, `secretMark`, `secretLog`, `secretNext`, `secretGone`; settings `secrets`, `hintEvery`, `secretShow` (`docs/DATA-FORMATS.md`). Their text leaves the plugin only through `GET /world/secrets`.
- `lorebooks/world-<chatId>.json`: the world book; one entry per record, memo `world:<id>`.
- `world/config.json`, `world/profiles/`, `world/recipes/`, `world/library/`: see `docs/DATA-FORMATS.md`, "World DM".

## When a model is called, and when code decides
- Play model, in `updateRoute`: the DM run returns records, front ops, a delivered flag and an event choice. A sweep is a records-only run of the same route.
- Build model, through `buildAsk` in `startRoute`, `deckRoute` and the opening: Start steps and the deck. Also `travelRoute` (`POST /world/travel/time` and `/world/travel/road`): two small calls the places map starts (the walking time between two places; the road's name read from a journey's reply), see `roleplay-places-map.md`.
- Code only: when a run is due, clock ticks in code mode, front and event rules, dice, the reply insert, and rollback.
- No model call: `llmRequest` and `rollbackRoute`.

## Flow
1. After a reply the client calls `triggerWorldUpdate`. `updateRoute` first runs settle, so changes from a deleted or swiped reply are taken back.
2. If the level is off, the run is records-only and only the sweep is due. With no unread text, or no due trigger, the route answers skipped.
3. A due run calls the model under the key `world`. A thinking-only answer is retried once with more room; a rate-limited one is retried as it was.
4. On an answer, `pushSnap` saves the core at the message the run reads up to. Then `applyReport` writes records, `applyCarry` runs only with carrySource `dm`, and `applyLevel` runs above the chronicler on full runs.
5. A front's clock advances in one of two ways. In code mode, `tickClocks` rolls a d6 per active front every clockEvery replies: 1-2 nothing, 3-4 one segment, 5-6 one segment and stirred. The model's tick ops are ignored there. In model mode, `applyLevel` applies each tick, clamped to minus 2 through plus 2.
6. An event is dealt. With the deck option on, `applyLevel` takes the card the model names and removes it from the deck; otherwise the model's text is used. Nothing is dealt in a quiet scene or during catch-up.
6b. With `settings.fit` on, `frameOf` draws before the call and `fitRun` judges the answer (see Owners). Before a reply `llmRequest` checks once more: a big event that meets a scene which cannot carry it leaves for `later`, unless it was already set up.
7. On the next send, next or swipe reply, `llmRequest` first sets a big event up when the lead is on (#606, see Owners); on the reply after that (or at once with it off) it marks the event sent, records the message it follows in `after`, and adds it. A later run reads the delivered flag: true clears the event and adds it to `recent` (last 5); false is retried once, then dropped and not remembered. A reply the player steers (a stage direction or a regenerate hint) gets no event, no set-up note and no entrance: `waitsForPlayer` holds them for up to `DIRECTED_WAIT` (3) such replies in a row, `sent` does not grow, and `event.waited = "player"` makes the panel say why.
8. On a swipe or a deleted reply, the store calls `rollbackWorld`, which posts to /world/rollback. `settle` calls `reconcile`; `firstGone` finds the snapshot and `undoFrom` restores CORE_KEYS. An event whose carrier reply is gone becomes due again.
9. On a swipe, `llmRequest` runs settle again before it builds the event.
9b. Secret threads (levels above chronicler, `settings.secrets` > 0): the DM run adds and updates them with no extra call; `applyLevel` lets at most one event in three carry `secret: <id>`, past the deck, and drops one that is not allowed. `sendSecretHint` adds a hint every `hintEvery` replies (the `pauseLeft` clock), held behind a DM event, a returning person, a life intrusion, a queued Direction note or a fight.
10. The pause after a big event: sending a hard event, or a major life roll, sets `breath` to the message the reply follows. While `pauseLeft` is above 0, a hard event stays pending and a major life roll is logged `held: "pause"`; the DM run's input says the pause is on. A swipe of the carrying reply drops the mark first.

## What reaches the reply prompt
`llmRequest` appends parts to the last user message:
- "World · here": the scene's place, its things, and who wears and carries what. Added at every level, and with the DM off.
- "World DM": the pending event. Above chronicler, with insert on, on send, next or swipe, and not in combat unless the level is antagonist, anime or chaos.
- "Dice": a 2d6 FATE line, when the gate passes. "Pace" and "Life" are the other two rolls.
- "World · story": the story's type and its stakes, then what the story is about and how it is told (`state.read`), with a line that the preset's style instructions win. With events on and below chaos, or at any level (not off) when the words are the player's. Its reserve is `storyCeiling`.
- "World DM · secret hint": one quiet detail of a secret thread; never the thread itself.
- During the pause after a big event, a hard "World DM" event and a major "Life" are held back; soft news, smaller life rolls, Dice, Pace and cast notes go on.
The DM's system prompt is never sent with the reply. Records reach the reply through the world book.

## If you change X, also touch Y
- A new level: `LEVELS`, `HARD_LEVELS`, `FIGHT_LEVELS`, `THREAD_LEVELS`, `NEW_LEVELS`, `LEVEL_RULES`, `LIFE_BY_LEVEL`, the engine plugin's two level lists (`plugins/engine/plugin.js`, the feature flags and the Prompt board row), the client's `WorldLevel` (`src/lib/world.ts`, `src/lib/carries.ts`), `LEVEL_ICON`/`LEVEL_TONE` (`world-common.tsx`), the lists in `world-controls.tsx`, `world-profiles.tsx`, `world-start.tsx`, the `world.level.<id>` strings, the guide page `world-dm`, and the profile id lists in `test/rp-world.test.ts`.
- A scene kind, a story type or a purpose: `SCENE_KINDS`, `STORY_TYPES`, `GIVES`, the sensor's `KIND_DIRECTION` and prompt, `src/lib/world.ts` (`WORLD_KIND_GROUPS`, `WORLD_NEAR`), the strings, and `docs/COUPLINGS.md`, "Scene kinds, story types and event sizes".
- Clock sizes or front fields: `cleanFront`, `applyLevel`, `clockStage`, `docs/DATA-FORMATS.md`.
- Dice bands or tilts: `DICE_BANDS`, `DICE_TILTS`, `diceOutcome`, `src/lib/world.ts`, `dice-log.tsx`.
- Record kinds or fields: `KINDS`, `cleanEntity`, `applyReport`, `entryOf`, and `docs/COUPLINGS.md`, "World DM and Dashboard shared ids".
- Anything that must rewind on swipe: `CORE_KEYS`, `undoFrom`, and the coupling in `docs/COUPLINGS.md`, "World DM rollback follows the chat's line".
- Deck size: `DECK_MIN`, `DECK_MAX`, `cleanDeck`, `DECK_SYSTEM`.

## Traps
- `DECK_MIN` (8) is a request in the deck prompt, not a limit: `deckRoute` keeps whatever the model returns (even one card) and only flags `short: true`, which the client shows as a warning with a "Build again" action (`DeckLine` in `src/components/world/world-start.tsx`, #388). No automatic retry: a rebuild is the user's press. On the Start tab "New deck" stays beside "N cards left" (before #388 it showed only when the deck was used up, so a short deck could not be rebuilt); Overview shows only the count.
- The roll_dice tool in `plugins/tools/plugin.js` uses Math.random and is not logged by World. World's dice are seeded per chat, message and swipe.
- `llmRequest` marks the event sent before the reply exists. A reply that never lands is caught later by `eventLost`.
- In code mode the model's tick ops are dropped silently.
- A deck card is used up only when an event is set. A catch-up run leaves the deck alone.
- `undoFrom` keeps records the player edited after the snapshot, so a deleted reply does not undo hand edits.
- A chat with no state file counts as on at chronicler; only level `off` in a state file keeps it off.
- `breath` is not in `CORE_KEYS`: a rollback does not restore it. It is checked against the chat's messages instead, so a deleted carrier frees the pause, and a swipe of the carrier clears it in `llmRequest`.
- A DM `ref` on a place record is not trusted when the record is a twin of another place record by name or alias (`placeTwin`): it is dropped and the record stays unlinked. A second record can take an id only as a spot of the record that holds it (`spotPair`, #514). Chats linked wrongly before this are not repaired by code.
- Keys of a record (`weakKey`, `strongKeys`, `KEYS_SYSTEM`, the aliases rule in `CHRONICLER_RULES`): a record's book keys are its name plus aliases. A MODEL-written alias that is one bare common noun of a place or a thing ("kitchen" for "DST kitchen"; English words, Ukrainian and Russian stems) is dropped in `applyReport` and the key route; the prompts ask for the record's own name or owner and for English twins when the story is not English. Aliases the player types are never filtered. Branch claude/relations-look (57e7a9be).
- The DM never reads a stored message raw (#520): `updateRoute` passes `unread` and `since` through `storyMsgs(storyView(...))`, and `tidyBook` takes an optional `view`. `storyView` deletes only what the chat's prompt-only regex scripts delete (no macros, no depth limits, no replacements), the same code as in `plugins/relations` and `plugins/litopys`; change one copy, change all three. `namedIn` (the cast) still reads raw text. A new place that feeds a message to a model must go through the view.
- The set-up note is headed `[COMING NEXT`, never `[WORLD EVENT`: the shipped presets tell the model such a note happens in that reply (#606). The two stages are carried by code, not by the DM: `delivered` is judged only on the landing.
- A test about hard events that does not set `settings.leadUp: "off"` gets the set-up note first.
- A test about big events needs a scene that carries one: without a Dashboard kind and with few replies `capOf` answers medium. Set `settings.fit: false` or seed the kind and `signs`.
- `signs` and `fitLog` are not core keys: a rollback leaves them, so the ladder may count a small event whose reply is gone.
- Switched off (`fit: false`), a big event already in `later` stays in the file and is neither offered nor let go until the switch is on again.
- A held hard event keeps `state.event` pending, and a pending event also keeps people from coming back (`planEntrance` waits while an event waits).

- A secret thread can still leak where code cannot see it: the model may write it into a record (prompt rule only), and a thread event it does not mark is not counted. The run summary is dropped when a thread was added or finished, and the raw text of a bad DM reply is not kept for a chat with threads.
- Turning threads off keeps them in the state file; nothing is sent.

- A saved world has no messages: `routeTarget` gives it `msgs` [] and `meta` {}, so anything that reads the chat (the scene, replies, the card names, the build model of the chat) answers empty for it. A new route that takes a worldId must not assume a chat. The opening (scenario and first message) stays chat-only: it lives in the chat, a world gets it in the New chat dialog.
- A saved world's `lorebookIds` is not part of `normalizeState`: `startTarget` carries it in the draft's head so accepting "Add to this world" writes it back, and `routeTarget`'s save spreads the saved file. A new path that rebuilds a saved world from its state must keep it the same way.
- A chat has no list of its own books: the client rewrites `meta.lorebookIds` from the cards and global books before every send (`scopeBookIds`). That is why a world's lore is copied into the chat's world book instead of linking the lorebook to the chat. The copy is made once, at carry: later edits in Lorebooks reach new chats only. A world carried from another chat (`fromChatId`) or saved from a chat does not take `lorebookIds`.
- The library file keeps settings, entities, fronts, deck and cast only (`cleanWorld`): run fields written to a world state (`usage`, `castLog`, `castBuild`) are dropped on save.

- `WorldControls` works for a saved world through `isWorldKey(chatId)`: it hides the World turn, last run, run log, secret threads, tidy, learning, Meanwhile, the model section and the cast status. A new card in the Overview must decide what it does for a world, and `loadWorldDice` answers empty for one.

- A new field on a front must be kept by `cleanFront`, written by `frontsRoute` and drawn by `FrontCard` and `FrontForm`. A clock set to full by hand means the goal comes true at the next due run: the form says so.

- A new field of `lore` must go through `cleanLore`, `entryOf` (set it, and delete it from the entry when absent, because `...old` would keep it), `LoreFold` and the DATA-FORMATS line. The engine's scan must already read the field on an entry. A retired record's order stays 50 (`entryOf`).

## Tests that guard it
- `test/rp-world-import.test.ts`: an empty world, the preview, records from entries (kinds, skips, secret, `fromEntry`, `lore`, pinned), the book kept or dropped, carry copies the lore (mutes, unique uids, replace), `writeBook` keeps it, an extend's accept keeps `lorebookIds`, the sorting call.
- `test/rp-world-record-lore.test.ts`: `cleanLore`, lore on a saved world's and a chat's records, clearing it, and the engine's real scan (`wi-test`) on the book the records make.
- `test/rp-world-builder-target.test.ts`: settings, the state view, the deck and the cast deck on a `worldId`, errors, the chat error text unchanged; fronts and deck cards on a saved world. `test/rp-world-rollback.test.ts`: a front or a deck the player wrote stays after a rollback (#569).
- `test/rp-world-secrets.test.ts`: off changes nothing, add and limit, one in three, deck untouched, timer, holds, swipe, rollback, player edits, no text in the state view, the sizes and a repeated surfaced line (#600).
- `test/rp-world.test.ts`: tickClocks, clockStep, clockStage, rollFate, diceOutcome, llmRequest, applyLevel, the reach rules per level (#605).
- `test/rp-world-rollback.test.ts`: reconcile, firstGone, eventLost, the rollback route.
- `test/rp-world-travel.test.ts`: the two travel routes (prompts, cleaning, no call without input).
- `test/rp-world-start.test.ts`: Start steps, draft accept, applyLevel, applyReport.
- `test/rp-world-stage3.test.ts`: deck cards.
- `test/rp-world-fanservice.test.ts`: the fan-service level (no stock gags, waits out a fight), the shared reaction line on every level, `recent` (delivered only, last 5, DM input line, cleaning).
- `test/rp-world-anime.test.ts`: the anime level and the life block per level.
- `test/rp-world-lead.test.ts`: the two replies, swipes and a failed reply, the DM not replacing, the switches, the stage and the mark (#606).
- `test/rp-world-fit.test.ts`: kinds, caps, the draw, a big event waiting and coming back, the die and a return made smaller, the story's type, the route. `test/rp-world-fit-render.test.tsx`: the card, unsaved picks, the lists equal to the plugin's. `test/rp-world-card-people.test.ts`: people of the cards and the copy in Meanwhile.
- `test/rp-world-breather.test.ts`: pauseLeft, breatherOf, the hook holding a hard event and a major life roll, the swipe, the settings, the DM input line.
- `test/rp-world-ids.test.ts`, `test/rp-registry-bridges.test.ts`: applyReport and applyLevel with the registry.
- `test/rp-world-place-ref.test.ts`: the twin rule, a spot sharing the id, `trackedThings` offering a part of the scene's place.
- `test/rp-tools.test.ts`: rollDice.

## Not verified
- The Dashboard scene sensor (sceneOf, directionOf, sensorCarry): only called.
- Level rules beyond living and director, and the default profile blocks.
- writeBook and bindBook; sweepDue; the stagnation factors.
- hereInsert, eventInsert, the auto-mode dice text, the pace and life texts.
- The Start UI beyond DraftPanel, and the store.ts send path that waits for worldSettling.
- Whether the tests pass: they were listed, not run (the three of events that fit the scene were).
- A real model as the DM under the frame: only the Dashboard's kinds were benched (`.fork/handoff/dm-scenes/STATUS.md`).
