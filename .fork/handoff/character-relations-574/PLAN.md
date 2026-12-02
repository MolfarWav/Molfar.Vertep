# #574: relations between characters in the Roleplay Dashboard (plan, not built)

Status 2026-12-02: plan for the owner's review. No code yet. Related: #573 (character agenda), #546 (stage thresholds), #461, #401.

## What exists today (read in code, Roleplay `claude/user-away` and `claude/rumours-449`, Social `claude/rumours-449`)

Roleplay, between two characters who are not the player:
- Only `edges`: `{from, to, role, warmth}`, two one-word strings, names not ids (`src/lib/dashboard.ts` `Edge`).
- The sensor writes them (`edges` key in the sensor prompt: "for two present characters who are not the user, a one-word role and a one-word warmth"; "Between two other characters, name no event"). `applyEdges` keeps one edge per ordered pair, the newest wins, anything touching the user is dropped.
- The reply sees them through `edgesLine`: only pairs where both are present, at most `EDGES_MAX` (4), with a speaker only that speaker's pairs.
- The UI is one small box "Edges" in `dash-wide.tsx` (a list `A → B · role · warmth`). Nothing in the phone view, no map.

Roleplay, the player-facing relation (for contrast): five numbers per character toward the player, `EVENT_ROWS` (88 events, each with a closeness level), `stageOf` (4 stages), `stageFactor`, `constellationOf`, `bondLine`. The sensor names events; code does the arithmetic.

Social Life (`plugins/life/plugin.js`, pure ES exports, no Social imports in the model part):
- `LEVELS` (7 rungs), `TIE_TYPES` (spouse, parent, child, sibling, relative, colleague, boss, subordinate, rival, other, crush, dating, partner, ex; `inverse` and `romance` flags), `cleanTies`, `mirrorTies`, `HOME_TIES`.
- `autoIndex(p, prev)` moves a rung from **meeting counts** (`seen`, `toMe`, `fromMe`) and `feel`, never from named events. A quarrel caps at "acquaintance".
- Romance is a separate axis and only between adults (`romanceFor`, a hard rule).
- UI is Social's own React (`MapScreen`, `RelationMap`, `FamilyTree`), a different app with a different component set.

## What can be shared and what cannot (the premise check)

