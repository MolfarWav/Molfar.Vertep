# World builder: the Worlds tab gets what the chat's World tab has (plan, no code yet)

Owner request (2026-11-30, screenshots of Worlds > New Dawn and Chats > Ayako Kurosawa): the Worlds tab still has the
old interface (a spoiler gate on the world book, three sub-tabs), while a chat has everything needed to build a
comfortable game. Check it, then bring the chat's abilities into Worlds as a full World builder.
Answers: approach 1 (the same tabs over a world, no second UI); a fronts editor for both; the spoiler gate goes
for the builder; plus a list of lorebook abilities worth carrying into the World book (chat and world both).

## 1. Check: is it true? (read from Roleplay `src/components/world/`, main checkout at 4.171.0)

Yes. A saved world is a library file (`data/world/library/<id>.json`: settings, entities, fronts, deck, cast).
`WorldDetail` (`world-library.tsx`) shows 3 sub-tabs; a chat's `ChatDetail` (`world-view.tsx`) shows 6.

| Chat tab | In a saved world | Why |
|---|---|---|
| Overview: DM level, cadence, still/transition/place sensor, carry source, limits, insert, breather, cast card, deck line, status | missing; a world only shows a count line and the DM level chip | `WorldControls` and every `save` call take `chatId`; `PUT /world/settings` is chat-only |
| Places | there (`wref: { worldId }`) | |
| World book | there, but behind "Show the world book" (`gated`, a spoiler question) | gate exists for worlds not saved from a played chat |
| Start: deck (New deck, short-deck warning), cast deck, write the chat's opening, rebuild from cards or interview | only in "New world" (first build); once saved, no deck, no opening, no cast, no rebuild | `DeckLine`, `WorldStart`, cast cards and `/world/deck`, `/cast*`, `/opening` take `chatId` |
| Backgrounds | a section under Details, not a tab | `WorldBackgrounds` already takes `wref` |
| Runs | not meaningful (a saved world has no runs) | |
| Fronts (factions, clocks) | nowhere: not in the chat either; only counts and the draft's accept or trim | no editor exists in `src/components/world/` |

Already worldId-aware: records, peek, backgrounds, draft, carry. Chat-only: settings, deck, cast, opening, state view.
Kept as they are in Details: name, description, Save, Delete, New chat in this world, stats and DM chip, Backgrounds,
the world's Memory section (`MemorySection`).

## 2. Architecture

- One target resolver in `plugins/world/plugin.js`: `{ chatId } | { worldId }` to "the object holding settings,
  entities, fronts, deck, cast" (chat state file or library file). Same pattern as `peekRoute`'s `worldId` branch.
  Settings, deck, cast, opening and the new fronts routes go through it. The chat's behaviour does not change.
- Client: `wref` carried through `WorldControls`, `DeckLine`, `WorldStart`, cast cards, so the chat tabs and the
  builder tabs are the same components. Run-only parts (status line, run buttons, usage, rolls, "Read all") show only
  with a chat.
- Spoiler gate: no gate in the builder (owner). A world saved from a played chat is unchanged.

## 3. Builder screen (UI plan)

Where: Worlds > a world. Same header (name, stats, New chat in this world), tabs in the chat's order and tones:
`Overview` `World book` `Places` `Start` `Backgrounds` `Details` (name, description, Save, Delete, Memory; the old
first tab, kept whole). No Runs.
States per tab: loading, empty (a world with no records: the Start tab is the default), error with the build-model link,
saved-toast. Phone 390 px: the same wrapped tab list as the chat (`WorldTabsList`), no sideways scroll.
`ux-review` and `browser-check` (dark, Daylight, 390 px) before done.

## 4. Phases (each one shippable)

