# Dashboard: the sensor pass, relations, the character journal, the clock
Verified at: molfar.vertep-roleplay branch claude/batch-2026-12-06 (the phone sheet's Notes tab carries `JournalBox`, #511); molfar.vertep-roleplay branch claude/relations-world-people (on main 81743f88, uncommitted) for the World people in the Relations pool, read in code, by tests (`rp-pair-world`, `rp-world-swap`) and in a throwaway engine on a copy of a real long chat (dark desktop: map, list, Add pair, saving a pair with a World person, the Records chip and switch; Daylight and 390 px for the Records chip only; the Relations map was not shot in light or on a phone); molfar.vertep-roleplay branch claude/relations-look (13f878ec) for the Relations chips and map key, run in a throwaway engine (dark desktop, 390 px phone; light theme not shot); molfar.vertep-roleplay branch claude/agenda-573 (82f04f85) for the #573 lines, read in code, tests and a browser run on a throwaway engine with the fake model, not on a released build; molfar.vertep-roleplay branch claude/model-sources-509 (on 5c0e7d59) for the #509 lines; molfar.vertep-roleplay 92638da (parts); the Threads rules line at branch claude/dashboard-demand-461 (2f9a08e); rest 1f0a99f; event table and stage at c603c31; the #574 pair lines (edges between characters) at molfar.vertep-roleplay branch claude/relations-574 (f0d21ff4), read in code and run in a throwaway engine, not on a released build

## What it does
- After a reply, a sensor model call reads the new messages and returns one JSON report: present people, clock, scene, events, each character's mood, condition, outfit, holding and goal, what each learned, what was said or promised, threads (quests), journal lines and edges between people.
- The report carries no relationship numbers. Code derives stats from events and stores one snapshot per `<msgId>#<swipe>`.
- Before the next reply, a "Relationship dashboard" block is built from the snapshot, with "Dashboard · journal" and "Dashboard · said" parts, placed just before the newest turn.
- The story clock is advanced by code from the report.
- A swipe, edit or Continue leaves later snapshots built on text that is gone. Those are dropped and read again.

## Owners
- `plugins/relations/plugin.js` `sensorSystem`: builds the sensor's system prompt from prompt text, event vocabulary and output shape.
- `plugins/relations/plugin.js` `OUTPUT_SHAPE`: the JSON shape the sensor is asked for; `OUTPUT_SHAPE_NO_JOURNAL` is derived from it.
- `plugins/relations/plugin.js` `askSensor`: sends the sensor call (model from `sensorModel`, else the chat model; temperature 0.2).
- The sensor model is one app-wide field that other helpers borrow when their own is empty (Soul rating, Structure it and Fill empty, agents, the World DM and Meanwhile). `src/lib/helper-models.ts` keeps the order of every chain for the read-only page (Settings > Helper models) and the "Model in force" lines under the sensor field in `dash-settings.tsx` (`SensorBorrowers`, `use-helper-models.ts`); a chain changed in a plugin is changed there too (`test/rp-helper-models.test.ts`, #509). `soulModel` is exported for that test.
- `plugins/relations/plugin.js` `parseSensorText`: reads the JSON, tolerates a code fence, keeps a cut-off reply's complete fields as `__partial`.
- `plugins/relations/plugin.js` `runUpdate`: runs the passes (rating, sensor, one retry on rate limit, commit).
- `plugins/relations/plugin.js` `readUpdate`: the `/dashboard/update` route; between passes it returns `__llmPending` with a stash.
- `plugins/relations/plugin.js` `planUpdate`: finds the active line, the newest key and the base snapshot, and decides what to read again.
- `plugins/relations/plugin.js` `standingFrom`: the last snapshot on the line that still stands.
- `plugins/relations/plugin.js` `dropSnapshot`: removes one snapshot with its notebook, names, history, journal and place lines.
- `plugins/relations/plugin.js` `commitUpdate`: a non-JSON reply records `lastError` and keeps the old state; otherwise it applies the report.
- `plugins/relations/plugin.js` `applySensor`: writes the snapshot, runs the apply functions, keeps the newest `SNAPSHOT_LIMIT` (40).
- `plugins/relations/plugin.js` `charEntry`: one character's stats, mood, condition, outfit and holding ledger, and thought.
- `plugins/relations/plugin.js` `previousStateText`: the sensor's Previous state; item ids for present characters and for up to `AWAY_LISTED` (3) characters out of the scene.
- `plugins/relations/plugin.js` `applyLedger`: applies `see` and `off` to the worn and held items; `goneWhere` turns a "left behind" text on a listed id into an `off`, `sameKindOfGarment` joins an id-less garment to the one listed item of its kind.
- `plugins/relations/plugin.js` `bondLine` `trendTails` `bandOf`: the bond line for the reply model (`BOND_WORDS`), tails for moving feelings, the eight phrase bands.
- `plugins/relations/plugin.js` `applyNotebook`: what each character saw, heard or guessed.
- `plugins/relations/plugin.js` `applySaid`: vows, promises, threats and similar lines, limited per turn.
- `plugins/relations/plugin.js` `applyThreads`: quests (main, side, everyday) and their steps.
- Threads rules of the sensor prompt: `QUEST_RULES_3` (the current default's Threads block, #461) over `QUEST_RULES_2` (#400) and `QUEST_RULES`; every older default is a `SENSOR_PROMPT_<n>` rebuilt from the newer one by one `.replace` and listed in `PAST_DEFAULT_PROMPTS.sensor` (newest last), so a saved copy of a past default follows the new default. #461: a demand on the user's character (an answer, a confession, a proof) closes as dropped once answered, refused or turned aside, is never written as the character's goal, and a question nobody put is never opened. Not measured on the turn director bench; the report that the demand starts on the first reply is not explained by this. A new past default shifts every `.at(-N)` on `PAST_DEFAULT_PROMPTS.sensor` in the tests by one (`rp-dashboard`, `rp-dash-journal`, `rp-dash-said`, `rp-prompts`, `rp-quests`, `rp-relations-contact`).
- `plugins/relations/plugin.js` `applyJournal`: stores up to `JOURNAL_PER_TURN` (2) journal lines per turn.
- `plugins/relations/plugin.js` `keepJournalLines`: keeps the newest `JOURNAL_KEEP` (4) sensor lines per character and person.
- `plugins/relations/plugin.js` `journalPreviousLines`: the people lines shown to the sensor, never a thought.
- `plugins/relations/plugin.js` `journalBlock`: the "[What <name> thinks and feels (journal)" block, trimmed to budget.
- `plugins/relations/plugin.js` `advanceClock`: moves day, time, band and minutes forward.
- `plugins/relations/plugin.js` `buildInsert`: builds the reply insert and trims it to budget.
- `plugins/relations/plugin.js` `withTailInsert`: places a system message before the newest turn.
- `plugins/relations/plugin.js` `insertCeiling`: the token rows the engine reserves for the Dashboard.
- `plugins/relations/plugin.js` `cleanEdge`, `mergeEdge`, `mirrorEdgeTies`, `applyEdges` (#574): an edge between two characters (not the user) as stored: `from`, `to`, `role`, `warmth` and the optional `rung`, `feel`, `ties`, `marks`, `ev`, `by`, `origin`. The sensor supplies only the words and `ties`; `mergeEdge` keeps the code's fields; `mirrorEdgeTies` writes the two-sided ties onto the opposite direction.
- `plugins/relations/plugin.js` `PAIR_EVENTS`, `PAIR_RUNG_FEEL`, `stepPair`, `applyPairEvents` (#574): the 13 events between two other characters, the feeling and rung arithmetic, the guards (four pairs a report, one per pair, not the user, not a hand-set side, not the same event on the next turn).
- `plugins/relations/plugin.js` `seedCardPairs`, `tieOfRelation`, `RELATION_WORDS` (#575): a pair the card states itself (`extensions.molfar_profile.relationships`) starts from the card (`origin: "card"`) when both people are on the Dashboard and the pair has no edge yet; English, Ukrainian and Russian relation words map to a tie type (a `lexicon:start` block, because the plugin source is English only), the rest is an `other` tie with the card's words; it never makes a person up and guesses no closeness or feeling.
- `plugins/relations/plugin.js` `applyPairChange`, `withPairChanges`, `pairRoute` (#574): a hand edit of one direction (`POST /dashboard/pair`) is a record `pairChanges` in the notes overlay, anchored to the message key (`src`); a re-read replays it, a swipe takes it off the line; `auto: true` gives the direction back to the sensor.
- `plugins/relations/plugin.js` `worldPeopleOf`, view field `world`, `dash-pair-data.ts` `pairPeople` and `mapPeople` (#574 follow-up, branch `claude/relations-world-people`, not released): the Relations pool is the Dashboard's `order` plus the World DM's active `person` records (`world/state/<chatId>.json`, read only, linked by `regIds` to the registry for the Dashboard's spelling) that are not on the Dashboard, heaviest first (weight, else relation), 40 at most; retired, resting, the user, removed and not-person names are left out, and so is a name that is a role (`looksNamed`: every word capitalised, no brackets; the DM was seen to record "Guild courier boy" as a person). `pairRoute` accepts them (the 404 "no such character" is for names in neither list). The map ring is the scene first, then people with a pair, then the rest, 12 at most. Known gap: `edgesLine`'s "not here" lines need `ownKey(chars, e.to)`, so a pair with a World person never reaches the reply prompt, and the sensor still names only people it sees; lorebook-only names are not in the pool (step two, needs a cached model pass).
- `plugins/relations/plugin.js` `edgeWords`, `awayWeight`, `edgesLine` (#574): the reply's line about pairs, in words.
- `src/lib/pair-ties.js` (the vocabulary: `PAIR_RUNGS`, `PAIR_TIE_TYPES`, `pairCleanTies`, `pairMirrorTies`, `pairMirrorOnto`, `pairRungIndex`) and `scripts/sync-pair-ties.ts` (its generated copy in the plugin). The words are the same as Social's Life plugin; Roleplay reads nothing from Social.
- `src/components/dashboard/dash-relations.tsx` `DashRelations`, `dash-pair-edit.tsx` `PairEditor`, `dash-pair-map.tsx` `PairMap`, `dash-pair-data.ts` (`edgeWarmth`, `WARMTH_FROM`, `mirrorChange`, and the chip hues `WARMTH_TONE` and `TIE_TONE`): the Relations box, the map and list dialog, the pair page, the editor. A side of a pair is a row of `PairTag` chips (`RelationSummary`: closeness gauge, warm or cold tag with icon, the model's words in the feeling's hue, each tie in its kind's hue); the map key has two parts (colour = feeling, line style = closeness) and an unrated feeling is a dotted line (`LINE_DASH`). Look-only change, no data format moved.
- `plugins/relations/plugin.js` `agendaRule`, `agendaPreviousLines`, `applyAgenda`, `seedAgenda`, `agendaWho`, `agendaOverlap`, `agendaNamesUser` (#573): a character's own plans. `agendaRule` is the sensor's addendum (only while `agenda.on`, never in fast mode); `applyAgenda` merges the base snapshot's `agenda`, the player's edits, the card's seeds and the sensor's `agenda` report under six guards (3 open plans, one about the user's character, a restatement updates, ageing by `quiet`, a clock once a turn, the same step is no progress) and writes `state.agendaLog`.
- `plugins/relations/plugin.js` `applyAgendaChange`, `replayAgendaChanges`, `effectiveAgenda`, `agendaRoute` (#573): the player's edit (`POST /dashboard/agenda`) is a record `agendaChanges` in the notes overlay anchored to a message key; a re-read replays it, a swipe takes it off the line. `agendaBlock` makes the reply part "Dashboard · own plans".
- `src/components/dashboard/dash-agenda.tsx` `AgendaBox`, `AgendaLog`, `leadPlanText` (#573): the Own plans box under Quests (strip, phone sheet, full view), the log in the settings, the Journal's "Wants:" line. The settings group is in `dash-settings.tsx` (`sensor-plans`).
- `plugins/relations/plugin.js` `llmRequest`: adds the parts to the reply request and labels them.
- `plugins/relations/plugin.js` `voicesRoute`: voice colours per chat (UI only).
- `src/components/dashboard/use-dashboard.ts` `useDashboard`: the UI's calls, among them `/dashboard/update` with `op: send`.
- `src/components/dashboard/dash-journal.tsx` `JournalBox`: the journal panel of one character; mounted in `dash-wide.tsx` and, since #511, in the phone sheet's Notes tab (`dash-phone.tsx`).
- `src/lib/chat-voices.ts` `useLoadChatVoices`: loads a chat's voice colours.

## Data
- `data/dashboard/state/<chatId>.json`: `snapshots`, `places`, `notebook`, `names`, `history`, `said`, `journal`, `counters`, `usage`, `lastError`, `calendar`, `removed`, `personIds`. A snapshot holds `turn`, `at`, `sig`, `base`, `clock`, `scene`, `present`, `events`, `chars`, `layout`, `edges`, `threads`.
- A character in `chars` holds `mood`, `condition`, `outfit`, `holding` (texts of an `items` ledger, each `{id, kind: wear|hold, text}`), `goal`, `leads`, `at`, `stats`, `thought`, `thoughtTurn`.
- `data/dashboard/notes/<chatId>.json`: the user's notes and threads. Updates never write it. It also holds `pairChanges` (#574), `agendaChanges` and `agendaCounter` (#573).
- (#573) A snapshot may hold `agenda`: `{ "<name>": [plan] }`, up to 3 open plans a person and the last 10 closed ones; the state file holds `agendaLog` (the newest 60 lines). Config `agenda: { on: false, scope: "focus" | "present", todayTurns: 8, weekTurns: 30 }`. Formats: the Roleplay repo's `docs/DATA-FORMATS.md`.
- `data/dashboard/voices/<chatId>.json`: `{v, mode, colors, hand}`, one colour per person.

## When a model is called, and when code decides
- Model: the sensor call, one per reply. In fast mode the reply carries a `<vertep_state>` tag and `fastReply` uses it instead. A card with no soul is rated first.
- Code: stats, clock, snapshot keys, stale snapshots, journal and said caps, insert text, trimming and budget.
- The model supplies words and ids only. Stat values come from `applyTurn`.
- The event table (`EVENT_ROWS`, 88 rows since #394) has a closeness `level` per row (0 anyone, 1 warm, 2 close, 3 intimate). `applyTurn` works the pair's stage out from the five numbers (`stageOf`) and scales the good effects of a row with a level (`stageFactor`: x1.5 ahead of the stage, x0.5 below; harm, level 0, a cold bond and the pulses never). A user row in `dashboard/events.json` may carry `level`; without one a changed default keeps its own. Pinned by `test/rp-dash-stage.test.ts`.

## Flow
1. The reply ends. The UI posts `/dashboard/update`. `readUpdate` calls `runUpdate`, which calls `planUpdate`.
2. Snapshots after the base that no longer match the line are dropped. With no new messages, the update stops with no model call.
3. `askSensor` sends the prompt. The route returns `__llmPending` with a stash, and the host calls it again when the answer is in.
4. `commitUpdate` parses the answer. A non-JSON answer sets `lastError` and keeps the old state. Only a rate-limit error is retried.
5. `applySensor` writes snapshot `K`, then runs `applyNotebook`, `applySaid`, `applyJournal`, `applyThreads` and the edges (`withPairChanges` for the hand edits before this message, `applyEdges`, `applyPairEvents`, `withPairChanges` again for the edits on this message), and saves the file only if it changed.
6. A journal line is stored only about the user or a present character, and only when it differs from the current one. `keepJournalLines` then trims that pair to four sensor lines.
7. Before the next reply, `llmRequest` calls `buildInsert`, which reads the snapshot the line stands on.
8. `journalBlock` and the said block follow the Dashboard block; each goes in with `withTailInsert`, in that order.
9. A swipe rolls back by reading the snapshot before its target. Later snapshots are dropped with `dropSnapshot` and read again from the last one that stands.

## What reaches the reply prompt
- "Relationship dashboard": the scene line, a "Bond with <user>" line (the constellation plus up to two tails) before each block's five feelings, one block per focused character (the speaker; in a group chat up to `GROUP_FOCUS` (4), the most recently involved first by `byAttention` (#496); in a narrator card chat up to `FULL_FOCUS` (3)), notebook lines, layout, the pair line (`edgesLine`, #574: role, closeness, warmth and ties as words, four lines at most; a speaker also gets their own side towards up to two people who are away but matter, marked "not here"; a narrator gets none of them; a chat that continues another gets them from the carried start), an "Also present" line, open threads (main quests first, with steps) and a closing line. Words only.
- While the snapshot has `userGone` (Roleplay branch `claude/user-away`, not merged yet), the scene line leaves the player out of "Present:" and adds "<user> is not in the scene (left <where>). The people here go on with their own business; <user> comes back only when the player writes it." Owners: `userGoneOf` (reads the sensor's `userGone`, carried until the player is back) and `USER_GONE_RULE` (appended in `sensorSystem` and `fastInstructions`). Verify the line on `main` once the branch merges.
- "Dashboard · journal": `journalBlock` for each focused character whose notebook may show. The thought appears only while fresh (`thoughtTurns`, default 3). People lines are cut to `journal.maxTokens` (40 to 400).
- "Dashboard · said": a fixed room of `SAID_TOKENS` (120).
- (#573) "Dashboard · own plans", only while `agenda.on`: `[Own plans: <name> wants <plan> (<horizon>); next step: ...; done when: ...]` for the speaker (the people in focus of a narrator chat, up to 3, or everyone present up to 6), only where the notebook may show; every open plan and a line that the people here follow their own while `userGone`. At most 120 tokens a person (`AGENDA_BLOCK_TOKENS`); the reserve row "dashboard agenda" (the plugin's `insertCeiling` and the engine plugin's `hookInsertTable`: a group 3 people, or 6 for scope "present"; a card chat 2).
- "Dashboard · note", "reminder" and "fast sensor" appear only with a nudge or fast mode.
- Voice colours never reach the prompt.

## If you change X, also touch Y
- Sensor output shape: the default sensor prompt parts, `applySensor` and the apply functions that read each field, `docs/DATA-FORMATS.md` "Dashboard state", `test/rp-dash-journal.test.ts`.
- Journal fields or caps: `keepJournalLines`, `journalPreviousLines`, `journalBlock`, prompt board key `plugin:journal` in `llmRequest`, the journal row in `docs/COUPLINGS.md`.
- The pair vocabulary (a rung or a tie type): `src/lib/pair-ties.js`, `bun scripts/sync-pair-ties.ts`, Social's `plugins/life/plugin.js` by hand (`docs/COUPLINGS.md`, pair vocabulary), the Relations UI strings `dash.pair.rung.*` and `dash.pair.tie.*`, `test/rp-pair-ties.test.ts`.
- The pair events or the sensor's pair rule: `PAIR_EVENTS`, `PAIR_EVENTS_RULE` (each event has a trigger line, and a routing sentence sends a deed between two other characters to `pairEvents`, never to `events`; the first wording is `PAIR_EVENTS_RULE_OLD`, past default 27) and a new past sensor prompt (the default before is kept in `PAST_DEFAULT_PROMPTS`; the tests that name past prompts by their place from the end move by one), `OUTPUT_SHAPE`, `dash.pair.event.*`, `docs/DATA-FORMATS.md`, `test/rp-pair-events.test.ts`, `scripts/pair-events-bench.ts`.
- A new insert part or budget: `insertCeiling` must match `buildInsert`, and the engine's fallback table must change with it (`docs/COUPLINGS.md`).
- The clock: `advanceClock`, `clockLine`, `NEW_DAY_BACK`, `test/rp-dash-clock.test.ts`. A hand edit (#490): `clockRoute` (`POST /dashboard/clock`) sets `time` and `day` on the newest snapshot's clock and marks it `hand`; `advanceClock` ignores a sensor time while `hand` is set unless the player's lines state one; the UI is the date pencil's popover (`DateEdit`, `useDashboard.setClock`); `test/rp-dash-clock-edit.test.ts`.
- Lie beliefs: `believersOf` has a copy in the Litopys plugin (`docs/COUPLINGS.md`, beliefs).
- Name helpers: `askSensor` depends on `expandNamesFor`, which has copies in other plugins (`docs/COUPLINGS.md`, helper names).

## Traps
- A new constellation: `CONSTELLATIONS` (first match wins), `BOND_WORDS`, UI `CONSTELLATION_STATS`, `dash.const.*`/`dash.constLine.*`, `test/rp-dashboard.test.ts`. `cfg.bond.inject` switches the line off. UI labels (`tierIndex`) have four steps, the prompt eight.
- A non-JSON answer is not retried. Only a rate-limit error is.
- A character missing from `present` for one turn used to lose their `Wearing:` ids in the next sensor input, and came back with duplicate garments (#409). The ids of absent characters are listed now; do not cut that line to save tokens.
- The guards in `applyLedger` (`goneWhere`, `speaksOf`, `sameKindOfGarment`) read English item texts only. An item text in another language passes through as before.
- An item that is not in `see` stays for ever, and a removal no sentence describes is never reported (#410).
- A snapshot without `sig` is never read again.
- (#574) `by: "player"` is per direction. `applyPairEvents` skips a pair only when both directions are hand-set and moves the other direction when one is. Saving one side rewrites the two-sided ties on the other side (a parent here is a child there) and keeps that side's own order (`pairMirrorOnto`); the editor says so before saving. A tie list is at most four on each side, so a mirrored tie can be refused by the other side's limit (`pair-tie-limit`).
- (#574) A chat that continues another carries the pairs in its inherited start, hand-set sides included (owner, 2026-12-02); the inherited base has no key on the line (`ctx.base.key` is null), so `applySensor` takes the replay start from `B.edges` when `B` exists and the key is null, and the view and `pairRoute` take it from the carried snapshot.
- (#575) With the real event vocabulary the default sensor model filed pair deeds in `events` instead of `pairEvents` (3 to 8 of 24 came through on invented Ukrainian scenes); the routing sentence of the rule took it to 18 to 21 of 24 with no false events (`.fork/handoff/character-relations-574/MODEL-SWEEP-3.md`). `applyPairEvents` already drops any row that names the user and any event outside the list, whatever the wording.
- (#574) The sensor's `pairEvents` default to quiet: on invented scenes DeepSeek V4.1 Flash reported the right event in 12 to 14 of 24 wanted calls and no false ones between two other characters. A model that thinks first (GLM 5.3 Flash) spends the default 3000 answer tokens on thinking and answers nothing; on 8000 it works. Numbers: `.fork/handoff/character-relations-574/MODEL-SWEEP.md`.
- (#573) Fast mode does not carry the agenda key: with `mode: "fast"` the plans stand still. A plan said again as it was is no event and no log line (a sensor that repeats it each turn would fill the 60 lines). A plan set by hand (`by: "player"`) keeps its words, finish line and horizon against the sensor and never ages. The log lines of a swiped snapshot go with it (`dropSnapshot`); a re-read of one message writes its lines again, not twice.
- (#573) The first browser run found two defects the tests did not: a duplicate `agenda` key in the state view (the config object overwrote the plans), and the plan form had no visible labels once its fields were filled.
- The sensor sees the previous people lines but never the previous thought.
- A clock time the report does not state is marked approximate. The day count only moves forward.
- A new insert part without a row in `insertCeiling` overflows the window silently.
- A user journal line always wins over a sensor line. No route writes user lines yet.

## Tests that guard it
- `test/rp-dashboard.test.ts`: partial JSON, a non-JSON answer keeps the old state, the insert in `llmRequest`.
- `test/rp-dash-clock.test.ts`: `advanceClock` and the scene line of the insert.
- `test/rp-dash-journal.test.ts`: `OUTPUT_SHAPE`, `llmRequest`, `journalBlock`.
- `test/rp-dash-bond.test.ts`: bands, bond line, tails, the switch.
- `test/rp-insert-ceiling.test.ts`: `insertCeiling` rows.
- `test/rp-pair-ties.test.ts`, `rp-pair-edges.test.ts`, `rp-pair-events.test.ts`, `rp-pair-edit.test.ts`, `rp-pair-data.test.ts`, `rp-dash-edges.test.ts` (#574): the vocabulary and its copy, the edge shape and merge, the events and the rung, the hand edit route, the words of the Relations box, the reply line.
- `test/rp-dash-things.test.ts`: item ids in the Previous state, `applyLedger` ("clothes do not pile up").
- `test/rp-agenda.test.ts`, `test/rp-dash-agenda-box.test.tsx` (#573): the switch, the card's seeds, the sensor report, the six guards, the log, the player's edits and their replay, the reply part and the box; `test/rp-insert-ceiling.test.ts` has the reserve row.
## Not verified
- (#573) The sensor's `agenda` key on live models (cost in tokens, how often a model reports a sensible plan, how often a guard fires): the bench of the plan's step 5 is not run; the owner's test chats were not sent anywhere. A card-seeded plan in the browser (the throwaway card had no profile; the repo tests cover it), the Ukrainian strings on screen, a screen reader, the light theme of the box. The guide translations of `dashboard.md` are refreshed (13 locales; the new section by a cheap model, read in Ukrainian and Russian only).
- (#574) A hand-set pair against a real sensor update (the mock sensor answered `{}`; the repo tests cover the rule), a card-origin tie (`origin: "card"` is read and shown, nothing writes it yet); romance has no age check in Roleplay (owner, 2026-12-02: a card has no age field), a screen reader, the Ukrainian strings on screen, and how live models name pairs in a long chat (only invented scenes were tried).
- The 10 second plugin limit. `docs/COUPLINGS.md` cites a 10 second sandbox cap and a 20 second `CALL_TIMEOUT_MS`, but that constant is in the engine repo. No route-level limit was found here.
- The engine's reserve and fallback table for `insertCeiling`.
- Swipe rollback has no test read here. `test/rp-quests.test.ts` and `test/rp-dash-said.test.ts` were not opened.
- The UI loop in `src/lib/store.ts` that waits for `__llmPending`: the function holding it was not identified.
