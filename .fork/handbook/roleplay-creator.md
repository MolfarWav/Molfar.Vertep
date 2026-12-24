# The Creator: a new character made with a model

Verified at: roleplay branch claude/creator-draft-and-review (on 230f8b9, 4.225.0)

## What it does
- "New character" offers five ways: From an idea, From my notes, From a picture (a model writes), Write it myself, Import a card.
- The first three share three steps: Idea, Concepts, Card. Three concepts are compared, one is written out as a card in nine parts. Each part can be changed by hand, written again by itself or locked; then the card is saved into the editor or straight into a chat.
- The look is an approved mock-up (`.fork/handoff/creator-629/UI-PLAN.md`): compare a change with it before calling it done.
- Nothing is stored as a character before Save. An unfinished one is kept in the browser and offered again.

## Owners
- `src/lib/creator/draft.ts` `CreatorDraft`: everything typed and everything paid for, with a text of its own for each way to start (`ideaOf`, `notesOf` give what the shown way sends). `PartId`, `PARTS`: the nine parts; `toggleKept`, `keepTexts`, `carried`: the locks; `withRedone`, `swapPart`: one part again and its version before. `conceptsFresh` and `cardFresh` say whether going forward needs a call; `withConcepts` keeps versions of a concept; `withWritten` and `swapWritten` keep the card before a rewrite; `readDraftText` reads the kept copy and drops what does not hold together. Pure.
- `src/lib/creator/wizard.ts` `useCreator`: the running calls, the kept copy and Save. `creatorClosed` runs when the user closes the window, `openCreator` is the way back a toast offers.
- `src/lib/creator/api.ts` `fetchLook`, `fetchConcepts`, `expandConcept`, `fetchPart`, `fetchDialogue`, `fetchLorebook`: one call each; a failure is `{ ok: false }`.
- `src/lib/creator/build.ts` `buildCharacter`, `buildLorebook`: from the draft to the stored card and its embedded book. `begunSoul`: the start of the Soul out of "You and them"; `savedProfile`: the people as rows of Relationships.
- `src/lib/creator/pins.ts` `missingPins`: the check of pinned facts, in code. `src/lib/creator/checks.ts` `ageClash`: an age said in a text, in figures or words, against the Profile.
- `src/lib/creator/packs/character.js` `CR_LOOK_SYSTEM`, `CR_CONCEPTS_SYSTEM`, `crExpandSystem`, `crPartSystem`, `CR_DIALOGUE_SYSTEM`, `CR_LORE_SYSTEM`: the prompts and the cleaning of replies. `scripts/sync-creator.ts` pastes it into the plugin.
- `plugins/profile/plugin.js` `createStep`: the shared part of the six `/profile/create/*` routes.
- `plugins/relations/plugin.js` `overBegun`, `ratedSoulsOf`: a soul with `begun` is still rated, and the rating keeps what the wizard set (`docs/SOUL.md`).
- `src/components/create/character-new-dialog.tsx` `CharacterNewDialog`: the window, the ways to start (`WayTile` in `source-tile.tsx`) and the strip with the unfinished character.
- `src/components/create/character-creator.tsx` `CharacterCreator`: the steps and the footer.
- `src/components/create/creator-idea.tsx` `IdeaStep`: the first step for each way to start; `PictureBox` is also the portrait part.
- `src/components/create/creator-parts.tsx` `WindowHead`, `ConceptCard`, `QuestionBox`, `Face`: shared pieces.
- `src/components/create/creator-card.tsx` `CreatorCard`: the list of parts, the card at a glance and the checks (`useChecks`).
- `src/components/create/creator-sections.tsx` `PartBody`: the inside of each part, with the redo box and the lock.

