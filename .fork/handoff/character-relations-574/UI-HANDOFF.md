# UI brief: relations between characters in the Roleplay Dashboard (for a design model)

You are designing one new part of an existing web app. Read all of this, then answer with the deliverable at the end.
Nothing here is secret; the app is open source (Molfar Vertep, "Roleplay" app). The data below is invented.

## 1. What the app is

Roleplay is a roleplay chat studio: the player writes as their own character ("the user's character"), AI models write
the other characters ("cards"). Beside the chat sits the **Dashboard**: a live board of the story's state that a helper
model (the "sensor") fills in after every reply. The player reads it to keep track: where everyone is, what they wear,
how they feel, what is going on. Until now the Dashboard only describes how each character stands to the PLAYER'S
character. This feature adds how the OTHER characters stand to each other.

Players are hobbyists on desktop and phone. They are not engineers. Words beat numbers. Wrong sensor guesses happen
on cheap models, so every automatic fact must be correctable by hand.

## 2. What exists today (inventory: keep every control, do not drop or rename any)

The Dashboard has three presentations of the same data: a **full view** (wide, three columns from 900/1100 px), a
**side strip** on desktop, and a **bottom sheet on a phone**. Top block, tabs and panels are shared.

Header controls (full view): Refresh (icon), World (opens the world panel; label hidden on narrow screens), Full-screen
toggle (icon, pressed state), Settings (icon), Close (icon). On a phone the tap targets are 40 px.

Character switcher: a row of name chips / avatar buttons, one per character; tapping one "focuses" it (every Person
panel then talks about that character). A character who is not in the scene shows an "absent" mark; one with no rating
yet shows "unrated".

Tabs (each with a small solid colour square before the label and a change counter in the top-right corner when it holds
news): **Person**, **Here**, **Quests**, **Notes**, **History**. Active tab is underlined in its tone.

Person tab, top to bottom: a merge suggestion callout (when the app thinks two names are one person, with accept /
dismiss), **Attitude** card (the focused character's bond with the player: five feelings, plus a "constellation" star
chart; its title bar has a "manage person" menu: merge, split apart), **Mood** card, **Outfit** card (editable, reload),
**Others** grid (the other characters in the scene as small cards; tapping one focuses it).

Full view only: **Constellation** box, **Attitude** box, **Quests** box (threads: add, edit, resolve), **Ensemble** box
(everyone in the chat, each row a button that focuses the person, "absent" and "unrated" marks), and the box this
feature replaces: **"Between them"**, a plain list of lines `A → B · role · warmth` with no controls at all.

Look and feel (follow it): sharp corners everywhere (no rounded corners), 1 px borders, cards on a neutral background,
each kind of content has one hue and a small solid square in it: people = violet, place = teal, plot = pink, memory =
emerald, scene = sky, things/warning = amber. Colour never stands alone: always with an icon or a word. Icons are
Phosphor. Dark theme is the default; a light theme exists. UI language is English or Ukrainian: keep labels short,
they will be translated and Ukrainian is about 20% longer.

### Screenshots that come with this brief

Screenshots of the real Dashboard are attached to this message, in this order. They are the truth about the look: if a
screenshot disagrees with the text above, the screenshot wins. Match its density, spacing, type and colours.
1. Full view, dark, Person tab, a character focused: header controls, character switcher, tabs, Constellation, Attitude.
2. Full view, dark, scrolled to Quests, Ensemble and the "Between them" box (the box this feature replaces).
3. Phone (about 390 px wide), the Dashboard sheet on the Person tab.
4. Phone, the same sheet scrolled down (Mood, Outfit, Others grid).
5. A dialog opened from the Dashboard (the Notebook): the map and the editor should open like this one.
6. Full view, light theme.

## 3. The new data (what the sensor and the code now keep, per ordered pair)

A pair is stored as TWO directed edges, because each side sees the other differently ("Oleh → Mira" is how Oleh stands
to Mira). Fields: `role` and `warmth` (one word each, written by the model), `rung` (0..6, the closeness ladder),
`feel` (a signed number, -100..100: warm or cold at the same rung), `ties` (up to 4: how they are related), `marks` (the
last 4 milestones, e.g. "reached Friend at turn 19"), `by: "player"` when set by hand, and `ev`, the last event.

Rungs, in order (ids; the display words are yours to propose, but flag any that read oddly in a story):
`stranger`, `slight`, `acquaintance`, `penfriend` (this one comes from a social-network app and may need a better
story word), `friend`, `close`, `confidant`.

Tie types: two-sided, mirrored automatically (a parent here is a child there): spouse, parent<->child, sibling,
relative, colleague, boss<->subordinate, rival. One-sided, never mirrored: crush, dating, partner, ex. And `other` with
a short free label. Up to 4 ties per side.

What moves a pair (the code, not the model): 13 events: met, helped, confided, alliance, flirt, kiss, favour_asked,
distance, quarrel, threat, betrayal, broke_up, reconciled. They change `feel`; the rung rises one step at a time and
does not fall, except that a cold feeling (or a betrayal) holds the pair under "acquaintance" until it mends. A
milestone is written when the rung changes.

Hand control: the player can set a pair's rung and ties; such a pair is marked `by: "player"` and the sensor leaves it
alone. There must be a way to give it back to the automatic mode. A pair may also start "from the card" (the character
card itself states "her brother"); show that origin quietly.

