# Roleplay: traps and "change X, touch Y", collected from every page

Built by a script from the pages of this handbook; do not edit by hand. When a page changes,
rebuild this file. The page named in each heading has the detail.


## From `roleplay-card-ops.md`

Change X, touch Y:
- The Profile's Summary (#678): the field `profile.summary` reads and writes the prose and never switches it on or off; each subject of the outline says `summary: "sent"` or `"kept"` when it has one, so an agent knows whether a change in the lists reaches chats. `profile.intimacy` and `intimacy: "sent"` or `"kept"` do the same for the Intimacy Summary.
- `card-ops.ts`, `profile.ts`, `card-relations.ts`, `lore-conditions.ts` or `pair-ties.js`: run `bun scripts/sync-card-ops.ts`; a test fails until then.
- A new card field or list op: `card-ops.ts`, the `edit-large-card` skill, the guide page `characters`, DATA-FORMATS if the format changes.
- The 428 `confirm` shape: engine `appRequestTool`, `builtin-skills/app-authoring/SKILL.md`, `confirmFor`.

Traps:
- A plugin cannot write a file over 16 MB (4 MB before engine 1.24.0, #631). A larger card is refused with a 413.
  A 15.8 MB card with inline sprites applied in about 0.9 s within the sandbox's 64 MB heap (measured).
- The revision is size and write time. Hashing a 5 MB card in the sandbox took about 2 s (measured).
- A cast member has no stored id: `cast:2` holds only within one revision.
- The description and personality of a card with a Profile are written from it; `core.*` refuses them.
- Pictures are asset-store URLs only (`/v1/assets/<64 hex>`). The avatar stays with the editor.
- The confirmation is a step for the user, not a lock: the agent can still write the workspace files directly. For lorebooks the skills `lorebook-craft`, `edit-large-card` and `card-import` forbid it; no code does.
- A new entry field in DATA-FORMATS needs a line in `ENTRY_FIELDS`, or the agent cannot set it.
- The engine cuts a card's detail at 4000 characters: `cardDetail` stops at 3600, so the count of the rest and the shared-book line stay.
- An engine before 1.24.0 sets no `req.from`, so the route writes without a card there.


## From `roleplay-creator.md`

Change X, touch Y:
- The prompt pack: run `bun scripts/sync-creator.ts`; a test fails until then.
- A new input of the card call: `cardFrom` in `draft.ts`, or going back will not notice it changed.
- A new field of the draft: `newDraft` and `readDraftText` (a kept copy from before has no such field).
- A new part of the card step: `PartId`, `PARTS`, `hasPart` and `partText` in `draft.ts`, its body in `creator-sections.tsx`, its row in `creator-card.tsx`, `CR_PARTS` in the pack if a model can write it, and `cardMark` if the example dialogue depends on it.
- What the wizard sets in the Soul: `begunSoul` and `overBegun` together, or the automatic rating overwrites the user's choice.
- The steps or a button's name: the guide page `characters`, section "A character made with a model".

Traps:
- A write to the browser's storage costs the size of the app's whole storage (`engine-apps-bridge.md`, Traps). The draft is written 0.8 s after the last change and when the page or the window closes; not on every key.
- The app frame has an opaque origin, so there is no IndexedDB. The draft holds at most 6 versions a concept, and above 150 000 characters the card before a rewrite is not stored.
- The state lives outside the component: closing the window does not stop a call. Only Stop, Discard and starting a new one do.
- A result moves the user to the next step only if they are still on the step they pressed the button on.
- `Glance` stands twice in the page (inside the list on a narrow window, as a column on a wide one); only one is shown. A test or a script must look for the visible one.
- The Summary goes to the card's `personality`, not to `description`; a pinned fact that is only in the Profile's lists is not read by chats (check `pins-unread`).
- `asEditable` moves the reply's notes into the Profile and empties `notes`; without that a saved edit would get them twice.
- A static render in a test reads the store's initial state: put the draft there (`test/rp-creator-client.test.ts`).


## From `roleplay-dashboard.md`

Change X, touch Y:
- Anything the reply model reads: `test/rp-prompt-golden.test.ts` holds whole prompts in `test/golden-prompts/`. Update with `UPDATE_GOLDEN=1` and read the difference.
- Sensor output shape: the default sensor prompt parts, `applySensor` and the apply functions that read each field, `docs/DATA-FORMATS.md` "Dashboard state", `test/rp-dash-journal.test.ts`.
- Journal fields or caps: `keepJournalLines`, `journalPreviousLines`, `journalBlock`, prompt board key `plugin:journal` in `llmRequest`, the journal row in `docs/COUPLINGS.md`.
- The pair vocabulary (a rung or a tie type): `src/lib/pair-ties.js`, `bun scripts/sync-pair-ties.ts`, Social's `plugins/life/plugin.js` by hand (`docs/COUPLINGS.md`, pair vocabulary), the Relations UI strings `dash.pair.rung.*` and `dash.pair.tie.*`, `test/rp-pair-ties.test.ts`.
- The pair events or the sensor's pair rule: `PAIR_EVENTS`, `PAIR_EVENTS_RULE` (each event has a trigger line, and a routing sentence sends a deed between two other characters to `pairEvents`, never to `events`; the first wording is `PAIR_EVENTS_RULE_OLD`, past default 27) and a new past sensor prompt (the default before is kept in `PAST_DEFAULT_PROMPTS`; the tests that name past prompts by their place from the end move by one), `OUTPUT_SHAPE`, `dash.pair.event.*`, `docs/DATA-FORMATS.md`, `test/rp-pair-events.test.ts`, `scripts/pair-events-bench.ts`, and a run of `scripts/sensor-bench.ts` on the three working sensor models before and after (#576: keep its table with the change), `PAIR_EVENT_ALIASES` when an event is added or renamed.
- A new insert part or budget: `insertCeiling` must match `buildInsert`, and the engine's fallback table must change with it (`docs/COUPLINGS.md`).
- The clock: `advanceClock`, `clockLine`, `NEW_DAY_BACK`, `test/rp-dash-clock.test.ts`. A hand edit (#490): `clockRoute` (`POST /dashboard/clock`) sets `time` and `day` on the newest snapshot's clock and marks it `hand`; `advanceClock` ignores a sensor time while `hand` is set unless the player's lines state one; the UI is the date pencil's popover (`DateEdit`, `useDashboard.setClock`); `test/rp-dash-clock-edit.test.ts`.
- Lie beliefs: `believersOf` has a copy in the Litopys plugin (`docs/COUPLINGS.md`, beliefs).
- Roleplay UI, `src/components/dashboard/dash-merge.tsx` `ManagePerson` (Not in the scene / Put back in the scene, `leave-scene` / `enter-scene`) and `PutBackButton` (#598: the same `enter-scene` on every absent row, only on the newest state); `dash-wide.tsx` puts it on Ensemble rows, `dash-cards.tsx` `AwayList` ("Not in the scene" box under the Person panel, `dash-tabs.tsx`) on the phone and the strip. `leave-scene` folds the person (`compact`), and a folded absent person cannot be opened, so the row button is the way back.
- Name helpers: `askSensor` depends on `expandNamesFor`, which has copies in other plugins (`docs/COUPLINGS.md`, helper names).

Traps:
- A new constellation: `CONSTELLATIONS` (first match wins), `BOND_WORDS`, UI `CONSTELLATION_STATS`, `dash.const.*`/`dash.constLine.*`, `test/rp-dashboard.test.ts`. `cfg.bond.inject` switches the line off. UI labels (`tierIndex`) have four steps, the prompt eight.
- A non-JSON answer is not retried on Roleplay 4.209.1 and older, only a rate-limit error is. With #700 an unreadable answer is asked for once more.
- A character missing from `present` for one turn used to lose their `Wearing:` ids in the next sensor input, and came back with duplicate garments (#409). The ids of absent characters are listed now; do not cut that line to save tokens.
- The guards in `applyLedger` (`goneWhere`, `speaksOf`, `sameKindOfGarment`) read English item texts only. An item text in another language passes through as before.
- An item that is not in `see` stays for ever, and a removal no sentence describes is never reported (#410).
- A snapshot without `sig` is never read again.
- (#574) `by: "player"` is per direction. `applyPairEvents` skips a pair only when both directions are hand-set and moves the other direction when one is. Saving one side rewrites the two-sided ties on the other side (a parent here is a child there) and keeps that side's own order (`pairMirrorOnto`); the editor says so before saving. A tie list is at most four on each side, so a mirrored tie can be refused by the other side's limit (`pair-tie-limit`).
- (#574) A chat that continues another carries the pairs in its inherited start, hand-set sides included (owner, 2026-12-02); the inherited base has no key on the line (`ctx.base.key` is null), so `applySensor` takes the replay start from `B.edges` when `B` exists and the key is null, and the view and `pairRoute` take it from the carried snapshot.
- (#575) With the real event vocabulary the default sensor model filed pair deeds in `events` instead of `pairEvents` (3 to 8 of 24 came through on invented Ukrainian scenes); the routing sentence of the rule took it to 18 to 21 of 24 with no false events (`.fork/handoff/character-relations-574/MODEL-SWEEP-3.md`). `applyPairEvents` already drops any row that names the user and any event outside the list, whatever the wording.
- (#574) The sensor's `pairEvents` default to quiet: on invented scenes DeepSeek V4.1 Flash reported the right event in 12 to 14 of 24 wanted calls and no false ones between two other characters. A model that thinks first (GLM 5.3 Flash) spends the default 3000 answer tokens on thinking and answers nothing; on 8000 it works. Numbers: `.fork/handoff/character-relations-574/MODEL-SWEEP.md`.
- (#573) Fast mode does not carry the agenda key: with `mode: "fast"` the plans stand still. A plan said again as it was is no event and no log line (a sensor that repeats it each turn would fill the 60 lines). A plan set by hand (`by: "player"`) keeps its words, finish line and horizon against the sensor and never ages. The log lines of a swiped snapshot go with it (`dropSnapshot`); a re-read of one message writes its lines again, not twice.
- (#573, 4.186.0) A want the story presses every turn moves its step every turn, so `quiet` never grows and the plan never ages; told to the reply every turn, it kept itself alive (a real chat: a "today" plan open 25 turns over three story days, the character hostile to the player throughout). Only the Plan check, by age from `born`, catches it. Fast mode asks nothing and counts nothing. The same chat showed the sensor closing a plan as done and opening it again in the same words in one report; a new plan that overlaps one ended less than `AGENDA_REOPEN_TURNS` (10) ago is blocked.
- (#573) The first browser run found two defects the tests did not: a duplicate `agenda` key in the state view (the config object overwrote the plans), and the plan form had no visible labels once its fields were filled.
- (#598) On a narrator card every message's name is the card's, so "speaks" by message name never fires there; before #598 a `notHere` mark was permanent on such a chat while the sensor listed the person every turn, and `applySaid` dropped their lines as said by someone absent (`keptOut` row `absent`).
- The sensor sees the previous people lines but never the previous thought.
- A clock time the report does not state is marked approximate. The day count only moves forward.
- Sensor models put an agreement moved to another time into both `new` and `over`: `applyAgreements` keeps the record and its roll then. They also read "noon" as late morning, so the rule says 12:00.
- The line for "it is time" must say that the person comes in this reply. "Is there or arrives now" made the reply model write only the waiting (#675 bench).
- `withPairChanges` hands back the base snapshot's own list when there are no edits: copy it before changing it in place (#675).
- A new insert part without a row in `insertCeiling` overflows the window silently.
- A user journal line always wins over a sensor line. No route writes user lines yet.
- (#693) A field that comes from messages and carries no message key, turn or `at` cannot be cut at a branch message: it leaks the later story into the branch. Cut every new one in `forkStory`.
- (#693) `dashTextSig` and `dashHeadSig` in the engine are copies of `textSig` and `headSig` here. A difference throws away every reading after an old edit.
- (#693) An answer is dropped (`skipped: "moved"`) when its message was edited or swiped while the sensor read, or a later message was read first. The next reply or the catch-up reads it; the paid call is lost.


## From `roleplay-direction.md`

Change X, touch Y:
- The file shape: `cleanState` in the plugin and `directionScene` in the engine (two readers).
- The scene's priority (lock, director, Dashboard): `sceneNow` and `directionScene` together.
- A group's Dashboard focus: `GROUP_FOCUS` in relations and `DASHBOARD_FOCUS` in the engine's `hookInsertTable`.
- The note texts: `sceneLines`, `ruleNote`, and the reserve row "direction scene".
- A rule's shape or a set's numbers: `SETS`, `activeRules`, `cleanRules`, the Rules tab of the Direction window, the guide page `direction`.
- A beat's shape or `when` kinds: `cleanBeat`/`cleanWhen`, `beatCondition`, `beatStatuses`, `planRoute`, the Plan tab, the guide page `direction`, DATA-FORMATS.
- The scene boundary: `sceneOf` `moved` (World) and `dashboardScene` (Direction) read the same Dashboard fields in two places; the director's `sceneNew` is read by World's `sceneBoundary` from the state file.
- World people: the record shape World writes (`entities`: `id`, `kind`, `name`, `aliases`, `text`, `status`, `noReturn`) is read by `worldPeople`; a change to those fields in World's `cleanEntity` needs the reader updated. The director's `others` is read in `parseReport`, `inputFor`, `runRoute`, `judgeNext`.
- A set or a rule: `SETS` (rules, `tags` from `EXTRA_TAGS`, `templates`), the rule's `when` tags must be offered in that set (`test/rp-direction-sets.test.ts` checks it), the client's composed rule sentences and the `dir.set.*`, `dir.rulename.*`, `dir.tag.*` strings.
- A new scene kind: `EXTRA_TAGS`, `EXTRA_TAG_WORDS`, the client's `DIRECTION_TAGS` and `dir.tag.*`.
- The queued note: `cleanNext` in the plugin and `directionScene` in the engine (it counts `next.who` as present).
- `plugins/world` `directionQueued` repeats `dueAfter` over `next.after` to hold its secret hint for a reply that carries a beat or rule note (#545).

Traps:
- With no lock and `on` not true, the engine behaves exactly as before: no presence limit, every card whole. The state route then answers `source: "none"`, so the bar and the chips show no marks either (`sceneNow`).
- The lock works with the switch off and with no model: it is the player's, code only.
- An empty present list (the player alone) still counts as a known scene: every card is one line, but the turn pool falls back to everyone.
- The Dashboard fallback matches names by full name or first word only; the director's own matching also uses registry aliases.
- A report is tied to the reply's swipe: a swipe makes the director read the new text again.
- A rule is decided once per reported reply and the dice are seeded by chat, rule and reply key: asking again gives the same roll, a swiped reply (new key) rolls again.
- The engine counts a queued member as present at assembly, before `llmRequest` knows the note yields to World: in that rare reply the card is whole for someone who does not enter. A swipe of the carrier is not counted by `directionScene` (same as the return note).
- No rule fires without a director report for the newest reply: a failed director call means no rules that turn.
- "Steamy romance" is named by what its rules do (privacy, interruptions, tension); like every set it never fires in an explicit Dashboard scene (`decideRules` and `decideBeat` hold there).
- A wider tag list costs the director a few tokens and may cost accuracy on the base kinds (not measured); a free model may stay on the base list.
- The draft is whatever the director's model writes: a weak model gives generic beats, and `cleanDraft` only repairs the shape (kinds, names, repeats), not the quality.
- A World person has no card in a group chat: the note carries one sentence from the record and the writing model invents the rest. The engine's `directionScene` knows nothing of them (nothing counts as "present" for them), so they are never in the roster; "came" comes only from the director's `others`.
- A free director model may ignore the extra `others` line: the result is then `mentioned` (the name is in the text) at best, `missed` otherwise. A name the director writes differently from the record (another alias) is not matched.
- World is not told that Direction brought someone: its own bench gap and silence still follow the Dashboard.
- A beat's `place` is a case-insensitive substring of the Dashboard's place text (the sensor's own wording), not a registry place: a beat that names a place the sensor words differently never fires by itself (Fire now still works).
- A due beat waits only while the boundary is KNOWN not to have changed. Its `dueKey` is the reply it became due on, so a swipe of that reply restarts the wait.
- World's hold is not in its log, only in the cast status (`castWait` is the one trace).
- Not built yet (phase 2 on purpose): place, time and warmth conditions for rules; the `leave`, `spotlight` and `event` actions; a firing limit; rules written from scratch; other sets. World's NPCs inside rules and beats are phase 3b.


## From `roleplay-entity-registry.md`

Change X, touch Y:
- Matching steps (`regFind`, `regTranslit`): edit `src/lib/entity-registry.js`, run `bun scripts/sync-registry.ts`, and keep `xsTranslit` in `plugins/engine/plugin.js` in step. Its comment asks for this.
- File shape or repairs (`regValidate`, `regLoad`): check the old-card repair tests in test/rp-dash-registry.test.ts.
- Thing id prefix: `regValidate`, the `t#` to `o#` rename in plugins/relations/plugin.js (near lines 1615, 2513 and 2526), and the World prompt's `ref` rule (plugins/world/plugin.js near line 2112).
- Merge rules (`regMerge`, `regApart`): the Dashboard merge UI in `src/components/dashboard/dash-merge.tsx` and the `MergeOp` type in `src/lib/dashboard.ts`.
- Anything the World DM stores as a name (`canonSpace` in `applyReport`).
- Voice colours: `voicesRoute`, `pickVoiceColors` and `src/lib/chat-voices.ts`.

Traps:
- World `holder` and `inside` are names on purpose; ids for them are planned, not built. `docs/ENTITY-REGISTRY.md` says so in "Holder, inside and place: names on purpose" (Roleplay branch `claude/handbook-findings`, 0185b00). A reader that needs the id of a thing or place uses the record's link (`state.regIds`) or the Dashboard's items. Do not assume an id in those fields.
- There are two transliteration functions: `regTranslit` (registry) and `xsTranslit` (lorebook). They must agree on the same words. A test checks behaviour, not the two functions directly.
- The sync script copies the source into relations, world and litopys only. The engine and agents plugins have no copy of `resolveName`.
- `resolveName` can return `{ ambiguous }` with no `id`. Check `r.id` before use. Callers check `r.step > 1` before `regLearn`.
- `regLoad` uses the `from` chat's file only when the chat has no file of its own. A malformed file gives an empty registry, not the copy.
- `t#` is a Dashboard thread and a thing is `o#`. Older files are renamed on load. Some test titles still say `t#`, for example test/rp-world-ids.test.ts line 41.
- A Dashboard rename does not change registry names. A stale name in `personIds` is looked up again and dropped if it no longer resolves.

- A World place record that shares a name or alias with another place record (not dormant) that is not linked to the id loses its `ref` (`placeTwin` in `linkToRef`); names in two alphabets cannot be compared by words, and a wrong ref puts the record's names on the tracker's entity (#514). A spot (`size: spot`, `inside` naming the record that holds the id) may take the same id (`spotPair`); `placeRecordOf` then prefers the spot. `trackedThings` lists a linked place id again when its text has two levels and place records not linked to it exist.


## From `roleplay-forge-agents.md`

Change X, touch Y:
- A card, checker rule or executor step: edit the source, run the sync script, commit both, update tests and the "Agents" section of `docs/DATA-FORMATS.md`.
- A Dashboard field: `DASH_FIELDS` and `DASH_WRITE_FIELDS`, the Dashboard in `plugins/relations`, and `docs/ARCHITECTURE.md`.
- A permission: `UNSUPPORTED_NEEDS`, the checker's `needs`, and the permission prompt text.
- An error code: `docs/DATA-FORMATS.md` and the `ag.issue.<CODE>` keys read by `src/lib/agent-issues.ts`.
- A recipe: its file in `.skills/agent-craft/references/`, then the recipe sync script.
- The RPG sheet recipe (`recipe-rpg-sheet`, id `rpg-sheet`) carries a copy of the RPG app's rules in the Script cards (`baseHp`, injury shares, `xpFor`, `WEIGHTS`, `foeStats`): a change in `Molfar.Vertep-RPG` `src/rules/tuning.ts` or `foes.ts` needs the rules block of `b1`, `b2`, `c1`, `c2` changed too, and the expected table in `test/rp-rpg-sheet.test.ts` refreshed (entry in `docs/COUPLINGS.md`). Its readable sources and the build script are in `.fork/handoff/rpg-sheet/`; each Script card is limited to 8000 characters, which is why one job runs over five cards. Experience (4.180.0): Script `b2` pays everyone on the sheet once when a foe's state becomes `down` (`paid` flag on the foe; `worth(level gap)`: 0, 10, 30, then 80 + 40 per level, at most 400, the agent's own tuning), `b1` and `b2` put "X reached level N" into `S.news`, which `c2` turns into "Just now: ..." in the hint; `news` is reset by `b1` every run and `a.js` `load` drops it, while `load` must keep `paid` on a foe.
- `expandNames`: five plugins carry a copy (see `docs/COUPLINGS.md`).
- Where a growth block acts: `growthReach` in the plugin and its mirror `growthReach` in `src/components/character/memory-api.ts` (the dialog and the Carries row read it); the Memory tab (`memory-growth.tsx` with its Chat picker, which filters by the mirror and reuses `src/components/canvas/chat-picker.tsx` with `allLabel`/`onAll`/`note`; `memory-growth-where.tsx`), the chat's `carries-growth.tsx`, and the guide page `memory`.

Traps:
- `plugins/agents/plugin.js` `modelFor` (the agent's model chain: own role model, the Agents model, the app's helper model `ui.helperModel` (#570), the Dashboard sensor, the chat, the app default) is exported so `test/rp-helper-models.test.ts` can compare it with the page's copy in `src/lib/helper-models.ts` (#509). The trial run's `trialModel` skips the sensor step on purpose and the page does not show it.
- A hand edit between the markers is overwritten by the next sync, and the generated-block test fails.
- `summary` passes the checker as an Input source, but `sourceValue` returns nothing for it. `preGenInjections` and `parallelResults` are refused by `UNSUPPORTED_NEEDS`.
- `docs/DATA-FORMATS.md` says the `before` and `parallel` triggers are not yet run. The code runs them (`pickAgents`, `runBefore`), so that note looks stale.
- A regenerated reply restores state from before, so a rerun does not count twice.
- `.skills/agent-craft/SKILL.md` names paths under `apps/roleplay/`, which do not match this repo.
- A story is the chat and the chats that continue it (`litopys/links.json`), not the earlier ones. A story proposal never revises a block with another scope. A missing helper inside `llmRequest` is swallowed by its `catch`: the portrait just vanishes from the prompt.


## From `roleplay-import.md`

Traps:
- The browser PNG reader ignores iTXt. Direct import of such a card fails. The plugin's iTXt handling applies only inside zips.
- File kind is by extension in `importCardFiles` but by bytes in `cardFileKind`.
- The size-limit text conflicts: the plugin says 16 MB, the browser says 200 MB for the same route.
- A library zip does not restore themes or backgrounds. The batch route does write themes.
- Re-import makes copies, not merges.
- Card regex scripts are stored twice.
- A chat without a sidecar lands on preset `default` and the settings persona.
- The chat-memory `dup` flag is a mark only; it does not block selection.
- A library zip with a sprite folder but no card of that name in the same import leaves the sprites unattached (a note says so); the pictures stay in the asset store.


## From `roleplay-letters-mailbox.md`

Change X, touch Y:
- Adding a letter `why`: `WHYS` and `buildLetterRequest` in `plugins/letters/plugin.js`; `LetterWhy`, `candidatesFor` and `CARD_REFUSALS` in `src/lib/letters-core.ts`; the reader's buttons and the `letters.reader.why.<why>` string in `src/components/letters/letter-reader.tsx`. Then the tests below.
- Changing a default limit: `DEFAULT_CONFIG` in `plugins/letters/plugin.js` and `DEFAULT_LETTERS_CONFIG` in `src/lib/letters-core.ts` both hold the same values. Change both, and the ranges in `cleanConfig`.
- Changing the streak: `FAIL_AFTER` and `MODEL_FAILURES` in `src/lib/letters-core.ts`; the streak tests.
- Changing the helper names: the `expandNames` copies (`plugins/letters` is one of five) listed in `docs/COUPLINGS.md`.
- Changing mailbox item kinds: `MailItem` and `valid` in `src/agent/mailbox.ts`, `acceptMail` in `src/agent/memory.ts`, and the preview in `listMail` in `src/server/app.ts`.

Traps:
- The premise that the engine mailbox holds letters or finished chats is wrong. Its kinds are `skill`, `add`, `replace` and `retire`. Roleplay has no reference to `/v1/agent/mailbox` or `queueMail`.
- The failure streak lives in the browser's localStorage, not on the server. Another browser does not see it.
- The day cap counts only letters that were written, on the UTC day. A failed pass does not use up the cap.
- The plugin's Soul check (`hasSouls`, the card file) and the client's (`soulsOf`) can disagree. The plugin decides.
- `dismissLetters` keeps the cooldown, so a dismissed card waits. Opening a letter does not dismiss it; Reply and the Soul tab do.
- A read letter does not count as `waiting` in `limitReason` (`writeRoute` counts only letters without `readAt`): the card may write again after its cooldown while the read one is still listed.
- `{{user}}` stays raw in unplayed and nosoul letters on purpose (`docs/COUPLINGS.md`).
- `docs/COUPLINGS.md` has no Letters section. Letters appear only under "Names in helper requests".


## From `roleplay-litopys.md`

Change X, touch Y:
- Fact or chapter shape: `applyWorkerResult`, `factOps`, `farDigest`, `factLineOf`, `knownByOf`, `saveChatFile`.
- Budget rule: `budgetModeOf`. `docs/COUPLINGS.md` says the engine's `hookInsertBreakdown` must match; that copy was not read.
- Insert file fields: `traceRoute`, `carriesRoute`, `causeRecord`, and the engine readers listed in `docs/COUPLINGS.md`.
- What fired: `recordLitFired`, `firedRoute`, `src/lib/fired-load.ts`. The engine keeps its own counter, shown beside this one.
- Passage index format: `recallSave`, `recallBuild`, `recallCut`, `recallPassages`, `recallCandidates`, `verbatimFor`; bump `RECALL_V`. A change to how a chunk is cut (`recallPieces`, `recallLine`) changes every chunk's text: bump `RECALL_V` too, or every passage fails its hash until the rebuild.
- Embedding model: `vectorOf`, `vectorGaps`, `currentEmbedModel`, `noteScanModel`. Vectors of another model are not used. This device's model is read only from `.cache/litopys/embed-status.json`, never from the synced `litopys/insert/` trace (it carries the model of whichever device replied last; #419).
- Lies and beliefs: `liveLies`, `endBeliefs`, `moveLies`, and the believers copy in the Dashboard plugin.
- Consolidate's rules: `CONSOLIDATE_PROMPT`, `CONSOLIDATE_FOLD`, `foldable` and the two code guards must agree (a merged or rewritten text over `CONSOLIDATE_TEXT_MAX` is dropped in `parseConsolidateReply`; a merge not shorter than its parts is skipped in `addConsolidateProposals`); the hint `lit.set.autoConsolidateHint` and the guide page `litopys` name the trigger.

Traps:
- "(before that: ...)" behind a fact shows the old one's text: only when everyone who knows the new fact knew the old, and never to somebody who only suspects the new one (#694).
- A failed model call names its reason through `badReply`: a reply that filled its limit (`*_MAX_TOKENS`) says it was cut, and how much was thinking (#588). A new Library call gets its limit as a constant and uses it.
- A worker `update` of an ordinary fact is never silent: it is a `rewrite` proposal, and the worker made almost none before #580 (one in 19 chapters in a long real chat). Before the outcome check nothing in its prompt told it to close a plan, so a done plan stayed `plan`. A closure keeps `toType: "event"`; a new way to apply a rewrite must call `applyClosure` and store `undo.type`, or a closed plan stays listed as open.
- `witnessed` returns true for a chapter with no `cast`; an old chapter without one is visible to every character.
- A fact with no `knownBy` is known to whoever is in the scene, not to everyone.
- `saveChatFile` is the only place that removes the far digest. A new writer of the chat file that skips it leaves a stale far part.
- `budgetModeOf`: a stored `budget` with no `budgetMode` is read as fixed.
- `recallChain` and the link loop in `buildBackstory` both walk the links and must stay in step.
- `recordLitFired` does nothing unless the reply had a trace, a far part or passages.
- `verbatimFor` needs three or more word stems in the scan window; a chat with no link gets none from it (a passage of the same chat comes from `ownPassageFor`, #694).
- The passage index refreshes on the tick only when `cfg.verbatim === true`.
- A chunk never crosses a closed part (`chatOrigin(m).n`), so a reply reads one part; the chat store's part layout and `chatOrigin` must stay as they are.
- `factRecency` (#50) ranks a fact up for having been sent in earlier prompts (`markUsed`). It does nothing while the whole record fits the budget; under a tight budget it keeps the facts that were repeated most (#488).
- Before #488 a merged sentence over 300 characters was cut and stored mid-word; `looksCut` finds them and a pass can rewrite them (not every pass does).
- Retirement wording is fragile with a small build model: the 4.145.0 rule (retire a plan a later fact shows done) made it retire things people did or said; the prompt now asks for a rewrite in the past tense and keeps retire for pure duplicates and facts proven false (replay numbers in the Roleplay CHANGELOG).

- Anything that changes a fact's words must also say from which message they hold (`addPlaces`), or the prompt calls the old story the present one. Five play models answered 31 of 50 questions with the outdated fact when an old note stood last, 5 of 50 in the right order (2026-12-24, made-up records). `src` stays the place it was first told: `stillSeen` and the Library read its chapter.
- A branch (`forkFrom`) leaves a merge with later parts behind and takes the parts back; it can restore reworded text only from an accepted proposal that is still in the list (the oldest settled ones are dropped) and has `undo`.

- What leaves the prompt must be told by a chapter (#690). The engine writes where the history began (`litopys/prompt-cut/<chat>.json`) and `buildInsert` takes every chapter that starts before it (`chaptersBeforeCut` with `gone`), a scene the cut falls inside and an outdated chapter too. Without the engine's record it takes only whole scenes. Anything new that drops history messages must move that count, as the "last N messages" filter does now.
- The engine keeps copies of `sceneEnds`, `coveredCount`, `skipRanges` (`litSceneEnds`, `litSkipRanges`): change both.
- Impersonate goes through `impersonateInsert`: backstory and record only, by what the player's character knows, no insert file, no count.
- (#691) A long scene is cut into whole parts of `maxMessages` from its start, so an old record's borders and the parts' borders differ. `workList` goes by the messages no usable chapter tells, not by scenes: a rule that looks only at "the first free run" or "after the last chapter" leaves messages untold for good, and the facts of the rewritten chapter are gone by then.
- (#691) `userKeeps` is the list of what an edit may not take away (`origin` user or dashboard, `edited`, `kept`, a pin that is not the worker's own). A new way for the user to say yes to a fact must set one of them.
- (#691) `failureOf` reads a provider's words: a filter's refusal may carry a 403 and the word "credits". A filter counts against the scene, a lost connection never does, a time-out has its own longer count. The list `refused` has no limit on purpose: an entry dropped from it is asked again for ever.
- (#691) `dropGone` runs only when `wholeChat` says every message is on disk (`transcript.count`, the parts): in the middle of a sync a missing message only looks deleted.
- (#692) `sameFact` prefers a fact too many to a lost one: any swapped word is news. `isNearCopy` (Consolidate) is looser: a synonym is no change.
- (#693) A carried note or lie (`src: "inherit"`) moves into the record unless a chat of the chain moved it (`movedBefore`) or holds that fact. A pinned note does not move while the Dashboard's block is on.


## From `roleplay-look-helper.md`

Change X, touch Y:
- The pack: run `bun scripts/sync-look.ts`.
- A block added to a `LayoutGrid`: a row in `LK_VIEWS`. A block that can be hidden in one chat: `LK_CHAT_BLOCKS`, `cleanLookMeta`, a `look.block.*` text, and the component asks `useHiddenHere`.
- A theme, a font or a slider's range: `LK_BASES`, `LK_FONTS`, `LK_SIZES`.
- How a theme becomes variables: only `paletteVars`.
- The names of buttons: the guide page `look`, the help article `kb.look-helper`.

Traps:
- A grid that is previewing must not store what it shows: `layout-grid.tsx` returns early from its own change handler.
- Hiding must not stop what works behind the block. The map's route tracker and the sensor stay mounted; only the drawing depends on the flag.
- Variables set on the chat's root are inline, so they win over a `:root` rule in Chat CSS.
- A chat has text colours only. A page colour of its own would fight the dark or light class of the whole app.
- Sizes and fonts are not part of a theme, so "larger text" for every chat is not something a new theme can keep: the sliders in Appearance do that.
- The window does not dim the page. A component that closes on an outside press closes under it unless it stands on the dialog stack.


## From `roleplay-lorebooks-regex-macros.md`

Change X, touch Y:
- A lorebook field: `docs/DATA-FORMATS.md` ("Lorebooks"), `src/lib/types.ts`, `lorebookToEngine`, `normalizeBook` (`docs/COUPLINGS.md`).
- Scan rules: `activateWorldInfo` and its `dryRun` guards, the labels in `blockedText`, and the `recordFired` shape (`docs/DATA-FORMATS.md`, "What fired").
- `chatBookReport` builds the "never" key as `recordFired` writes it (`<bookId>:<uid ?? title>`). The log keeps 300 entries, so a full log (`capped`) only hints at "never".
- Vectors: keep the cache local (`.cache/lorebooks`) and the model tag `m`. Embed calls must send `kinds` (`docs/COUPLINGS.md`).
- Regex stages: `runRegexScripts` and `resolveDisplayScripts`. The 500-character cap is in the engine and in `MAX_PATTERN`; keep them equal.
- Macros: `expandMacros` and `subMacros` in `WORKER_SRC`.

Traps:
- `used` grows for every entry, including skipped ones. After the first skip, every later entry is skipped too, even a short one that fits.
- Constant entries are not exempt from `probability` or the budget.
- A failed probability roll holds an entry for the whole reply. `delay` compares with the total message count.
- Keys are not macro-expanded: `matchEntry` and `keyMatchDirect` never call `expandMacros`. `docs/ARCHITECTURE.md` says `keyMatch()` already has `expandMacros`, which the code does not show.
- The server regex path has no time limit, only the 20000-character cut and the result cap. Only the browser Worker times out.
- The server cuts input to 20000 characters and returns only that cut text, so the rest is lost from a replaced message.
- Keys read the saved text, so a save-stage script changes what the scan sees. A display-only script does not.
- The two macro readers order differently: `{{getvar::x}}{{setvar::x::1}}` gives `1` in the flat passes and empty in the tree reader (SillyTavern's answer). One nested macro anywhere in a text switches the whole text to the tree reader.


## From `roleplay-meanwhile.md`

Change X, touch Y:
- How an offer is tied to a reply: `replyBefore` here and `newsOffered` in `plugins/relations` (Roleplay `docs/COUPLINGS.md`, "News from off screen").
- Event fields or effect types: `cleanEvent`, `cleanEffect`, the prompt's rules in `SYSTEM`, `spoilerView`, `factDraft`, Roleplay `docs/DATA-FORMATS.md`.
- Who may take part: the checks in `peopleList` and the "player never knows" line in `factDraft`; `test/rp-meanwhile.test.ts` guards both.

Traps:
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


## From `roleplay-memory-chain.md`

Change X, touch Y:
- The chain rule: `chatChain` in the engine and `recallChain` or `buildBackstory` in litopys. They are two copies.
- `verbatimBudget` limits: the reserve row "litopys verbatim" in `hookInsertTable` (engine) uses the same clamp.
- The vector file shape: Litopys `SHELF_*` names, engine `shelfVectorsFor`, and the split code on both sides.
- Editing a Data Bank file's text: use the `PATCH` branch of `/databank/:id`, which drops the stale vector (`dropShelfVector`).
- A snapshot book's shape: `bookChunks`, `chunkVisibleTo`, and DATA-FORMATS.
- Who knows what: `bookKnowers` must expand group tokens as the groups do.
- The archive rule: `ARCHIVE_BLOCKED` and `linkRoute` together.
- A new store of a chat (`<folder>/<chat id>.json`): `CHAT_FILE_DIRS` in `plugins/engine/plugin.js`, or it outlives the chat; and `forkStory` there, or a branch starts without it (#693).

Traps:
- DATA-FORMATS says a chat-scoped file reaches "up to 3 links back". The code walks up to 40 (`CHAIN_WALK_MAX`, `RECALL_CHAIN_MAX`), and COUPLINGS says 40. Treat the DATA-FORMATS line as stale.
- The CONTINUES sentence repeats in every near part, about 130 tokens each. At the default `linkBudget` of 800, a chain of four or more chats leaves the oldest near chat no room (COUPLINGS).
- A snapshot book matches names by spelling. "Sin" does not match "Sina Rose", and a nickname does not match at all (COUPLINGS).
- The profile plugin has no memory code. A persona's and a world's memory from imports is `importChat` in litopys.
- Making a link archives the earlier chat without asking, unless `archiveOnContinue` is off.
- Vectors of another model are ignored, and a file of another model is replaced as a whole.


## From `roleplay-personas-profile.md`

Change X, touch Y:
- The persona frame text (`personaFrame`): the litopys `PERSONA_MEMORY_RULE` and the presets' own lines (docs/COUPLINGS.md, "The persona text carries a knowledge frame"). Run `test/rp-persona-frame.test.ts`.
- The profile fields (`SHAPE`, `FIELDS`): the prompts, `src/lib/profile.ts`, and docs/DATA-FORMATS.md.
- The Summary: docs/COUPLINGS.md, "The Summary stands in for the Profile's lists". After any edit of `src/lib/profile.ts` or `card-ops.ts` run `bun scripts/sync-card-ops.ts` (the studio-cards plugin carries a built copy).
- `DEFAULT_POLISH`: `src/lib/seed.ts`. `test/rp-polish.test.ts` checks that the two are equal.
- The talkativeness rule: the engine copy and `src/lib/talkativeness.ts`. `test/rp-talkativeness.test.ts` compares them.
- The dice (`roll_dice`): do not feed it into the World DM check (docs/COUPLINGS.md, "Two kinds of dice").
- The binding rule: `newChat` in `src/lib/store.ts`, and the fallback in `chatPersona`.
- The Soul fields: docs/SOUL.md, `src/lib/soul.ts`, `hasSouls` in letters, and the relations plugin.

Traps:
- `INTIMACY_SYSTEM`: the age rule is its first line and is said again at the end of the message. With it only in the prompt a small model described a fifteen-year-old's hugs instead of answering NONE. Asking what a character does "when two of these pull apart" made models invent reasons and behaviour; the prompt now asks to put both side by side.
- The profile plugin never writes a card or a persona, and it never writes `molfar_soul`. Only the Soul tab writes the Soul.
- With a Summary sent, a change in the lists reaches no chat, and "How they changed" has no list line to replace: it quotes a sentence of the prose and stands in its place in the chats of its story (roleplay-forge-agents.md, "A growth block in the Summary"). So a rewrite of the Summary sends those blocks back to the separate part until Memory > Find all finds their new sentences. The label "Before Structure it" is data: rename it and the Summary loses the author's text.
- One person is one set of words (`personKey` in `card-relations.ts`, `personWords` in the relations plugin): "Yu Ji-eun" and "Ji-eun Yu" are one node, the first spelling met stands for them (`nameResolver`), and `{{user}}` is never a node. Remove writes `molfar_relations.hidden`; the tab hides those people and the seed skips every row of that card that names one. If a person "will not go away", look for another spelling of their words in `hidden`.
- Suggest never sees a secret or disabled lorebook entry, on purpose: a starting pair built from a secret would give it away to the cast. If a proposal looks thin, a secret fact may be the reason.
- Suggest's draft is not the Structure it draft: `relations-<id>.json` and `<id>.json` are separate files and separate routes, so one never replaces the other.
- Examples go with every reply, so an invented past, a new named person or a secret in them becomes a fact of every story. The prompt forbids them, `crCleanScenes` marks a person the card does not name (`unknown`). Told only to copy the marks of the first message, one model of three used asterisks on a card without any: `crMarks` reads the marks by code and says them outright.
- The proposal's names must be spelled as the graph has them: the plugin drops a pair whose name is not in the list the app sent, so a model that shortens "Prof. Venn" to "Venn" loses that pair.
- A card's compiled text is overwritten on the next save after a hand edit, once the app has asked.
- `chatPersona` must not call `chatUserName`: the comment in the engine says the recursion overflowed the stack.
- Helper calls with no chat leave `{{user}}` raw on purpose.
- Binding mode `chat` does not change which persona a new chat starts with.
- Editing the profile text changes group speaking weights for cards with no talkativeness value.
- The persona frame and its reminder add about 150 tokens to every reply for every preset (docs/COUPLINGS.md).
- `roll_dice` is not seeded, so a swipe gives a new number. The World DM check is seeded.
- Custom tool handlers are stored code run with the host object. Treat imported tools as code.


## From `roleplay-pictures-sprites.md`

Change X, touch Y:
- Emotion list (`RULES`, `STANDARD_EXPRESSIONS`): the Cyrillic stems, `MOOD_WORDS`, `NEAR`, `SYNONYMS` and `parseSpriteFile` in `src/lib/expressions.ts`, and the datalist in `sprite-batch-dialog.tsx`.
- Window layout or who a window shows: `src/lib/sprite-stage.ts` and `StageMenu` in `expression-panel.tsx`, the guide page `.skills/guide/pages/sprites.md` and the help article `kb.sprite-windows`.
- Sprite shape: `mergeSprites` in `src/lib/sprite-batch.ts`, `SpritesPanel`, and `keepStoredSpriteImages` in `plugins/engine/plugin.js`, which keeps stored images on save.
- Picture modes: `IMAGE_PROMPT_MODES` in `plugins/engine/plugin.js` and `IMAGE_MODES` in `src/lib/image-gen.ts`.
- Picture tool text: `handleTool` and `IMAGE_TAGS_DESCRIPTION` in `plugins/tools/plugin.js`.
- Portrait text: `portraitRoute` in `plugins/profile/plugin.js` and `portraitPrompt` in `src/lib/portrait-draw.ts`.
- Any call that sends a picture (Suggest, `relationsRoute`, sends none): `images: [img]` in `fillRoute` and `structureRoute` (`plugins/profile/plugin.js`), and `useFillEmpty` in `structure-draft.tsx`, which sends the portrait only with the Appearance fields (the warning there is for a portrait file that could not be read).

Traps:
- A sprite with no URL is an empty slot. `spritePool` leaves it out.
- Deleting the default sprite moves the default to the first one left. Deleting an outfit's last sprite clears the card's outfit (`sprites-panel.tsx`).
- Sprites show only when `showExpressionSprites` is true. An unset value counts as on in the expression panel, but off in the message row.
- Keyword rules match word starts, so one stray word can pick the wrong label.
- When the vision branch is off, the structure draft sends no picture and shows no warning. The warning appears only when a portrait cannot be read.
- A portrait for a group is never drawn (`missingPortraits`).
- A hidden picture is out of the model's history, but its prompt is visible in the attachment name.
- No image model gives a 503 with a plain message (`generateImage`).


## From `roleplay-places-map.md`

Change X, touch Y:
- The `placeMap` shape or limits: `cleanPlaceMap` and `cleanPlaceMapMeta` together, `docs/DATA-FORMATS.md`, `test/rp-place-map.test.ts`, the `rp-studio` meta case; the number of maps: `test/rp-place-map-many.test.ts` runs both cleaners and fails when they differ.
- The sprite stage's phone limit (`useComposer`, `limitArea`, `stageArea` are exported for the map): `place-map.tsx` uses them. `useComposer` watches the size of the message box and of the message list: a bar that loads late above the messages (a group's Direction bar) moves the list without touching the box, and the chip stood over the bars (#649).
- The World record fields `size`, `inside`, `visits`, `background`: `layoutMap`, the node card.
- A new kind in `PLACE_KINDS`: a picture set `<id>-1..4.webp` in the engine (`scripts/place-icons.json`, `scripts/place-icons.py`, `builtin-assets/place-icons/index.json`) and the kind list in the engine's `test/place-icons.test.ts`; without them the node keeps its emoji.
- A new icon: the same four places above; the app needs no change, it reads the engine's list.

Traps:
- "Out of the story": Undo does not bring back event cards that `retireEffects` in `plugins/world/plugin.js` dropped (the question says so when the deck has cards), and the record stays marked as written by the player. The World DM refuses a retired place by name, letter case, alias and record id, not by the tracker's id: a wholly different spelling comes in as a new place.
- The board is its own component, not `canvas-kit`: its cards carry ports and are 200 x 74.
- A swiped reply does not take back a road it walked; `at` is the last whole place seen.
- Positions are saved from an effect that runs on each records or scene read; `layoutMap` returns `added` only for nodes without a position, or it would write forever.
- The window's drag and resize use pointer capture and a `buttons === 0` guard: an app frame does not always hear a button released outside it.
- A page reload takes about 8 s before the chip shows (the World state call comes after the app boots).
- A World record that took the wrong registry id (the DM's `ref` on a second record of an old place) pins `here` and `placeMap.at` to it for the whole chat; since #514 a twin record's ref is dropped, and a spot of the place may share the id. The data of a chat hit before is not repaired by code.
- A road needs the scene's place to resolve to a World place record (`hereOf` in `plugins/world/plugin.js`: by registry id or by the words of the name). The Dashboard's place line is free text: when it names somewhere the book has no record of, `here` is null, `placeMap.at` is never set and no road is ever drawn (the owner's first real chat: 4 places, no `at`, no roads). The map says so in a line under the header (`place-map-scene`). The tracker only sees moves while the chat is open; it does not read the story's past.
- A rename on the map is a label in `placeMap.labels`, by record id: the record's name is never changed there, because the book, the Dashboard, spots' `inside` and things' `place` go by that name and travel by a tap will go by the record. `MapNode.name` is the label or the record name, `bookName` the record's, `names` all of them (the icon's kind is read from them).
- Travel does not move the Dashboard clock by code: the direction names the minutes, the reply narrates them and the sensor's reading of the reply moves the clock (as Skip time does), so a swipe takes it back. The first trip's street is invented by the reply; its name is kept on the road only when the player types it in or presses Keep on the offer.
- The picked icon is a file name of the engine's set. An older engine that lacks it shows the name's icon, and a kind that is new in the set but not in `PLACE_KINDS` can only be picked by hand (matching by name needs its words added there).
- The road's name read from the reply asks only after the stream has ended and only when the trip started with no name on the road; a swiped or regenerated reply is not asked again. The model may return junk: it is shown as an offer, never saved without Keep.
- The direction rides on the player's message (`directions`), so it shows as a chip and is cut from the words; brackets are stripped from names and the move so nothing ends it early.
- The default ready map is computed, never stored, so it changes when the places change enough to change the kind (a chat that grows from three streets to a modern-looking list may swap its plan). Choosing a map, uploading one or choosing the grid freezes it. `hasMap` hides a key the engine no longer has (an older engine: the grid).
- A menu in the gear popover does not close after an action (it uses an uncontrolled `Popover`): its entries change in place (`No picture` becomes `Use the automatic map again`). A browser check that clicks the gear again toggles it shut.
- The map pack is public art shipped with the engine; the maps are the owner's own generated pictures (permission given, issue #454). Social City does not use them.
- Two floating things fight for a phone's room: while the map is open the sprite stage returns nothing (`usePlaceMapOpen`).
- In the app frame an `<img src="/v1/...">` first fails (no session) and only then gets a blob URL from the bridge. An `onError` that acts on the first failure hides a healthy picture; the board acts only on an error whose `src` is a `blob:` URL.
- A hand mark is against the Dashboard's place line: once the sensor writes another line (or names a place of the book) it lapses by itself, which is meant; with no Dashboard at all (an empty line) it holds until one appears. Two saves in one tick (a trip keeps the road, then moves the mark) must build on each other: `PlaceMap.save` keeps `pendingFull`, cleared when the page has the new data; a handler that built from the render's `data` would overwrite the first save.
- Spreading changes positions the player may have placed: it is a button, not automatic, and the toast's Undo restores the `nodes` it replaced (rooms included).
- Levels: a place that has no position on any map is "new" and goes to the map the story is on, so removing a place from every map puts it back there; to take it off all maps the player hides it (`setHidden`). A plan level's `plan` place is not removed from the level above when the level is deleted. The `here` mark on a map that does not hold the story's place goes up through the levels' `plan` links (six hops at most). A scale change keeps the roads' `minutes`, which are the walking times at the old scale: the player resets them in the travel window. The generate window keeps its own state per open (a new key per open), and the drawn file is converted to WebP on "Use this map" (a PNG is several MB), the raw asset if that fails.
- A hook placed after the `if (!visible) return` in `PlaceMap` breaks the page ("Rendered more hooks"); the browser check caught it, no unit test can.


## From `roleplay-presets.md`

Change X, touch Y:
- A field on `Preset` (`src/lib/types.ts`): `presetToEngine`, `enginePresetToUI`, the reader in `assemble`, and `presetExport`.
- A stock preset: its `_<id>.json` template and its file. A new stock id must join the loop in `onAppUpdate`; `test/rp-chat-features.test.ts` lists the built-ins.
- A prompt board switch key: `PROMPT_BOARD_OFF_KEYS` or `PROMPT_BOARD_OFF_RE`, and the carries strip (`docs/COUPLINGS.md`).
- The persona line in the built-in presets: `personaFrame` in `assemble` (`docs/COUPLINGS.md`).

Traps:
- An empty object from the new-chat step is truthy, so `stepVars || ...` skips per-character memory and the user's default picks.
- `presetToEngine` writes a top-level `stop`, but no reader of it appears in `plugins/engine/plugin.js`; stop strings come from `studio.samplers.stopStrings`.
- Only the string `"absolute"` makes a depth injection. Raw SillyTavern numeric `injection_position: 1` is read as a normal section.
- `default.json` writes `prompt_order` as a flat list the engine skips, so every section is on.
- `importPreset` saves the preset before the regex batches, with no rollback.
- A file without `samplers` takes the open preset's numbers.
- The diff matches sections by name; two sections with one name show as one row.
- The engine's preset `PUT` does not enforce `readOnly`; only `updatePreset` does.


## From `roleplay-prompt-assembly.md`

Change X, touch Y:
- Add a part kind: `SOURCE_KINDS` in `src/prompt-sources.ts`, and the KIND tables in both `client-agent/src/inspector-sources.tsx` and `src/components/chat/prompt-sources.tsx`.
- Add a sibling insert: its row in `hookInsertTable` or an `insertCeiling` export, or the history budget leaves no room.
- Change the token estimate: `estimateTextTokens` in `src/agent/context-budget.ts` and `estimateTokens` in `plugins/engine/plugin.js`. The peek's BPE count is separate.
- Change the locator: `locateSources` in `src/prompt-sources.ts` and its copy in `plugins/engine/plugin.js`.
- Change the message hash: `promptHash` in `plugins/engine/plugin.js` and `plugins/litopys/plugin.js`.
- Change tail placement: `withTailInsert` in `plugins/litopys/plugin.js` and `plugins/relations/plugin.js`.
- Change where a card can send its scenario (positions or defaults): `scenarioPlaceOf` in `plugins/engine/plugin.js` and `src/lib/scenario-place.ts`; the key stays in `APP_STUDIO_KEYS` or going back to the preset does not save (`test/rp-scenario-place.test.ts`).
- Add a board switch key: `PROMPT_BOARD_OFF_KEYS`. A key missing from it is erased on save.

Traps:
- One prompt, two totals: the peek counts with a BPE tokenizer, the inspector with the character estimate. The inspector marks its total "≈" and its tooltip says the provider's count is "in / out" (`sizeLabel` in `client-agent/src/Inspector.tsx`, #388); both methods stay as they are on purpose.
- The lorebook budget counts characters, not tokens.
- Only the leading run of system messages is the system prompt. A later system part stays in place (see `generateModel`).
- World and agent text is joined into the newest user message, not sent as its own turn.
- The hook reserve is a ceiling. A hook that writes more than its ceiling is not cut.
- Lorebook and history text get regex; card and preset text do not.
- `{{random}}` and `{{roll}}` re-roll on each expansion; `{{summary}}` is always empty.
- A preview runs with `dryRun`: no timed lorebook state, no probability roll, no files written.
- Inspector labels rely on exact text; a part a hook edited shows as unlabelled.


## From `roleplay-rpg-handoff.md`

Change X, touch Y:
- The contract (fields of the encounter or the result): the RPG repo's `src/contract/index.ts`, its two example files, the copies in `test/fixtures/rpg-contract/`, `buildEncounter`, `cleanResult`, and Roleplay's `docs/DATA-FORMATS.md`. Bump the contract's minor version for an added field; a removed or renamed one is a new major.
- The id rule: the engine's `VIEW_NAME`, the RPG app's `ID_RULE` and the plugin's `ENC`.
- `openApp` or the shell op: the engine's `shellRequest`, `molfarShell`, `onShellRequest`, `test/security.test.ts` and `test/app-bridge-view.test.ts`.
- What the Dashboard shows as present (`present`, `personIds`): `gatherParty`.
- A new composer fill kind: `ComposerFill`, the composer's offer toast, both languages of its text.

Traps:
- The shell op is for official apps and the ones the user opened it to ("Links to Settings and Molfar", #783), and only from the app on screen. Any other copy of Roleplay or of the RPG app gets "not allowed for this app": the Fight window then says the fight is saved.
- The id is a view name (lower case, a letter first, 32 at most). A different id shape is refused by the shell, silently dropped by an old engine.
- `reads` is a grant the user gives on Home, per app and per pattern. Without it `GET /rpg/results` answers `state: "closed"` and the RPG app cannot read the outbox.
- The party is the newest snapshot's `present`, not the chat's cards: a character the Dashboard does not show is not in the fight. The persona is always the hero and always first.
- The RPG app's repository must hold a `data/` folder while engines up to 1.29.0 are in use: without it they refuse every write of the app ("path resolves outside app data dir"). Later engines make the folder at the first write.
- The first open of an app builds it and the shell may make its frame again, so the id handed over by `openApp` can be lost; the RPG app then offers the waiting fight in a banner (the fallback is tested).
- A foe that the Dashboard also lists as present is a party member: the model's opponents are only added by the player's window, never taken from `present` (a test keeps a "Goblin" in `present` as a member, on purpose).
- Results are not applied to the story: injuries stay in the result and the RPG app. Rollback by swipe (plan section 5.4) is not built; the result is tied to a chat, not to a message.
- `cleanResult` and the RPG app's `parseResult` are two copies; the fixtures are what keep them alike.


## From `roleplay-ui-shell.md`

Change X, touch Y:
- Any look or layout: `.claude/skills/ui-design/references/roleplay-vertep.md` (engine repo) says how it is built and what the owner decided.
- Add a section: `SECTIONS` in `sections.ts`, `ViewKey` in `store.ts`, `renderView`, `RAIL_HUES`, `DRAWER_VIEWS` if a drawer, `HUBS` in `hubs.ts` with its `nav.hub.<id>` line, and both languages.
- Colours: `cta` acts (button, tick, slider, link), an open tab is tonal, `primary` is the brand only (`test/ui-colour-roles.test.ts` lists its places), `destructive` is deletion and errors (`docs/UI-CATALOG.md` 2.4). Text is 12 px or larger; `test/type-scale.test.ts` counts the hand-written sizes, and its number only goes down.
- Add a settings tab: `SECTIONS` or `navItems` in `settings-view.tsx`.
- Change a palette token: `globals.css` `:root` and `.dark`, and `ThemeApplier`'s key list.
- Add or move a section between tiers: `tier` in `sections.ts` (the drawer tone and chip follow it); add a row to the Backstage menu in `backstage-targets.ts` and `useBackstageRows`.
- Change Dashboard tabs: `DashTabId`, `TONE_TAB` (`dash-common.tsx`).
- Change Canvas boards: `CanvasBoardKey` (`src/lib/canvas-board.ts`) and the Agents item.
- Add a link item to a section's view (like Agents or DM): `board` or `worldTop` on the item, `itemActive` and `prepareItem` in `sections.ts`, `isLinkItem` (keeps it out of `sectionsFor`).

Traps:
- `useIsMobile` and `sm:`/`lg:` follow the browser's width, not a window's: half a screen is about 600 px. Inside a window use container queries or `MasterDetail`'s `onCompact` (#650).
- `settings` has group `'none'`; Home's Settings button and the Game setup hub open it.
- A window's DOM order is fixed (`[...path].sort()`): reordering it would remount what is inside.
- Layouts, panes, windows and the dock live in this browser only (`vertep.*` keys).
- Two arrays are named `SECTIONS`: `sections.ts` and `settings-view.tsx`.
- Agents and Canvas share the key `canvas`; titles come from `sectionItemOf(key, board)`, so the Agents board reads "Agents".
- In a phone drawer `SectionPage` adds no title: a view needs its own `PaneTitle` there (Canvas has one in `CanvasView`; Settings has none).
- DM and World share the key `world`; the drawer and page keep the title "World" on the DM tab (`sectionItemOf` has no tab argument). A rail click on World or DM switches the tab without the World view's unsaved-profile guard.
- `ViewKey` also holds `connections` (shows Home) and `chat`; neither is in `SECTIONS`.
- On desktop a persisted section view becomes a drawer over Home; `drawer` is not persisted.
- Provider names of speech and the like (`tts.*`) are translated on the screen; the stored value stays English.
- `ThemeApplier`'s doc comment sits above `PROSE_FONTS`, not the component.

- Chats are never deleted at start-up any more. A chat without a line of the player's is "not started" (`src/lib/chat-list.ts` `isNotStarted`); the engine plugin reports `hasUser: true` for a chat it cannot read, so that such a chat is not offered for deletion.
- `test/ui-no-literals.test.ts` checks every screen; a proper name that stays English goes into its `ALLOWED` set. Texts of the built-in plugins (manifest name, description, Tools panel) are shown through `src/lib/plugin-text.ts` `pluginText`, which finds the `pt.*` key by the English text; `test/rp-plugin-text.test.ts` fails when one has no key.


## From `roleplay-world-dm.md`

Change X, touch Y:
- A new level: `LEVELS`, `HARD_LEVELS`, `FIGHT_LEVELS`, `THREAD_LEVELS`, `NEW_LEVELS`, `LEVEL_RULES`, `LIFE_BY_LEVEL`, the engine plugin's two level lists (`plugins/engine/plugin.js`, the feature flags and the Prompt board row), the client's `WorldLevel` (`src/lib/world.ts`, `src/lib/carries.ts`), `LEVEL_ICON`/`LEVEL_TONE` (`world-common.tsx`), the lists in `world-controls.tsx`, `world-profiles.tsx`, `world-start.tsx`, the `world.level.<id>` strings, the guide page `world-dm`, and the profile id lists in `test/rp-world.test.ts`.
- A scene kind, a story type or a purpose: `SCENE_KINDS`, `STORY_TYPES`, `GIVES`, the sensor's `KIND_DIRECTION` and prompt, `src/lib/world.ts` (`WORLD_KIND_GROUPS`, `WORLD_NEAR`), the strings, and `docs/COUPLINGS.md`, "Scene kinds, story types and event sizes".
- Clock sizes or front fields: `cleanFront`, `applyLevel`, `clockStage`, `docs/DATA-FORMATS.md`.
- Dice bands or tilts: `DICE_BANDS`, `DICE_TILTS`, `diceOutcome`, `src/lib/world.ts`, `dice-log.tsx`.
- A new scene kind: decide whether it is in `TENSE_KINDS`; its mood already sets the price. When the life die speaks: `diceOf` here and the `life` flag of `plugins/engine/plugin.js`. The note's length: the ceiling in both plugins (`test/rp-insert-ceiling.test.ts`). Texts of the note: compare old and new with `scripts/dice-bench.ts` before a release.
- Record kinds or fields: `KINDS`, `cleanEntity`, `applyReport`, `entryOf`, and `docs/COUPLINGS.md`, "World DM and Dashboard shared ids".
- Anything that must rewind on swipe: `CORE_KEYS`, `undoFrom`, and the coupling in `docs/COUPLINGS.md`, "World DM rollback follows the chat's line".
- Deck size: `DECK_MIN`, `DECK_MAX`, `cleanDeck`, `DECK_SYSTEM`.

Traps:
- `DECK_MIN` (8) is a request in the deck prompt, not a limit: `deckRoute` keeps whatever the model returns (even one card) and only flags `short: true`, which the client shows as a warning with a "Build again" action (`DeckLine` in `src/components/world/world-start.tsx`, #388). No automatic retry: a rebuild is the user's press. On the Start tab "New deck" stays beside "N cards left" (before #388 it showed only when the deck was used up, so a short deck could not be rebuilt); Overview shows only the count.
- What the story settled, everyday actions and "one step by the signs" are words to the model, not code: a weak model can miss them. Code keeps only when it rolls, the price, the guard and the player's word.
- A roll with `price: "big"` once let the model bring back pursuers the story had shaken off; the text ties the price to where the danger stands now. Do not shorten that line.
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
