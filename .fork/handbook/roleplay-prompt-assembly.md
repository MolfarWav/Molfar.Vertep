# Prompt assembly for a Roleplay reply, and the prompt inspector

Verified at: molfar.vertep-roleplay branch claude/depth-prompt-722, by tests and in a browser with a fake model, for the Depth prompt (Order, step 3); molfar.vertep-roleplay 43a447c8 (main, Roleplay 4.227.0), read in code, for where a card sends its scenario (`scenarioPlaceOf`); molfar.vertep-roleplay a3fb56bc (merged in 446d3793, 4.217.0) for the settled facts above the history (#694); molfar.vertep-roleplay 973a163 (4.209.1; the history cut, `litopysFitCut`, #690); molfar.vertep-roleplay fb625840 (branch claude/dm-scenes, after 4.204.2) for the World's story line (`storyInsert`, the "world story" row of `hookInsertTable`); molfar.vertep-roleplay branch claude/scene-links (after 4.204.2) for the player's word being read last, read in code and by tests; molfar.vertep-roleplay branch claude/secret-threads-545 (d8d67bd4: the World DM secret hint part #545); molfar.vertep-roleplay efead2b (Order, step 6); the rest at 4.127.0 (branch claude/cache-keepalive-112), molfar.vertep 4004846 + cache branch; part labels at molfar.vertep-roleplay 6883a41c (4.170.0, #340); inspector run modes at molfar.vertep branch claude/molfar-modes-627 (#627)

## What it does
- The engine plugin's `assemble` builds a reply's messages from the preset, card, persona, lorebooks, regex, macros and history. It also returns `sources`, which records where each part came from.
- Sibling plugins add parts through the `llmRequest` hook. The host labels what they add and sends the request.
- The agent page's inspector keeps the last 50 requests per user in memory. The Roleplay peek shows an unsent prompt the same way.

## Owners
- roleplay: `plugins/engine/plugin.js` `assemble`: builds the reply prompt and its `sources` (about lines 3668 to 4598).
- roleplay: `plugins/engine/plugin.js` `orderedPrompts`: preset section order (layout 100001 first).
- roleplay: `plugins/engine/plugin.js` `activateWorldInfo`: lorebook scan, budget, timed effects, skipped and blocked trace.
- roleplay: `plugins/engine/plugin.js` `keyMatch`: primary and secondary keys; `wholeWordIn` checks word edges.
- roleplay: `plugins/engine/plugin.js` `wiBudgetChars`: the lorebook character budget.
- roleplay: `plugins/engine/plugin.js` `expandMacros`: macro pass for card, preset, lorebook and history text.
- roleplay: `plugins/engine/plugin.js` `runRegexScripts`: regex for one placement, prompt stage only.
- roleplay: `plugins/engine/plugin.js` `hookInsertBreakdown`: reserve for sibling inserts.
- roleplay: `plugins/engine/plugin.js` `estimateTokens`, `locateSources`: engine copies of the estimator and locator.
- roleplay: `plugins/engine/plugin.js` `handleRoute`: the `prompt/preview` route.
- roleplay: `plugins/engine/plugin.js` `cleanPromptBoard`: drops switch keys not in `PROMPT_BOARD_OFF_KEYS`.
- roleplay: `plugins/litopys/plugin.js` `llmRequest`: Litopys inserts, placed by `withInsert` and `withTailInsert`.
- roleplay: `plugins/relations/plugin.js` `llmRequest`: Dashboard inserts, placed by its own `withTailInsert`.
- roleplay: `plugins/world/plugin.js` `llmRequest`: World DM, the story's type with what it is about and how it is told ("World · story"), dice, pace, life; `withLast` joins them to the newest user message, but before the player's own stage direction or regenerate hint.
- roleplay: `plugins/agents/plugin.js` `llmRequest`: agent hints; `withLast` joins them the same way. The block "the player's word is read last" (`PLAYER_WORD`, `playerWordAt`, `withLast`) is the same text in `plugins/world`, `plugins/direction` and `plugins/agents` (plugins cannot import each other); `test/rp-player-word.test.ts` compares the copies.
- roleplay: `src/lib/engine.ts` `promptPreview`: client call for the peek.
- roleplay: `src/components/chat/prompt-peek-dialog.tsx` `PromptPeekDialog` (opened from the Request size popup with a `cache` prop, it marks where the provider's cache ends: `src/lib/cache-boundary.ts` `cacheBoundary`, `blockStates`, `partStates`; `src/components/chat/request-cache.tsx` is the popup's cache section); `src/components/chat/prompt-sources.tsx` `PromptSourcesPanel`, `MarkedPre` (part labels shown through `partLabel` of `src/lib/prompt-part-label.ts`: plugins send English labels, the table translates the known ones, #340); `src/lib/tokens.ts` `estimateTokens` (BPE count, peek only).
- engine: `src/inspector.ts` `inspectRequest`: records a request with its sources and estimate; `listInspected`, `getInspected`, `clearInspected`.
- engine: `src/inspector.ts` `runModeOf`: an agent request's `runMode` (agent, quick, assistant) from its `source`, and `chatId` from its cache key; `client-agent/src/inspector-filter.ts` `inChat` lists a chat's requests of every mode, and `Inspector.tsx` marks quick and Assistant ones.
- engine: `src/prompt-sources.ts` `locateSources`: finds each part's text; `hookInsertions` labels what a hook added.
- engine: `src/plugins/runtime.ts` `applyLlmRequestHooks`: runs sibling hooks and keeps allowlisted fields; `collectSiblingLlmHooks` picks them.
- engine: `src/models.ts` `inspectGenerate`: records the entry; `generateModel`: only the leading system run is the system prompt.
- engine: `src/agent/context-budget.ts` `estimateTextTokens`: the character-class estimate.
- engine: `src/server/app.ts` `/v1/inspector`: list, get by id, clear.
- engine: `client-agent/src/Inspector.tsx` `Inspector`, `Detail`; `client-agent/src/inspector-sources.tsx` `SourcesPanel`, `MarkedText`; `client-agent/src/api.ts` `inspectorApi`.

## Order of parts in a reply's prompt
1. Preset sections before the history marker, in preset order: main prompt, world info, card description, personality, scenario, persona, example chat. Card and preset text gets macros only. A section is dropped when switched off, off for this chat (`section:<id>`), failing its condition, or not matching the generation type. A card may move its scenario (`studio.scenarioPlace`, read by `scenarioPlaceOf`: `before-system`, `after-system` or `in-chat` with depth 0..100, default 4, and a role): `assemble` then skips the preset's Scenario marker, empties `{{scenario}}` for that request and sends the text once under a `[Scenario]` line: first of the sections before history, among the extras, or as a depth injection. It takes the card's text after the chat's World DM scenario or variant is applied. Group chats ignore it; `section:scenario` switched off for the chat still turns it off.
2. Extras above the history: Litopys's head (chapters, and in the full record the facts older than the history, #694), data bank chunks, author's note when not at a depth (not verified in full), new-chat marker, group nudge, the persona reminder (when the framed persona sheet went out), stage directions, hint.
3. Chat history: visible turns minus those Litopys holds. Each turn gets regex, then macros, then a name prefix if the names setting asks. Depth injections are spliced in from the newest turn: among them the card's Depth prompt (`depthPromptOf`, `studio.depthPrompt`; #722, sent since the release after 4.227.0). In a group the speaker's in `swap`; in `append` and narrator mode every member's whose card is in the prompt and who is in the scene, under `[Name]`, with `{{char}}` as that member; then the group's own (`depthPrompt` of its file). They go before the author's note of the same depth. The switch is `depthPrompt` in `promptBoard.off`; its board row shows only when there is a note.
4. Preset sections after the history marker, then post-history instructions.
5. Squash of consecutive system messages if `studio.squashSystemMessages` is set. The assistant prefill goes last.
6. Sibling hooks run after assembly, lower priority first. Inside the history Litopys swaps runs a speaker missed for one line (presence cut) and adds a line after each player message of a remote scene (#415). Litopys memory and story go after the leading system block; Litopys tail parts and Dashboard parts go just before the newest non-system message; World (also "World DM · secret hint", #545, reserve row "world secret"), Direction (lock and return notes) and agent text is appended to the newest user message. When the player wrote a stage direction or a regenerate hint for this reply, all three put their text before it, so the player's word is the last thing the model reads; the engine passes no label for it, so it is found by the wording of the engine's own blocks.

## How other plugins add parts (the hook)
- `llmRequest(ctx, host)` answers only for `ctx.key === "reply"` and returns a patch with `messages` and optionally `promptSources`.
- The runtime keeps only `LLM_PATCH_FIELDS` (messages, systemPrompt, model and a few more). A sibling needs the `hooks` and `llm` permissions; a crashing hook is skipped.
- A hook's own labels are kept. Text it added that no label covers gets the plugin's name, kind `plugin`.
- Users: Litopys (memory, story, recollections, who-knows, hidden plan), Dashboard (relationship, journal, said, fast sensor), World DM (event, "World · here", dice, pace, life), Direction ("Direction · lock", "Direction · return"; see `roleplay-direction.md`), agents ("Agent: <label>"). Tools arrive only when the request sets `wantsTools`, through `siblingTools`.

## Budgets and what gets cut
- Window: the model's context (`presetMaxCtx`). Reply reserve: the preset's max-output setting, else 1024.
- Hook reserve: the ceilings of sibling inserts, from settings, not measured sizes.
- History budget: window minus reply minus hook reserve minus 64 tokens.
- History cut: first the messages Litopys holds as chapters (`litopysFitCut`: as many as the window needs, on to the end of that scene unless it takes more than half of what fits, #690), then the oldest turns while over budget, keeping one. Reported as "over the context budget". If it still does not fit, `tooSmall` is returned.
- Lorebook: its own budget in characters, a quarter of (window minus reply) in tokens times 4. `contextPercent` and `budgetCap` rescale it. Entries claim it by `order`, higher first. `ignoreBudget` entries are always in but still spend. The first normal entry that does not fit, and every later one, is skipped with reason "budget".
- Preset sections are never cut by budget; only switches and conditions drop them.

## The inspector (data path from a reply to the screen)
1. `assemble` returns `sources` (parts, omitted, vars). Generation calls pass them as `promptSources`.
2. The runtime sanitizes `promptSources`, then applies the sibling hooks.
3. `inspectGenerate` in `src/models.ts` calls `inspectRequest`, which builds tokens per message, tool sizes and the estimate.
4. `locateSources` finds each part's text in the request. Texts under 12 characters match only as whole messages. A part not found shows, but its tokens count as unlabelled.
5. Entries are kept per user, newest first, up to 50, in memory. A restart clears them.
6. `/v1/inspector` serves the list, one entry by id (404 "not in the inspector any more") and clear. `SourcesPanel` groups parts by kind and shows each share of `entry.estimate`.
7. Labels are written where each part is added: "<card> · <field>", "<preset> · <section>", "<book> · <entry>", "<speaker> · #<n>", "<file> #<n>". Unknown kinds show as "other".
8. Token estimate (`estimateTextTokens`): ASCII characters divided by 3.5, characters below U+2E80 divided by 2, the rest one each, rounded up. A message adds 4. It is deliberately conservative: on sample Roleplay texts it came out 13% above Roleplay's BPE count for English prose, 25% for an English guide page, 27% for Ukrainian prose, 5% below for JSON, and 21% above for one mixed prompt (system plus 8 messages: 3217 against 2666). So the peek and the inspector differ for one prompt by design; neither is the provider's count. Measured 2026-11-11 with `gpt-tokenizer` o200k_base (Roleplay `src/lib/tokens.ts`) against `src/agent/context-budget.ts`.
9. The peek: `promptPreview` posts to `prompt/preview`; the engine runs `assemble` with `dryRun: true`. `PromptPeekDialog` shows the panel.

## If you change X, also touch Y
- Add a part kind: `SOURCE_KINDS` in `src/prompt-sources.ts`, and the KIND tables in both `client-agent/src/inspector-sources.tsx` and `src/components/chat/prompt-sources.tsx`.
- Add a sibling insert: its row in `hookInsertTable` or an `insertCeiling` export, or the history budget leaves no room.
- Change the token estimate: `estimateTextTokens` in `src/agent/context-budget.ts` and `estimateTokens` in `plugins/engine/plugin.js`. The peek's BPE count is separate.
- Change the locator: `locateSources` in `src/prompt-sources.ts` and its copy in `plugins/engine/plugin.js`.
- Change the message hash: `promptHash` in `plugins/engine/plugin.js` and `plugins/litopys/plugin.js`.
- Change tail placement: `withTailInsert` in `plugins/litopys/plugin.js` and `plugins/relations/plugin.js`.
- Change where a card can send its scenario (positions or defaults): `scenarioPlaceOf` in `plugins/engine/plugin.js` and `src/lib/scenario-place.ts`; the key stays in `APP_STUDIO_KEYS` or going back to the preset does not save (`test/rp-scenario-place.test.ts`).
- Add a board switch key: `PROMPT_BOARD_OFF_KEYS`. A key missing from it is erased on save.

## Traps
- One prompt, two totals: the peek counts with a BPE tokenizer, the inspector with the character estimate. The inspector marks its total "≈" and its tooltip says the provider's count is "in / out" (`sizeLabel` in `client-agent/src/Inspector.tsx`, #388); both methods stay as they are on purpose.
- The lorebook budget counts characters, not tokens.
- Only the leading run of system messages is the system prompt. A later system part stays in place (see `generateModel`).
- World and agent text is joined into the newest user message, not sent as its own turn.
- The hook reserve is a ceiling. A hook that writes more than its ceiling is not cut.
- Lorebook and history text get regex; card and preset text do not.
- `{{random}}` and `{{roll}}` re-roll on each expansion; `{{summary}}` is always empty.
- A preview runs with `dryRun`: no timed lorebook state, no probability roll, no files written.
- Inspector labels rely on exact text; a part a hook edited shows as unlabelled.

## Tests that guard it
- roleplay: `test/rp-prompt-order.test.ts`, `test/rp-prompt-board.test.ts`, `test/rp-prompt-sources.test.ts`, `test/rp-hook-reserve.test.ts`, `test/rp-lore-scan.test.ts`, `test/rp-litopys-budget.test.ts`.
- engine: `test/inspector.test.ts`, `test/prompt-sources.test.ts`, `test/context-budget.test.ts`.

## Not verified
- Whether a real Roleplay reply shows its sources outside the peek.
- How sibling hook priorities are set in manifests.
- Dashboard and Litopys insert text, beyond the table rows.
- `keyMatchDirect`, `crossScriptKey`, the vector path, `withModelLimits`, `expandIfBlocks`.
- When `wantsTools` is set on Roleplay replies.
- What happens when a hook exceeds its reserve.
- The author's note placement rule in full.
