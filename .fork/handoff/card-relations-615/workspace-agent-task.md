# Task for Molfar (paste into the agent chat on each machine)

Roleplay 4.192.0 (4.193.0 adds `hidden` and Suggest) gives a character card a Relations tab (next to Profile and Soul). It keeps how the card's people STAND to each other
when a new chat begins in its own object, `extensions.molfar_relations`. A feud, a clique or an old friendship between two characters goes
there, never into the Soul (the Soul is only the character's attitude to the user).

1. Look in my workspace for my own copies of these skills (they override the app's): `edit-large-card` and `card-craft`
   (search `skills/` and `apps/roleplay/.skills/` overrides).
2. In `edit-large-card`, after the lines about `/extensions/molfar_profile/cast`, add this note (adjust the bullet style to the file):

   > `/extensions/molfar_profile/relationships` (and the same list on each `cast` member) names who a character knows (`name`, `relation`,
   > `notes`: it is compiled into the text). How the card's people STAND to each other when a new chat starts (closeness, feeling, ties) is
   > `/extensions/molfar_relations`, the card's Relations tab:
   > `{ "v": 1, "people": ["Pavlo"], "pairs": [{ "from": "Mira", "to": "Nika", "rung": 2, "feel": -40, "ties": [{ "type": "rival" }], "role": "rival" }] }`.
   > One row per direction (`from` sees `to`). `rung` (0..6: stranger, slight, acquaintance, penfriend, friend, close, confidant) and `feel`
   > (-100..100, or one of the words cold -40, cool -15, neutral 0, warm 25, close 50) are both optional; `ties` too (spouse, parent, child,
   > sibling, relative, colleague, boss, subordinate, rival, crush, dating, partner, ex, or `{ "type": "other", "label": "mentor" }`); `role`
   > is the card's word. A feud, a clique or an old friendship between two characters goes here, never into the Soul. It is static: only new
   > chats read it, an existing chat keeps its pairs, and nothing is compiled into the text. A cold `feel` (-10 or lower) keeps a `rung`
   > above 2 down to 2, and a `rung` from 2 up lifts a `feel` below what it needs. `hidden` (optional, a list of names) holds people the owner
   > removed from the graph: no pair is shown or started with them, so never write a row that names one. A name with the same words in
   > another order is the same person ("Yu Ji-eun", "Ji-eun Yu"); `{{user}}` is never a person here.

3. In `card-craft`, in the step about the Profile fields, after `relationships`, add: "(who the character knows; how characters STAND to each
   other in a new chat, closeness, feeling and ties, goes to `extensions.molfar_relations`, the card's Relations tab; a feud between characters
   goes there, never in the Soul)".
4. If I have no own copies, change nothing and tell me so. Show me the diff before saving.
5. Do not touch my cards: existing characters keep their data as it is. If I ask you to give a card a feud or a friendship between its
   characters later, write it in `/extensions/molfar_relations`.
