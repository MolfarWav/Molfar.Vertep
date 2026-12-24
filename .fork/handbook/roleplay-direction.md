# Direction: who is in a group chat's scene, the director, the lock

Verified at: molfar.vertep-roleplay 5e1b77a (branch claude/audit-roleplay-2) for the chip in the members strip; molfar.vertep-roleplay 169f30b4 (branch claude/dm-scenes, after 4.204.2) for the scene boundary, re-read after the snapshot got `scene.kind`: `new` and the place decide it, unchanged; molfar.vertep-roleplay branch claude/scene-links (after 4.204.2) for a note that yields to the player and the turn picker (`groupTurnPick`), read in code and by tests; molfar.vertep-roleplay 82c34251 (branch claude/redesign-windows, 4.196.0; sections: Owners' bar, window and member lines); the rest: molfar.vertep-roleplay branch claude/secret-threads-545 (d8d67bd4: World reads the queued note for its secret hint, #545); molfar.vertep-roleplay branch claude/direction-phase4 (phase 4: nine genre sets, beat templates, a draft of a plan from the cards; 3b released in 4.152.0; 4 not yet merged); the Owners anchors re-checked at molfar.vertep-roleplay 85fbdea8 (main, #553); the new-chat step at molfar.vertep-roleplay 6883a41c (4.170.0, #405)

## What it does
- In a group chat, after each reply, one small director call reads the newest pair of messages and reports the kind of scene and which members are in it. Code maps the names to members and applies the `alone_moment` precedence.
- The engine reads that scene: only members in it take turns (naming someone still calls them in), an absent member's card is one line, Spotlight and voice notes cover only those present.
- The player can hold the scene to some members (the lock). Releasing it sends one return note on the next reply.
- A plan of beats the player writes (text, who, when) goes in order through the same queue as the rules; a due beat waits up to 6 replies for a scene boundary. World's bench and deck entrances wait for the same boundary (setting `castBoundary`).
- A beat or a rule can bring a person of the chat's World (its bench: person records), not only a member: a rule's `from` is members, world or any. The note says who the person is; the director is asked about them only for the reply that carries the note.
- Nine built-in genre sets (rom-com, harem, slice of life, drama, thriller, detective, steamy, adventure, horror), three rules and three beat templates each; a set also widens the scene kinds the director is offered. "Draft from the cards" asks the director's model for 5 to 8 beats from the members' cards; nothing is saved until the player adds them.
- Design and numbers: engine repo `.fork/handoff/direction/` (`DESIGN.md`, `RESULTS.md`, `PHASE1.md`, `PHASE2.md`, `PHASE3.md`, `PHASE3B.md`, `PHASE4.md`); issue #496.

## Owners
- roleplay: `plugins/direction/plugin.js` `runRoute`: the director call for the newest reply, two passes, one retry.
- roleplay: `plugins/direction/plugin.js` `buildPrompt`, `parseReport`: what the director reads and how its answer is read.
- roleplay: `plugins/direction/plugin.js` `applyPrecedence`: alone with one member, commute, break, lunch and club become `alone_moment`.
- roleplay: `plugins/direction/plugin.js` `memberNames`, `matchMembers`: card name, first name, registry names and aliases of the card's person.
- roleplay: `plugins/direction/plugin.js` `reconcile`, `newestReport`: reports tied to `<msgId>#<swipe>`; a swipe or delete drops them.
- roleplay: `plugins/direction/plugin.js` `chatRoute`: the chat's switch and lock; a release writes `returning`.
- roleplay: `plugins/direction/plugin.js` `returnDue`, `sceneLines`, `llmRequest`: the lock and return notes on the reply.
- roleplay: `plugins/direction/plugin.js` `sceneNow`, `stateRoute`: what the bar shows (also the rules view, the queued note, the ledger).
- roleplay: `plugins/direction/plugin.js` `SETS`, `activeRules`, `cleanRules`: the built-in genre sets (rom-com) and the chat's edits to a rule's numbers.
- roleplay: `plugins/direction/plugin.js` `evalRule`, `replyRows`, `absentRun`: a rule's conditions over the director's reports, and who comes in (the longest away first).
- roleplay: `plugins/direction/plugin.js` `decideRules`, `ruleStatus`, `roll2d6`, `seededRandom`: cooldown, payoff silence, the seeded 2d6, the ledger entry (World's generator, copied: plugins do not import each other).
- roleplay: `plugins/direction/plugin.js` `judgeNext`: after the carrier reply is reported: came, mentioned or missed.
- roleplay: `plugins/direction/plugin.js` `ruleNote`, `worldCarries`, `reopenForSwipe`, `llmRequest`: the note on the reply, yielding to the lock, the return and World, a swipe of the carrier.
- roleplay: `plugins/direction/plugin.js` `rulesRoute`, `fireRoute`, `skipRoute`: the genre switch and edits, "Fire now", skipping the queued note.
- roleplay: `plugins/direction/plugin.js` `cleanBeat`, `cleanPlan`, `cleanWhen`: the plan in the state file (the server's own fields are never taken from a client).
- roleplay: `plugins/direction/plugin.js` `beatOutcome`, `planHead`, `beatCondition`, `decideBeat`, `beatNote`, `beatStatuses`: a beat's status read from the ledger, the first unfinished beat, its condition, the due state and the boundary wait, the note, the panel's view.
- roleplay: `plugins/direction/plugin.js` `dashboardScene`, `planRoute`, `fireRoute` (also a beat): the Dashboard's place and `moved`, the whole-list plan route, Fire now for a beat.
- roleplay: `plugins/direction/plugin.js` `SETS` (nine sets: `rules`, `tags`, `templates`; helpers `R`, `T`), `BASE_TAGS`, `EXTRA_TAGS`, `TAGS`, `tagsFor`, `EXTRA_TAG_WORDS`: the sets, the scene kinds, and which kinds the director is offered for a chat's set; `GET /direction/sets` in `handleRoute`.
- roleplay: `plugins/direction/plugin.js` `buildDraftPrompt`, `parseDraft`, `cleanDraft`, `cardsOf`, `draftRoute`: the draft of a plan (one call, one retry, names to member ids, kinds only from the offered list, repeats dropped, nothing saved).
- roleplay: `plugins/direction/plugin.js` `worldPeople`, `matchNpc`, `npcPool`, `pickWho`, `aboutNpc`, `FROMS`: reading World's person records (read only), matching the director's `others`, a rule's pool, who a rule picks (members / world / either), the "who they are" lines of a note.
- roleplay: `plugins/world/plugin.js` `sceneOf` (`moved`), `sceneBoundary`, `boundaryHold`, `BOUNDARY_WAIT`, the `castWait` key (a core key of the rollback), the setting `castBoundary`, `castStatus().boundary`: a due bench or deck person waits for a scene boundary.
- roleplay: `plugins/engine/plugin.js` `directionScene`: the engine's own reader of the same file (plugins do not import each other).
- roleplay: `plugins/engine/plugin.js` `groupTurnPlan`: the `scene` argument limits the pool. `groupTurnPick` is the same plan with the reason (`why`: named, next in line, rolled, asked by a member, ...) and the share of the roll; the reply keeps both in `turn`. A member the player names answers even when they spoke last; the rule against two turns in a row is for the roll. `replyAddress` reads whom a reply speaks to (`direct` or `named`), which weighs the next roll, and `answerNext` picks the member who answers when the group's `answerBack` (0 to 2) allows it.
- roleplay: `plugins/direction/plugin.js` `playerWordAt`: a reply the player steers (a stage direction or a regenerate hint) is found by its wording at the end of the request. A rule note or a beat waits then, up to `DIRECTED_WAIT` (3) such replies in a row, and is not a miss; the log says it waited for the player.
- roleplay: `plugins/engine/plugin.js` `assemble`: `awayIds`, `awayLine`, `hereRoster` (roster, scene text, Spotlight, voices, inspector labels).
- roleplay: `plugins/engine/plugin.js` `hookInsertTable`: row "direction scene" (90 tokens) while a lock, a return or a queued rule note is set.
- roleplay: `plugins/relations/plugin.js` `byAttention`, `GROUP_FOCUS`: a group's Dashboard focuses four, most recently involved first.
- roleplay: `src/lib/direction.ts` `triggerDirection`, `directionOnForNewChat`, `loadDirection`, `setDirectionChat`, `saveDirectionModel`.
- roleplay: `src/lib/store.ts` `newChat`: a new group chat starts with Direction on when a model is picked.
- roleplay: `scripts/direction-bench.ts`: the phase 0 bench (synthetic corpus, variants, delivery, score); `deliverReal` sends the notes through the real prompt (0b).
- roleplay: `src/lib/direction-ui.ts` `presenceOf`, `barMode`, `useDirectionState`: what the bar and the member chips show.
- roleplay: `src/components/chat/director-bar.tsx` `GroupBars`, `DirectorBar`, `DirectorBarView`: one chip in the members strip while Direction is off or has no model (it asks for the model when switched on), else the bar under the member bar (scene, model, switch, lock chip, log); the scene and model chips open dialogs.
- roleplay: `src/components/chat/direction-sheet.tsx` `DirectionSheet`, `RulesTab`, `RuleCard`: the Direction window, a centred dialog since 4.196.0 (tabs Rules and Log), genre row, queued-note callout, a rule's state, Fire now, Numbers; `src/components/chat/direction-log.tsx` `DirectionLog`: the log in words (moved out of `director-bar.tsx`).
- roleplay: `src/components/chat/direction-plan.tsx` `PlanTab`, `PlanTabView`: the Plan tab (beat cards, the inline editor, Fire now, move, skip, delete); the World cast switch "Wait for a new scene" and the cast panel's wait line.
- roleplay: `src/components/chat/direction-note.tsx` `DirectionNote`: the mark under the reply that carried a rule's note (found by the firing's `carrier`), mounted in `chat-view.tsx` beside the dice notes.
- roleplay: `src/lib/direction.ts` `setDirectionRules`, `fireDirectionRule`, `skipDirectionNext`; `src/lib/direction-ui.ts` `RULE_DEFAULTS`, `needPercent`: client side of the rules (the rom-com defaults are repeated there for "Restore defaults", and `fetchDirectionSets` in `direction.ts` reads the plugin's `SETS` through `/direction/sets` for the group tab, with `FALLBACK_SETS` (rom-com only) when an older plugin has no such route).
- roleplay: `src/components/chat/model-palette.tsx` `ModelPalette`, `ModelPaletteGroups`: the chat top bar's model palette, shared with the bar and the group's Direction tab.
- roleplay: `src/components/chat/group-member-bar.tsx` `PresenceMark`: away and locked marks; `MemberPopup`: a member's dialog with lock and release; `PresentButton`: on a phone one button with the list of members stands in for the chips (4.196.0).
- roleplay: `src/components/chat/create-group-dialog.tsx` `CreateGroupDialog` and `src/lib/group-picker.ts`: the wide member picker (search, scope, tags, sort, order).
- roleplay: `src/components/groups/group-direction.tsx`: the group's Direction tab (`direction: false` opts the group's new chats out).
- roleplay: `src/components/chat/new-chat-step.tsx`: the Direction switch of a group's new chat (the step always opens for a group), and How they talk (`DynamicsFields` in a closed `<details>`, #405): only a dial that differs from the group goes into the chat's `turns`.
- roleplay: `src/lib/store.ts` `createGroup`, `newGroupId`: a new group opens its editor with the first-chat banner, no chat is made.

## Data
- `direction/config.json`: `{ v: 1, model }`, one model for every chat; "" = none, the director does not run.
- `direction/state/<chatId>.json`: `{ v, chatId, on, lock: { ids, at } | null, returning: { ids, after, at } | null, reports: [{ key, at, tag, present, sceneNew, model, ms, usage? }], log, usage }`; reports and log keep 30.
- Phase 4 adds no stored field: `rules.set` may name any of the nine sets, and a report's `tag` any of the 19 kinds. The state route returns `plan.tags` (the chat's offered kinds), `plan.templates` and a rule's `defaults`; the numbers of a built-in rule are read from the plugin, not copied on the client.
- Phase 3b adds `npc: [id]` (World record ids `n<digits>`) to a beat, to `fires` and to `next` (a note may name a World person alone), `from` to a rule's edits, and `others: [id]` to a report only when the director was asked. The state route returns `world: { people }`.
- Phase 3a adds `plan: { beats: [{ id, text, who, when, wait, skipped, skipN, addedN, dueKey, dueN, dueWhy }] }`; a beat's firing is a `fires` entry `rule: "beat:<id>"`, `kind: "beat"` and a `next` of that kind (`who` may be empty; result `sent` when nobody was named). A beat's status is derived from the ledger, not stored. World: `castWait: { n }` in its state and the setting `castBoundary`.
- Phase 2 adds `rules: { set, on, edits }`, `next` (the queued note: `{ id, rule, kind, who, with, after, forced, at }`) and `fires` (the ledger, newest 40: `{ id, rule, kind, who, with, after, n, roll, tension, hold, payoff, result, carrier, forced, why, at }`). Cooldown and tension are not stored as counters: they are read from the ledger (the last unforced firing of a rule: `hold` replies from its `n`), so a swipe or a delete that drops a firing takes its cooldown back.
- `on` is null until set; only `true` turns the director and the scene cast on. A chat made before the feature has no file. A chat has no genre set and the rules off until the player picks one.

## When a model is called
- Once per reply in a group chat with `on: true` and a model set, from the client after the reply, before the Dashboard (one call at a time). Max 600 output tokens; a thinking-only answer is retried once with 3000; a rate limit once.
- Never in `llmRequest`, `stateRoute` or `chatRoute`.
- The draft of a plan (`POST /direction/draft`) is one call on the director's model, started by the player (`direction_draft`, up to 1800 output tokens, one retry), reading each member's name, description and personality (700 characters each); never in a hook.
- The director's prompt lists the base scene kinds plus the chat's set's extras (`tagsFor`); a chat with no set or the rom-com set gets the phase 1 text.
- The director's prompt gains one line ("others: ...") and `"others"` in its answer only for the reply that carries a note naming World people (`inputFor` finds the carrier with `carrierOf`); every other prompt is the phase 1 text.

## Flow
1. The store commits a reply; `triggerDirection` returns at once for a chat that is not a group or when no model is set.
2. `POST /direction/run` settles the file against the chat (`reconcile`), finds the newest reply, and skips it when a report for its key exists (`done`).
3. The call reads: the members, its log of up to 8 earlier reports on the line, the reply before (last 1500 characters), the new player message and reply (6000 each).
4. The answer `{ tag, present, sceneNew }` becomes a report: names to member ids, `applyPrecedence`, stored under the reply's key; a spent return is cleared.
5. On the next request the engine's `directionScene` decides the cast: the lock first; else, with `on`, the newest report on the line; else the Dashboard's newest `present`; members of a due return count as present.
6. `llmRequest` appends the lock note while a lock holds, or the return note on the first reply after a release (and its swipe), to the newest user message.
7. Genre rules, in `runRoute` right after a report is saved: `judgeNext` settles the note the reported reply carried (came: the member is in `present`; mentioned: the name is in the reply; else missed), then `decideRules` looks at the newest reply: switch on, rules on, no lock, not an explicit Dashboard scene, no decision for it yet; the first rule whose conditions hold, whose cooldown and payoff silence are over, and whose seeded 2d6 reaches `need` becomes `next` and a ledger entry. The engine reads `next.who` as present for the reply that follows (the card is whole); `llmRequest` adds the note, unless the lock, a return or a World event or entrance (World runs first, priority 30 against 35) is already in that reply: then the entry is marked `yielded`. A swipe of the carrier reopens the entry (same note again); a delete of the reported reply drops it.
7b. The beat plan, in the same place: `decideBeat` runs before `decideRules` (one `next` at a time). The first unfinished beat (finished = delivered, failed after two misses, or skipped) is checked: when its condition holds it becomes due (`dueKey`, `dueN`, a log line) and then waits up to 6 replies (`BOUNDARY_WAIT`) for the director's `sceneNew` (a reply from the due one on) or the Dashboard's `moved` of the newest reply, then fires. `wait: false`, a place beat and a retry go at once; an explicit Dashboard scene, the lock and the switch hold it. The note is `beatNote` (label "Direction · beat"); a miss is retried once with a stricter note, then given up; a yield is not a miss.
8. "Fire now" (`/direction/fire`, a rule or a beat) writes a forced entry (no roll, no cooldown, no tension, no wait) and replaces a queued note.
9. World, in its own `llmRequest`: when a bench or deck person is due, `sceneBoundary` (the Dashboard's `moved` plus the director's `sceneNew` for the newest reply; null when neither can tell) and `boundaryHold` decide: with the setting on and the scene known not to have changed, nobody comes until 6 replies passed since `castWait.n`. The Life die is not held.

## What reaches the prompt
- Narrator and append groups: a present member's card fields whole; an absent one "[Name]\nName is not in this scene now." in the description only. The scene text lists those present and "Not in this scene now: ...". Inspector label "<Name> · not in this scene".
- "Direction · lock", "Direction · return", "Direction · rule" and "Direction · beat" parts, appended to the newest user message; never more than one of them in a reply.
- Swap groups: the scene text names the absent members; the speaker is never cut.

## If you change X, also touch Y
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

## Traps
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

## Tests that guard it
- roleplay: `test/rp-direction-sets.test.ts` (the nine sets are well formed, tags and the director's prompt, the sets and state routes, a rule of a new set, the draft prompt, cleaning and route), `test/rp-direction-world.test.ts` (reading the people, cleaning, who a rule picks, the notes, the director's question, came / mentioned / missed end to end), `test/rp-direction-plan.test.ts` (plan cleaning, the decision, the boundary wait, order, retries, routes, the note, swipe and delete), `test/rp-world-cast-boundary.test.ts` and the last three tests of `test/rp-world-cast-stage.test.ts` (World's boundary wait), `test/rp-direction-rules.test.ts` (conditions, decision, cooldown, payoff, queued note, judgement, yielding, swipe, Fire now), `test/rp-direction.test.ts` (plugin), `test/rp-direction-cast.test.ts` (engine), `test/rp-direction-ui.test.tsx` (bar states, marks, picker filters), `test/rp-insert-ceiling.test.ts` (group focus of four).

## Not verified
- The bar on a real chat with a real model (the browser check used a mock model and seeded reports).
- Delivery of the lock and return notes through the full prompt of a real preset (phase 0b done on Vertep Medium; the rule note uses the same template, not run through a real preset).
- The nine sets' numbers in play; the director's use of the new scene kinds; the quality of a draft from real cards on a real model.
- A World person in a real chat: does the note make the writing model bring them in and play them from one sentence; does the director's `others` agree with the reply; a free model's handling of the extra line.
- Beats in a long real chat: does a beat land, is 6 replies the right wait, does a place text match the Dashboard's wording; the Plan tab with a real model.
- The rom-com numbers (need, cooldown, K, M) in a long real chat; the `came` rate; the Rules tab with a real model.