1. Server: target resolver, settings, deck, cast, opening for `worldId` + tests (a chat's tests stay green).
2. Builder shell: six tabs over a world, gate removed, Backgrounds moved to a tab, Start tab (deck, opening, cast,
   rebuild), Overview without run parts. Guide pages `world-dm` and Help article, strings in en and uk, handbook pages.
3. Fronts editor (both chat Overview and builder): add, rename, goal, clock size and fill, stakes, retire, delete;
   deck cards editable in the same place. Rollback keeps the player's edits (like records).
4. Record abilities from lorebooks (section 5), chat and world together; `docs/DATA-FORMATS.md`, handbook, guide.

## 5. Lorebook abilities: candidates for the World book (pick what to carry)

A World record now becomes a fixed entry (`entryOf`): keys = name + aliases, normal or constant (pinned), position
after the character at depth 4, order 100/50. The lorebook entry has much more. Only the useful ones, with a verdict:

| Ability (entry field) | What it gives a world record | Verdict |
|---|---|---|
| Secondary keys + logic (`secondaryKeys`, `selectiveLogic`, `moreKeys`) | "Anna the smith" fires only with "forge"; two people named Anna stop colliding; "not when" | Yes: the main fix for name-only firing |
| Scene filter (`sceneFilter`: places, present, time, weather, with "except") | A district's rules only there, a night guard only at night, a secret only when the culprit is present. The DM already tracks place and cast | Yes |
| Stays on once mentioned (`latch`) and `sticky` | A place named once keeps its record for the next turns instead of dropping out of the window | Yes |
| Priority (`order`) and "always send" (`ignoreBudget`) | Which records win when room runs out; today a retired one loses and the rest tie | Yes, as one "Priority" control |
| Folders (`folder`, tone) | 45 records is a wall; sections like Places / Court / Rumours | Yes for big worlds, display only |
| By meaning (`status: vectorized`) | A fact with no good name ("the curse of the third moon") fires on the idea | Maybe: needs an embedding model, free models may not have one |
| Chance (`probability`) | Rumours and rare encounters that fire only sometimes | Maybe, small |
| Position and depth (`position`, `depth`, `role`) | Where in the prompt a record sits | Advanced only, behind a fold; wrong values hurt |
| Preview: "which records fire for this text and scene" | Not a field: a test box in the editor. Lets the builder see the keys work | Yes, if the lorebook has no equivalent, build it once for both |
| Groups, cooldown, delay, regex keys, per-entry scan overrides, speaker filters, `matchSources`, recursion flags, quick-reply automation | Tuning for hand-written books; the DM writes the records, the card books keep them | No |
| `secret` (#416) | Covered by World's own secret threads (#545) | No |

Constraints: a record field maps into `entryOf`; the DM's own update must not wipe what the player set (the "by you"
mark exists for text and keys: extend it); the library copy (`cleanWorld`, `carryRoute`) and rollback (`CORE_KEYS`,
`undoFrom`) carry the new fields; `docs/DATA-FORMATS.md` and the handbook pages `roleplay-world-dm`,
`roleplay-lorebooks-regex-macros`, `roleplay-ui-shell` change in the same commit.

## 5b. Built so far (2026-11-30)

- Phase 1 (server) and phase 2 (the six tabs) are in Roleplay branch `claude/world-builder`. Start for a saved world is the deck line and "Add to this world" (cards or an interview, a draft over the saved file); the opening is not there: it is a chat thing, a world gets it in New chat in this world.
- Overview in a world leaves out what needs a run or a chat (World turn, run log, secret threads, tidy, learning, Meanwhile, model, who is due). Secret thread and tidy settings of a world are not editable yet.
- Phase 3 built: the Fronts and Events chips of the World book (a chat behind Show, a saved world open), routes `GET /world/plans`, `PUT /world/fronts`, `PUT /world/deck/cards`, rollback keeps the player's edits.
- Phase 4 built (c401ff53): record `lore` with secondary keys and rule (and up to 4 more blocks), scene filter, latch, sticky, priority (Low, Normal, High, Always = order 50, none, 150, 200 + ignoreBudget), folder; tags on the card, a folder filter, Try it (the engine's wi-test on `GET /world/book`). Left for later, on purpose: by-meaning, chance, position and depth; folders only display and filter, no collapsible groups.
- Not done: a real play check that the DM-made world with hand-set conditions behaves in a long chat.

## 6. Open

- Which rows of section 5 go in (owner picks).
- Whether the preview box (section 5) already exists in the lorebook editor (not checked).
- The server side of `deckRoute`, `castRoute`, `openingRoute` for a world target is read from the client calls and the
  route table only: confirm in code when phase 1 starts.
