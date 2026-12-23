# Personas, the character Profile and Soul, and the small plugins (profile, polish, tools)

Verified at: molfar.vertep-roleplay branch claude/profile-summary (released in 4.205.0, sections: Owners, Profile and Soul of a character, If you change X, Traps, Tests) for the Summary (#678), read in code, by tests and in a browser (dark 1280, light and Ukrainian at 390 px, fake model); the rest: molfar.vertep-roleplay 82c34251 (branch claude/redesign-windows, 4.196.0; sections: the Lorebooks tab line); the rest: molfar.vertep-roleplay branch claude/relations-places (4.193.1, which lorebook entries are on the card graph), by tests and in a browser (dark, light, 390 px); molfar.vertep-roleplay branch claude/card-relations-suggest 8da43d46 (4.193.0, sections: Profile and Soul of a character, Owners, Traps, Tests, Not verified) for Suggest in the Relations tab (#615 step 2), read in code, by tests and in a browser (dark, light, 390 px, fake model); molfar.vertep-roleplay branch claude/card-relations-tab (4.192.0, merge 4fe9708b) for the Relations tab and the link from the Relationships section (#615), read in code, by tests and in a browser (dark, light, 390 px); molfar.vertep-roleplay branch claude/card-relations-612 (4.191.0) for the Relationships rows' `rung`, `feel`, `ties` (#612); molfar.vertep-roleplay 607147f (the Personas section and the Lorebooks tab at branch claude/personas-import-463, 4ac7ac0); Fill empty, the Models panel and the Profile tab actions (#528 to #530) at branch claude/profile-fill-528-530, 8368f3f (Roleplay 4.162.0, PR 214 merged)

## What it does
- A persona is the user's side of a chat, stored as `data/personas/<id>.json`; its description reaches the prompt in a knowledge frame.
- The Profile tab's fields compile into the card's `description` and `personality`, which the prompt and exports use.
- The profile plugin's Structure it and Fill empty calls file drafts for the user to accept. Persona ideas and the portrait prompt file nothing.
- The Soul (`extensions.molfar_soul`) is separate: the Soul tab writes it and the relations plugin rates it.
- Polish rewrites the player's draft before sending. The tools plugin defines the tools a model can call during a reply.

## Owners
- `src/lib/persona-new.ts` `fieldsFor`: which profile sections the interview fills, by detail level.
- `src/lib/persona-new-api.ts` `structurePersona` and `fillPersona`: call `/profile/structure` and `/profile/fill` for a persona.
- `src/components/persona/persona-new-interview.tsx` `PersonaNewInterview`: runs the interview from idea to saved persona.
- `src/components/persona/persona-questionnaire.tsx` `PersonaQuestionnaire`: the numbered questionnaire.
- `src/components/persona/persona-tabs.tsx` `'bindings'`: binding mode, auto-lock and bound characters.
- `src/lib/store.ts` `newChat`: picks the persona for a new chat from its bindings.
- `plugins/engine/plugin.js` `chatPersona`: finds a chat's persona. `personaFrame` wraps its text for the prompt.
- `plugins/profile/plugin.js` `handleRoute`: every `/profile` route. `SYSTEM`, `FILL_SYSTEM` and `cleanProfile` shape the calls.
- `plugins/profile/plugin.js` `resolveTaskModel`: picks the card-task model. `draftFromReply` files the draft.
- `plugins/profile/plugin.js` `relationsRoute`, `relationsDraftRoute`, `cleanRelations`, `mergeRelations`, `relPeople`, `relSkip`, `relLore`, `RELATIONS_SYSTEM`: Suggest in the Relations tab. The pair vocabulary (`pairStartState`, `pairCleanTies`) is the generated block at the end of the file, copied from `src/lib/pair-ties.js` by `scripts/sync-pair-ties.ts` (like in the relations plugin).
- `src/components/character/relations-suggest.tsx` `useRelationsSuggest`, `SuggestButton`, `SuggestPanel`, `proposalStatus`; `src/lib/card-relations.ts` `loreForPeople`, `statedDirections`, `applyProposal`, `personKey`, `nameResolver`, `statedRows`, `isUserName`. The request's `people` are the graph's, then `lorePeople` (the books' entries that read as a person, enabled, not secret, not removed; one whose entry names somebody on the graph first), `SUGGEST_PEOPLE_MAX` together; the panel marks a proposal that adds one.
- `src/components/character/profile-tab.tsx` `ProfileTab`: the Profile tab, which renders `ProfileIntro`, `CardModelPanel`, `ProfileActions` and `ProfileForm`. The persona page does the same in `src/components/persona/persona-profile.tsx` `PersonaProfilePanel`.
- `src/components/profile/profile-actions.tsx` `ProfileIntro` (the line about what the fields write, and Free write) and `ProfileActions` (Structure it, Fill empty, Read from picture, each with the model it uses).
- `src/components/character/card-model-panel.tsx` `CardModelPanel`: the "Models" panel, the text model and "Reading the portrait".
- `src/components/character/structure-draft.tsx` `useVisionModel` (the card's picture model), `useFillEmpty` (splits one Fill empty into calls), `useProfileDraft` `runFillSteps` (runs them and chains them with `mergeAt`).
- `plugins/profile/plugin.js` `cardTextFor`: which pieces of a long card a Fill empty call sends.
- `src/lib/profile.ts` `normalizeProfile` and `compileProfile`: profile to text.
- `src/lib/profile.ts` `summaryOn`, `summaryHolds`, `summaryWants`, `summarySource`, `summaryContext`, `summaryStale`, `setSummaryCover`, `acceptSummary`, `originalVersion`, `trimVersions`: the Summary, and the author's text in Versions it is written from.
- `src/components/profile/profile-summary.tsx` `useProfileSummary` (request and draft), `SummaryBlock`, `Proposal`, `ListsAreNotes`.
- `src/components/profile/profile-form.tsx` `PersonalityFields` (the lists, the notes line and the block), `HeldNote` (the line on a section the Summary covers).
- `plugins/profile/plugin.js` `summaryRoute`, `summaryDraftRoute`, `summaryMessage`, `cleanSummaryText`, `proseCut`, `SUMMARY_SYSTEM`.
- `src/lib/soul.ts` `SOUL_VERSION`: the Soul module the Dashboard uses.
- `plugins/letters/plugin.js` `hasSouls`: reads `molfar_soul.characters`.
- `plugins/engine/plugin.js` `talkativeness` and `guessTalkativeness`: a group member's speaking weight. `src/lib/talkativeness.ts` `guessTalkativeness` is its UI copy.
- `plugins/polish/plugin.js` `polishRoute`, `polishModel`, `cleanPolish`, `DEFAULT_POLISH`; `src/lib/seed.ts` `DEFAULT_POLISH_PROMPT` mirrors it.
- `plugins/tools/plugin.js` `appTools`, `handleTool`, `rollDice`, `runCustom`, `BUILTINS`.
- `plugins/engine/plugin.js` `toolX`: copies a reply's tool trace onto the message. `src/lib/types.ts` `tools?:` holds it.

## Personas
- The file is `personas/<id>.json`. Fields: `name` (it stands for `{{user}}`), `description`, `title`, `pronouns`, `avatar`, `lorebookIds`, `binding`, `boundCharacterIds`, `autoLock`, `folderId`, `createdAt`, and an optional `profile`, `ownLorebookId` and (in an exported file only) `lorebook` (#463).
- The Lorebooks tab is the shared `BookLinks` list (`src/components/lore/book-links.tsx`, also the card's tab): the books the persona carries, not the whole library (**Add a book…** opens `src/components/lore/book-picker.tsx` `BookPicker`: search, kind filters, ticks, a look inside); an id the library lacks shows as a "Not in your library" row to unlink. `ownLorebookId` marks the one linked book that is the persona's own: it is also in `lorebookIds`, so the prompt engine is unchanged. `src/lib/persona-book.ts`: `bookSetOf` / `bookPatchOf` (tab to file), `personaForExport` (Export, Backup, the page's Export: the own book inline as `lorebook`), `adoptInlineBook` + `storeInlineBook` (import: a new id, a free name `Name (2)`, linked first, the old own id dropped). Restoring a backup over the same persona refills its own book instead of making a second one, unless a card or another persona carries it (`addRecords` in `personas-view.tsx`).
- Import (`importFiles`, `parsePersonaFile` in `src/lib/persona-new.ts`): an array is a backup and keeps its records whole; one object with a `name` and a `description` is one persona from another app and goes through `foreignPersona` (only name, description, title, pronouns, tags (also a JSON text), `lorebookIds`, a hex `dialogueColor`, `profile`); an object whose values are all strings is a `{ name: description }` map; any other object is refused. A persona that names books the library lacks is imported with a warning naming them. The New persona dialog's From a file uses the same reader.
- Made in three ways. Blank: the default values in the new-persona dialog. Interview: the idea or picture goes to `/profile/persona-ideas`, the chosen draft is saved with `addPersona`, then `structurePersona` files a structure draft and `fillPersona` (merge) adds the sections `fieldsFor` picks. Questionnaire: the numbered form in `PersonaQuestionnaire`.
- Binding modes: `default` (picked by hand), `character` ("Lock to character", for the characters ticked in `boundCharacterIds`), and `chat` (saved, but it does not change which persona a new chat starts with).
- `autoLock`: when two personas are bound to one character, the auto-locked one wins. `newChat` takes the auto-locked bound persona, else the first bound one, else the default.
- A chat's persona is `meta.personaId`, else `personaId` in `settings.json`. `chatPersona` returns it.
- Reaches the prompt: assemble sets `personaDescription` to `personaFrame(userName, description)`. The frame says the sheet is the narrator's knowledge, that a character knows only what the story or its own description says, and that it does not guess or hint at the rest. `personaReminder` repeats it as a system message after the history (not for an impersonation), only when the framed sheet went out. An empty persona adds nothing. Measured with `.fork/bench/persona-frame.ts` (#398); about 150 tokens a reply.
- The Life Book is not in this repo. A search of `src`, `plugins` and `docs` for "life book" or "lifebook" found nothing.

## Profile and Soul of a character
- Fields (`SHAPE` in `plugins/profile/plugin.js`): identity, appearance (height, weight, measurements among the text fields), lists (strengths, flaws, traits, values, fears and others), behaviors, goals, background, trauma, sexuality, and relationships. No field is called needs, preferences or braveness; `traits` is the closest.
- Stored as `extensions.molfar_profile`, with a hash of the compiled text so a hand edit is detected.
- **The Summary** (#678, `molfar_profile.summary`, also per `cast` member): free prose at the bottom of Personality that is compiled IN PLACE of the lists when it is on and not empty; one or the other, never both. The lists stay in the form as notes. `covers` names the sections the prose holds: Cognition then writes nothing of its own, Behaviors only Speech. A switch pressed on a written text waits in `next` until the text is rewritten or the user says "It still fits", so nothing drops out of the prompt unseen. `from` is a hash of the fields it was written from; another hash shows the "changed after" line. Not offered for personas. Accepting "Structure it" turns it off, since the lists are new. A Summary under Free write is kept and sends nothing.
- **Write Summary** (`POST /profile/summary`): the lists, the covered sections and the author's own text (`originalVersion`: the oldest version labelled "Before Structure it"; a card structured by hand or long ago may have none, and then the rest of the card is used). The draft is `profile-drafts/summary-<id>[-<n>].json`, apart from the Structure it draft; the user edits it and presses Use this. Thin sources get a last line with their word count (models blow a dozen words up into a page), and a text over three times longer than its sources carries `grew`, which the proposal shows as a warning.
- A `relationships[]` row (and the same on each `cast` member) names who a character knows; it is compiled (`compileProfile` is unchanged). It may also carry `rung`, `feel`, `ties` (#612, 4.191.0), the starting state of the pair: since 4.192.0 the app no longer writes them (the Relations tab does, below) but the Dashboard still reads them as a fallback. The Relationships section ends with a line and a button that open the Relations tab (`OpenRelations` context in `profile-form.tsx`, set by `ProfileTab`'s `onOpenRelations`; a persona's form has none). `normalizeProfile` keeps the keys of a row (it spreads it).
- **The Relations tab** (#615, `src/components/character/relations-tab.tsx`, `src/lib/card-relations.ts`, panel `relations` in `src/lib/editor-tabs.ts` (on a phone it is in the Profile list, since 4.193.1), hidden for groups like Profile and Soul): the Dashboard's graph and list for the card. Data: `extensions.molfar_relations` `{ v, people[], pairs[] }` (DATA-FORMATS, "Card relations"), written through the card draft by `up(withRelations(c, ...))` and kept by Save changes, like the profile; static, never written from a chat. People: `profileOwners` (the card's own character, which on a card with a cast is the profile's identity name, then each cast member), every name in `effectivePairs` (the tab's rows, then the Profile's rows it does not state), `people` added by hand, and `loreNames` (entries of the books linked to the card, `useCardBooks`, that `readsAsPerson` takes for a person (it states an age or has a person's fields, and its folder is not one of places) and whose title, without bracketed notes (`loreName`), the card's text uses as a whole word); the picker offers the other entries. Saving one side (`saveDirection`) writes that row and the mirrored two-sided ties onto the opposite row. Reuses `PairMap`, `PairRows`, `RelationSummary`, `ChoosePair` (exported from `dash-relations.tsx`), `RungField`, `FeelField`, `TiesField` and `PairEditor` in `card` mode.
- **Suggest from text** (#615 step 2, 4.193.0, `relations-suggest.tsx`): a button in the tab's toolbar (off with fewer than two people). The request (`POST /profile/relations`) carries the people on the graph (`cardPeople`, the plugin keeps 40), `skip` (the directions the tab itself states, `statedDirections`; the Profile's rows are not in it), `lore` (`loreForPeople`: enabled, non-secret entries of the card's books, those titled with a person first, then those whose text names one; 40 entries, 700 characters each) and the working card text, with the card-task model and limits (`tasks.requestFor('relations', ...)`, reply size 6000 tokens). The plugin reads the card in parts when it is longer than the window (`cardParts`; the lore goes with every part, a quarter of the window at most), cleans each reply with `cleanRelations` (only the listed people, rung and feel words through `pairStartState`, known tie types, a role that repeats a tie dropped, the directions in `skip` dropped, 60 pairs at most) and files `profile-drafts/relations-<characterId>.json`, a different file from the Structure it draft. The panel (`SuggestPanel`, sky like the profile draft) lists each direction with a box: a direction the tab states is shown as taken and cannot be ticked, one that would replace a Profile row starts unticked. Keep runs `applyProposal` (each pair through `saveDirection`, so a two-sided tie is mirrored and the card's own role is kept) into the card draft; Save changes keeps it. No pair found files nothing and says so.
- Filled by Structure it (`/profile/structure`, which reads long cards in parts) and Fill empty (`/profile/fill`, which fills only empty fields). The model comes from the request, then `characters/<id>/card-tasks.json`, then `ui.cardTasks.model`, then the Dashboard sensor model, then the app default.
- The portrait goes only with the `appearance` fields (#528). `useFillEmpty` makes a text call (every other field, the card's task model, no picture) and an Appearance call (the portrait, the card's picture model, that model's own limits); the second names the first draft with `mergeAt` and `fillRoute` joins them (`models` lists both). The picture model is `visionModel` in `card-tasks.json` (`none`, `settings` or a ref; a persona keeps it in `cardTasks`); the old browser key `rp.profile.visionModel` is read only while a card has none. Read from picture reads with the Vision model even when the choice is `none`.
- A card longer than `limits.inputChars` (#529): `cardTextFor` sends pieces by the fields asked (Personality text first for lists, behaviors, goals, trauma, sexuality; Description first for the rest; both in turn for a mixed request), and the draft has `read: { used, total }`. Structure it still reads every part.
- Read by the prompt, presets and exports through the compiled text. The talkativeness guess reads that text when the card has no talkativeness value or the unset 0.5.
- The Soul is read by the Dashboard (`src/lib/soul.ts`) and by Letters (`hasSouls`). No Dashboard component was found reading the profile fields.

## The polish plugin
- `POST /polish/chats/:id` with `{ text, model? }` runs the draft through the chat's model with the preset's `polish` prompt, else `DEFAULT_POLISH`. It returns `{ text }` and stores nothing; the composer keeps an Undo.
- The draft may be 8000 characters at most. The model also sees recent messages and the character names, for tense and style.
- Temperature 0.7. Two passes, as in the other routes. `cleanPolish` strips fences and lead-ins; an empty answer is an error.

## The tools plugin (tools, dice, custom tools)
- Definitions are JSON files in `data/tools/<id>.json`; `BUILTINS` seeds the built-ins. `appTools` returns the enabled ones for a reply the engine marks `wantsTools`.
- `handleTool` routes by name: dice (`rollDice`), picture (drawn after the reply lands), toy control (`controlToy`), or a custom tool (`runCustom`, which runs the stored handler text).
- Dice: `roll_dice` takes `count` (up to 20), `sides` (up to 1000), `modifier` and an optional `dc`. It uses `Math.random` with no seed, and it is off by default.
- Each call and its result are kept on the reply through `toolX`.

## If you change X, also touch Y
- The persona frame text (`personaFrame`): the litopys `PERSONA_MEMORY_RULE` and the presets' own lines (docs/COUPLINGS.md, "The persona text carries a knowledge frame"). Run `test/rp-persona-frame.test.ts`.
- The profile fields (`SHAPE`, `FIELDS`): the prompts, `src/lib/profile.ts`, and docs/DATA-FORMATS.md.
- The Summary: docs/COUPLINGS.md, "The Summary stands in for the Profile's lists". After any edit of `src/lib/profile.ts` or `card-ops.ts` run `bun scripts/sync-card-ops.ts` (the studio-cards plugin carries a built copy).
- `DEFAULT_POLISH`: `src/lib/seed.ts`. `test/rp-polish.test.ts` checks that the two are equal.
- The talkativeness rule: the engine copy and `src/lib/talkativeness.ts`. `test/rp-talkativeness.test.ts` compares them.
- The dice (`roll_dice`): do not feed it into the World DM check (docs/COUPLINGS.md, "Two kinds of dice").
- The binding rule: `newChat` in `src/lib/store.ts`, and the fallback in `chatPersona`.
- The Soul fields: docs/SOUL.md, `src/lib/soul.ts`, `hasSouls` in letters, and the relations plugin.

## Traps
- The profile plugin never writes a card or a persona, and it never writes `molfar_soul`. Only the Soul tab writes the Soul.
- With a Summary sent, a change in the lists reaches no chat, and "How they changed" has no list line to replace: it quotes a sentence of the prose. The label "Before Structure it" is data: rename it and the Summary loses the author's text.
- One person is one set of words (`personKey` in `card-relations.ts`, `personWords` in the relations plugin): "Yu Ji-eun" and "Ji-eun Yu" are one node, the first spelling met stands for them (`nameResolver`), and `{{user}}` is never a node. Remove writes `molfar_relations.hidden`; the tab hides those people and the seed skips every row of that card that names one. If a person "will not go away", look for another spelling of their words in `hidden`.
- Suggest never sees a secret or disabled lorebook entry, on purpose: a starting pair built from a secret would give it away to the cast. If a proposal looks thin, a secret fact may be the reason.
- Suggest's draft is not the Structure it draft: `relations-<id>.json` and `<id>.json` are separate files and separate routes, so one never replaces the other.
- The proposal's names must be spelled as the graph has them: the plugin drops a pair whose name is not in the list the app sent, so a model that shortens "Prof. Venn" to "Venn" loses that pair.
- A card's compiled text is overwritten on the next save after a hand edit, once the app has asked.
- `chatPersona` must not call `chatUserName`: the comment in the engine says the recursion overflowed the stack.
- Helper calls with no chat leave `{{user}}` raw on purpose.
- Binding mode `chat` does not change which persona a new chat starts with.
- Editing the profile text changes group speaking weights for cards with no talkativeness value.
- The persona frame and its reminder add about 150 tokens to every reply for every preset (docs/COUPLINGS.md).
- `roll_dice` is not seeded, so a swipe gives a new number. The World DM check is seeded.
- Custom tool handlers are stored code run with the host object. Treat imported tools as code.

## Tests that guard it
- `test/rp-profile.test.ts`, `test/rp-profile-structure.test.ts`, `test/rp-profile-ideas.test.ts`, `test/rp-profile-cast.test.ts`, `test/rp-profile-marks.test.ts`, `test/rp-profile-pair-start.test.tsx`, `test/rp-card-relations.test.tsx`, `test/rp-card-relations-suggest.test.tsx`, `test/rp-card-relations-names.test.tsx`, `test/rp-profile-relations.test.ts`, `test/rp-editor-tabs.test.ts`
- `test/rp-profile-fill-split.test.ts`
- `test/rp-profile-summary.test.ts`, `test/rp-card-ops.test.ts` (the Summary)
- `test/rp-persona-frame.test.ts`, `test/rp-persona-new.test.ts`, `test/rp-persona-list.test.ts`, `test/rp-persona-page.test.ts`
- `test/rp-polish.test.ts`, `test/rp-tools.test.ts`, `test/rp-dice-note.test.ts`, `test/rp-talkativeness.test.ts`, `test/rp-soul.test.ts`

## Not verified
- The Life Book: no match in `src`, `plugins` or `docs`, so I treat it as absent.
- The needs, preferences and braveness fields: no match in `src` or `plugins`.
- That the questionnaire has exactly five questions: `docs/DATA-FORMATS.md` says five; I did not count `QUESTIONS`.
- Which component draws tool results in the chat: I confirmed the `tools` field, not the renderer.
- The internals of the relations plugin's soul rating: I confirmed only the `soul/rate` route name.
- Suggest on a real model (only the fake one answered), a lorebook of hundreds of entries, a card read in more than two parts in the browser (the parts loop is tested in the plugin only), and a screen reader on the proposal panel.
- The test suite was not run for the original page; #528 to #530 ran 179 related tests, typecheck and a browser check on the mock model (a real model that reads pictures and a real long card on a small window were not tried).
