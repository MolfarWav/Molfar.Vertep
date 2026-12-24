# Example dialogue, "Fill it" (#679): UI and data plan

Read from Roleplay `82735eab` (4.207.0). Code branch: `claude/example-dialogue-fill`.

## Decided
- A set of scenes at once, "Another" on each one (the issue's suggestion; no list of situations to tick first).
- Never overwrites: Add below, Replace or Dismiss. The voice is read from the whole card.

## Where
Card editor > Core > Example dialogue, under the field (the thing it fills). No new tab. Steps from an open card: Example dialogue, Fill it.
Not shown for a group (it has no card of its own).

## The screen
1. The field as it is now (label, tokens, hint, Translate, text).
2. A row: **Fill it** (with text in the field: **Write more**), the model beside it, one line under it: what it reads, and that nothing changes before the user says so.
3. The proposal (sky, like the other proposals of the card):
   - one line: a rare few scenes are enough, since they go with every reply;
   - four scenes, each with a tick, its name, its tokens, its text (editable) and **Another**: calm moment, under pressure, caught off guard, with somebody else (the name);
   - buttons that carry their price: empty field: **Use these - N tok**; filled field: **Add below - N tok**, **Replace - N tok** (N is what the field holds afterwards); **Dismiss**.
4. After: a toast with Undo.

## States
| State | What is shown |
|---|---|
| nothing to read the voice from | button off, the reason beside it |
| writing | spinner on the button; the tab can be closed, the proposal is filed |
| writing one scene again | spinner on that scene's Another, the other scenes keep their edits |
| a scene the model left out | the row says so, the button says Write it |
| no scene ticked | the accept buttons are off |
| the last scene stops in the middle | an amber line on that scene |
| the other person is not on the card | an amber line on that scene: a made-up person becomes a fact |
| a long card | how much of it was read; the personality goes first and whole |
| no model, an empty reply | a plain error, nothing changes |
| a narrator card | its characters speak inside the card's replies, a different one in each scene |
| 390 px | one column, buttons 44 px high |

## Reused
`Button`, `Checkbox`, `Textarea`, `estimateTokens`, `tasks.requestFor` (card-task model and limits), the filed-draft pattern of the Summary.

## Data
Nothing new on the card: `mes_example`, blocks that start with `<START>`. The proposal is `profile-drafts/examples-<id>.json`.
`POST /profile/examples`, `GET|DELETE /profile/examples-draft`. The Creator (#629) writes its examples with the same prompt and cleaner.
The reply is plain text with a heading per scene, not JSON: long texts with line breaks in JSON strings are where models fail.
