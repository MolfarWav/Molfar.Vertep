# Next step of #678: "How they changed" edits the Summary per story

Written 2026-12-24, right after Roleplay 4.205.0 (`d40c9a31` on Roleplay's `main`). Nothing of this step is designed on screen or coded yet.
Labels: **owner** = the owner said or agreed it; **run** = tried on a made-up card with the 4.205.0 plugin code; **read** = read in the code; **idea** = a proposal, not decided.

## Where this sits
Order agreed by the owner: 1. "How they changed" corrects instead of adding (PR 303, released). 2. The Summary (PR 304, released). 3. **This.**
4. "Fill it" for example dialogue (#679). #678 stays open for step 3 only.

## The goal
A card can now be sent as free prose (the Summary) in place of the Personality lists. When a story changes the character, that story should get
the Summary with the outdated sentence replaced. The card and every other story keep the original.

**Owner:** the Summary takes the place of the lists, never beside them; it is free writing; the lists stay in the form as notes; the portrait should
correct the card, not pile up beside it (that was the complaint that started all this). The per-story binding is older (#450: a block acts in the chat
it came from, the chats that continue it, and chats the user adds).

## What happens today with a Summary sent
| Case | Result | |
|---|---|---|
| the model quotes a sentence of the Summary | found, also with the player's name where the card has {{user}}; that sentence leaves the prompt of this story only | run |
| two blocks on two sentences of one paragraph | both sentences leave | run |
| one quote over two sentences | both leave, one block | run |
| where the new text goes | not into the prose: into the separate part "How X has changed ... this is more recent and wins", so the Summary has a hole and the correction stands below it | run |
| a sentence longer than 500 characters (`GROWTH.quote`) | not taken out; old and new are both sent | run |
| the quote is the text of an EARLIER BLOCK, not of the card | the proposal revises the NEWEST changed block of the section, not the one it quotes: accepting it overwrites the wrong block (the old text stays in `prev`) | run |
| the quote is one list item ("possessive") while the Summary is sent | no sentence found, nothing leaves the prompt, the block is only added | run |
| the user rewrites the Summary, or switches between lists and Summary | old quotes match nothing: the blocks are still sent, nothing is taken out, so old and new contradict. The Memory tab shows "The card no longer says this" with a button that asks the model for the sentence, one block at a time | run (prompt), read (tab) |
| a preset sends the card in other words | the sentence is not found and the block is still sent | run |

The wrong-block case is not special to the Summary; it matters more here because a second change of the same sentence will be common.
To reproduce: accept block A (quotes sentence 2), then block B (quotes sentence 1), then let the helper answer with `basis` = A's text. The proposal says `revises: B`.

## Where it lives (Roleplay repo)
- `plugins/agents/plugin.js`: `applyGrowthWrites` (what a proposal becomes, `revises`), `locateInCard` / `locateWithin` / `textUnits` (finding the sentence),
  `growthLayout` (what fits the room and how it is written), `growthCuts` + `cutFromPrompt` (taking sentences out), `growthPart` (one chat's part, groups
  included), `llmRequest` and `insertCeiling` (both call it), `GROWTH_UPDATE_PROMPT` and `GROWTH_LOCATE_PROMPT`, `growthRoute`, `growthLocateRoute`.
- `src/components/character/memory-growth.tsx`, `memory-growth-cite.tsx`, `memory-api.ts`: the Memory tab. `src/components/profile/profile-summary.tsx`: the Summary block. `src/lib/profile.ts`: `summaryOn`, `compileProfile`.
- The ready agent: `.skills/agent-craft/references/recipe-growth.vertep-agent.json` (then `bun scripts/sync-agent-recipes.ts`).
- Tests: `test/rp-agent-growth-replaces.test.ts` has a small harness (card, chat, a faked model answer, the prompt that leaves); the other `test/rp-agent-growth*.test.ts`, `test/rp-memory-growth-block.test.tsx`.
- Handbook: `roleplay-forge-agents.md` (portrait), `roleplay-personas-profile.md` (Summary). Couplings: Roleplay `docs/COUPLINGS.md`, "Character growth" and the Summary's "How they changed" line.

## Idea: put the new text where the old sentence was
Recommended by the author of this note; the owner has not seen it as a design yet.
- For a block that quotes a sentence of a Summary that is being sent, replace the sentence in the prompt with the block's text, instead of cutting it and
  adding the text below. The prose stays whole and says one thing. `cutFromPrompt` already takes `with` (what a cut becomes; used for list lines); it was not tried for sentences.
- It needs a fallback: `cutFromPrompt` does not report what it found. If the sentence is not in the request, the block must still go as it does today, or the change is lost without a sign.
- Blocks with no sentence to replace (something new, "only with" one person) stay in the separate part.
- A block quoting an earlier block's text should revise that block.
- The room (`inject.maxTokens`), the token counts in the Memory tab, `growthRemind` and `insertCeiling` count the separate part today; decide what a replaced sentence costs there.
- What the helper reads: today the original card plus "already written" blocks. Reading the story's version of the Summary instead may give better quotes. Not tried.

## To decide with the owner
1. In place (above) or a separate part as today.
2. Where the user sees the Summary as this story has it: the Memory tab (it has a Chat picker) or the Profile tab. A text UI plan comes before the code (`ux-review`).
3. What happens to a story's blocks when the Summary is rewritten or the card goes back to lists: ask once and look for all sentences again, or leave it to the button on each block.

## Not known
- Whether in-place reads better to a model than the separate part: never measured. Step 1 was judged on a made-up long card and a short made-up story with three models:
  how many "changed" blocks quoted a line of the card (5 of 11 before, 34 of 34 after). The same card with a Summary was not run with real models.
- A real large card in a long chat, a group chat, and a narrator card with a Summary for each character.
- Whether other readers of the card (the Dashboard sensor, an agent's `card` input) should see the story's version. They were not looked at.

## State and constraints
- **Owner:** has asked for this step, in another session; has not said anything about its release. Releases of the last steps came only when the owner asked. PRs 303 and 304 were merged by the owner.
- Pull requests go to `MolfarWav/...` only. GitHub still marks both repositories as forks, so `gh` needs `--repo MolfarWav/<name>` every time.
- Another chat worked in the Roleplay code on 2026-12-23 (PR 301, 302, both merged and released). Whether it goes on is not known; on 2026-12-24 Roleplay had no open PR.
- `workspace-agent-task.md` in this folder (the card skills in the owner's workspace) has not been run as far as this note knows.
- The two repositories' other rules are in this repo's `CLAUDE.md` and Roleplay's `AGENTS.md`.

## Traps met on the way
- A helper missing inside `llmRequest` is swallowed by its `catch`: the portrait just vanishes from the prompt. A top-level name declared twice breaks the whole plugin in the engine though Bun accepts it (`test/rp-plugin-names.test.ts`).
- On a Windows checkout with CRLF two tests fail only because of line endings: `rp-agents-plugin` "the generated block" and `rp-forge` "the recipes the editor starts from".
- `rp-couplings-pointers` times out at 5 s on a busy machine and passes alone with `--timeout 30000`. `rp-recall-mrr-bench` took four and a half minutes beside the rest of the suite; run it apart.
- `llmRequest` returns nothing when it changes nothing: a test that reads the prompt of an untouched chat has to allow for that.
- The guide's `memory` page and its 13 translations are fresh as of 4.205.0; a change of the page makes them stale again. No Help article names "How they changed" (`help-articles.json`, searched by that name).
