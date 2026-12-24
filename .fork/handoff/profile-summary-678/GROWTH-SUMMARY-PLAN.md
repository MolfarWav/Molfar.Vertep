# "How they changed" edits the Summary per story: the approved plan

Approved by the owner on 2026-12-24 as a whole. Release not discussed. Starting point and the behaviour of 4.205.0: `GROWTH-SUMMARY-HANDOFF.md`.
Code: Roleplay branch `claude/growth-summary`, from main `d40c9a31`; released in 4.207.0.

## Decisions
1. **In place.** A "changed" block that quotes a sentence of the Summary, while the Summary is what chats get, stands where that sentence stood.
   "Only with" one person, something new, and a block whose sentence was not found in the request stay in the separate part.
   - The helper reads the Summary as this story has it.
   - A block revises the block it quotes, not the newest one of the section.
   - A sentence replaced in place takes nothing of the portrait's room; the history budget still counts what it adds.
   - Cards without a Summary stay as they are.
2. **Seen in the Memory tab**, under the chat picker. The Profile tab gets one line with a link.
3. **After the Summary is rewritten**: one notice with "Find all", one request for all blocks, never sent without a click. Until then those blocks go in
   the separate part. A block remembers the sentences it quoted before, so switching lists and Summary back and forth needs no new search.

## Order
Mechanism, then in place against the separate part on three models. If in place loses, the numbers go to the owner before any screen work.

## The screen
Memory > How they changed, under the chat picker:
- Folded block "Summary in this story", closed line "2 sentences replaced · +35 tok". Open: the whole text, new sentences marked; the switch "Show what
  was there" adds the old ones struck through. Read only; a click on a marked sentence goes to its block.
- A proposal shows the old sentence struck and the new one beside it, inside its paragraph. Switch: "Put it in place of this sentence".
- An accepted block says "in the Summary" or "separate part".
- "3 changes did not find their sentence", button "Find all".

Profile > Summary: "In 2 stories this text is changed", leads to the Memory tab.

| State | Shown |
|---|---|
| all chats picked | a hint to pick a chat |
| the card has one chat | the block at once |
| nothing replaced, or the lists are sent | no block |
| several characters | a Summary under each name |
| phone | one column, buttons at full width |

## Built, and what differs from the plan
Branch `claude/growth-summary` in the Roleplay repo.
- The notice about lost sentences comes from two of them on; a single one keeps its own button in its block.
- With all chats shown, the hint to pick a chat appears only when some block stands in the Summary.
- The closed line counts sentences and tokens; on a phone it goes under the title.
- The Profile line has a second form: right after a rewrite, before Save, it says how many changes the new text leaves without their sentence.
- Two more things the tests asked for: a sentence that two characters of one card share is replaced only in the right one, and a story may say
  anew what a card-wide block already changed (the card-wide block is then not sent in that story, and says so).

## Numbers
Made-up cards, real plugin code.
- Helper, three models, three runs, two rounds: all 24 "updates" quoted a real sentence of the Summary; none revised a wrong block. One model wrote
  a second block about the same matter in 2 of 3 second rounds.
- Play, in place against the separate part, three models, two judges, scores out of 10:

| Round | Replies each way | The change shows | The old behaviour comes back | The rest is true to the card | Says the change aloud |
|---|---|---|---|---|---|
| 1 | 24 | 8.9 / 9.1 | 1.0 / 0.7 | 8.7 / 8.6 | 1.5 / 1.5 |
| 2 | 36 | 9.0 / 9.0 | 0.8 / 0.8 | 8.8 / 8.7 | 1.2 / 1.7 |

A tie. A third variant, in place with one more line that points at the change, gained nothing and is not in the code.
