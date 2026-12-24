# New character wizard, part 1 (#629): the draft, free Back, a card you can edit, start a chat

Read from Roleplay `1927403` (4.222.0). Code branch: `claude/creator-draft-and-review`.

## Decided (owner, 2026-12-24)
- Variant A everywhere: three steps for a character, the same shell for a persona, today's Personas screen tidied up.
- Prompt changes agreed, except "the world goes on without the player": the Dashboard, Meanwhile and World DM do that already.
- "A persona for one story" (questions from a card) is not decided. It is not built.
- Order: this part (no prompt change), then the new card fields and the prompt, then the persona, then the Personas screen.

## Where
The New character popup, the same five entry points as before (Home, Create, Characters, the character picker, convert to a group).

## The screens
1. **Start.** A strip "Unfinished: <name>" with Continue and Discard when a draft is kept. Then "A model writes, you choose" (From an idea) and "Without a model" (Write it myself, Import), each tile with its cost in calls.
2. **Step line** Idea > Concepts > Card in the header of every step; on a phone a line "Step 2 of 3" and a bar.
3. **Idea.** As before. The button carries its price: "Show concepts · 1 call"; with concepts already made from the same words it is "To the concepts" and costs nothing.
4. **Concepts.** Three side by side (phone: one at a time). Every "Another" and "Three new" adds a version; the arrows bring an earlier one back. A tap on a trait pins it. Under them the questions (with an own answer), then size, language and closeness, which were a step of their own.
5. **Card.** Left the parts with a mark each (who they are, scenario, first message, example dialogue, lorebook), in the middle the part to edit, right the card at a glance with what was checked. "Save and open editor", and the main button "Save and start chat".

## States
| State | What is shown |
|---|---|
| nothing typed | the main button is off |
| a call runs | a spinner where the result will stand, Stop in the footer; earlier results stay |
| the popup is closed while a call runs | the call goes on, its result lands in the draft, a toast says so |
| the popup is closed with work in it | the draft is kept, a toast says so with Continue |
| Back from the card, nothing changed | "To the card", free |
| Back from the card, something changed | "Write again · N calls", and "To the card" beside it |
| written again | the card before is one press away ("The card before") |
| "From an idea" with a paid draft kept | asks before it drops the draft |
| no model | plain words and a button to Models |
| a pinned fact is missing | an amber line at the card, gone when the text has it again |
| the name is taken by another card | a quiet note, never a block |
| example dialogue empty or older than the edits | "Write it · 1 call" / "Write again · 1 call" |
| 390 px | full screen, the main button last and full width, 48 px; the parts are a list, one opens over it |

## Reused
`SourceTile` (gets a cost chip), `Button`, `Input`, `Textarea`, `Switch`, `Fold`-free; `ProfileForm` with `fold` for "Who they are" (the same form as in the editor), `useConfirm`, `estimateTokens`, `startChatAndOpen`, `toast` with an action.

## Data
Browser only, `localStorage` key `rp.creator.draft`, never under `data/` (sync never sees it). One draft per browser. The app frame has no IndexedDB (opaque origin), and
every write costs the size of the app's whole storage, so it is written 0.8 s after the last change, versions are capped at 6 per slot, and the card before is dropped from
the stored copy when the draft passes 150 000 characters.
The ids of the card and its lorebook are reserved in the draft, so saving twice writes the same two records.

## Left for part 2
Relations and Soul from "who are you to them", Summary at once, the first message out of the JSON, redo of one part with a wish, locks, own notes as a source, a picture, a second opening, a portrait.
