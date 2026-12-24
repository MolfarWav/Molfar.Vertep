# The Creator: a new character from an idea

Verified at: roleplay branch claude/creator-draft-and-review (on 78ef654)

## What it does
- "New character" offers three ways: From an idea (a model writes), Write it myself, Import a card.
- From an idea has three steps: Idea, Concepts, Card. Three concepts are compared, one is written out as a card, every part of it can be changed, then it is saved into the editor or straight into a chat.
- Nothing is stored as a character before Save. An unfinished one is kept in the browser and offered again.

## Owners
- `src/lib/creator/draft.ts` `CreatorDraft`: everything typed and everything paid for. `conceptsFresh` and `cardFresh` say whether going forward needs a call; `withConcepts` keeps versions of a concept; `withWritten` and `swapWritten` keep the card before a rewrite; `readDraftText` reads the kept copy and drops what does not hold together. Pure.
- `src/lib/creator/wizard.ts` `useCreator`: the running calls, the kept copy and Save. `creatorClosed` runs when the user closes the window, `openCreator` is the way back a toast offers.
- `src/lib/creator/api.ts` `fetchConcepts`, `expandConcept`, `fetchDialogue`, `fetchLorebook`: one call each; a failure is `{ ok: false }`.
- `src/lib/creator/build.ts` `buildCharacter`, `buildLorebook`: from the draft to the stored card and its embedded book.
- `src/lib/creator/pins.ts` `missingPins`: the check of pinned facts, in code.
- `src/lib/creator/packs/character.js` `CR_CONCEPTS_SYSTEM`, `crExpandSystem`, `CR_DIALOGUE_SYSTEM`, `CR_LORE_SYSTEM`: the prompts and the cleaning of replies. `scripts/sync-creator.ts` pastes it into the plugin.
- `plugins/profile/plugin.js` `createStep`: the shared part of the four `/profile/create/*` routes.
- `src/components/create/character-new-dialog.tsx` `CharacterNewDialog`: the window and the strip with the unfinished character.
- `src/components/create/character-creator.tsx` `CharacterCreator`: the steps and the footer.
- `src/components/create/creator-parts.tsx` `StepLine`, `ConceptCard`, `QuestionBox`: the pieces of the first two steps.
- `src/components/create/creator-card.tsx` `CreatorCard`: the card step.

## Reads and writes
- Browser only: `rp.creator.draft` (the unfinished character) and `rp.creator.models` (the two model picks). Never under `data/`, so sync does not carry it.
- Save writes `lorebooks/<id>.json` when there is a book, then `characters/<id>/card.json`. The ids are reserved in the draft, so a second Save writes the same two files.

## When a model is called
Only on a press. Concepts 1 call, another concept 1, the card 1 (Quick) or 2 (Full, Deep: the card, then its example dialogue), example dialogue again 1, lorebook 1. The model is the one picked under Models in the first step, or the Character writing chain.

## Flow
1. `ask` sends the idea, the wish, the pins and what not to repeat (`avoidFor`); the reply becomes a version in each place, and `askedFrom` remembers the words it was made from.
2. `write` sends the chosen concept, the answers, the depth and the language; the reply takes the place of the card on screen, which becomes `before`; `from` remembers what it was written from.
3. Edits change `written` and never make the card "old": only a changed concept, answer, pin, depth, language or the closeness switch does.
4. `save` writes the book, then the card, drops the draft, and opens the editor or `startChatAndOpen`.

## If you change X, also touch Y
- The prompt pack: run `bun scripts/sync-creator.ts`; a test fails until then.
- A new input of the card call: `cardFrom` in `draft.ts`, or going back will not notice it changed.
- A new field of the draft: `newDraft` and `readDraftText` (a kept copy from before has no such field).
- A new part of the card step: `PartId` in `creator-card.tsx`, and `cardMark` if the example dialogue depends on it.
- The steps or a button's name: the guide page `characters`, section "From an idea".

## Traps
- A write to the browser's storage costs the size of the app's whole storage (`engine-apps-bridge.md`, Traps). The draft is written 0.8 s after the last change and when the page or the window closes; not on every key.
- The app frame has an opaque origin, so there is no IndexedDB. The draft holds at most 6 versions a concept, and above 150 000 characters the card before a rewrite is not stored.
- The state lives outside the component: closing the window does not stop a call. Only Stop, Discard and starting a new one do.
- A result moves the user to the next step only if they are still on the step they pressed the button on.
- `asEditable` moves the reply's notes into the Profile and empties `notes`; without that a saved edit would get them twice.
- A static render in a test reads the store's initial state: put the draft there (`test/rp-creator-client.test.ts`).

## Tests that guard it
- Roleplay `test/rp-creator-draft.test.ts` (what costs a call, versions, the kept copy), `test/rp-creator-wizard.test.ts` (late, stopped and failed calls, Save twice), `test/rp-creator-client.test.ts` (building, pins, the three steps), `test/rp-creator-character.test.ts` (the prompt pack and the routes).

## Not verified
- The quality of concepts and cards with a real model after this change (the prompt did not change).
- Two tabs with the wizard open at once: the last one to write wins.
