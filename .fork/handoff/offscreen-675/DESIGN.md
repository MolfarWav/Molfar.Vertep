# Life off screen, second part (#675)

Released in Roleplay 4.208.0. Handbook: `roleplay-meanwhile.md`, "Who counts the effects".

## Built: points 1, 3 and 4 of the issue
- Point 1 was partly done before this: since 4.204.2 a person from somebody else's card comes with the card's lines, and the World DM has `cardPeople`. Added: a sentence about the card's own main character, what the person wants, their ties, where they went.
- Point 3: Meanwhile stays the only owner of an event. The World DM and the Dashboard count its effects at the reading they do anyway. Considered and dropped: Meanwhile writing their files (a second writer, and a swipe would have to undo three files).
- Point 4: one step of one person's plan a pass. Code picks the person and rolls, the model writes the words.
- Where it differs from the issue: "a thing given" is not applied. The pass lists no things, so the model could only make up an id.
- No extra model call. Two switches in the Meanwhile card; the log has who, the roll and the result.

## Screen
World sheet > Meanwhile, under "Rumours spread": two rows of the same kind (`SettingRow` with a switch and an info button), "Events change the world" and "People follow their own plans". The second says in a line under it when Own plans are off in the Dashboard. Effects are small lines under an event, only under Everything. The plan's roll is part of the pass's line in the log.

## Numbers
Step of a plan, invented people, three sensor models, English and Ukrainian, done and trouble: 12 of 12 answers carried the event, the right outcome and a next step. 4 to 6 s a call.

## Not built: point 2, agreements with a date (the next step, after 4.208.0)
"Tomorrow at eight" said in a scene becomes a record; when the story's clock reaches it, the person comes, calls or is let down.
- Who notices it: the Dashboard's sensor, one more key in the call it already makes, asked only while Meanwhile is on. No new call. The prompt change needs the bench on the three sensor models first.
- Who keeps it: the Dashboard snapshot, so a swipe takes it back.
- Who settles it: code compares the story clock and rolls: comes, late, calls it off, forgot.
- **The owner's decision: who brings it into the scene.**
  - A (recommended): the Dashboard's own insert, one line in the reply's prompt ("Oda agreed to come at eight; it is eight; she comes"). It works with the World DM off, and it is a fact, not a forced event.
  - B: the World DM as one of its events. Better placed in the story, but silent in chats without the DM.
  - C: a letter or a message. Safe for the scene, but a person who should walk in only writes.

## Not built: point 5, meetings and mood
- Meetings: two absent people whom `whereabouts` puts in one place may be offered to the pass as a pair. Small, and it feeds rumours. Do it after agreements, since both use where people are.
- Mood: a returning person's mood with the event that caused it. The Dashboard owns mood, so it would be one more thing it counts from an event.
