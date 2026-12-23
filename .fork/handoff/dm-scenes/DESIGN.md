# World DM: events that fit the scene (design, 2026-12-23)

Agreed with the owner 2026-12-23. Roleplay branch `claude/dm-scenes`, on top of `claude/scene-links` (Roleplay PR 301).

## The problem
Large turns land in quiet scenes and nobody acts where someone should. Causes, read in `plugins/world/plugin.js` (4.204.2):

1. Five sources push the story, and none of them looks at the scene: the DM's event, the "world intervenes" die, a person who
   comes back, a new person of the cast deck, the events deck. The scene type stops only an explicit scene and (on some levels) a fight.
2. The levels with hard events ask for an event on every run. Only Fan-service says "send none".
3. An event has no size. All of them "must happen in this reply" and start the pause.
4. The pause after a big event counts replies. An event written for a night street waits it out and lands at a kitchen table.
5. Nobody knows what kind of story this is, so a school comedy drifts into a thriller one step at a time. The reply model drifts by
   itself too: a threat first said by a character becomes a record, a quest and then an event.
6. A person who exists as a line in somebody else's card (a partner, a relative) is listed under "Characters with their own cards
   (do not record)" (`castOf`), and the DM gets no text about them. Nobody can play them.

Done before and kept: the pause (#503), sizes per level for the die (#500, #506), reach and knowledge (#605), the set-up reply (#606),
returns wait for a scene boundary (#496). Direction (groups only) already has 19 scene kinds and a bench (`../direction/RESULTS.md`):
models name the kind right in 65-73% of turns, 83-90% with a rule in code on top.

## Decisions (owner, 2026-12-23)
- The full list of 27 scene kinds. The Dashboard names the kind, the player can change it in one tap.
- In a quiet scene only small and medium events. A large one waits for another kind of scene, and the DM checks then whether it still fits.
- The story has a type with a scale. The DM and the reply model both know it. A type **leans into its neighbours**: a school comedy
  borders on drama and everyday troubles, an adventure on relations and everyday life. The DM is not only allowed but made to use them.
- It works on every level, Total chaos included.
- Code watches time and fit and says why. It never invents a turn.

## 1. Scene kinds
`scene.kind` in the Dashboard snapshot, one of 27. `scene.direction` (8 values) stays and code derives it from the kind, so every
reader of it (stagnation, Direction, the freeze in an explicit scene) works as before. A snapshot without a kind reads as the
direction's plain kind.

| group | kinds | direction |
|---|---|---|
| everyday | home, meal, work, rest, care | domestic (work: social) |
| closeness | first_meeting, date, walk, slow_burn, heart_to_heart, explicit | social, social, domestic, domestic, domestic, explicit |
| people | company, celebration, quarrel, making_up | social, social, domestic, domestic |
| road | journey, adventure, hostile_place | travel |
| matters | secret, negotiation, investigation | intrigue, intrigue, investigation |
| sharp | threat, chase, combat, disaster | intrigue, combat, combat, combat |
| between | aftermath, transition | domestic, transition |

The player's choice holds until the sensor reports a new scene.

## 2. Sizes
One scale for every source: `small`, `medium`, `big` (the die's minor / notable / major and the return's bands already map to it).

| size | what it is | how the reply gets it |
|---|---|---|
| small | a touch: a line or two, the scene goes on | a soft note, no set-up, no pause |
| medium | someone or something asks for attention, the scene keeps its subject | lands in this reply, no set-up, no pause |
| big | the scene has to answer it | set up one reply ahead (#606), then lands, then the pause (#503) |

Each kind has its largest size: quiet kinds stop at medium (rest, slow_burn, heart_to_heart, care and aftermath at small to medium),
explicit takes nothing.

**A ladder.** A big one needs a smaller sign before it: at least one small or medium event since the last big one, and never in the
first replies of a chat.

## 3. The frame: what code hands the DM
Before a run code builds a frame from the kind, the story type, the level, the tempo and the last events:
- the largest size this scene can carry;
- a draw (seeded, logged): none, small, medium or big. The weight of "none" is high while the scene moves by itself and low when it stands still;
- what the event gives those present (`gives`): closer, friction, comic, chore, past, news, choice, clue, obstacle, danger. The draw is from what the
  kind allows, never the same as last time;
- the flavour: the story's own type, or a neighbour. After two events of the own type the third comes from a neighbour.

The DM answers with the text, the size, what it gives, or none. It may go smaller or send none; it may not go larger. The frame goes in the
input, not in an editable prompt block, so a profile with its own texts gets it too.

## 4. The gate: what code checks at the reply
Every source passes one gate with the kind of **this** scene:
- the DM's event larger than the scene carries: held, logged "waits: the scene is a walk"; the next run is asked to keep it, rewrite it for this scene or drop it;
- the die and a returning person: made smaller to what the scene carries (their text is generic, so code can), logged with both sizes.

## 5. Story type
`state.story = { type, near: [types], by: "tags" | "dm" | "player" }`. Types: everyday, romance, comedy, drama, adventure, mystery, thriller, action,
horror, any. Each has its neighbours and the sizes and dangers it allows. The first guess is from the card's tags, else the DM names it on its
first run; the player's choice is never overwritten. The reply gets one line: the type, its neighbours, and that the stakes stay on this
scale unless the player raises them.

## 6. People of the card
Registry people with `src: "card"` who are not in the scene go to the DM as "People of the cards who are off the scene", with the card's own
sentences about them. They stay out of the records, and the DM may have them act: call, write, come, be talked about. Meanwhile gets the
same lines for its absent people (#675, step 1).

## 7. What the player sees
World DM sheet: the scene kind and the story type as two pickers, a switch "Events fit the scene" (on), and a log: which scene, what was drawn,
what was sent, held or made smaller, and why.

## Order
1. Bench the 27 kinds on the three sensor models against the 8 directions of today. The sensor prompt changes only with the table next to it.
2. Dashboard: the kind. 3. World: frame, gate, sizes, story type. 4. People of the card. 5. Panel. 6. Tests, docs, guide, browser.

## Where the code differs from this design (2026-12-23)
- The ladder and the first replies: neither holds a big event in a loud scene (hostile place, threat, chase, combat, disaster) or on Total chaos.
- Blind sources (the die, a returning person) have a lower cap than the DM in a still scene: small, not medium.
- A held big event is not offered on every run. The DM is asked once per scene that can carry it; after 40 replies it is let go.
- A medium event too large for the scene is let go, only a big one waits. One sent against a draw of "none" is let go unless it is small.
- People of the cards: a draw asks for one of them in half of the runs where somebody has been away for 10 replies.
- Without the Dashboard the kind comes from the DM's rougher direction.
- The card is a tile of the World DM sheet, "Scene and story"; the player also picks the neighbouring types there (up to four).
- The type is not taken from the tags (owner, 2026-12-23: tags say little). The DM reads the card, the scenario and the greeting in one call of its own before the player's first message, and also writes what the story is about and how it is told. The player edits that text; the DM and the writing model both get it. The aim: one card, many stories.
- The reading is timed by the app (15 seconds on an open greeting), not by the Dashboard's background tick, which waits 90 seconds and often comes after the first message.
- The first wording asked what "would sound out of place"; models answered with bans ("no humour"), which would freeze a story sent with every reply. The prompt now asks only what the telling is like.