Sample data (use exactly this in your mock; the player's own character is "Marko" and is never part of a pair).
In the scene now: Mira, Oleh, Dana, Eva. Away: Dmytro, Clara.

```json
[
 {"from":"Mira","to":"Oleh","role":"sister","warmth":"warm","rung":5,"feel":58,"ties":[{"type":"sibling"}],"marks":[{"turn":3,"k":"rung","v":"friend","up":true},{"turn":19,"k":"rung","v":"close","up":true}],"ev":{"k":"confided","turn":19}},
 {"from":"Oleh","to":"Mira","role":"brother","warmth":"protective","rung":5,"feel":61,"ties":[{"type":"sibling"}]},
 {"from":"Mira","to":"Dana","role":"friend","warmth":"easy","rung":4,"feel":36,"marks":[{"turn":11,"k":"rung","v":"friend","up":true}]},
 {"from":"Dana","to":"Mira","role":"friend","warmth":"curious","rung":3,"feel":24},
 {"from":"Oleh","to":"Dana","role":"rival","warmth":"cold","rung":2,"feel":-22,"ties":[{"type":"rival"}],"marks":[{"turn":15,"k":"rung","v":"acquaintance"}],"ev":{"k":"betrayal","turn":14}},
 {"from":"Dana","to":"Oleh","role":"betrayer","warmth":"guilty","rung":2,"feel":-9,"ties":[{"type":"rival"}]},
 {"from":"Eva","to":"Oleh","role":"employer","warmth":"formal","rung":2,"feel":8,"ties":[{"type":"boss"}]},
 {"from":"Oleh","to":"Eva","role":"hired hand","warmth":"wary","rung":2,"feel":5,"ties":[{"type":"subordinate"}]},
 {"from":"Eva","to":"Dana","role":"","warmth":"","rung":1,"feel":2,"marks":[{"turn":30,"k":"rung","v":"slight","up":true}],"ev":{"k":"met","turn":30}},
 {"from":"Dana","to":"Eva","role":"","warmth":"","rung":1,"feel":2},
 {"from":"Clara","to":"Dmytro","role":"colleague","warmth":"shy","rung":3,"feel":30,"ties":[{"type":"crush"},{"type":"colleague"}]},
 {"from":"Dmytro","to":"Clara","role":"colleague","warmth":"friendly","rung":2,"feel":6,"ties":[{"type":"colleague"}],"by":"player"}
]
```

Also needed in the mock: a chat with only one character (no pairs), a chat with exactly one pair and no words yet, a
chat with 12+ characters (the map shows at most 12; the list shows all), and "sensor off" (only hand edits possible).

## 4. What to design (all of it)

1. **Relations box** in the full view, replacing "Between them". Must show pairs at a glance (who, how close, ties,
   warm or cold, hand-set or from the card) and open the map and the editor.
2. **Map** (opens as a dialog or panel like other Dashboard dialogs): the characters of the chat around a ring or in
   some better arrangement; a line per pair; line style and colour carry closeness and warmth (and are not the only
   carrier: use words, icons, a text twin). Tap a person: their lines light up and a panel says how each SIDE sees the
   other. A "List" switch shows the same facts as text (also the screen-reader version). Cap 12 people.
3. **Phone**: no big map. A compact relations section inside the Person tab for the focused character (top 3 pairs as
   chips, "All" opens a list sheet). The map may appear on a phone only if you can make it truly usable at 390 px.
4. **Pair detail and hand edit**: both sides; rung (7 steps), ties (add up to 4, `other` with a label, romance types
   one-sided), the last milestones as plain history lines ("Became friends, turn 11"), the origin ("from the card"),
   and "Set by you" with a clear way back to automatic.
5. All states: empty, loading, one character, many characters, long names (Ukrainian), a pair with no words yet,
   a hand-set pair, a cold or hostile pair, one-sided romance (do not imply anything about age), error-free.
6. Where this also needs to appear: the Person tab's focused character could show their own ties (a small line),
   and the Ensemble rows might show a tiny relation hint. Propose, mark as optional.

## 5. Rules for your design

- Practical, native to this app, designed (not a generic template). Judge it like a website: how easily a player
  finds, understands and uses it, on a laptop and on a phone.
- Keep every existing control from section 2; anything new is marked "new" in your notes. If you think an existing
  control should move, say so and keep it reachable.
- Sharp corners, tone squares, Phosphor-style icons (inline SVG is fine), 1 px borders, dark and light themes.
- Touch targets at least 40 px on a phone; no horizontal page scroll at 390 px; keyboard operable; visible focus.
- No raw numbers for the player unless you can justify them; words and a ladder are better. `feel` may appear as a
  warm/cold marker, not as a score.
- Labels short enough for Ukrainian.

## 6. Deliverable

Two clearly different VARIANTS (for example: A map-first, B list-first with a map as a secondary view), each as a
single self-contained clickable HTML file (no external libraries or fonts, vanilla JS, inline CSS and SVG), with:
desktop (1280 px) and phone (390 px) layouts, a dark/light switch, the sample data above, and every state in section
4 reachable by a small "state" switcher in the corner. Then, for each variant: a short rationale, a checklist of the
section 2 controls with where each one lives in your mock, what is new, and open questions for the owner. Prefer
showing to describing.
