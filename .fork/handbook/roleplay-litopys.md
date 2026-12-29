# Litopys: story memory, who knows what, and the What fired record
Verified at: molfar.vertep-roleplay branch `claude/issue-sweep-2` (4.233.0) for `autoConsolidateDue` with risky-only proposals (#759 item 1), read in code and by tests; molfar.vertep-roleplay branch `claude/audit-issues-1` (4.230.0) for a chat's own cut settings, read in code and by tests; molfar.vertep-roleplay a3fb56bc (merged in 446d3793, 4.217.0) for #694 ("Memory ideas", Flow step 5, Traps), read in code, by tests, in a browser and with a real model on made-up scenes; molfar.vertep-roleplay 5daa5d61 (merged in 9fa9ce87, 4.214.0) for the duplicate guard, merges, edits, refused scenes and carried notes (#691, #692, #693: Owners, Traps, Tests), read in code, by tests and by simulated chats, no browser and no real model; molfar.vertep-roleplay 973a163 (4.209.1; where a fact stands, `asOf`, #689; what leaves the prompt, #690: Owners, Data, Flow step 5, Traps, Tests); molfar.vertep-roleplay branch claude/agenda-age (the facts shown oldest first, `FACT_ORDER`, Flow step 5; read in code and by tests); molfar.vertep-roleplay branch claude/batch-2026-12-06 (`WhensLine` in the Library, #275); the player’s habits filter (#270) at molfar.vertep-roleplay branch claude/habits-persona-270 (on 87bb9b27); the outcome check (#580: Owners, Traps, Tests) at molfar.vertep-roleplay branch claude/outcome-check-580 (on 57fdeb1a, plus the commit of that branch); molfar.vertep-roleplay branch claude/secret-threads-545 (d8d67bd4: chapters before arcs #543: What it does, Flow, If you change X); molfar.vertep-roleplay efead2b (sections: Owners, Data, Who knows what, Tests); Owners also 4e0989b; the rest at 91eec33; the habits line (#270) at molfar.vertep-roleplay branch claude/habits-card-lines-270 (on f9b9ed69); the Consolidate lines (#488: When a model is called, If you change X, Traps, Tests) at molfar.vertep-roleplay branch claude/fold-488 (on b429128); the passage index lines (#539: Owners, Data, If you change X, Traps, Tests) at molfar.vertep-roleplay branch claude/recall-parts-539 (on 462cd9a7, PR 219); rumours, proof, news letters and the feed (#449 round 2) at molfar.vertep-roleplay branch claude/rumours-449; molfar.vertep-roleplay branch claude/growth-566 (`badReply`, #588)

## What it does
- Litopys keeps one record per chat: chapters (one per closed scene), arcs (older chapters merged), and facts, each with the people who know it. A background worker writes it; the reply hook only reads it.
- For each reply, the hook adds story parts to the prompt inside a token budget: the chat's record, the earlier chats it continues, and word-for-word passages of those chats.
- Each reply leaves a trace (`litopys/insert/`) and a counter of what it used (`litopys/fired/`), which the What fired panel reads.

## Owners
- `plugins/litopys/plugin.js` `onTick`: one worker step per tick, plus passage index refresh and embedding gaps.
- `plugins/litopys/plugin.js` `pickWork`: takes the next closed scene without a chapter (list from `workList`).
- `plugins/litopys/plugin.js` `findScenes`: proposes scene bounds from Dashboard snapshots.
- `src/components/library/ledger-facts.tsx` `WhensLine`, `anchorLabel` (#275): the "Told: scene 1, day 2 14:10" line of a merged fact and a merge proposal (`ledger-proposals.tsx`), from `whens`; the client's copy of the plugin's `anchorText`.
- `plugins/litopys/plugin.js` `buildWorkerRequest`: the chapter worker's request.
- `plugins/litopys/plugin.js` `openPlansOf`, `OUTCOME_RULE`, `OUTCOME_OP_SHAPE`, `closesPlan`, `applyClosure`, `closeUndo`: the outcome check (#580). Open plans (type `plan`) of the scene's people go to the worker in their own block; its answer `{op:"update", type:"event"}` becomes a rewrite proposal with `toType: "event"`, and every way a rewrite is applied (`applyQuiet`, `applyRisky`, the proposals route, `undoProposal`) also sets or restores the type.
- `plugins/litopys/plugin.js` `applyWorkerResult`: writes the chapter (cast = witnesses) and fact ops.
- `plugins/litopys/plugin.js` `applyTurns`: writes turning points.
- `plugins/litopys/plugin.js` `saveChatFile`: writer of `litopys/chats/<id>.json`; bumps `rev`, removes the far digest.
- `plugins/litopys/plugin.js` `llmRequest`: the reply hook. Builds prompt parts, writes the insert file, calls `recordLitFired`. No model call.
- `plugins/litopys/plugin.js` `buildInsert`: the story record for a reply (full, or ranked inside the budget).
- `plugins/litopys/plugin.js` `buildBackstory`, `backstoryPart`, `farPart`, `turnsFor`: earlier chats, near and far tier, turning points.
- `plugins/litopys/plugin.js` `farDigest`: condensed digest of one finished chat.
- `plugins/litopys/plugin.js` `verbatimFor`, `recallCandidates`, `recallBuild`, `recallSave`, `recallPassages`: word-for-word passages and their index; `loadRecallVectors`, `wantRecallVectors`, `kickRecallWant`, `finishRecallBatch`: door B's passage vectors.
- `plugins/engine/plugin.js` `litopysCut`, `litopysCutConfig`, `litopysOwnCut`: how many covered messages leave the prompt. `litopysOwnCut` lays the chat's own `recentMessages`, `cutMode` and `sceneKeep` over the global ones (#378) and is a copy of the cut's part of `cleanChatConfig` in `plugins/litopys/plugin.js`: change both, or the prompt and the insert cut at different messages. `recentTokens` has no setting of a chat's own and wins over `recentMessages` when it is set.
- `plugins/litopys/plugin.js` `witnessed`, `castKnowledgeFor`, `soleVoice`: who knows what.
- `plugins/litopys/plugin.js` `factPlacer`, `placesOf`, `addPlaces`, `noteSrc`, `rewriteFact`, `placeOldFacts`: where a fact stands in the story (#689).
- `plugins/litopys/plugin.js` `liveLies`, `moveLies`, `endBeliefs`: lies and the belief facts they become.
- `plugins/litopys/plugin.js` `suspectsOf`, `KNOWING_RULE`, op `knows` in `applyWorkerResult`: suspects and secrets on facts (#416).
- `plugins/litopys/plugin.js` `remoteNotesFor`, `farOfSnap`, `remoteNoteText`: a line after each player message of a remote scene (#415).
- `plugins/litopys/plugin.js` `markUsed`, `causeRecord`, `pushTraceRing`: insert file use record and trace ring.
- `plugins/litopys/plugin.js` `recordLitFired`: writes the What fired counter.
- `plugins/litopys/plugin.js` `firedRoute`, `traceRoute`: serve GET /litopys/fired and the reply trace.
- `plugins/litopys/plugin.js` `vectorGaps`, `vectorOf`, `kickEmbedWant`: embedding gaps, lookup, request.
- `src/lib/fired-load.ts` `/litopys/fired`: client read of the counter.
- `plugins/litopys/plugin.js` `applyHabits` `repeatsCardText`: earns chat habits from the worker's list; drops one that restates the card or a book (`worker.habits` counts offered, kept, repeats, over the limit); the worker sees the card's accepted habits and the card's own labelled behaviour lines (Quirks, Habits, Under stress, Body language; `cardHabitRules` and `cardBehaviourLines`, #270) as "Already on the card" (`buildWorkerRequest`). The player’s own character gets no habits (#270): the habits rule names them with `{{user}}` (`HABITS_USER_RULE`), and `isUserCharacter` drops a `who` that equals a player name (chat meta, persona record, names on the player’s messages) or shares all its words with one, unless it is a card of the chat (`userCharacterNames`, `cardOfName`); `worker.habits.user` counts them. Free sentences of a card are not sent: a reworded repeat sits at 0.3 to 0.45 Dice, the same as a new habit, so only the prompt can stop it.
- `plugins/litopys/plugin.js` `saysOtherwise`, `sameFact`, `isNearCopy`, `toldTo`, `knowingOf`, `mendMerges` (#692): when a new fact is a copy, who knows it, what a merge keeps.
- `plugins/litopys/plugin.js` `workList`, `untoldRuns`, `leaveWith`, `userKeeps`, `dropGone`, `fitEdited`, `wholeChat`, `noteRefused`, `failureOf`, `refusedView` (#691): which messages still need a chapter, which facts leave with an edited or deleted scene, and what happens to a scene the model will not write. The page: `src/components/library/worker-line.tsx`, `src/lib/attention-core.ts`.

## Data
Per chat unless noted.
- `litopys/chats/<id>.json`: the record. `chapters[]`: `id`, `from`, `to`, `label`, `text` (at most 1500 characters), `cast`, optional `views`, `marked`. `facts[]`: `id`, `text`, `subject`, `knownBy` (`"all"`, names or group tokens), `type` (event, trait, change, relation, world, plan, belief), `weight` (everyday, important, key), `pinned`, `status` (`active` or `retired`), `src`, `origin`, `at`, `updatedAt`. Optional `asOf` (message ids, #689): later places its present words speak for; `placed: true` on the record means old facts were given theirs. A belief adds `holder`, `lie`, `prov`. Optional `suspectedBy` (never a knower) and `secret: true` (#416). `turns[]`: `id`, `text`, `chapterId`, `cast`, `knownBy`, `origin`, optional `untrue`, `believers`, `liar`.
- `litopys/far/<id>.json`: digest `{v, chatId, rev, units, facts, turns}`.
- `.cache/litopys/vectors/<id>.json`: `{id: {hash, vector, m?}}`.
- `litopys/recall/<id>.json` (index v3: `p` = word stem to chunk numbers, `n`, `z`, `title`, `rev`, `sig`, `built`) and `<id>.q.json` (`built`, chunks: `a`, `b`, `o`, `e`, `h` hash, `c` cast, `k` chapter; no text: a picked chunk is read from the chat). A v2 index has `<id>.t.json` (chunks with `t`) until the tick rebuilds it.
- `.cache/litopys/recall-vectors/<id>.json`: passage vectors by chunk hash (door B's order inside a chapter).
- `litopys/insert/<id>.json`: `used`, `tokens`, `facts`, `chapters`, `cut`, optional `trace`, `causes`, `backstory`, `verbatim`.
- `litopys/fired/<id>.json`: `{v: 1, since, replies, facts, chapters, far?, verbatim?, last: {op, at, keys}}`; each map holds `{n, at}` per id.
- `litopys/config.json` (not per chat): only user changes. Defaults in `DEFAULT_CONFIG`: `budget` 800, `budgetMode` `auto`, `linkBudget` 800, `verbatimBudget` 400, `farShare` 18, `turnsShown` 12, `remoteNote` and `suspects` true. The insert file adds `remote: {notes}`.

## When a model is called, and when code decides
- Model calls go through `host.llm`: the chapter worker from `onTick`, plus arc, consolidate, summary and scene-suggest requests. Embeddings go out as `host.llm.embed` under `lit_emb_<chat>` from `kickEmbedWant`.
- `llmRequest` makes no model call. It reads stored records and vectors.
- Consolidate facts (#51): one call per batch of 60 active facts (`consolidateBatches`, one subject's facts together) with `CONSOLIDATE_PROMPT`; `parseConsolidateReply` reads merge, rewrite and retire, `addConsolidateProposals` queues them. It starts by itself (`autoConsolidateDue`; on by default with the "quiet" and the "risky" proposals, off with "ask" unless `autoConsolidate` is true, #759 item 1) when 15 facts were written since the last run began (`consolidateNewCount`, `CONSOLIDATE_AUTO_NEW`; facts with `origin: "merge"` do not count) and 20 are active (#488). With config `foldFacts` on, the request adds `CONSOLIDATE_FOLD` and marks small facts (`smallFact`); a fold comes back as a merge with `fold: true`, and `addConsolidateProposals` keeps it only if `foldable` (two or more small facts, one subject, the same knowers). A merged fact stored cut off (`looksCut`) is sent with its parts' texts (`partsOf` in `consolidateStep`). The request never sets a reasoning field, which is why a thinking build model answers at `max_tokens: 1500`.
- Code decides: scene bounds, the next scene, prompt part order and budget, ranking, passage matches (two or more shared stems and a chance under `RECALL_CHANCE`), turning-point dedupe (`DICE_LIMIT`), belief endings, the trace.

## Flow
1. A scene closes. `findScenes` proposes bounds; `sceneEnds` marks where scenes end. `pickWork` takes the next scene without a chapter.
2. `onTick` sends `buildWorkerRequest` under `lit_<chat>_<from>_<to>` (`litr_` during a rebuild). An answer longer than the scene allows is asked again once, shorter (`sizeLimit`).
3. `parseWorkerReply` reads the answer. `applyWorkerResult` adds the chapter and facts; `applyTurns` adds a turning point; `saveChatFile` writes the record.
4. `vectorGaps` lists chapters and active facts without a current vector; `kickEmbedWant` asks for them.
4b. Arcs in the insert (#543): `buildInsert` sends the original chapters while head and facts fit the budget (config `arcsWhenNeeded`, default true); an arc takes their place only when they do not. With `arcMode: "off"` existing arcs are not sent and `arcWork` makes no call, a stale arc included.
5. For a reply, `llmRequest` calls `buildBackstory`, `buildInsert`, `verbatimFor`, `castKnowledgeFor` and the other blocks. `buildInsert` uses the full record when it fits the budget. Otherwise it fills in order: pinned facts of present people or the world, changes and traits of present people, the bridge chapter, then ranked facts and chapters. Chapters get `CHAPTER_SHARE` (0.4) of what is left. The rank decides which facts go in (`factIds` keeps that order); the text shows them oldest first (`inTime` with `factPlacer`: the latest of `src.to` and `asOf` still on the line, else its chapter's end, else for a fact of the user or Meanwhile the last message sent by its time; no place first), and the tail header carries `FACT_ORDER` ("where two disagree, the later one is true now"). A fact's line itself carries no time, so without that order a model could not tell which of two contradicting facts is newer.
6. `llmRequest` writes `litopys/insert/<id>.json` (never the chat file) and moves the previous trace to the ring through `pushTraceRing`.
7. `recordLitFired` runs for ops `send`, `next`, `swipe`, `continue` or empty. It adds one count per traced fact and chapter. On swipe or continue it first removes the last reply's keys. Each map is capped at `FIRED_CAP` (200).

## Who knows what (knownBy, witnesses, beliefs: where set, where read)
- Set: `queueAdd` gives a new fact `knownBy: "all"` by default. `applyWorkerResult` sets the chapter's `cast` from witnesses. `applyTurns` sets a turning point's `knownBy` to its witnesses, or `"all"`.
- Beliefs: `moveLies` writes a belief with `knownBy: [holder]`, `holder`, `lie`, `prov`, `origin: "dashboard"`. `endBeliefs` retires it when the holder is exposed or the lie is removed. `liveLies` computes believers as those who heard the lie, less those exposed and the liar.
- Read: `buildInsert` (its `known` test), `witnessed`, `castKnowledgeFor`, `turnsFor`/`knownTo`, `untrueTail`, and `verbatimFor` (passages, via `witnessed`).
- Suspects (#416): `buildInsert` gives a fact to someone in `suspectedBy`, marked "(only a suspicion...)" (`factLineOf` 4th argument); `castKnowledgeFor` adds "(B suspects; keeps it secret)"; the Dashboard's `restrictedFacts` counts suspects as knowers. The worker's op `knows` grows `knownBy`/`suspectedBy` of a known fact.
- Remote contact (#415): `remoteNotesFor` runs in `llmRequest` after the presence cut, on its output, unless `remoteNote` is false or Litopys is off for the chat.
- Names go through the entity registry (`litCanon`).

- #449 S2: `provenBy` (who can prove a fact) sits beside `suspectedBy`: `proversOf` cleans it and makes each prover a knower; the chapter worker's `KNOWING_RULE` asks for it, the `knows` op and the fact route take it; `factLineOf` says "can be proven by", `castKnowledgeFor` says "(X can prove it)". Rumour facts from Meanwhile (`meanwhileRumours`, `rumour: true`) are hearsay, never knowledge: `castKnowledgeFor` skips them.

## If you change X, also touch Y
- Fact or chapter shape: `applyWorkerResult`, `factOps`, `farDigest`, `factLineOf`, `knownByOf`, `saveChatFile`.
- Budget rule: `budgetModeOf`. `docs/COUPLINGS.md` says the engine's `hookInsertBreakdown` must match; that copy was not read.
- Insert file fields: `traceRoute`, `carriesRoute`, `causeRecord`, and the engine readers listed in `docs/COUPLINGS.md`.
- What fired: `recordLitFired`, `firedRoute`, `src/lib/fired-load.ts`. The engine keeps its own counter, shown beside this one.
- Passage index format: `recallSave`, `recallBuild`, `recallCut`, `recallPassages`, `recallCandidates`, `verbatimFor`; bump `RECALL_V`. A change to how a chunk is cut (`recallPieces`, `recallLine`) changes every chunk's text: bump `RECALL_V` too, or every passage fails its hash until the rebuild.
- Embedding model: `vectorOf`, `vectorGaps`, `currentEmbedModel`, `noteScanModel`. Vectors of another model are not used. This device's model is read only from `.cache/litopys/embed-status.json`, never from the synced `litopys/insert/` trace (it carries the model of whichever device replied last; #419).
- Lies and beliefs: `liveLies`, `endBeliefs`, `moveLies`, and the believers copy in the Dashboard plugin.
- Consolidate's rules: `CONSOLIDATE_PROMPT`, `CONSOLIDATE_FOLD`, `foldable` and the two code guards must agree (a merged or rewritten text over `CONSOLIDATE_TEXT_MAX` is dropped in `parseConsolidateReply`; a merge not shorter than its parts is skipped in `addConsolidateProposals`); the hint `lit.set.autoConsolidateHint` and the guide page `litopys` name the trigger.

## Memory ideas (#694)
- **Settled facts.** `settledFacts`: in the full record, facts told before the cut ride in the head (`FACTS_ABOVE`), the rest in the tail (`FACTS_NEWER`). It walks from the oldest and stops at the first fact that depends on who speaks or who is in the scene, or that lies at or after the cut. So every fact below is newer than every fact above, and the head is the same in every reply until the cut moves. The ranked mode is unchanged.
- **Slots.** The worker may add `slot` (`SLOT_RULE`, config key `slots`); `slotOf` cleans it, `slotKeyOf` compares. `closeSlot` sets `replaces` on the new fact and queues a `retire` for the old one when everyone who knew the old knows the new. Otherwise the old one stays active and `replacedFor` keeps it from the voices that know the new one; a narrator gets both. `stillHolds` drops `replaces` after a refusal, an undo or a restore. Two answers from one scene are left alone.
- **Quiet facts.** `quiet: true`; `askedAbout` reads the newest two messages (`askedText`). Never in the head. Skipped by `castKnowledgeFor`, the backstory, `farDigest`, Meanwhile's fact candidates and the agents' fact list. Pin and quiet take each other off.
- **A passage of the same chat.** `ownPassageFor`: the scenes of the best matching facts only (`OWN_SCENES`), the newest message as the query, the bar of `RECALL_CHANCE` with luck counted over the whole chat (counted over those few scenes alone it let another chat's messages through, or missed a clear hit in a short record). Its room comes out of the insert's budget: `insertWith` runs again with less, and the passage is dropped if that would change the head or end the full record. So the engine's `hookInsertBreakdown` needs no row for it.
- **Recollections.** `hiddenFrom` in `recollectionsFor`: four words in a row of a fact the owner does not know (secret, or from another scene) hold the view back, at reading; nothing is deleted.
- Tried and left out: a fade for old search words and a share for neighbour scenes (no gain on real chats).
- Tests: `test/rp-memory-ideas-694.test.ts`.

## Traps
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

## Tests that guard it
- `test/rp-history-gap.test.ts` (#690): the engine builds a request, the Litopys hook runs on it, and the test counts messages told nowhere or twice at several windows.
- `test/rp-memory-story.test.ts` (#689, first half of #447): one made-up story without a model; replaced, reworded and merged facts, Dashboard notes, a secret, a lie, an ended plan, a branch, the one-time migration.
Names confirmed in `test/`. Coverage claims come from `docs/COUPLINGS.md`; test bodies were not read.
- `test/rp-litopys-far-turns.test.ts`, `test/rp-chat-links.test.ts`, `test/rp-litopys-causes.test.ts`, `test/rp-litopys-recency.test.ts`, `test/rp-litopys-budget.test.ts`
- `test/rp-memory-trace.test.ts`, `test/rp-fired-lit.test.ts`, `test/rp-fired-log.test.ts`, `test/rp-verbatim.test.ts`, `test/rp-verbatim-parts.test.ts`, `test/rp-fired-verbatim.test.tsx`
- `test/rp-knowledge-invariants.test.ts` (remote notes, suspects, the worker's `knows` op, invariants)
- `test/rp-litopys-outcomes.test.ts` (the outcome check, #580)
- `test/rp-litopys-consolidate.test.ts`, `test/rp-litopys-wave1.test.ts` (automatic Consolidate), `test/rp-litopys-beliefs.test.ts`, `test/rp-litopys-risky.test.ts`, `test/rp-trace-belief.test.tsx`, `test/rp-presence-cut.test.ts`, `test/rp-studio.test.ts`
- `test/rp-litopys-kept-692.test.ts` (#692), `test/rp-litopys-edits-691.test.ts` (#691: edits, deletions, refused scenes, no message without a chapter), `test/rp-memory-dash-693.test.ts` (#693: carried notes and lies).

## Not verified
- `docs/DATA-FORMATS.md` was not searched.
- Not read: `autoEmbedScan` (token cap), `meaningRegions`, `arcStep`, `finishEmbed`, `rankFacts`, `factLineOf`, the call site of `moveLies`, `findScenes` past line 1715, `applyWorkerResult` past line 4110.
- UI files (`src/components/chat/fired-panel.tsx`, `fired-tabs.tsx`, `src/components/library/`, `src/components/memory/`) were only confirmed to exist.
- Engine copies (`hookInsertBreakdown`, `chatChain`, `recordFired`, `believersOf`) were not read.
- "Deep memory" is not a term in the plugin. The feature found is word-for-word passages over linked chats.
- (#691, #692) The refused-scene block in the Record state tile and the Inbox in a browser; the longer lists of Known facts and the re-ask of Consolidate on a real model; a long real record after the update.