- Shareable: the **vocabulary and rules**: rung names, tie types with their `inverse`, `cleanTies`, `mirrorTies`, the adult-only romance rule. These are plain data and small pure functions: one helper, copied by a sync script like `scripts/sync-registry.ts`.
- Not shareable: `autoIndex` as it is. Roleplay has no "meetings"; a story pair moves on events. The Roleplay driver needs its own small table (event kind -> rung steps), in the spirit of `EVENT_ROWS`, applied by code, with the sensor only naming the event.
- Not shareable: the UI. Roleplay draws its own map with its own components (the `Constellation` and the Dashboard `Box`).
- Scope of state: a Roleplay pair lives **in the chat's Dashboard state** (per story), keyed by registry ids. It must not write into Social's `life/people` lists: a story's feud must not change a character's life in the messenger. (Same reasoning as #450: story-level layer.)
- No link from Roleplay to Social profiles at all (owner, 2026-12-02): nothing is read from a Social profile's ties or levels, and nothing is written there. Every chat is its own story and its pairs start empty. The only seed is what the **card itself** says (its own text or `molfar_profile` about family, work or other ties between characters); a pair seeded that way is marked "from the card". Social is only the source of the shared vocabulary and rules (the helper), never of data.

## Proposed data shape (snapshot `edges`, kept backward compatible)

Each edge keeps `from`, `to`, `role`, `warmth` (old readers and the old prompt keep working) and gains optional fields:
- (Dropped while building, 2026-12-02: registry ids `fromId`, `toId`. Edges are keyed by Dashboard name like everything else, and `foldCharacter` and the rename code already rewrite them; a second key would be a second source of truth.)
- `ev`: the last event counted for the pair `{k, turn}`, so the same event is not counted on the next turn (the #461-style guard).
- `rung`: an index into the shared `LEVELS` (0..6). `auto` is the highest reached, like Social: it only goes down on a named quarrel or betrayal event.
- `ties`: up to 4, shared `cleanTies` shape; `mirror` ties are written on both ordered pairs by code.
- `feel`: a small signed number, so a cold pair can be told from a warm one at the same rung. Start with one number, not five; the five-number model stays player-facing.
- `marks`: last 4 milestones `{turn, k, v}` for the history line.

Old edges with only `role` and `warmth` stay valid; the first sensor report that names an event for the pair adds the new fields.

## Sensor change

- New optional report key `pairEvents`: `[{from, to, event}]`, `event` one of a short fixed list (about 12: `helped`, `confided`, `quarrel`, `betrayal`, `reconciled`, `flirt`, `kiss`, `broke_up`, `favour_asked`, `threat`, `alliance`, `distance`), plus a `tie` field when a tie is stated in the story ("her brother").
- Code maps the event to rung and feel steps (table next to `EVENT_ROWS`), caps one step per pair per turn, and refuses anything touching the player (those stay in the player-facing model).
- A #461-style guard: the same event for the same pair is not counted two turns in a row unless the text repeats it.
- Free-model reality (#546): the list is short on purpose, and an unknown event is `other` and counts for nothing. Bench on the models people use before the release (as #546 asks for the player-facing table).

## Reply prompt

`edgesLine` today: present pairs only, max 4. Proposed:
- Keep the speaker's present pairs first.
- Add the speaker's ties to people **named in the scene text or (after #573) in their agenda**, as one short line each (`Mira to Oleh: brother, close`), inside the same token room (`insertCeiling` must match `buildInsert`, the rule in the handbook).
- Words only, no numbers, like `bondLine`.
- Romantic ties of a pair are shown only when both are adult (the shared rule).

## UI plan (before any code; to review with `ux-review`)

Where:
1. **Full view** (`dash-wide.tsx`): replace the "Edges" list box by a "Relations" box: a list of pairs with rung chip and tie chips, and a button "Open the map". The map opens in the existing dialog pattern, not a new page.
2. **Map**: a ring of the characters of this chat (present first, then the rest), lines between pairs, line style by rung (dashed, solid, thick), colour by warmth sign, tie icon on the line. Tap a person: their lines light up and a panel says each side's view (same behaviour as Social's map, own components). A "List" switch gives the same facts as text (also the accessible version).
3. **Phone view** (`dash-phone.tsx`): no map. A "Relations" row inside the character's card: top 3 pairs as chips, "All" opens the list view.
4. **Edit by hand**: a pair can be set (rung, ties) from the map panel, because the sensor is wrong on free models; a hand-set pair is marked `by: "player"` and the sensor does not lower it (same rule as the clock `hand`).

Reused: `Box`, `Constellation`'s tone and colour tokens, the Dashboard dialog pattern, the chip style from the threads list.

States: empty (one character in the chat: the box is hidden), no pairs yet ("The sensor writes this as people meet"), many pairs (cap the map at 12 people; the list shows all), error-free (pure view of state), sensor off (hand edits only).

Variants to check: desktop dark and light, 390 px, group chat of 6, narrator card.

## Built so far (Roleplay worktree `D:\Claude\rp-relations-574`, branch `claude/relations-574` off main f227262b; not committed)

- Step 1: `src/lib/pair-ties.js` (vocabulary: `PAIR_RUNGS`, `PAIR_TIE_TYPES`, `pairCleanTies`, `pairMirrorTies`, `pairRungIndex`), `scripts/sync-pair-ties.ts`, block in `plugins/relations/plugin.js`. Test `test/rp-pair-ties.test.ts`.
- Step 2: `cleanEdge`, `mergeEdge`, `mirrorEdgeTies`, `applyEdges` (exported). The sensor cannot set rung, feel, marks, by or ev. Test `test/rp-pair-edges.test.ts`.
- Step 3, code half: `PAIR_EVENTS` (13 events), `PAIR_RUNG_FEEL` (first guesses, #546), `stepPair`, `applyPairEvents`, wired into the snapshot after `applyEdges`. Test `test/rp-pair-events.test.ts`.
- Step 3, not done: the prompt half. The default sensor prompt has 25 past versions (`SENSOR_PROMPT_n`, `PAST_DEFAULT_PROMPTS`), so a new `pairEvents` rule means a new default, a `SENSOR_PROMPT_26` that is today's default, the shape line, the fast prompt, and a token count. It waits for the bench model (below).
- Checked: typecheck, 651 tests in the dashboard, registry and pair files. Not checked: any real sensor run.
- Open: romance. Social gates romantic ties to adults (`adult` flag on a profile); Roleplay has no such flag on a card, and the player-facing model has none either. Until the owner says how a card says "adult", `crush`, `dating`, `partner` and `ex` are plain ties here.

## Build order (each step shippable)

1. Shared helper (`LEVELS`, `TIE_TYPES`, `cleanTies`, `mirrorTies`, `romanceFor`-style adult check) copied by a sync script; a test that the copy equals the source. Social keeps its own file as the source of truth.
2. Edge shape (ids, rung, feel, ties, marks), `applyEdges` merge, migration of old edges, tests with old snapshots.
3. Sensor `pairEvents` key, event table, caps, guards, tests with scripted reports (and a bench on free models).
4. Prompt: extended `edgesLine`, token room, tests.
5. UI: list, map, phone chips, hand edit, i18n (14 locales in the shell are not touched; Roleplay has its own en and uk), guide page, Help article, handbook (`roleplay-dashboard.md`, `social-life.md` for the helper), CHANGELOG.
6. Browser check: dark, light, 390 px; `ux-review` block in the reply.

## Decisions (owner, 2026-12-02)

1. Start of a story: every chat from nothing; no read from Social profiles. Only what the card itself states about ties may seed a pair ("from the card"). DECIDED.
2. Per-story pairs only; carrying a pair back into the card belongs to #450's inbox, not here. DECIDED (owner: "the rest as you advise").
3. One `feel` number with the rung, not five. DECIDED.
4. Narrator and group cards: all characters of the chat on the map, cap 12; the list shows all. DECIDED.
5. Order: #574 steps 1-3 now (they do not depend on #573); step 4 (prompt) after the agenda tests. DECIDED.
6. Still open: which sensor model to bench the `pairEvents` list on (step 3).

## Update 2026-12-02 (later): UI built by Codex, reviewed and fixed

- Roleplay branch `claude/relations-574` (worktree `D:\Claude\rp-relations-574`) now sits on Codex's `codex/relations-ui-574` (`aef11f3e`: Relations box, map, list, pair page, hand edit, `POST /dashboard/pair`, overlay `pairChanges`) plus `bafbd3e2` (the fixes below). Not pushed from this checkout.
- Browser check on a throwaway engine, twice (first run found 8 defects, second run re-checked the fixes): all checks pass, screenshots in `D:\Claude\relations-ui-brief\review-shots` and `review-shots2` (outside the repo: public repo).
- Fixed: warm/cold only from |feel| >= 10, model's own warmth word not repeated; "changed to" for a lower closeness; two-sided ties announced before saving and the opposite side keeps its own order (`pairMirrorOnto`); a new tie has no type until chosen; pair and editor titles name the pair; no "Open map" with nothing to draw; "Add pair" in the narrow empty state; crowded map (narrower nodes, no avatars from 11).
- Known and left: the amber "also on X's side" note shows even when the save is then refused by the four-ties limit; the dialog's position and height jump between map, list and pair; the editor repeats "A → B" under its title; same-turn edits replace each other's milestone line.
- Not checked: a hand-set pair against a real sensor update (repo tests cover it), a card-origin tie, screen reader, Ukrainian strings on screen.
- Still to do: step 4 (reply prompt), handbook (`roleplay-dashboard.md`: pairEvents, edge shape, `/dashboard/pair`, overlay `pairChanges`), STATE.md, guide pages (Codex edited `dashboard.md`), CHANGELOG version, release.
