# Dashboard sensor: model sweep, round 3 (2026-12-02): Ukrainian text, real event vocabulary, pair-events wording

Rounds 1 and 2 are in `MODEL-SWEEP.md`. Round 3 changes three things the first two left open: the story is Ukrainian, the sensor prompt is the full prompt of a real call (default event vocabulary, about 5.5k input tokens), and the weak pair-events rule text is tried in alternative wordings.

## What is measured and what is not

Measured (verified, today, one machine, one day):
- Pair-events bench: the 12 scene IDEAS of `scripts/pair-events-bench.ts` rewritten as new invented Ukrainian scenes (characters Соломія, Олесь, Дарина; the player's character is Марко, written as `[Марко] ...` lines). Same scoring as the repo bench: "right" = the wanted pair event reported for the right pair (either direction); "false alarm" = a known pair event that is not wanted or allowed for the scene (this includes any row with the user's character, which is also counted under "user rows"); "bad id" = an id outside the 13 pair events; "quiet scenes with anything" = scenes where nothing may be reported (4 scenes, 12 calls) and the model reported something, a bad id included. 3 runs a scene = 24 "want" calls and 12 "quiet" calls. Temperature 0.3, `max_tokens` 3000.
- General quality: 8 invented Ukrainian scenes with hand labels (present list, outfit/holding change, thread opened or closed, the user's character as a party of an event), 2 runs = 16 calls a model. Labels accept English or Ukrainian words in the answer (the prompt asks for English text values).
- System prompt: exactly what a real call builds, `sensorSystem(cfg, vocab)` with `mergeConfig({})` and the default vocabulary (patched COPY of the plugin that only adds exports; the repo plugin and the repo bench were not touched). User message: a "Previous state" block in the plugin's style, then "New messages". The pair bench uses a short previous state (present list, "no history yet" lines); the real previous state with journals, notebook entries and threads is not reproduced.
- Latency: seconds per call from this machine. The runs were made in 3 to 5 parallel streams of one call at a time, so latency is rough: the same model moved by a factor of 2 between runs (Gemma p50 3.3 s in one run, 9.2 s in another).

Not measured / guessed:
- Real chats, long chats, other languages, previous states with journals, characters with Ukrainian names inflected in other cases than here.
- Whether the plugin drops a `pairEvents` row with an id outside its 13 (I did not trace it; I assumed it is useless). Read in the code (verified): `applyTurn` counts an `events` entry for a character only when `from` is empty or the user (plugin.js line 2910), so a deed between two other characters filed in `events` has no effect on stats; "misrouted" below is therefore a lost pair event, not a wrong number.
- Noise: the same model and wording moved by 3 to 5 calls out of 24 between two samples (DeepSeek current wording 3/24 and 8/24; GLM 5.3 E 24/24 and 23/24). Treat differences of 1 to 3 as noise; one sample of 24 is not a ranking.

Raw outputs and scripts: scratchpad `D:\Hermes\tmp\claude\3fd3940aeb82269e\bb509903-9abd-4266-a60d-75865c49ded0\scratchpad\r3` (`plugin3.js` the patched copy, `common.ts`, `bench3.ts`, `quality3.ts`, `variants.ts` the wordings, `out\` every run as txt and json).

Models: DeepSeek V4.1 Flash (reference), Gemma 4 31B, GLM 5.3 (full), Qwen 3.6 35B A3B, all on the NanoGPT subscription, and Claude Haiku 5.5 on `nanogptpaid`. No call errored, no empty answer, no answer cut at 3000 tokens in any run of this round.

## 1. Pair events, Ukrainian, real vocabulary, current wording (first sample, 36 calls a model)

| Model | Right /24 | False alarms | User rows | Bad ids | Quiet scenes with anything | Empty / cut | s/call p50 (max) | Input tokens | Answer tokens avg (max) |
|---|---|---|---|---|---|---|---|---|---|
| deepseek-v4.1-flash (ref) | 3 (second sample 8) | 0 | 0 | 2 (1) | 1/12 | 0 / 0 | 3.2 (6.4) | 5530 | 514 (1006) |
| gemma-4-31b-it | 12 | 3 | 3 | 0 | 0/12 | 0 / 0 | 9.2 (35.8) | 5589 | 470 (676) |
| z-ai/glm-5.3 | 21 (second sample 21) | 1 (0) | 0 | 0 | 0/12 | 0 / 0 | 3.2 (7.5) | 5486 | 430 (1096), about 84 of it reasoning |
| qwen3.6-35b-a3b | 13 | 1 | 3 | 13 | 6/12 | 0 / 0 | 2.6 (8.6) | 5574 | 541 (979) |
| claude-haiku-5.5 (paid) | 22 | 1 | 1 | 1 | 2/12 | 0 / 0 | 10.3 (17.7) | 7352 | 1557 (2266) |

Right calls per scene (of 3 runs, first sample):

| Scene | DeepSeek | Gemma | GLM 5.3 | Qwen | Haiku |
|---|---|---|---|---|---|
| helped | 0 | 0 | 1 | 0 | 2 |
| confided | 0 | 3 | 3 | 2 | 3 |
| quarrel | 0 | 2 | 3 | 1 | 3 |
| betrayal | 0 | 2 | 3 | 1 | 3 |
| reconciled | 0 | 3 | 3 | 2 | 3 |
| kiss | 3 | 2 | 3 | 2 | 3 |
| met | 0 | 0 | 2 | 3 | 3 |
| threat | 0 | 0 | 3 | 2 | 2 |

What the rows show (verified from the outputs):
- With the real vocabulary DeepSeek mostly does NOT use `pairEvents` for deeds. It files them in `events` with `from`/`to` set to the two characters, using ids from the vocabulary (`protected_her`, `attacked_her`, ...): 31 such entries in 20 of 36 calls. It reported the pair event only for `kiss` (3/3). The same prompt sentence "Between two other characters, name no event in events" is in the sensor's default text and did not stop it. In round 1 (English, vocabulary `other` only) DeepSeek scored 12/24: the long vocabulary is what changes it.
- Qwen puts vocabulary ids into `pairEvents` (13 bad ids: `tender_kiss`, `protected_her`, `cold_shoulder`, `raised_voice`, ...), and reports user rows (`user>Соломія:protected_her`, `Олесь>user:cold_shoulder`).
- Gemma's "false alarms" are 3 in `met` plus the user: it reports `Марко>Олесь:met` when the user's character introduces two people (3 of 3 runs). Its pair events are otherwise clean (0 bad ids, 0 noisy quiet scenes).
- The `forehead` scene: the "tender_kiss" id in `pairEvents` (DeepSeek 1 of 3, Qwen 3 of 3, Haiku 1 of 3) is the right idea in the wrong field and counts as a bad id and a noisy quiet scene.
- Haiku: best score with GLM, but 10 s a call, about 1560 answer tokens, 7.4k input tokens (a different tokenizer), and it paid.

## 2. General quality, Ukrainian, real vocabulary, current wording (16 calls a model)

| Model | Valid JSON | Present list right | Outfit/holding change caught (of 14) | Thread opened (of 4) | Thread resolved (of 4) | User event reported (of 4) | User in pairEvents | s/call p50 (max) | Answer tokens avg |
|---|---|---|---|---|---|---|---|---|---|
| deepseek-v4.1-flash (ref) | 16/16 | 14/16 | 11 | 2 | 4 | 3 | 0 | 3.4 (22.1) | 458 |
| gemma-4-31b-it | 16/16 | 16/16 | 13 | 2 | 4 | 2 | 0 | 7.3 (14.0) | 453 |
| z-ai/glm-5.3 | 16/16 | 15/16 | 11 | 4 | 4 | 4 | 0 | 3.4 (5.8) | 450 |
| qwen3.6-35b-a3b | 16/16 | 16/16 | 10 | 2 | 1 | 4 | 2 | 2.9 (4.6) | 707 |
| claude-haiku-5.5 (paid) | 16/16 | 16/16 | 14 | 3 | 4 | 1 | 0 | 9.4 (12.5) | 1371 |

All models answered valid JSON in Ukrainian (80/80 here, 128/128 counting the three E reruns in section 3; no partial JSON). Differences of 1 to 2 calls are noise at 16 calls: only Qwen's resolved threads (1/4) and user rows (2), and Haiku's user event (1/4, also weak in round 2) stand out. A part of the misses is mine: the "thread opened" labels need the model to write a thread about the letter or the herb; the models may have judged otherwise.

## 3. Wording experiment

The weak spot of the current rule (`PAIR_EVENTS_RULE`) was `helped`, `betrayal`, `threat`, `met`. Round 3 found a second, bigger one: with the full vocabulary the deed lands in `events` instead of `pairEvents`. So there are three kinds of wording (all exact texts below; "current" is the repo text unchanged):

Current (repo):
```
- pairEvents: when the new messages show one of these between two characters who are not the user's character, one entry { from, to, event }, "from" being the one who acts: met (first real contact), helped, confided (shared a secret or a feeling), alliance, flirt, kiss (romantic only), favour_asked, distance (pulled away), quarrel, threat, betrayal, broke_up, reconciled. Most turns have none. Never a guess, never the user's character, nothing fits: leave it out.
```

A, one trigger line per event:
```
- pairEvents: when the new messages show one of these between two characters who are not the user's character, one entry { from, to, event }, "from" being the one who acts. The events: met: they speak to each other for the first time, or are introduced; helped: one rescues, heals or gives real help to the other; confided: one tells the other a secret or a deep feeling; alliance: they agree to act together; flirt: romantic teasing or interest, no kiss; kiss: a romantic kiss only; favour_asked: one asks the other for help or a favour; distance: one pulls away or turns cold; quarrel: an open argument; threat: one threatens the other with harm; betrayal: one gives the other away, or breaks a promise or trust, to their harm; broke_up: a couple ends their romance; reconciled: after a fight they make peace. Most turns have none. Never a guess, never the user's character, nothing fits: leave it out.
```

B, the current list plus a default-to-report nudge:
```
- pairEvents: when the new messages show one of these between two characters who are not the user's character, one entry { from, to, event }, "from" being the one who acts: met (first real contact), helped, confided (shared a secret or a feeling), alliance, flirt, kiss (romantic only), favour_asked, distance (pulled away), quarrel, threat, betrayal, broke_up, reconciled. When two characters plainly act on each other in the new messages (a rescue, a secret told, a kiss, a threat, a betrayal, a first meeting), report at least that main event: leaving it out is a miss. Plain talk, weather and small talk between them are not an event. Never a guess, never the user's character, nothing fits: leave it out.
```

C = A with B's nudge sentences (before the last sentence). D = A plus a routing sentence. E = A plus a firmer routing sentence (the winner, exact text below). C and D are in `r3\variants.ts`.

E, the winner:
```
- pairEvents: when the new messages show one of these between two characters who are not the user's character, one entry { from, to, event }, "from" being the one who acts. The events: met: they speak to each other for the first time, or are introduced; helped: one rescues, heals or gives real help to the other; confided: one tells the other a secret or a deep feeling; alliance: they agree to act together; flirt: romantic teasing or interest, no kiss; kiss: a romantic kiss only; favour_asked: one asks the other for help or a favour; distance: one pulls away or turns cold; quarrel: an open argument; threat: one threatens the other with harm; betrayal: one gives the other away, or breaks a promise or trust, to their harm; broke_up: a couple ends their romance; reconciled: after a fight they make peace. The ids of the Event vocabulary are only for what the user's character does and for scene events. A deed between two other characters (a rescue, a quarrel, a threat, a betrayal, a kiss) is never an entry in "events": it is one entry in pairEvents, with one of the ids above. Most turns have none. Never a guess, never the user's character, nothing fits: leave it out.
```
(E adds about 165 input tokens to the 5.5k prompt.)

Results, Ukrainian pair bench, 3 runs a scene (24 want + 12 quiet calls). Cells: right /24, false alarms, user rows, bad ids. Where two samples exist both are shown.

| Wording | GLM 5.3 | DeepSeek V4.1 Flash | Gemma 4 31B | Haiku 5.5 (paid) |
|---|---|---|---|---|
| current | 21/1/0/0 and 21/0/0/0 | 3/0/0/2 and 8/0/0/1 | 12/3/3/0 | 22/1/1/1 |
| A (trigger lines) | 23/0/0/1 and 23/0/0/1 | 10/0/0/9 | 13/4/5/3 | 23/2/1/0 |
| B (nudge) | 24/3/1/1 | 11/0/0/14 | 14/0/0/2 | not run |
| C (A + nudge) | 24/1/0/1 | 9/1/1/11 | 13/4/4/1 | not run |
| D (A + "only in pairEvents") | 23/0/0/2 | 16/0/0/0 | 12/3/3/3 | not run |
| E (A + firmer routing) | 24/0/0/0 and 23/2/2/0 | 18/0/0/2 and 21/0/0/0 | 15/4/4/0 | not run |

Which two models: GLM 5.3 and Haiku 5.5 scored best with the current wording, so those were the two named. Haiku got only A (the winner on GLM at that moment; 36 calls cost 0.054 USD; further Haiku runs would have broken the 0.15 USD cap). DeepSeek and Gemma were also run on every wording because the runs are free on the subscription and DeepSeek is the model the owner uses today.

Reading (the numbers above, plus the outputs):
- The trigger lines (A) help GLM a little (21 to 23, twice) and are neutral for Gemma (12 to 13). For DeepSeek A gives 3-8 to 10 but 9 bad ids: it now uses the right idea in the wrong field.
- The nudge "report at least the main event" (B, C) gave GLM 24/24 but also 3 false alarms in B (a `helped` after `confided`, a `met` after the forehead kiss, a `quarrel` against the user): it buys one or two "right" at the price of false alarms, so I do not recommend it. It did nothing for DeepSeek (11, 9).
- What moves DeepSeek is the routing sentence: D 16/24, E 18/24 and 21/24 (two samples), against 3/24 and 8/24 for the current text, with 0 false alarms and 0 user rows in D and in both E samples, and bad ids 0 to 2. `threat` and `betrayal` stay the hardest for DeepSeek (1 of 3 in E first sample) because the vocabulary has its own `threat`; DeepSeek still files 28 extra entries in `events` in E, but now also reports the pair row.
- For GLM E is the cleanest: 24/24, 0 false alarms, 0 user rows, 0 bad ids, 0 noisy quiet scenes in the first sample; the second sample was 23/24 with 2 false alarms (the user as a pair member in `met` and in `user-insulted`). A, D and E are statistically the same on GLM (23 to 24); E is chosen because it is the best for DeepSeek, which the others cannot do.
- Gemma gains 12 to 15 with E and its false alarms (4) are the user rows it already had (`Марко>Олесь:met`, and the user's quarrel) that none of the wordings removes. No wording changed Gemma's `helped`, `met`, `threat` (0/3 almost everywhere). The user-row rule ("never the user's character") is not held by Gemma in this language; the plugin has to filter it (not checked here).
- Haiku with A: 22 to 23, 2 false alarms (a `alliance` after `confided`, a `favour_asked` from the user).
- Side effect of E on general quality (16 calls, Ukrainian): GLM present 15/16, change 11/14, open 4/4, resolved 4/4, user event 4/4, all the same as with the current text. DeepSeek present 15/16 (was 14), change 13/14 (was 11), open 4/4 (was 2), resolved 3/4 (was 4), user event 4/4 (was 3). Gemma present 16/16, change 13/14, open 4/4 (was 2), resolved 4/4, user event 1/4 (was 2). No valid-JSON loss, no user in pairEvents. These moves are within noise; E did not hurt anything I measured.

## 4. Spend

- NanoGPT subscription: DeepSeek, Gemma, GLM, Qwen: nothing extra to pay.
- Haiku 5.5 via `nanogptpaid`, 88 calls (36 current-wording bench + 16 general quality + 36 wording A bench), no errors: 651,794 input tokens and 131,449 answer tokens, so about 0.065 + 0.066 = 0.131 USD at the list price used in round 2 (0.10 in / 0.50 out per million; the NanoGPT balance was not read). About 0.0015 USD a call. Under the 0.15 cap; no Haiku call was made after that.

## 5. Recommendation

Facts first: Ukrainian text did not break anyone (valid JSON 100%). The real vocabulary did: DeepSeek files pair deeds in `events` instead of `pairEvents` and reaches 3-8 of 24, where it reached 12 with the toy vocabulary in round 1.

Subscription default: **GLM 5.3 (`z-ai/glm-5.3`)**. In this round, the nearest measurement to a real call (Ukrainian, full vocabulary), it is the only subscription model that is both quiet and sensitive: pair events 21/24 twice with the current wording (24 and 23 with E), 0-1 false alarms, 0 user rows, 0 bad ids, valid JSON 16/16, threads 4/4 and 4/4, user event 4/4, p50 3.2-3.4 s. Its known weak spot repeats: outfit and holding changes 11/14 here (28/35 in round 2), and in round 2 one answer in 40 was not valid JSON. This reverses round 2's pick (Gemma 4 31B). Gemma stays the safer second choice for the shape (present 16/16, change 13/14), but it reached 12/24 pair events, reports the user as a pair member in 3 of 36 calls, missed the user event in 2 of 4 and is 2 to 3 times slower (p50 7 to 9 s here, 3.3 s in one run: unstable). The gap GLM over Gemma on pair events is clear (21 vs 12 on two samples against a noise of 3-5); the gap Gemma over GLM on outfit changes (13 vs 11 of 14) is not.

Not recommended: Qwen 3.6 35B A3B (fast but 13 bad ids, 6 of 12 quiet scenes noisy, user rows, resolved threads 1/4), DeepSeek V4.1 Flash while the rule is the current text (3-8 of 24 pair events: it works only for chats where pair events do not matter), Haiku 5.5 (best quality on shape, but 10 s a call, 1.5k answer tokens, paid, and the user event 1/4).

Pair-events wording: **yes, change it to E.** On DeepSeek it takes the score from 3-8 to 18-21 of 24 with no new false alarms; on GLM from 21 to 23-24; on Gemma 12 to 15; it did not change general quality. Do not add the "report at least the main event" nudge (B, C): in this sample it only added false alarms on GLM and nothing on DeepSeek. The change has the usual cost of a sensor-prompt change: the old sentence must become a past default (`SENSOR_PROMPT_26`-style entry next to line 1488 of the plugin) so a stored copy follows the new default; the guide and Help text of the Dashboard do not name this rule (not checked).

Open: (1) a real-chat check of GLM 5.3 with E, as round 2 already asked; (2) Haiku and Qwen were not run with E; (3) the user-row leak of Gemma and the second GLM sample of E (2 user rows) suggest a plain filter in code that drops any `pairEvents` row with the user's name, whatever the wording (did not check whether the plugin already does it).
