# Forge agents: custom agents built on the Canvas and run during play
Verified at: molfar.vertep-roleplay branch claude/issue-sweep-759 (4.232.0) for the card names in the interface language (`card-label.ts`, #759) and the helper model in `modelFor` (#570); molfar.vertep-roleplay main 2794e504 (4.220.0) for what a growth proposal replaces; molfar.vertep-roleplay branch claude/forge-replay-211 (on 34b4ff9e, 4.183.0) for the run log's `answers` and the Try tab's replay (#211); molfar.vertep-roleplay branch claude/batch-2026-12-06 (the Try tab's If-only Dashboard boxes and the list table, #196, #211); molfar.vertep-roleplay branch claude/rpg-sheet-experience (on 2153d1ed, 4.180.0) for the RPG sheet recipe lines; molfar.vertep-roleplay branch claude/model-sources-509 (on 5c0e7d59) for the #509 lines; growth cost, quote and cut at 5c0e7d59 (4.172.0); molfar.vertep-roleplay c603c31 (Card types: Input and Write to Dashboard); growth lines (#450) at claude/growth-scope-450 261e7bfc, the v3 binding, per-chat agent input and the Memory tab's Chat picker (#540) at claude/growth-chat-540 e3dd7026, the user's story block (#542) at claude/growth-hand-542; rest 91eec33; molfar.vertep-roleplay branch claude/growth-566 (the cut outside system messages, doubled blocks, newer recipes, #566); molfar.vertep-roleplay branch claude/growth-replaces (on 72a11e4b: list items, exceptions, the whole card for the helper); molfar.vertep-roleplay branch claude/growth-summary (released in 4.207.0) for the lines on the Summary (#678), read in code, by tests and in a browser

## What it does
- An agent is one Canvas file of kind `agent`, saved as `data/agents/<id>.vertep-agent.json`. Its cards are wired together on the Agents board. The file is data, not code.
- The checker fills in `agent.derived` (needed permissions, model call count, hash). The Agents plugin runs the agent only after the user allows those permissions.
- An agent runs after a reply, before a reply, beside a reply, or by hand. Triggers count replies (`everyN`) or match keywords in the last two messages. No clock trigger was found.
- It can ask the model, count in code, keep its own fields, write some Dashboard fields, show notes or buttons, and leave a hint.

## Owners
- `plugins/agents/plugin.js` `validateAgent`: the checker copy; its source is `src/canvas-kit/boards/agent-check.js`.
- `plugins/agents/plugin.js` `runAgent`: the executor copy; its source is `src/canvas-kit/boards/agent-run.js`.
- `plugins/agents/plugin.js` `installRoute`: `PUT /agents/install`, which checks, stores and records grants.
- `plugins/agents/plugin.js` `pickAgents`: decides which agents of a chat run in a phase, with a reason for each skipped one.
- `plugins/agents/plugin.js` `blocker`: names why an installed agent may not run (errors, unsupported needs, missing permission, call cap).
- `plugins/agents/plugin.js` `runRoute`: `POST /agents/run`, the run after a reply, beside it, or by hand.
- `plugins/agents/plugin.js` `runBefore`: the run before a reply, called from the request hook.
- `plugins/agents/plugin.js` `stepRun`: asks the models and scripts in rounds and collects the answers.
- `plugins/agents/plugin.js` `commitRun`: writes state, Dashboard changes, run log and hints. `loggedAnswers`: the run's model text answers by card id, cut to `AG_ANSWER_MAX` (6000), kept in the run entry as `answers` (+ `answersCut`), failed runs too (#211).
- `plugins/agents/plugin.js` `applyDashWrites`: applies Dashboard writes and logs them for undo.
- `plugins/agents/plugin.js` `sourceValue`: the Input card's readers (history, card, persona, Litopys facts, lorebook).
- `plugins/agents/plugin.js` `dryRoute`: `POST /agents/dry`, the trial that writes nothing.
- `src/lib/agent-dry.ts` `dryRun`, `ifDashReads`, `ifDashBox`: the editor's trial; a Dashboard field an If rule reads straight (no Input card gives it) has its own box (`dash:<dashKey>` in `inputs`), read into `dash` (#196). `src/components/canvas/forge/try-panel.tsx` `ListField`: a memory list as a table, Edit as JSON kept (#211). `useDry` `fromLog` + `src/components/canvas/forge/try-chat.tsx` "Answers from a past run": after "Fill from this chat" the Try tab reads `GET /agents/runs`, lists this agent's runs that kept `answers` (`replayable`) and puts them into the reply boxes as `replies` (badge "from the log"); no model call; answers for cards the file no longer has are left out (#211).
- `plugins/agents/plugin.js` `llmRequest`: adds stored hints to the last user message of the next reply.
- `src/canvas-kit/boards/agent.ts` `AGENT_BOARD`: the Agents board kind; it re-exports the checker.
- `src/components/canvas/agent-forge.tsx` `AgentForge`: the Forge screen (drafts, install, export, trial).
- `src/components/canvas/forge/agent-board.tsx` `AgentBoard`: draws the cards and wires.
- `src/lib/forge.ts` `exportOf`: exports a checked file.
- `src/lib/forge-recipes.ts` `AGENT_RECIPES`: the ready recipes, generated from the skill's files.
- `scripts/sync-agents-plugin.ts` `withBlock`: puts the generated block into the plugin.

## Card types
| Card | What it does | Reads or writes |
|---|---|---|
| Input | Gives the agent its values | Chat sources (last reply, user message, history, card, persona, author note, own previous text, Litopys facts, lorebook); Dashboard fields in `DASH_FIELDS` (scene `date` and the number `day` since #402, read only). A source with nothing for the chat is missing data and skips every card that needs it; an entry with `optional: true` (#403, text only) arrives as an empty text, and a skipped card's trace says `missing=<ids>` |
| Output | Sends the result out | Kinds `prompt-insert`, `note`, `choices`; shows only in allowed places |
| Template | Builds text from `{{slots}}` | Each slot is an input |
| Ask the model | One model call: text, yes/no or JSON | Costs one call; needs `llm` |
| Parse JSON | Checks text against a shape | Sends a `failed` signal |
| If | Yes, No or Unknown; never calls the model | Reads own state, dice or the chat |
| Merge | Fires when any input fires | Signals only |
| Write to Dashboard | Changes one Dashboard field | Field in `DASH_WRITE_FIELDS` (not `present`, `date` or `day`); queued until the run succeeds |
| Read / Set / Add / Change own state | The agent's own fields | `agents/state/<chatId>/<id>.json`; numbers clamped |
| Dice, Pick | Roll or pick in code | Same reply, same result |
| Extract, Cut | Keep part of a text | Text only |
| Script | Small program, values in and out | Needs `run:code`; no files, network or clock |
| Note | A note for people | Never sent to a model |

## When an agent runs and what it may change
- `after`: `POST /agents/run` once a new reply exists. `before`: `llmRequest` runs it on a send, and its hint goes into that reply. `parallel`: the app calls it when a send starts. `before` with `wait: false` runs as `parallel`.
- It runs only when every need is granted and its calls fit the user's cap (`maxCalls`, 1 to 50).
- It may write its own fields; Dashboard fields (clamped, logged in `dashboard/agent/<chatId>.json`, refused until the Dashboard has been read); show notes or choices; add a `prompt-insert` hint. A parallel agent cannot insert a prompt (`E_PARALLEL_INSERT`).
- Limits: seven model calls in a row (`AGENT_MAX_ROUNDS`); 40 state fields; 256 KB per file; 20000 characters of text; Script code 8000 characters, 6 scripts per agent (`SCRIPT_LIMITS`). The declared `limits.maxCalls` must cover the model cards (`E_BUDGET`).

## Data
- `data/agents/<id>.vertep-agent.json`: the installed, compiled agent.
- `data/agents/drafts/<name>.vertep-agent.json`: a draft waiting for install.
- `data/agents/grants/<id>.json`: `{ v, needs, asked }`, permissions the user confirmed.
- `data/agents/config.json`: model choices and `byAgent` (`maxCalls`, `everyN`).
- `data/agents/state/<chatId>/<id>.json`: `{ v, own, last, memo, n, before }`.
- `data/agents/runs/<chatId>.json`: `{ v, runs }`, newest 100. A run keeps `answers` (model text by card id, from 4.183.0) for the Try tab's replay.
- `data/agents/inserts/<chatId>.json`: `{ v, items }`, hints for the next reply.
- `dashboard/agent/<chatId>.json`: ledger of Dashboard writes, for undo.
- `characters/<cardId>/growth.json`: the card's portrait ("How they changed", #396, #450), written only here (`readGrowth`, `growthRoute`, `applyGrowthWrites`). A block from an agent has `scope: "story"` and `from.chatId`; `chats` (user added) and `skip` (off here); no scope = every chat. `growthReach` says why a block acts in a chat; `growthPart` and `insertCeiling` send only those, and the agent's Input `growth`, the hand button's "already written" list and the "already there" check see only those too (`growthTextOf(fsx, cardId, chatId)`, #540). A user's block is card-wide unless `add` gets `scope: "story"` with a `chatId` of this card (#542: the Memory tab's form with a chat picked), which gives it `from` like an agent's. A file older than v3 binds an agent's unscoped block to its chat on read when that chat exists (`readGrowth`); a v3 file is never bound again, since "every chat" removes `scope`. Shape: `docs/DATA-FORMATS.md`.
- A growth block against the card (4.172.0): the answer's `cost` (`growthCost`), `left` and `cites` (`citeOf`); `quote` is only card text (`locateInCard`: any spacing, widened to whole sentences, 500 at most) from `write.growth`'s `basis`, the hand button, the user's "Replaces" or `POST /agents/growth/locate` (`growthLocateRoute`; it also takes a "something new" block, and a hit turns that block into a "changed" one, because only "changed" blocks are cut: the button on a new block is `claude/growth-find-new`, 4.175.0); `write.growth` does the same for a proposal whose `basis` the card has word for word (#572), and the agent recipe is 2.5.0; `llmRequest` takes the quotes of the sent blocks out of the system messages, and out of a whole card field (80 characters or more) sent as a user or assistant message (`growthCuts` carries the fields, `cutFromPrompt`; hooks get no part labels), before the part is added; `cut: false` keeps one. A proposal with an accepted block's title in the same section revises it. UI: `src/components/character/memory-growth-cite.tsx`. Tests `rp-agent-growth-cite.test.ts`.
- What the helper sees of the card (`cardForHelper`): the hand button and `locate` get up to `GROWTH.card` (24000) characters, an agent's `card` Input source `CARD_CHARS` (4000) or its own `tokens` (the recipe asks for 6000). A longer card is shortened so that the personality keeps at least half of the room. Before this both read the first 4000 characters of description + personality, so on a long card the personality was never seen and everything came back as "something new".
- List lines of a Profile card ("Flaws: a, b, c"): `listLines` (labels `LIST_LINES`, the same as `compileProfile` writes; items from `extensions.molfar_profile.lists`, else split at commas) makes the ITEM the unit of a quote, of any length. The entry keeps `list`; `listCuts` collects every item cut from one line into one cut whose `with` is what the line becomes. A name in a needle matches {{user}} / {{char}} (`textPattern`). On a card that voices several, the character's own part is searched first (`castPart`) and a list line of somebody else is never taken.
- Kinds: `changed` cuts its quote; `except` holds only with `toward` and never cuts (the card's line stays as `basis`, heading "(only with X)", `toward` falls back to the chat's persona); `added` is what no line covers. Both prompts (the hand button's `GROWTH_UPDATE_PROMPT` and `recipe-growth`) ask in that order. Tests `rp-agent-growth-replaces.test.ts`.
- A growth block in the Summary (#678; since the Intimacy Summary, `summarySpans` finds both `summary` and `intimacy`, and growth has the section `closeness`): on a card that sends `molfar_profile.summary`, an accepted `changed` block whose `quote` is a sentence of that prose takes its place in the messages, only in the chats where it acts. `cardSource` gives `spans` (where the prose stands in the compiled Personality, per cast member), `growthMember` works out one member's portrait: `growthLive` drops a block that another one says anew here (`over`), `growthSwaps` pairs sentences and blocks (several blocks of one sentence join, a sentence said by two characters is found by its whole line), `growthLayout` puts the rest into the separate part. `cutFromPrompt` does it in one pass over the source text and reports what it found, so a sentence the messages do not have puts its block back into the separate part. Such blocks take none of the portrait's room; `insertCeiling` counts them (`swapsGrow`, `worst`). A sentence over 500 characters is not replaced.
- Changing such a block again: the helper reads the story's version of the card (`cardInStory`) and may quote the block's own words; `applyGrowthWrites` then revises that block, or, when it also acts in other chats, writes a story block with `over`. After a rewrite of the Summary: `former` (the last three quotes; one that comes back counts again) and `POST /agents/growth/locate { all: true }` (`growthLocateAll`, one call, 30 blocks). The answer's `summary`, `placed`, `anew` and `cites[id].summary` feed the Memory tab.
- The Memory tab of it: `src/components/character/memory-growth-summary.tsx` (`StorySummary`, `LostSentences`, `PlaceBadge`), and the line under the Summary in the Profile tab, `summaryStories` in `src/components/profile/profile-summary.tsx`.
- What still reads the card's own words: the World DM, Direction, Letters, Litopys and the engine's macros. The prompt inspector shows no part of its own for a sentence replaced in place.
- What a proposal replaces is decided when it is accepted (`growthTarget`), and `growthLinked` puts the same link into the `GET` answer. Order: `beside` (the user said so) = nothing; the block it was linked to when written, through proposals that still wait; for a "changed" one the accepted block with the same `quote`; a card-wide block gives `over`. Blocks of one run (`runKey`) never replace each other, "added" is never paired. So she leaves, dates, is engaged ends as one block also when all three waited. The user's own choice: `PUT { op: "replace", id, target? }` (`growthReplaces`, its mirror `replaceable` and the controls in `src/components/character/memory-growth-replace.tsx`). Tests `rp-agent-growth-chain.test.ts`.
- The rule "check the written blocks too; a new skill goes beside" stands in `growthTextOf`, so an agent installed before recipe 2.7.0 reads it. Models copy a block's title with its line ("On her own: She left ..."): `locateInBlock` takes the title off.
- Doubled growth blocks: `growthTwins` (`src/lib/growth-twins.ts`) finds accepted, on blocks with one title in one section, character and story; the Memory tab marks them and switches the older ones off on the user's click (#566).
- A recipe agent installed earlier keeps its version: `newerRecipe` (`src/lib/agent-newer.ts`, same id and author) puts **Update** on `InstalledAgent` and a line on the chat row; Update installs the recipe over it. A recipe change reaches users only through this, so raise its `version`.

## Flow
1. Build: the Forge's Agents board edits the cards, starting from a recipe in `AGENT_RECIPES` or a blank agent. It checks the file as it changes and saves a draft.
2. Assistant: the built-in assistant follows `.skills/agent-craft/SKILL.md`. It copies a reference recipe, writes a draft under `data/agents/drafts/`, and runs a dry run on a real chat. The user installs it from the Agents tab.
3. Compile: the checker adds `agent.derived`; `exportOf` writes the shareable file.
4. Install: `PUT /agents/install` checks again, stores the file and keeps permissions already given. Nothing runs until the user grants them.
5. Run after a reply: `POST /agents/run` goes through `runRoute`, `pickAgents`, `stepRun` and `commitRun`.
6. Run before a reply: `llmRequest` calls `runBefore` on a send, then adds the hints.
7. Dry run: `POST /agents/dry` (`dryRoute`) runs one agent over the chat, with example answers or, with `live`, the model. Nothing is written.

## The generated block and how to keep it in sync
- The checker and executor are copies of `src/canvas-kit/boards/agent-check.js` and `agent-run.js`, placed between `// ==== BEGIN GENERATED` and `// ==== END GENERATED` in `plugins/agents/plugin.js`. Edit the sources, never the block.
- Run `bun scripts/sync-agents-plugin.ts`; `--check` exits 1 when the block is stale. At 91eec33 `--check` exits 0.
- The test "the generated block is what the sources say" in `test/rp-agents-plugin.test.ts` compares the file with `withBlock(now, generatedBlock())`.
- `src/lib/forge-recipes.ts` is generated from `.skills/agent-craft/references/` by `bun scripts/sync-agent-recipes.ts`; `test/rp-forge.test.ts` fails when it is stale.

## If you change X, also touch Y
- A card, checker rule or executor step: edit the source, run the sync script, commit both, update tests and the "Agents" section of `docs/DATA-FORMATS.md`.
- A Dashboard field: `DASH_FIELDS` and `DASH_WRITE_FIELDS`, the Dashboard in `plugins/relations`, and `docs/ARCHITECTURE.md`.
- A permission: `UNSUPPORTED_NEEDS`, the checker's `needs`, and the permission prompt text.
- An error code: `docs/DATA-FORMATS.md` and the `ag.issue.<CODE>` keys read by `src/lib/agent-issues.ts`.
- A recipe: its file in `.skills/agent-craft/references/`, then the recipe sync script.
- The RPG sheet recipe (`recipe-rpg-sheet`, id `rpg-sheet`) carries a copy of the RPG app's rules in the Script cards (`baseHp`, injury shares, `xpFor`, `WEIGHTS`, `foeStats`): a change in `Molfar.Vertep-RPG` `src/rules/tuning.ts` or `foes.ts` needs the rules block of `b1`, `b2`, `c1`, `c2` changed too, and the expected table in `test/rp-rpg-sheet.test.ts` refreshed (entry in `docs/COUPLINGS.md`). Its readable sources and the build script are in `.fork/handoff/rpg-sheet/`; each Script card is limited to 8000 characters, which is why one job runs over five cards. Experience (4.180.0): Script `b2` pays everyone on the sheet once when a foe's state becomes `down` (`paid` flag on the foe; `worth(level gap)`: 0, 10, 30, then 80 + 40 per level, at most 400, the agent's own tuning), `b1` and `b2` put "X reached level N" into `S.news`, which `c2` turns into "Just now: ..." in the hint; `news` is reset by `b1` every run and `a.js` `load` drops it, while `load` must keep `paid` on a foe.
- `expandNames`: five plugins carry a copy (see `docs/COUPLINGS.md`).
- Where a growth block acts: `growthReach` in the plugin and its mirror `growthReach` in `src/components/character/memory-api.ts` (the dialog and the Carries row read it); the Memory tab (`memory-growth.tsx` with its Chat picker, which filters by the mirror and reuses `src/components/canvas/chat-picker.tsx` with `allLabel`/`onAll`/`note`; `memory-growth-where.tsx`), the chat's `carries-growth.tsx`, and the guide page `memory`.

## Traps
- `plugins/agents/plugin.js` `modelFor` (the agent's model chain: own role model, the Agents model, the app's helper model `ui.helperModel` (#570), the Dashboard sensor, the chat, the app default) is exported so `test/rp-helper-models.test.ts` can compare it with the page's copy in `src/lib/helper-models.ts` (#509). The trial run's `trialModel` skips the sensor step on purpose and the page does not show it.
- A hand edit between the markers is overwritten by the next sync, and the generated-block test fails.
- `summary` passes the checker as an Input source, but `sourceValue` returns nothing for it. `preGenInjections` and `parallelResults` are refused by `UNSUPPORTED_NEEDS`.
- `docs/DATA-FORMATS.md` says the `before` and `parallel` triggers are not yet run. The code runs them (`pickAgents`, `runBefore`), so that note looks stale.
- A regenerated reply restores state from before, so a rerun does not count twice.
- `.skills/agent-craft/SKILL.md` names paths under `apps/roleplay/`, which do not match this repo.
- A story is the chat and the chats that continue it (`litopys/links.json`), not the earlier ones. A story proposal never revises a block with another scope. A missing helper inside `llmRequest` is swallowed by its `catch`: the portrait just vanishes from the prompt.

## Tests that guard it
All under `test/`: `rp-agents-plugin.test.ts` (generated block, routes), `rp-agent-run.test.ts`, `rp-agent-check-sandbox.test.ts`, `rp-agent-dry.test.ts`, `rp-agents-dry.test.ts`, `rp-agent-board.test.ts`, `rp-agent-script.test.ts`, `rp-agent-permissions.test.ts`, `rp-dash-agent-writes.test.ts`, `rp-agent-if-memory.test.ts`, `rp-forge.test.ts`, `rp-agent-craft-skill.test.ts`; growth: `rp-agent-growth*.test.ts`, `rp-growth-where.test.tsx`, `rp-memory-growth-block.test.tsx`, `rp-memory-growth-summary.test.tsx`.

## Model for all agents (#509)
- `src/components/chat/agents-model.tsx` (top of the Agents sheet): a picker that writes `model` of `agents/config.json` through `PUT /agents/config` (`loadAgentsModel`, `saveAgentsModel` in `src/lib/agents.ts`); empty = the sensor's model, then the chat's. Shows the "Model in force" line from `useHelperModels`, which can lag a few seconds after a save.

## Not verified
- The app code that calls `POST /agents/run` after a reply, and the chat UI (`agents-panel.tsx`, `agent-block.tsx`).
- The assistant's tools (`agent_dry_run`, file writes); they are not in this repo.
- Whether `forge/card-form.tsx` and `forge/dash-fields.tsx` read `AGENT_CARDS` and `DASH_FIELDS`.
- The `state-patch` Output kind: `SHOW_BY_KIND` lists it, but `NEEDS_BY_OUTPUT` does not.
- The engine's side of `limits.passes`, and the "before" swipe rule (docs only).
- Only the generated-block check was run. No test was run; the test files were checked by name only.
