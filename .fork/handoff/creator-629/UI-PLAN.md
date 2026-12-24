# New character wizard (#629)

**2026-12-25, the owner: "the mock-up looked quite different from the test screenshots, compare them yourself, you left the script".** The first build followed the text below, not the approved picture. The mock-up is the plan; the section "As the mock-up has it" replaces "The screens" wherever they differ, and what was "Left for part 2" is built.

## As the mock-up has it (built)
1. **Start.** A strip for the unfinished one; three tiles with a model (idea, notes, picture), two without, each with its price.
2. **Head.** Icon and name, the step line in the middle, close. On a phone: back, the step's name, "Step 2 of 3 · 1 call so far", three bars.
3. **Idea.** The text on the left (idea, notes with a file, or the picture and its words), on the right Keep exactly, A wish, Models.
4. **Concepts.** The idea and the kept facts in one line, three cards side by side with a face, an arc chip, "At war with themself" and "First scene", Another and Choose; the questions side by side; size, language and closeness in one row.
5. **Card.** Left the nine parts with a colour, a line of what is inside and a tick, a plus or a lock. In the middle one part with Keep as is and Redo only this part. On the right the portrait, name, chips and Checked for you. On a phone the list with the same marks, a part opens over it.

On purpose not as in the mock-up: Language is a text field, a kept fact has an × to let it go, phone chips are 40 px high, the phone button carries the price, and three checks were added (the Summary, an older dialogue, a taken name).

---

# The first text plan

Part 1: the draft, free Back, a card you can edit, start a chat.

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

## Left
The first message out of the JSON (its own call), then the persona on the same shell and the Personas screen.
