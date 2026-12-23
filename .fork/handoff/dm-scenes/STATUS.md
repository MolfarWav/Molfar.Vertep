# Events that fit the scene: where it stands (2026-12-23)

Roleplay branch `claude/dm-scenes`, pushed, PR open against `main`. Not merged, not released.

Done: 27 scene kinds in the Dashboard sensor, sizes and purposes of events, a big event waiting off stage, the story type
with its neighbours, people of the card for the DM, the "Scene and story" card, guide page, Help article `kb.world-fit`,
DATA-FORMATS, COUPLINGS, CHANGELOG, handbook pages. Typecheck and the whole suite: only the known Windows failures.
Browser, fake model: dark and Daylight at 1280 px, Daylight at 390 px in Ukrainian. A big event written in a "walk" scene was held,
the log said why, its text was not on the page. Quick picks in a row are saved whole.

Left: play a long game with a real model as the DM; refresh the guide translations before the release.
Known: without the Dashboard the kind comes from the DM's rougher direction (added late; it was a real gap).

## Benches (finished 2026-12-23)

Pair events right, 48 a model, new sensor prompt / old: GLM 5.3 43 / 47, Gemma 4 31B 31 / 26, DeepSeek V4.1 Flash 34 / 39;
together 108 / 112 of 144. False alarms: 2 / 0, 5 / 5, 0 / 0. No clear drop: the models move both ways and the gap is within
what runs of the same prompt differ by. A small drop on GLM and DeepSeek cannot be ruled out. Input about +240 tokens.

Scene kind, 57 invented scenes, list without group names: exact GLM 93%, Gemma 84%, DeepSeek 93%; size class right 95%, 91%, 98%;
a quiet scene read as open or loud 1, 0, 0; no kind given 0 in all three (was 2 each).

## The DM reads the card (2026-12-23)

Nine invented cards, several with a tag that misleads (a "Horror" tag on a comedy, "Romance" on a siege), read on the greeting alone.
The three sensor models of the benches above. The type was one of the acceptable ones in 54 of 54 readings with the first wording
and 27 of 27 with the final one; no reading fell for the tag. The cards and the acceptable answers are ours.

One card, many stories: a girl meets a transferred classmate, the player's three lines never change, only the type and the text of
"How the DM reads this story" do. Real plugin code, three replies, two DM runs, director level. A judge model saw only the story.
Two runs on three models: romantic comedy 6 of 6, supernatural 6 of 6, mystery 5 of 6, thriller 2 of 6 (mostly called mystery, its
neighbour), drama 2 of 6. Then the DM was told to grow events out of what the story is about; drama and thriller again: 2 of 6 and 2 of 6,
so the judge saw no change. Read by eye, the drama texts are dramas (the dead friend's seat, his old notebook, the canteen she avoids);
three replies are short for a judge to tell a drama from a mystery. Not tested: a long game, a real preset, other cards.

## Genres picked from the list, and the user's own (2026-12-23)

The owner asked to compare with the genre list of the Vertep Minds preset (pace, stakes, what scenes notice, how conflict resolves). Same
card, same three lines, the player only picks the type; eight genres, three models. A judge naming the genre in one word: our stakes alone
8 of 24, the Minds wording 9 of 23, our stakes with a short "how it goes" 8 of 24, the same with "The player picked this kind of story:
let this reply read as one" 8 of 24. One word after three replies on a school greeting mostly says "romance" or "mystery".
Blind pairs (same genre, same model, both orders, two judges; 24 pairs of games, so the votes are not independent): the last wording beat our
stakes 68 to 28 and the Minds wording 59 to 33 (comedy alone went to Minds, 7 to 5). The same genre text with the request beat itself without it 63 to 33,
so the gain is the request, not the richer wording.
Taken: fourteen types with `how`, the request when the player picked the type, the user's own genres (`world/genres.json`).
Not taken from Minds: its line about the Mind's appetite (it is about the preset itself) and Explicit Focus (the DM sends no events in an
explicit scene; a user who wants such a genre writes it as their own). Slow-burn romance is our romance.
Reading the card with fourteen types, 14 invented cards on three models: 40 of 42 acceptable, no reading fell for the tag.
One game of about 100 ended with "Spread syntax requires ...iterable"; a replay and 1800 runs of the DM on random answers did not repeat it.
