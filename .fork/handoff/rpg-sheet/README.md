# RPG sheet: the ready agent for a party and its foes (2026-12-03)

Built at the owner's request. The recipe lives in Roleplay: `.skills/agent-craft/references/recipe-rpg-sheet.vertep-agent.json`
(PR 250, version 4.179.0; experience added in PR 251, version 4.180.0, branch `claude/rpg-sheet-experience`).
This folder keeps the readable sources of the five Script cards, because the recipe holds them as escaped JSON text.

## What it is
One agent, id `rpg-sheet`, after every reply, one `fast` model call. The model names events, one line each (`hurt Mira: serious legs`,
`foe Orc: brute lv 3`, `xp Kenji: major`, `money: -20`, `item potion: +1`); five Scripts do every number with the RPG app's rules
(`Molfar.Vertep-RPG` `src/rules`): max HP = `floor(baseHp * (1 - 0.1 * torso injuries))`, XP for level n is `50 n (n - 1)`, 3 points a level,
foe stats by `foeStats(level, archetype)`. MP is agent-only (`5 * spirit + 2 * level`). It shows a float panel (html, mode B), a bar line
(`top1`) and a hint under 400 characters (`prompt-insert`, after the history).

## Layout of the pieces
- `uni/a.js` (reads the sheet, applies `(sheet: ...)` corrections, builds the question), `b1.js` (party, money, items), `b2.js` (foes),
  `c1.js` (panel), `c2.js` (bar line and hint), `uni/meta.json` (id, description, the model prompt).
- `build.mjs`: `node .fork/handoff/rpg-sheet/build.mjs uni <out.json>` assembles the agent file and refuses a Script over 8000 characters.
  Then copy `<out.json>` to the Roleplay recipe path, run `bun scripts/sync-agent-recipes.ts` and `bun test test/rp-rpg-sheet.test.ts`.
- `sandbox-diff.ts` with `scenarios-uni.json`: runs the agent twice, with the Scripts as plain functions and in the engine's QuickJS box, and
  prints any difference (none at the time of writing). `ROLEPLAY_DIR=<Roleplay checkout> bun .fork/handoff/rpg-sheet/sandbox-diff.ts <agent.json> <scenarios.json>`.
- Test: Roleplay `test/rp-rpg-sheet.test.ts` (56 cases, among them 36 foe sheets compared with the numbers the RPG app's own functions gave).

## Decisions where the brief was silent (the brief: `HANDOFF-rpg-sheet.md`, written in a chat session)
- Members, foes, items and known people are arrays of `{ name, ... }`, not objects keyed by name: a name such as `__proto__` cannot break an object.
- Five Script cards, not three: one job did not fit 8000 characters per card (the limit); the sheet passes between them as JSON text. The panel
  markup is capped at 8192 characters by the app, so `c1` draws a smaller version (no MP, no stats, then one line a person) when the full one is too long.
- A joined person has stats 3 in each of the five (15 of the level's 18 points) and nothing to spend. A foe stored by `b2` also carries its
  computed `stats` and `hpMax`, so the drawing Scripts need no copy of `foeStats`.
- Foes go after 3 runs without a foe line when none is still fighting, after 8 when one is (the brief said 3 for all; a fight with a few quiet replies
  would lose its foe).
- The player's name: the `persona` Input source gives the persona's description, not the name. While `me` is unset, the question ends with
  "The player character is {{user}}. ... write a first line `me: <name>`". `{{user}}` written inside a Script's text is filled in when the request is
  sent (`expandNames` runs on the assembled prompt, `plugins/agents/plugin.js`). Read in the code and run through the executor with a fake model;
  not run against a live model. `(sheet: me = Name)` always works.
- A stated level above 10 for a person on the sheet is ignored; for a stranger it is kept in `known` (up to 99).
- Names: exact, then a word of the name when it is the only one with it. No Cyrillic-to-Latin matching in the universal agent (the roster in the question
  makes the model write the stored spelling).

## Not checked
- A live model's lines (the free models the owner uses): how often a bad line is dropped, whether the small ones write `foe` lines at all.
- Installing it from the editor and from the new-chat step in a real browser (the recipe passes the checker and the offer test, nothing was clicked).
- Whether the panel's fonts and colours hold in every Roleplay theme: looked at on a dark and a white background in Chrome, as static markup, not inside the sealed frame.
- Guide translations (`agents`) in the 13 other languages: stale until the release refresh.
- Ukrainian and Russian foe or person names: the universal agent has no aliases; only the exact spelling the roster gives is found.
