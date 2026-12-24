# Agreements, meetings and mood (#675, points 2 and 5)

The owner took option A of `DESIGN.md` on 2026-12-24: the Dashboard's own insert brings the person into the scene, so it works with the World DM off.

## Agreements
- **Noticed** by the Dashboard's sensor, one more key (`agreements`) in the call it makes anyway, asked only while Meanwhile and its switch "People keep agreements" are on (`plugins/relations`, `agreementRule`). Fast mode does not ask.
- **Kept** in the snapshot: `snapshot.agreements = [{ id, who, with, what, place, day, time, approx?, roll, born, status, told?, closedAt? }]`. A swipe takes it back with the snapshot.
- **Rolled at once, by code,** from a hash of the message key and the words: a re-read of the same message cannot change the luck, a swipe can. The view never shows the roll before the time comes.
  1 to 70 kept, 71 to 85 late (15 to 60 minutes), 86 to 94 called off (word comes an hour before), 95 to 100 forgotten.
- **Told** by code: the insert compares the story clock (with the player's newest line already counted) with the due time and adds one line. No model call and no write in the hook. A person who still has not come is told once more, then the record closes. When the story jumps more than three hours past the time, the line says how it went.
- **Closed** by the next reading, or earlier when the sensor says the story settled it, or by the player's cross in the list.
- Guards: a named person of the chat who is not the player's character; a day or an hour must be stated; at most 6 open, 2 new a reading, 60 days ahead; the same person and time told again updates the record.
- Meanwhile's pass is told what an absent person has agreed to, so an event does not send them away.

## Meetings
Two absent people whom events have put at one place, and who had no event together lately: code picks one pair a pass and rolls (1 to 60 they meet). The model writes the meeting as one of its events. Both are in `who`, so rumours can pass between them with no more code. Not in a pass that writes only one event.

## Mood with a cause
A new effect of an event, `{"type":"mood","who","mood"}`. The Dashboard puts the mood on the absent person at its next reading and keeps what caused it. When the player's line names that person, or their agreement comes due, the insert says how they are and why. The cause of a secret event is not told, only that they keep it to themselves. The first reading that finds the person in the scene clears the cause.

## Screen
- World sheet > Meanwhile: two rows after "People follow their own plans", the same `SettingRow` with a switch and an info button: "People meet off screen", "People keep agreements". Under the second, how many are open and where the list is. The mood row is covered by "Events change the world".
- Dashboard > Quests (strip, phone) and the wide view, after Own plans: a box "Agreements". Reuses `Box`, the badges and buttons of Own plans. States: hidden while the switch is off and the list is empty; empty (one line of what goes there); open rows (who, what, when, where, a button "Call off" with Undo in the toast); past rows with the outcome and the roll, folded behind "Show past".
- The list with its rolls is the log: who, what, when, the roll and what it decided.

## Reserve
One prompt part, "Dashboard · agreements", at most 200 tokens, in `insertCeiling` and the engine plugin's table.

## Numbers (invented people, English and Ukrainian)
- The sensor on three models, six cases each (a clear agreement, a vague one, a move, a call-off, an hour, nothing): 32 of 36 at first. The misses led to two changes: a moved agreement the model also calls over is kept, and the rule says what noon and midnight are. The repeat of the three changed cases: 16 of 18, both misses were the provider's rate limit. No agreement was made up in the "nothing" case.
- The meeting on three models: 6 of 6 written, with both people.
- The reply on one model, one try per outcome and language: at first the person did not come in 2 of 4 "comes" and "comes late" replies, and a person who forgot sat at the table in one. After the wording was made firmer, all six repeated replies (comes, comes late, forgot) followed the roll.

## Differs from the plan
- The date is shown in the app's language; only a world's own calendar comes as words.
- Undo in the toast has its own word in Ukrainian: it was the same word as Call off.