## Reads and writes
- Browser only: `rp.creator.draft` (the unfinished character) and `rp.creator.models` (the two model picks). Never under `data/`, so sync does not carry it.
- Save writes `lorebooks/<id>.json` when there is a book, then `characters/<id>/card.json` (the Soul's start in `extensions.molfar_soul`, the second opening in `alternate_greetings`, the portrait as the avatar), and both directions between the character and each person for the Relations tab. The ids are reserved in the draft, so a second Save writes the same two files.

## When a model is called
Only on a press. A look at the picture 1 call (the engine's Vision model or the one in Settings), concepts 1, another concept 1. The card 1 (Quick), 2 (Full: and its example dialogue) or 4 (Deep: also the lorebook and the second opening), less one for each of those that is locked (`writeCalls`). One part again 1. The checks call nothing. The model is the one picked under Models in the first step, or the Character writing chain.

## Flow
1. `look` (a picture only) puts the picture into words in `seen`. `ask` sends the idea, the notes or those words, the wish, the pins and what not to repeat (`avoidFor`); the reply becomes a version in each place, and `askedFrom` remembers the words it was made from.
2. `write` sends the chosen concept, the answers, the depth, the language and the locked parts as text (`keep`); the locked parts are put back in code, whatever came; the reply takes the place of the card on screen, which becomes `before`; `from` remembers what it was written from.
3. Edits change `written` and never make the card "old": only a changed concept, answer, pin, depth, language or the closeness switch does.
4. `redo` writes one part (`/profile/create/part`, or the dialogue and lorebook routes); what was there goes to `prior` (in memory only) and is one press away.
5. `save` writes the book, then the card, drops the draft, and opens the editor or `startChatAndOpen`.

## If you change X, also touch Y
- The prompt pack: run `bun scripts/sync-creator.ts`; a test fails until then.
- A new input of the card call: `cardFrom` in `draft.ts`, or going back will not notice it changed.
- A new field of the draft: `newDraft` and `readDraftText` (a kept copy from before has no such field).
- A new part of the card step: `PartId`, `PARTS`, `hasPart` and `partText` in `draft.ts`, its body in `creator-sections.tsx`, its row in `creator-card.tsx`, `CR_PARTS` in the pack if a model can write it, and `cardMark` if the example dialogue depends on it.
- What the wizard sets in the Soul: `begunSoul` and `overBegun` together, or the automatic rating overwrites the user's choice.
- The steps or a button's name: the guide page `characters`, section "A character made with a model".

## Traps
- A write to the browser's storage costs the size of the app's whole storage (`engine-apps-bridge.md`, Traps). The draft is written 0.8 s after the last change and when the page or the window closes; not on every key.
- The app frame has an opaque origin, so there is no IndexedDB. The draft holds at most 6 versions a concept, and above 150 000 characters the card before a rewrite is not stored.
- The state lives outside the component: closing the window does not stop a call. Only Stop, Discard and starting a new one do.
- A result moves the user to the next step only if they are still on the step they pressed the button on.
- `Glance` stands twice in the page (inside the list on a narrow window, as a column on a wide one); only one is shown. A test or a script must look for the visible one.
- The Summary goes to the card's `personality`, not to `description`; a pinned fact that is only in the Profile's lists is not read by chats (check `pins-unread`).
- `asEditable` moves the reply's notes into the Profile and empties `notes`; without that a saved edit would get them twice.
- A static render in a test reads the store's initial state: put the draft there (`test/rp-creator-client.test.ts`).

## Tests that guard it
- Roleplay `test/rp-creator-draft.test.ts` (what costs a call, versions, the kept copy), `test/rp-creator-wizard.test.ts` (late, stopped and failed calls, Save twice), `test/rp-creator-client.test.ts` (building, pins, checks, the three steps), `test/rp-creator-character.test.ts` (the prompt pack and the routes), `test/rp-soul-begun.test.ts` (the Soul's start and its rating).

## Not verified
- The quality of concepts and cards with a real model after this change (the expand prompt asks for more, the look and part prompts are new). The look at a picture was tried in the browser with a stubbed reply, its route only by tests.
- Two tabs with the wizard open at once: the last one to write wins.
