# Card operations: field reads and edits of a card and its lorebooks

Verified at: roleplay 63139ea (branch claude/molfar-batch, #623)

## What it does
- The built-in agent changes one thing on a card without reading or writing the whole file.
- A request names a card or a book by id and fields from a fixed list. It never names a file path.
- A change is previewed, applied only while the file is unchanged, and can be undone.

## Owners
- `src/lib/card-ops.ts` `planCard`: the field list and what each field writes.
- `src/lib/card-ops.ts` `planBook`: lorebook entry edits by `uid`.
- `src/lib/card-ops.ts` `cardOutline`: the short view of a card.
- `src/lib/card-operations.ts` `cardOperations`: the same operations on the editor's draft. No screen uses it yet.
- `plugins/studio-cards/plugin.js` `handleRoute`: `/card-ops` routes, previews, undo records, the shared-book scan.
- `scripts/sync-card-ops.ts` `generatedBlock`: builds `card-ops.ts` into the plugin.

## Reads and writes
- Reads `characters/<id>/card.json`, `characters/<id>/memory.json` (habit count) and `lorebooks/<id>.json`.
- Writes the card or the book. Previews and undo records live in `.cache/card-ops/` for one hour.

## When a model is called
Never.

## Flow
1. `GET /card-ops/outline` gives the revision, subjects, sizes and linked books.
2. `GET /card-ops/fields` or `/card-ops/lore` reads chosen values.
3. `POST /card-ops/preview` checks the request and the revision, and keeps the request.
4. `POST /card-ops/apply` plans it again on the same file and writes. A changed file is a 409.
5. `POST /card-ops/undo` puts the fields back unless they changed again.

## If you change X, also touch Y
- `card-ops.ts`, `profile.ts`, `card-relations.ts` or `pair-ties.js`: run `bun scripts/sync-card-ops.ts`; a test fails until then.
- A new card field worth editing: `card-ops.ts`, the `edit-large-card` skill, DATA-FORMATS if the format changes.

## Traps
- A plugin cannot write a file over 4 MB. A card with large inline images is refused with a 413.
- The revision is size and write time. Hashing a 5 MB card in the sandbox took about 2 s (measured).
- A cast member has no stored id: `cast:2` holds only within one revision.
- The description and personality of a card with a Profile are written from it; `core.*` refuses them.
- The shared-book scan sees cards only, not a book attached to a chat, a persona or all chats.

## Tests that guard it
- Roleplay `test/rp-card-ops.test.ts`: round trip, two namesakes, stale previews, shared book, editor and plugin parity, the generated block.

## Not verified
- A real model using the routes. A running engine with the app: the plugin was run in the engine's sandbox only, by hand.
