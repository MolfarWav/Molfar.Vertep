# Task for Molfar (paste into the agent chat on each machine)

Roleplay 4.191.0 lets a character card carry the starting state of the pairs between its characters (the Dashboard's
Relations): each row of the profile's `relationships` list (and the same list on every `cast` member of a narrator card)
may now have `rung`, `feel` and `ties`. A feud, a clique or an old friendship between two characters goes there, never into
the Soul (the Soul is only the character's attitude to the user).

1. Look in my workspace for my own copies of these skills (they override the app's): `edit-large-card` and `card-craft`
   (search `skills/` and `apps/roleplay/.skills/` overrides).
2. In `edit-large-card`, after the lines about `/extensions/molfar_profile/cast`, add this note (adjust the bullet style to
   the file):

   > `/extensions/molfar_profile/relationships` (and the same list on each `cast` member) is how a character is related to
   > others, and it also starts the pairs of the Dashboard's Relations in a new chat:
   > `[{ "name": "Nika", "relation": "rival", "notes": "", "rung": 2, "feel": -40, "ties": [{ "type": "rival" }] }]`.
   > `rung` (0..6: stranger, slight, acquaintance, penfriend, friend, close, confidant) and `feel` (-100..100, or one of the
   > words cold -40, cool -15, neutral 0, warm 25, close 50) are the optional start of the pair BETWEEN the two characters;
   > `ties` are optional too (spouse, parent, child, sibling, relative, colleague, boss, subordinate, rival, crush, dating,
   > partner, ex, or `{ "type": "other", "label": "mentor" }`), else the `relation` word is read as one. A feud, a clique or an
   > old friendship between two characters goes here, never into the Soul. Each row sets only its own direction; a cold `feel`
   > (-10 or lower) keeps a `rung` above 2 down to 2, and a `rung` from 2 up lifts a `feel` below what it needs. Only new pairs
   > read it: an existing chat keeps its pairs. Not compiled into the text.

3. In `card-craft`, in the step about the Profile fields, after `relationships`, add: "(each row may also carry `rung`,
   `feel` and `ties`: the starting pair with that person in a new chat, between the two characters, never toward the user; a
   feud between characters goes here, not in the Soul)".
4. If I have no own copies, change nothing and tell me so. Show me the diff before saving.
5. Do not touch my cards: existing characters keep their rows as they are. If I ask you to give a card a feud or a friendship
   between its characters later, write it in these fields.
