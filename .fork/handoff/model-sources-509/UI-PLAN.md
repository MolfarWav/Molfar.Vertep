# #509: which model each helper runs on, and where it comes from (UI plan)

Status 2026-11-30: plan written before code. Roleplay worktree `D:\Claude\mv-rp-509`, branch `claude/model-sources-509`
(from Roleplay main at 4.172.0). Item 2 of the issue (Soul retry, `soul.md`) shipped in 4.166.1. This covers items 1 and 3
(visibility only, no change of behaviour: no chain changes). The "one helper model" question stays open until the table is seen.

## Past work swept
- #505 (closed, 4.166.1): Soul tab "Rating model: X (source)", `ct.src.*` labels; `card-tasks.ts` `resolveCardModel`.
- World/Meanwhile already show "Model: X (from)" (`FROM_KEY`, `world.mw.from.*`).
- `.fork/handbook/roleplay-personas-profile.md` lists the Card tasks chain.

## The chains (read from code at main 5c0e7d59, each a plugin copy; plugins cannot import each other)
| Helper | Scope | Chain (first non-empty wins) |
|---|---|---|
| Chat reply | this chat | chat model, app default |
| Dashboard sensor | all chats | sensor model, chat |
| Soul rating | all chats | card's own, Card tasks, sensor, chat, app default |
| Structure it / Fill empty | all chats | card's own, Card tasks, sensor, app default |
| World DM (after replies) | all chats, per-chat override | World model, sensor, Library (Litopys), chat, app default |
| World build | all chats | World build model, chat, app default |
| Meanwhile | all chats | Meanwhile, World, sensor, Library, chat, app default |
| Direction | all chats | its model; empty = does not run |
| Library (Litopys) | all chats | Library model, chat |
| Letters | all chats | Letters model, Library, app default |
| Agents (per role) | per agent | agent's own role model, global role model, Agents model, sensor, chat, app default |
| Polish | this chat | page pick, chat, app default |

## What a user sees (where / reused / states)
1. **New Settings page "Helper models"** (nav item next to "Card tasks"; read-only). A list, one row per helper:
   name, scope chip ("All chats" / "This chat"), model in force, "from: <source>" and where to change it ("Set in: Dashboard > Settings").
   Rows with no model say "does not run" (Direction) or "the chat's model" (resolved per chat, so no name here).
   Reused: `ModelMark`, `shortModel`, the `ct.src.*` / `world.mw.from.*` wording, `SettingsBlock` look. States: loading, plugin missing (row hidden), error (row says "unknown").
   Phone: each row stacks (name and scope on one line, model below, source below it). No table element, so no sideways scroll.
2. **A "Model in force" line under each model field**, same component (`ModelInForce`), same wording as the page:
   Dashboard sensor (+ "Right now it also runs: World DM, Meanwhile" computed from the rows whose source is the sensor, and "for every chat"),
   Direction, Library, Letters, Agents own-limits, Card tasks (app-wide). World and Meanwhile keep their lines; Soul keeps its line.
3. Field labels name their scope: "Sensor model (all chats)".

## Code
- `src/lib/helper-models.ts`: pure `resolveHelperModels(inputs)` returns rows `{ id, scope, model, source, chain }`; the order of each chain is the table above.
  The plugins keep their own copies; a parity test imports the exported plugin functions (`playModel`, `buildModel`, `modelFor` of Meanwhile, `letterModelSource`, `resolveTaskModel`) and compares them on a grid of inputs.
- `src/hooks/use-helper-models.ts`: loads the configs (dashboard, world, meanwhile, direction, litopys, letters, agents, settings) once, refreshes when a field changes.
- `src/components/settings/helper-models-section.tsx`, `src/components/model-in-force.tsx`.
- Strings in `src/lib/i18n.ts` (en + uk). Guide `models`/`settings` page, Help article, `docs/COUPLINGS.md` entry: update in the same change.

## Done when
Typecheck, targeted tests, a browser run (dark, light, 390 px) with the ux-review walk-through, CHANGELOG, guide, handbook page, STATE.
