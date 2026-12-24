# The World DM's dice that fit the scene: how the text was compared (2026-12-24)

Tool: `scripts/dice-bench.ts` of the Roleplay repo (`write`, then `judge`). Eight invented scenes (music on a laptop, a chase
already shaken off, a confession, a quarrel, a duel, a climb, a cake for the boss, a locked drawer), four outcomes, the old and
the new note, three play models: 192 replies. Two judge models read each pair in both orders. No user data.

"Firm" = the judge chose the same reply in both orders. The rest is mostly the judge taking the reply shown first (about
four times in five), so the firm votes are the ones to read.

| Question | New, firm | Old, firm | Split |
|---|---|---|---|
| Which reply keeps the scene's subject | 44 | 23 | 124 |
| Where the consequences fit better | 48 | 35 | 108 |
| Where the player can tell how it went | 55 | 42 | 94 |

Read one by one: the reader named the exact outcome in 47% (old 38%), "worked or not" in 72% (old 75%); the scene became about
something else in 0 of 96 replies (old 4).

What the rounds taught:
- Round 1 brought pursuers back after an escape. The high price is now tied to where the danger stands.
- Round 2 was a tie overall and lost the laptop scene 3 to 11: "everyday actions are not checked" stood first and "the result
  binds" last, so the model spoiled the music. The everyday rule is now the last sentence, and the music plays.
- In a quarrel the price was paid by falling suitcases. The text now says that in a conversation it is paid in the conversation.

Limits: three rounds on the same eight scenes, so the numbers lean toward the new text. The confession and the quarrel are a tie.
Short invented scenes, not a long chat with a heavy preset; the old note did not burn the laptop here either, so the reported
case itself was not reproduced, only its kind. In the default setting code does not roll in that scene at all.
