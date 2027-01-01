# Card operations: field reads and edits of a card, its lorebooks and its habits

Verified at: the engine's `appRequestTool` line at molfar.vertep 7768922 (main), read in code (#718); roleplay branch claude/profile-summary (the Summary lines), by tests; the rest: roleplay branch claude/card-ops-631-633 (#631, #632, #633), engine branch claude/card-ops-631-633

## What it does
- The built-in agent changes one thing on a card, a lorebook or a card's habits without reading or writing the whole file.
- A request names a card or a book by id and fields from a fixed list. It never names a file path.
- A change is previewed, applied only while the file is unchanged, and can be undone.
- When the agent applies or undoes, the user first sees a card with the diff and says yes (#632).
- It is the agent's only way to write a lorebook (#643): a whole new book, up to 100 entries, is one card, and so are all edits of a book. A book's name and settings have no operation; the user sets them.

## Owners
- `src/lib/card-ops.ts` `planCard`: the field list and what each field writes; `listChange` the list ops
  (`books.linked`, `profile.cast`, `soul`, `gallery`, `sprite`).
- `src/lib/card-ops.ts` `planBook`, `applyBook`, `undoBook`: entry edits, adds and deletes by `uid`; `planNewBook` a new book. `ENTRY_FIELDS` lists what an entry change may set, `CLEARED` what `value: null` clears.
- `src/lib/card-ops.ts` `planHabits`: habit adds (as proposals), edits and removes in `memory.json`.
- `src/lib/card-ops.ts` `cardOutline`: the short view of a card.
- `src/lib/card-operations.ts` `cardOperations`: the same operations on the editor's draft. No screen uses it yet.
- `plugins/studio-cards/plugin.js` `handleRoute`: `/card-ops` routes, previews, undo records, the shared-book scan
  (`cardsUsing`, `othersUsing`), the confirmation card (`confirmFor`). `GET /card-ops/catalogue` names the readable
  fields for external apps (`engine-mcp-inbound.md`), which also preview, apply and undo through these routes after the owner's yes.
- `scripts/sync-card-ops.ts` `generatedBlock`: builds `card-ops.ts` into the plugin.
- engine: `src/agent/run-tools.ts` `appRequestTool`: shows a route's 428 `confirm` card and repeats the request,
  confirmed, on yes. Engine `src/server/app.ts` `dispatchAppRoute`: sets `req.from`/`req.confirmed` for the agent only.

## Reads and writes
- Reads `characters/<id>/card.json`, `characters/<id>/memory.json`, `lorebooks/<id>.json`, and for a shared book
  `settings.json`, `groups/*.json`, `personas/*.json`, `chats/*.meta.json` (at most 1000).
- Writes the card, the book (a new one too) or the memory file. Previews and undo records live in `.cache/card-ops/` for one hour.

## When a model is called
Never.

## Flow
1. `GET /card-ops/outline` gives the revision, subjects, sizes, linked books, pictures and habit count;
   `GET /card-ops/habits` the habits.
2. `GET /card-ops/fields` or `/card-ops/lore` reads chosen values.
3. `POST /card-ops/preview` checks the request and the revision, and keeps the request.
4. `POST /card-ops/apply` from the agent: 428 with `{confirm}`; the engine asks, then sends it again with
   `req.confirmed`. The route plans it again on the same file and writes. A changed file is a 409.
5. `POST /card-ops/undo` (asked the same way) puts the fields back unless they changed again.

## If you change X, also touch Y
- The Profile's Summary (#678): the field `profile.summary` reads and writes the prose and never switches it on or off; each subject of the outline says `summary: "sent"` or `"kept"` when it has one, so an agent knows whether a change in the lists reaches chats. `profile.intimacy` and `intimacy: "sent"` or `"kept"` do the same for the Intimacy Summary.
- `card-ops.ts`, `profile.ts`, `card-relations.ts`, `lore-conditions.ts` or `pair-ties.js`: run `bun scripts/sync-card-ops.ts`; a test fails until then.
- A new card field or list op: `card-ops.ts`, the `edit-large-card` skill, the guide page `characters`, DATA-FORMATS if the format changes.
- The 428 `confirm` shape: engine `appRequestTool`, `builtin-skills/app-authoring/SKILL.md`, `confirmFor`.

## Traps
- A plugin cannot write a file over 16 MB (4 MB before engine 1.24.0, #631). A larger card is refused with a 413.
  A 15.8 MB card with inline sprites applied in about 0.9 s within the sandbox's 64 MB heap (measured).
- The revision is size and write time. Hashing a 5 MB card in the sandbox took about 2 s (measured).
- A cast member has no stored id: `cast:2` holds only within one revision.
- The description and personality of a card with a Profile are written from it; `core.*` refuses them.
- Pictures are asset-store URLs only (`/v1/assets/<64 hex>`). The avatar stays with the editor.
- The confirmation is a step for the user, not a lock: the agent can still write the workspace files directly. For lorebooks the skills `lorebook-craft`, `edit-large-card` and `card-import` forbid it; no code does.
- A new entry field in DATA-FORMATS needs a line in `ENTRY_FIELDS`, or the agent cannot set it.
- The engine cuts a card's detail at 4000 characters: `cardDetail` stops at 3600, so the count of the rest and the shared-book line stay.
- An engine before 1.24.0 sets no `req.from`, so the route writes without a card there.

## Tests that guard it
- Roleplay `test/rp-card-ops.test.ts`: round trip, namesakes, stale previews, shared book and its other users, entries,
  new books, list ops, habits, the confirmation card, editor and plugin parity, the generated block.
- Engine `test/run-tools.test.ts` (app_request asks first), `test/plugin-route-caller.test.ts` (16 MB write, a page
  cannot set `from`/`confirmed`).

## Not verified
- A real model using the routes, and the card on Molfar's page in a browser. The plugin ran in the engine's real
  sandbox through `runPluginRoute` (14 MB card: preview, 428, confirmed apply, undo).
