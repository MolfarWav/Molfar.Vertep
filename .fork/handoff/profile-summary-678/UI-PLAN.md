# Profile Summary (#678): UI and data plan

Status: a plan, no code yet. Read from Roleplay `84d3830a` (main after PR 303). Branch for the code: `claude/profile-summary`.

## Decided by the owner (2026-12-23)
- The Summary takes the place of the Personality lists in the prompt. Only one of the two is ever sent.
- The lists stay in the form as the working material: structure, fill, then summarise.
- Free writing, no fixed length or template.
- Cognition and Behaviors: try as a switch.

## Where
Card editor > Profile > Personality, at the bottom of the section, under the ten lists and above Cognition. Steps from an open card: Profile tab,
Personality. No new tab, no new section in the side list.

Considered: (a) a block at the bottom of the section: the owner's place, next to what it replaces; picked. (b) "Lists | Summary" as two
tabs of the section: hides the lists while the Summary is written from them. (c) a section of its own: looks like an addition, not a replacement.

## The screen
1. Section header (exists): the token badge counts what is really sent. New line under it when a Summary exists:
   "Chats get: the Summary" or "Chats get: the lists".
2. The ten lists, as now. While the Summary is sent they stay editable, slightly muted, with one line: "Kept as notes. Chats get the Summary below."
3. Block **Summary** (bordered, violet like the section):
   - One line: "The same character in plain prose, with doubts and exceptions kept. It replaces the lists in chats."
   - Choice "Chats get": `Lists · N tok` | `Summary · N tok`.
   - The text, editable by hand at any time.
   - Two switches, both off by default: "Also covers Cognition", "Also covers Behaviors". On: that section is written into the Summary and
     its own lines are not sent; the section shows "Covered by the Summary". Speech is never covered: it always goes as its own line.
   - Main button **Write Summary** (later "Rewrite"), with the model it uses beside it, as in `ProfileActions`.
   - Source line: "Written from: the lists and the original text (version of <date>)" or "Written from: the lists only".

## States
| State | What is shown |
|---|---|
| never written | the line, the button; no choice yet (chats get the lists) |
| nothing to write from | button off, with the reason beside it |
| writing | progress on the button; the tab can be closed, the proposal is filed |
| proposal | the text, editable, tokens of both; **Use this** and **Discard**. Use this also switches "Chats get" to Summary and keeps the text before in Versions |
| in use, lists changed since | amber line "The lists changed after this was written" with **Rewrite** and **It still fits** |
| Personality off in chats | nothing is sent, as today; the block says so |
| Free write on | choice off with the reason: the profile writes nothing |
| card with several characters | each character has its own Summary and its own choice |
| persona | not offered: the player writes that character |
| no model, cut or empty reply | a plain error in the block, nothing changes |
| phone (390 px) | the same block in one column; the choice and the buttons at full width |

## Reused
`Segmented` and `SettingRow` (`src/components/ui/setting-row.tsx`), `Switch`, `Textarea`, `useProfileDraft`'s request and draft pattern
(`structure-draft.tsx`; the separate-file pattern of `relations-suggest.tsx`), `tasks.requestFor` (the card-task model and limits),
`tok` / `sectionText` (`profile-form.tsx`). New: one component for the block.

## Data (`extensions.molfar_profile`, and each `cast` member)
`summary: { text, on, covers: { cognition, behaviors }, from, at, model }`. `from` is a hash of the fields it was written from. A card without
`summary` compiles to exactly the text it has now. `compileProfile` (`src/lib/profile.ts`) decides what is sent; the copy in `plugins/studio-cards` comes from
`scripts/sync-card-ops.ts`.

## Where the author's text comes from
Correction to #678: the text is kept. `acceptDraft` puts it into Versions as "Before Structure it". In the owner's library 61 of the 78 cards with
filled lists have it; the other 17 do not, and get a Summary from the lists plus whatever text the card still holds.
- Take the OLDEST such version: a second Structure it saves text the profile wrote itself.
- The automatic versions keep 20 and drop the oldest (`.slice(0, 20)` in `src/lib/store.ts`), so this one can be pushed out. Keep it. Nobody has
  reached the limit yet (17 at most).
- Versions are not exported, so an imported card may have none.

## The writing request
`POST /profile/summary`, draft in `profile-drafts/summary-<id>.json`. It gets the filled lists, the covered sections and the author's text. The
rules: free prose; keep when, toward whom and with what doubt a trait shows; describe, do not order; the lists win where the two disagree; invent
nothing; write in the card's language; do not repeat looks, backstory or sections that are sent separately.

## Other things that must follow
- "How they changed": a list label no longer appears in the text, so it has to quote and replace a sentence of the Summary. That is the next step
  in the order; until then test that a quote from prose is still found (`locateInCard`).
- `docs/DATA-FORMATS.md`, `docs/COUPLINGS.md`, the skills `edit-large-card`, `card-craft`, `card-habits` (editing a list changes nothing in chats while the Summary is sent), a task for
  the built-in agent for the workspace copies, the guide's Characters page, the Help articles, the handbook page.

## How it will be checked
Tests: one of the two is sent and never both; a card without `summary` keeps its text byte for byte; cast; covers; export and import round trip.
A made-up card on real models: does the doubt survive, does it invent. Browser: 1280 dark and 390 light, every state above.

## Open for the owner
The name. Working: "Summary" / «Опис характеру».

## Built: what differs from this plan

- "Chats get" sits in the Summary block's own header, not in the section's header; above the lists a line says that they are kept as notes and leads to the block.
- With Personality switched off the section shows its usual "off" line; the block has no text of its own for it.
- Added: a warning on a proposal more than three times longer than its sources (thin cards make a model invent), and the source line says when the card has no original text.
- The version label with the original text is "Before Structure it"; the limit of 20 automatic versions no longer drops it.
