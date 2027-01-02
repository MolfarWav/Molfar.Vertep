# The built-in agent: the loop, tools, memory, context folding, small windows

Verified at: deleting an entry with `memory_propose` at branch claude/plugin-host-gaps (#731); molfar.vertep 6c3f4e0; the identity trap at branch claude/pi-1.5.2 (#558); steps 7 and 9 at branch claude/nervous-jang-3cfc6e (#174); the loop guard at branch claude/loop-guard-596 (#596); run modes at branch claude/molfar-run-modes-621 (#621), the two-call quick answer at branch claude/quick-answer-reference; the stopped mark, step asks (A4) and the Inbox (A6) at branch claude/molfar-redesign-a; json_batch and json_batch_set at branch claude/molfar-batch (#622); Assistant mode, the task contract and #627 (location, spend line, inspector modes) at branch claude/molfar-modes-627; the app_request confirmation card at branch claude/card-ops-631-633 (#632); the guide catalog in the quick answer at branch claude/guide-catalog; `file.edit@2`, the call budget and the wider @ list at branch claude/assistant-more-files; the @ list header (#651) at branch claude/elated-cartwright-fdc9b0; inline data in Assistant at branch claude/assistant-inline-portrait (#652); the name, portrait and theme-check lines at branch claude/agent-identity-662 (#662); `image_look` line at branch claude/plugin-manifest-merge; the device's own model for a mode at branch claude/local-generation-625 (#625); the failed mark, corrections, the page's race notes and the budget warning at branch claude/molfar-page-627 (#627)

## What it does
- A run sends the user's message to a model, which calls tools on the user's workspace until it stops.
- Each run is appended to `agent/sessions/<id>.jsonl`. Every model call gets a folded, trimmed copy of that history.
- A small-window model gets one compact prompt and a short list of core tools.

## Owners
- `src/agent/agent.ts` `create`: builds tools, picks the model (`pickAgentModel`), builds the system prompt and wires the hooks.
- `src/agent/run-mode.ts` `parseRunMode`, `resolveRunPolicy`: the request's `runMode` (quick, assistant, agent) and what each may use (#621).
- `src/agent/quick.ts` `runQuick`, `pickRequest`, `quickRequest`, `guideExcerpts`: a quick answer, the guide's reference desk, no `UserAgent`. Two calls: the first gets the table of contents of every installed book (`guidePages`, `guideContents`) and names up to 3 pages, the second answers from those pages read whole plus the titles of the rest. When the pick names no real page (`parsePick`), the pages of the best word matches stand in (`guideExcerpts`, stemmed with the `cyrillic-text-matching` pipeline in `src/agent/word-match.ts`). Each book's generated `catalog.json` (`readGuideCatalog` in `src/guide-pages.ts`; built by `scripts/guide-audit.ts --write` from the CHANGELOG and the hand marks in `features.json`, `src/guide-catalog.ts`) adds feature names to each page's contents line (cut at 600 chars, dropped before the page list overflows) and uk/ru terms that raise a page's sections in `guideExcerpts`. The prompt answers how-to questions with steps; `NEEDS_AGENT` is only for doing or checking something in the workspace. A reply that starts with `NEEDS_AGENT:` is saved with `needsAgent: true`; the agent page's run bar (`client-agent/src/RunBar.tsx`) sends `runMode: "quick"` and the reply offers "Ask again as Agent" (`RunInfo.tsx`).
- `src/agent/assistant.ts` `runAssistant`, `resolveFileTarget`, `assistantRequest`: an Assistant run (#621 step 2), one task from `src/agent/assistant-tasks.ts` (today `file.edit@1`). The request holds the task's instruction and the one @file only, under its own cache key `<chat>-assistant`; no `UserAgent`, tools, history or memory. The proposal (`src/agent/assistant-contract.ts`, contract 1, shared with #624 per #628) is parsed and applied in code, one repair at most; the person approves the diff in the usual ask card, and the file is re-read before writing (changed meanwhile: `stale`). Every end is saved with `runMode: "assistant"`, `task`, `outcome` and, on failure, a typed `failure`. Fixtures for other repos: `test/fixtures/assistant-contract/`.
- `file.edit@2` (`FILE_EDIT_V2`, the one the agent page sends): tasks with `replies` go to `runFiles` in `src/agent/assistant.ts`; the task definitions and `callBudget` are in `src/agent/assistant-tasks.ts`. `resolveTaskFiles` (`src/agent/assistant-files.ts`) reads up to `limits.maxFiles` (3) @files; chats (`readOnlyMention`) are read as a transcript (`chatTranscript`: the `.parts/` in order, then the tail) and kept to their newest lines, never written. A reply is `{answer}` (outcome `answered`, nothing written), `{needsAgent}`, or a change of one file with `more: true` for another step. Steps and repairs share the call budget (`body.assistantCalls`, one of `callBudgets` 2/3/5/7 via `callBudget`); the combined diff gets one approval. When the budget runs out mid-change, the part done is offered with a note. `run-mode.ts` lets assistant make up to 7 generations.
- `src/agent/assistant-inline.ts` (#652): both task versions read a file through `foldInline`, which swaps every long base64 data URL (a card's portrait) for a mark; the size limit, the request, the proposal check and the diff work on that text, `unfoldInline` puts the data back before the write, and `brokenInline` sends a rewritten mark back for repair. The stale check compares the raw file.
- `src/agent/mentions.ts` `findMentionables`: what @ can name in apps (`MENTION_KINDS`: characters, lorebooks, presets, personas, groups, worlds, agents, chats, Chronicle records), at most 12 of each kind without `?kind=`, or `limit` of one kind with it. The picker (`client-agent/src/FileMentions.tsx`) shows the typed query as its search line and filters by kind with chips. The header is a plain element, so it renders only while the popover is open (`scope.open`).
- `src/agent/agent.ts` `runNow`: one run, from prompt to persisted record, including retries.
- `src/agent/agent.ts` `systemPromptFor`: the rules and workspace sections of the full prompt.
- `src/agent/agent.ts` `instructionDocsStamp`: decides whether a cached agent is still valid.
- `src/agent/agent.ts` `persistRun`: appends the run record, which `loadSessionDialogue` reads back (it skips a run marked `needsAgent`: that reply only sent the person to Agent mode). A run the person stopped is saved with `stopped: true` (quick runs too); the agent page shows "Stopped" under that reply (`RunInfo.tsx`). A failed model call is saved with `error` (the humanized text); the page shows "Failed" with it, and "Try again" only when the run took no step (#627). A failed quick answer leaves no record: the page puts the question back into the message box.
- Live spend (redesign A5): the run's `subscribe` loop in `agent.ts` adds up each assistant `message_end` usage and sends a `spend` stream event (`cost`, `tokens`, `calls`, and `estimate` once `run_budget` returned a priced estimate the user did not stop). The page keeps it in the store's `liveSpend` and draws `BudgetBar.tsx` over the composer; the saved run record's `spend` (`spendOf`) stays the number of record. The bar warns in words from 80% and past the estimate (`budgetLine`).
- Corrections: only an Agent run reads a message sent while it works (`/v1/agent/steer`). `GET /v1/agent/sessions/<id>` says so for a run in progress (`corrections`), the store keeps it, and during a quick answer or an Assistant task the composer keeps the words instead of sending them (#627).
- `src/agent/agent.ts` `suggestMemoryAfter`: the post-run memory pass.
- `src/server/app.ts` `getAgent`: the agent cache; `evictAgents` drops one user's agents.
- `src/agent/tools.ts` `buildUserTools`: file, git, app, bash and ask_user tools.
- `src/agent/run-tools.ts` `planGate`: the plan-first gate on writes.
- `src/agent/batch.ts` `createBatchReader`: the `json_batch` query over many JSON files, its limits (`BATCH_LIMITS`) and result pages.
- `src/agent/batch-write.ts` `createBatchWriter`: the `json_batch_set` change of several files: all checked first, one approval, one commit.
- `src/paths.ts` `agentWriteDenied`: paths the agent never writes.
- `src/agent/protect.ts` `protectedRefusal`: paths the agent writes only after a yes.
- `src/agent/memory.ts` `proposeEntry`: asks the user, then saves or queues the entry.
- `src/agent/mailbox.ts` `queueMail`: the mailbox queue.
- `src/agent/memory-suggest.ts` `shouldSuggest`: the gate for the post-run pass.
- `src/agent/context-budget.ts` `fitContext`: trims the dialogue to the input budget.
- `src/agent/context-fold.ts` `foldToolResults`: folds old results on a copy.
- `src/agent/batch-nudge.ts` `nudgeBatching`: adds a reminder after a streak of single lookups.
- `src/agent/compact.ts` `summarizeSession`: writes the summary used by compaction.
- `src/agent/small-window.ts` `visibleTools`: the tools sent on each call.
- `src/agent/checkpoints.ts` `restoreCheckpoint`: puts an app's code back to a checkpoint.
- `src/agent/cost-checks.ts` `costChecksApply`: whether the plan gate and cost questions are on.
- `src/agent-identity.ts` `agentNameOf`, `withAgentName`, `nameNote` (#662): the agent's name and portrait, kept in the workspace folder `identity/` (a name file and `avatar.<ext>`). `agentNameOf` feeds the three "You are Molfar" lines; `nameNote` adds the line that says the guide and skills still call the agent Molfar; `withAgentName` fills `{{agent}}` in persona.md when the prompt is built.
- `src/agent/agent.ts` `systemPromptFor`, `src/agent/small-window.ts` `compactSystemPrompt`, `src/agent/quick.ts` `quickRequest`: the three places that say the agent's name. The name file is in the prompt stamp of `systemPromptFor`, so a rename rebuilds it.
- `src/server/app.ts` `evictAgents`: the routes `/v1/settings/agent-identity` and `/v1/settings/agent-avatar` write, commit, evict the agent and emit `agent_identity_changed`. The `identity/` folder is in `AGENT_WRITE_DENYLIST` (`src/paths.ts`).
- `src/themes.ts` `themeHint`, `themeFileProblem` and `src/agent/assistant.ts` `assistantRequest`, `filesTaskRequest`, `checkProposal`, `checkFilesReply`: when a picked file is `themes/<id>.json`, the request carries the format and the proposal is refused (one repair) when the engine would refuse the file or the text contrast falls under 3:1 (#662).
- `src/agent/loop-guard.ts` `checkCall`, `noteResult`, `countRejected`: the repeat guard and the question every 150 tool calls.
- `src/plugins/runtime.ts` `collectSiblingTools`: plugin `appTools`, which does not feed this loop.

## A turn, step by step
1. `POST /v1/agent` in `src/server/app.ts` reads `runMode` first: an unknown value is a 400, `assistant` without a known `task` a 400 (`failure: "unsupported"`) and with one goes to `runAssistant`, `quick` goes to `runQuick` and never reaches a `UserAgent`; absent or `agent` continues here. It calls `getAgent`, which reuses or creates the agent. A send to a chat that is already running gets a 409.
2. `create` builds the tools and removes `WRITE_TOOLS` in plan mode. It removes `bash` when no sandbox is on.
3. `create` picks the model: the request, the project, the user default, the instance default, then the first shown. A named model that is missing is an error.
4. `create` builds the system prompt once, with `systemPromptFor` or `compactPromptFor`, then the memory and project sections.
5. `runNow` appends any "@path" file contents to the prompt. The stored message keeps only what the user typed.
6. Before each model call, `transformContext` drops old system messages, folds results, trims to budget, adds the batching reminder and sends the visible tools. If it throws, the untrimmed history goes out.
7. `beforeToolCall` runs `checkCall` first (repeats and the step question), then `newAppRefusal`, then `planGate` (only when cost checks are on), then an automatic checkpoint before the first change to an app.
8. A file write checks `agentWriteDenied`, then the protected-path question, then writes and commits to git.
9. `afterToolCall` unlocks tool groups on a mapped `skill_load`. On the first result that touches an app, it adds the project memory. The active app's `AGENTS.md` and `data/README.md` are always in the system prompt (`instructionDocs`): the switch that moved them to the first touch (`appContractOnDemand`, 1.7.3) was removed after real runs showed more steps and worse rule-following (#174).
10. `runNow` retries dropped calls (`TRANSIENT_DELAYS_MS`), retries an overflow once with a deep trim, and asks again for a malformed tool call.
11. `runCheckpoints` lists changed apps, `persistRun` writes the record, and `suggestMemoryAfter` may queue memory suggestions.
12. `POST /v1/agent` auto-compacts when the run's final usage reaches 80 percent of the window (a literal 0.8).

## Tools
- `buildUserTools` (`src/agent/tools.ts`): `ask_user`, `read_file`, `edit_file`, `grep`, `write_file`, `json_get`, `json_set`, `json_batch`, `json_batch_set` (the last two in the `batch` group of small windows, hidden until enabled), `git`, `app_*`, `bash`, `image_look`.
- `image_look` (`src/agent/image-look.ts`, #725): one separate generation (`source: "agent:look"`) with the picture and a question; only the words come back, so the base64 never sits in the chat. Files go through `readablePath`, or `/v1/assets/<id>`. Who looks (`look.resolve` in `agent.ts`): the user's vision model, else the chat's own if it takes images, else Auto behind a card. `unseenImagesNote` tells a text model where the attached pictures are; before it they were dropped without a word.
- `buildRunTools` (`src/agent/run-tools.ts`): `plugin_log`, `app_request`, `agent_dry_run`, `model_try`, `image_generate`, `web_fetch`, `run_budget`.
- Also: memory tools, `checkpoint`, `bug_solution`, `chats`, `tools_enable`, and MCP tools named `mcp_<server>_<tool>` from `buildMcpTools` in `agent.ts`.
- Asks name their step (`src/agent/ask-step.ts`, redesign A4): `UserAgent.create` wraps `opts.ask` with `stepAsk` and the tools with `scopeTools` (an `AsyncLocalStorage` scope per tool call; `beforeToolCall`'s loop-guard check runs in `inStep` too). Each `AskRequest` then carries `kind` (`question` from `ask_user` or outside a tool call, otherwise `approval`) and `toolCallId`; the `ask_user` event in `app.ts` passes both on. The agent page draws an approval inside that step (`client-agent/src/StepApproval.tsx`); questions and approvals with no step on screen stay in `AskBar`. The page sends typed words as the answer: most approvals read anything but their yes label as a no with the words passed on (accept-mode `bash` now too), but `memory_propose` saves the typed text as the entry and `run_budget` goes on (`OWN_WORDS` in `StepApproval.tsx` words the field to match).
- An app does not add tools to this agent. `appTools` feeds only the generations of app plugins that ask for tools. The agent reaches an app through `app_request`.
- `app_request` marks its request `from: "agent"`. A route that answers 428 with `{ confirm: { question, detail, yes, no } }` gets the user's card (every mode, accept too) and, on yes only, the same request again with `confirmed: true`; a page's request can set neither (`dispatchAppRoute`'s `caller`). No `ask` (nobody to answer) sends nothing (#632).
- Refused: writes in plan mode; `AGENT_WRITE_DENYLIST` paths (`auth.json`, `mcp.json`, `settings.json`, `.git`, `memory/`, `skills/`, `agent/`, `uploads/`, project files); protected paths (`persona.md`, `model-params.json`, and by default `apps/*/src/**` and `apps/*/index.html`) without a yes per request; a write into a folder that is not an app; app-code writes or a fourth file before `run_budget` has an accepted plan.

## Memory
- Files: `memory/MEMORY.md` plus topic files; `apps/<id>/.memory/` and `projects/<name>/.memory/`; skills in `skills/` and the matching `.skills/` folders; the mailbox in `memory/mailbox/`.
- `grep` (`tools.ts`): `grepRegex` turns a leading `(?i)` into flags and tries the `u` flag for `p{..}`; a path that is one file searches that file (credentials and protected files refused as in `read_file`); a missing path is an error; an empty result says how many files were searched (#482).
- Writers: `memory_propose` goes through `proposeEntry`, which shows Save, Later or Skip. With `replaces`, the card also shows the whole old entry, which is removed in full; `normalizeEntry` drops a date the entry brings, because the store adds its own (#484). `replaces` with no `entry` deletes: `proposeRetire` shows the entry with Remove, Later or Keep; a phrase that several entries hold is sent back to the model with the list, and words typed on that card go to the model as feedback (#731). With no card, the entry is queued. The post-run pass only queues entries.
- Prompt: `memoryPromptSection` clips core memory to 6000 characters (2000 in small mode). `projectPromptSection` clips project memory to 4000.
- Limits: `ENTRY_MAX` 500 characters per entry, `CORE_MEMORY_CAP` 4000 for the core (then a topic is required), `MAILBOX_MAX` 50, `DECLINED_KEEP` 300.
- A skipped entry is recorded in `declined.json` and cannot be proposed again.

## Keeping the context small
- Token estimate (`context-budget.ts`): 3.5 characters per token for ASCII, 2 for alphabetic text, 1 otherwise. An image costs `IMAGE_TOKENS` (1600).
- Input budget (`inputBudget`): the window, minus the output reserve, minus a safety margin of at least 4096 or 3 percent of the window.
- `fitContext` runs only when over budget, or after a forced overflow. It trims to `TRIM_TARGET` (0.6 of the budget), or `FORCED_TRIM_TARGET` (0.5). Pass 1 cuts old results and arguments to 1200 characters. Pass 2 cuts them to 200. Pass 3 drops the oldest history up to an assistant message. Pass 4 shares the rest among tool results. The last `PROTECTED_TAIL` (6) messages are not cut.
- `foldToolResults` (`context-fold.ts`), on a copy: results of earlier runs are cut to `PAST_RESULT_CHARS` (300). Steps older than the last `KEEP_STEPS` (6) keep an 800-character head of results over 2000 characters. Arguments over 1500 characters are cut to 400. An older full read of a file is stubbed once it has been read again or written later. A cut result carries a marker that names the call (`describeCall`: a batched read lists its files) and says the result was not empty and did not fail, so a cut is not taken for a broken tool (#483, #484). The system prompt (rule 7) and the small-window rules say the same and forbid quoting or editing file content from memory.
- `nudgeBatching`: after two single-call lookup steps in a row, and then every third (literals). The reminder rides a copy only.
- Small window (`small-window.ts`): `SMALL_WINDOW_MAX` is 32000. In `auto` mode, small mode is on at or below that, or when the window is unknown. Only `CORE_TOOLS` are sent until a group unlocks. Tools in no group are always sent.
- Compaction (`summarizeSession`): each chunk gets 60 percent of the input budget (literal), at least 2000 tokens, at most `MAX_CHUNKS` (6) newest chunks, and a reply of `SUMMARY_MAX_TOKENS` (4096). The compact record restarts the model's context from the summary. The file keeps everything.
- Stored text: `SUMMARY_CHARS` (300) and `OUTPUT_CHARS` (20000). Tool reads: `READ_CAP_CHARS` (40000). Both are in the files named above or in `tools.ts`.

## If you change X, also touch Y
- Any system prompt text, including `LANGUAGE_RULE` and `PRECEDENCE_RULE`: the stamp in `instructionDocsStamp` or an eviction in `app.ts`. The small-window prompt repeats both rules.
- A new tool: `buildUserTools` or `buildRunTools`; `WRITE_TOOLS` if it writes; `GROUP_OF`, `CORE_TOOLS` and the description maps in `small-window.ts`; `AUTO_CHECKPOINT_TOOLS` if it changes an app.
- A new write path that skips the tools: call `agentWriteDenied` and `protectedRefusal`.
- The auto-compact threshold: the literal 0.8 in `app.ts`, and the setting's range check in the same file.
- The session record: `persistRun`, `loadSessionDialogue`, `sessionListCache`, and the quick run record in `runQuick` (marked `runMode: "quick"`), and the Assistant record in `runAssistant` (`runMode: "assistant"`).
- The model pick: `pickAgentModel` serves `create` and `quickModel`, so a quick answer uses the model an Agent run would, unless this device gives Quick answer or Assistant to a model of its own (`localFor`, `engine-local-generation.md`); then `runQuick` also sends less (`QUICK_LIMITS.small`).
- The client: `client-agent/src/api.ts` (`sessionsApi`, `mailboxApi`, `memoryApi`) and `MailboxTab.tsx`, shown in the header's Inbox (`Inbox.tsx`, redesign A6; the bell counts proposals and finished chats, the brain button counts nothing). Card texts call the mailbox the Inbox; `leaveInMailbox` says "Inbox (the mailbox)" to the model.

## Traps
- The agent's own name is written in exactly three prompt places (see `src/agent-identity.ts` above). A new prompt that says "You are Molfar" must take `agentNameOf(paths.root)` too, and the skills and the guide stay "Molfar" on purpose (#662).
- The agent page hears a run twice: the answer of `POST /v1/agent` and the socket, in any order. After the answer, late socket words must be dropped until the run's "end" (`settled`, `endedFirst` in `client-agent/src/store.ts`), or the reply shows twice; `reloadCurrent` must not write over a run started since, or the new message vanishes and comes back as "2 / 2" (#627).
- A step that began before a correction belongs to the earlier bubble: route its events with `eventTarget` (`client-agent/src/runs.ts`).
- assistant-ui's `Unstable_TriggerPopover` renders its children in place while it is closed. Its own primitives hide themselves; anything else in `client-agent` checks `scope.open` first (#651).
- `appTools` does not reach this loop.
- The request field `mode` is the permission choice (normal, accept, plan); the run mode is `runMode`. A quick or Assistant run sits in `activeRuns` as a `QuickRun` (Stop aborts it); `/v1/agent/steer` refuses it. After a quick run the route drops that chat's cached agents, so the next Agent run reloads the history with the quick exchange in it.
- A repeat is the same call giving the same answer, counted per run. `noteResult` notes the third (`REPEAT_NOTE`), `checkCall` refuses from the fifth (`REPEAT_LIMIT`), ten refusals (`REFUSALS_TO_STOP`) tell the model to reply, and a few more calls end the run (`terminate`). A change not made before in the run (`changes`: `WRITE_TOOLS` except a looking `bash`, a non-GET `app_request`, `ask_user`) starts the count over, and so does a steer.
- A call pi refuses itself (unknown tool, arguments that do not fit, another gate's block) reaches no hook: `countRejected` counts it from the agent's events, in `create`.
- `json_batch_set` names its files in `writes[].path`, not in `path`: a new gate that reads `args.path` must read `batchPaths(args)` too (memory scope, `planGate`, checkpoints do).
- A batch write is not a transaction: each file is re-read just before its write, and a failure halfway reports applied, failed and skipped files. It never replays a written file, and the same call twice writes nothing.
- A result handle of `json_batch` lives 10 minutes in the run's tools and is refused when a source file changed.
- The step question (`STEP_CHECKPOINT`, 150) is a cost question: not asked with cost checks off or with nobody to ask. It is asked in Accept mode too. Any answer but "Go on", no answer included, ends the run with a report.
- `planGate` is off when cost checks are off. In `auto` mode that happens for a model on a local endpoint, so such a model can write many files without a plan.
- `transformContext` must not throw. When it does, the window can overflow with no retry.
- The system prompt is frozen per cached agent; an input missing from the stamp goes stale until restart.
- `saveEntry` swallows git commit errors.
- The post-run pass costs one more model call after runs of 8 or more steps.
- `KEEP_PER_APP` (30) drops old checkpoint records, so their commits can no longer be restored by id.
- Plan mode also removes `memory_propose` and `checkpoint`.
- Since pi 1.4 an agent loop attributes its requests to pi (on OpenRouter: `HTTP-Referer` https://pi.dev, `X-OpenRouter-Title` pi). `create` passes `AGENT_IDENTITY` (`attribution: null`) so the engine sends none, as before 1.5.2; `test/agent-identity.test.ts` fails if pi moves this.

## Tests that guard it
- `.claude/skills/browser-check/molfar-page-check.mjs`: the whole page in a real browser with the mock model, four screens (#627).
- `test/agent.test.ts` (writes to `auth.json` refused), `test/context-budget.test.ts`, `test/context-fold.test.ts`, `test/context-split.test.ts`, `test/batch-nudge.test.ts`.
- `test/small-window.test.ts`, `test/run-tools.test.ts` (`planGate`), `test/cost-checks.test.ts` (`newAppRefusal`).
- `test/memory-suggest.test.ts`, `test/mailbox.test.ts`, `test/agent-memory.test.ts`, `test/protect.test.ts`, `test/checkpoints.test.ts`.
- `test/agent-loop-guard.test.ts` (repeats, the step question, a looping run end to end).
- `test/agent-ask-step.test.ts` (A4: an approval names its tool call, ask_user is a question, a shell no passes the typed words).
- `test/assistant.test.ts` (#621/#628: the contract and its fixtures, the @file target, an Assistant request carries nothing an Agent run left, applied, rejected, previewed, stale, repair, needsAgent, cancelled, unavailable; `file.edit@2`: an answer about a chat, chat edits refused, steps with one approval, the budget running out, only offered budgets, the file cap), `test/mentions.test.ts` (the kinds, the per-kind share, `kind`) and `test/run-modes-client.test.ts` (#627: location, spend line, inspector entries of a chat, old runs load as before).
- `test/guide-catalog.test.ts` (the CHANGELOG parse, matching, the audit, a deterministic catalog, the engine's features.json against its pages, the catalog in the contents and the excerpts).
- `test/run-mode.test.ts` (#621: refused modes, the policy, guide sections, a quick request after an Agent run carries none of its tool results, Agent gets its tools back).; json_batch and json_batch_set at branch claude/molfar-batch (#622)
- No test name covers `buildMcpTools`, `compactSystemPrompt` or the 0.8 auto-compact threshold.

## Not verified
- The client event transport (`client-agent/src/streaming.ts`), `compactSession`, `git-cli.ts`. The sandbox behind `bash` has its own page, `engine-shell-sandbox.md`.
- The tests were not run; the list is by name only.
