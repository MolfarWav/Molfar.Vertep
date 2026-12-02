# #573 own plans: sensor bench with the `agenda` key (2026-12-02)

What this is: step 5 of `PLAN.md`. The Dashboard sensor with the `agenda` key switched on, against the same scenes with it off, on three sensor models, on invented scenes. The Roleplay code under test is branch `claude/agenda-573` at `a909940a` (merged since as Roleplay PR 245; same code as `main`).

## What is measured and what is not

Method (verified, 2026-12-02, one machine):
- The whole Roleplay Dashboard plugin runs, not a copy of its prompt: `handleRoute("/dashboard/update")` with a mock host whose model call goes to the real model (NanoGPT subscription endpoint). So the system prompt is the real one (`sensorSystem` plus `agendaRule`), the Previous state is the real one (`previousStateText` with `agendaPreviousLines`), and `applyAgenda` and its guards ran on the real answers. The log lines are the plugin's own `state.agendaLog`. This is the same harness idea as the plugin's test `test/rp-agenda.test.ts` (scripted sensor), with a live model instead.
- 12 invented scenes (`bench/scenes.ts`): 7 English, 5 Ukrainian; 8 single cards, 4 group chats of two or three (3 with scope "the people in focus", 1 with "everyone present"), 2 scenes where the player's character leaves, 1 where a plan is finished and a new one comes, 1 quiet scene. Each scene is 4 turns in a row, so a model sees its own earlier plans in the Previous state on turns 2 to 4. Some cards carry `molfar_profile.goals` (the card seed), some none. Nothing comes from a real chat.
- 3 models: GLM 5.3 (`z-ai/glm-5.3`), Gemma 4 31B (`google/gemma-4-31b-it`), DeepSeek V4.1 Flash (`deepseek/deepseek-v4.1-flash`), all NanoGPT subscription. Each ran all 12 scenes with the key on and off: 48 turns a cell, 288 calls. Temperature and answer limit are the ones the plugin puts on its own request (the handbook says temperature 0.2). Six streams ran at once, so seconds are rough.
- Extra runs on a scratch copy of the plugin (the repo was not touched): the proposed wording (144 calls, section 7) and the proposed guard (20 calls, DeepSeek only, section 7).
- Everything on the subscription; no paid call. About 450 calls in all.

Not measured, or weak (read these before using a number):
- One run per cell. Earlier sweeps found 3 to 5 calls of noise out of 24. Here a difference of a few events is noise too.
- The scenes are short, clean and written by me, 4 turns each. The long failure of the owner's test chats (every `next` aimed at the player, 30+ turns) is not reproduced, and I did not try to.
- The two age guards (a "today" plan left alone 8 turns, a "week" plan left 30 turns) cannot fire in 4 turns. They are NOT tested here. Only the scripted tests cover them.
- "Sensible plan" is my reading of the log lines, with the scene text I wrote in front of me (section 3). I read all 173 judged events (47 + 49 + 77). I did not read every raw JSON answer; I read the raw agenda part of a handful where a count looked odd. A second reader may judge differently; the labels are in `bench/analyze2.mjs` and the event lines in `bench/events-read.txt`.
- Previous states are small (the chat is 1 to 4 exchanges: no journal, no notebook, no long threads). Real previous states are bigger, so the plan's cost is a smaller share there, and a model may behave differently with more to read.
- Fast mode, OpenRouter free models, Haiku and any model outside the three were not run.

## 1. Cost: tokens a call, key on against key off

Means over 48 calls a cell (every call returned an answer; none was cut at the limit). Input tokens are what the provider reports.

| Model | Input off | Input on | Extra input | Answer off | Answer on | Extra answer | s/call off / on |
|---|---|---|---|---|---|---|---|
| GLM 5.3 | 5916 | 6343 | +427 (7.2%) | 474 | 550 | +76 (+16%) | 4.8 / 5.0 |
| Gemma 4 31B | 6019 | 6436 | +417 (6.9%) | 474 | 531 | +58 (+12%) | 8.5 / 10.1 |
| DeepSeek V4.1 Flash | 5966 | 6402 | +436 (7.3%) | 483 | 604 | +121 (+25%) | 4.4 / 5.0 |

By turn (extra input, turn 1 to 4): GLM +356, +432, +457, +462; Gemma +365, +435, +433, +436; DeepSeek +359, +450, +468, +465. Extra answer by turn: GLM +81, +64, +155, +2; Gemma +95, +71, +32, +32; DeepSeek +102, +83, +161, +137.

Reading: the rule text alone is about 350 input tokens (turn 1, where the Previous state only says "none yet"); the plan lines add 70 to 110 more by turn 2 to 4. **The plan's guess of 150 to 200 extra input tokens is about half of what is measured**; its guess of 60 to 150 answer tokens holds (58 to 121). At the list prices of MODEL-SWEEP.md round 2 the extra is about 0.00034 USD a turn for GLM, 0.00011 for Gemma and 0.00011 for DeepSeek; on the subscription it is nothing. GLM's reasoning tokens did not grow (112 on, 129 off, noise). The extra seconds are inside the noise of six parallel streams, except that Gemma was the slowest in both cells.

## 2. How often the key is reported

| Model | Turns with an `agenda` key (of 48) | Entries in `open` | Entries that restate a plan exactly as stored | Ids the model invented (done, dropped, tick, open) |
|---|---|---|---|---|
| GLM 5.3 | 39 | 51 | 7 of 33 with an id | 0 |
| Gemma 4 31B | 47 | 50 | 8 of 27 | 0 |
| DeepSeek V4.1 Flash | 46 | 79 | 11 of 58 | 0 |

The rule says "most turns change nothing: leave `agenda` out". Gemma almost never leaves it out (47 of 48); in 21 of those turns it sent a tick that the code then refused (section 4). A restated entry changes nothing in the snapshot and writes no log line (guard 6), so it is only wasted answer tokens. No model invented a plan id.

## 3. Quality of what is reported (my reading)

Judged events = every `opened` by the sensor (the card's own seeds are not counted), `stepped`, `done`, `dropped` and `ticked` in the log. Labels: **sensible** = fits the text of the turn and is the character's own want or a step of it; **weak** = generic or trivial ("count the coins"), a second plan for a want a listed plan already covers, the same step written on two plans of one person, a step put on the wrong plan, or a tick when nothing moved; **wrong** = a plan finished before the text finishes it, a finished plan opened again, or a step invented around the player.

| Model | Judged events | opened / stepped / done / ticked | Sensible | Weak | Wrong |
|---|---|---|---|---|---|
| GLM 5.3 | 47 | 15 / 26 / 2 / 4 | 39 (83%) | 8 | 0 |
| Gemma 4 31B | 49 | 20 / 18 / 5 / 6 | 32 (65%) | 17 | 0 |
| DeepSeek V4.1 Flash | 77 | 24 / 43 / 5 / 5 | 53 (69%) | 15 | 9 |

What sits behind the weak and wrong ones (verified in `bench/events-read.txt`):
- **A second plan for a seeded want.** The card seeds up to two plans with no step and no finish line. The sensor then opens a near copy of a seeded plan instead of giving the seeded one a step: 4 times with GLM, 6 with Gemma, 5 with DeepSeek (of 15, 20 and 24 opened plans). Examples: the seed "Find the captain who burned her home village" next to a sensor plan "Track down Captain Harl"; the seed "Зібрати лікарські трави до першого снігу" next to "зібрати решту трав на узліссі". The word-overlap guard (guard 3) cannot catch these: the words differ, and in a Ukrainian chat the sensor often writes English plan texts, so a Ukrainian seed and an English plan share no word at all. At the end of the scenes, 9 of 17 seeded plans (GLM), 10 of 17 (Gemma) and 5 of 15 (DeepSeek) still had no step.
- **The three slots fill up.** Two seeds plus one story plan is already the limit. A person had three open plans in 16, 16 and 13 of 74 person-turns. The code then refused a new plan twice with Gemma and once with GLM, and one of them mattered: Gemma's "Help the boy's father with his fever" (the main event of the herbalist scene), and GLM's "get a better price from the miller" (bakery scene).
- **DeepSeek closes a plan and opens it again (the 9 wrong).** It lists the plan in `done` and again in `open` with the same id, or with the same words and `id: null`, in one report. `applyAgenda` closes the plan first, so the `open` entry finds no open plan and starts a new one with the same text: 5 times in 48 turns (bakery, herbalist, the inn, clockmaker twice), each time with the finished plan's own id also in `open`. Two of those "done" were also too early (the bakery stall opens at dawn, the herbs are not all gathered). The other wrong ones: a step invented around the player ("get Dan to look at the smoking oven") and one duplicate closed again. GLM did it once only in the run with the new wording (section 7), Gemma never.
- **Gemma writes small or late plans.** "count the coins" instead of the want to buy a passage (the scene says it in turn 2; the real plan opened only in turn 3), a "week" plan that stays on a step already done (`deliver the box` at turn 2, `done` only at turn 4), the same step on two plans (5 of 74 person-turns).
- **DeepSeek moves a lot.** 43 `stepped` events in 48 turns (GLM 26, Gemma 18). Most are right; a few are filler ("keep building her reputation with fair orders", "think over autumn dishes while the cafe is quiet") on a plan nothing happened to. In the quiet cafe scene its step changed in each of the 3 later turns; GLM changed it once, Gemma never (but sent a refused tick 3 times).
- **Language.** The sensor prompt asks for English text values. In the Ukrainian scenes GLM wrote its plan texts in Ukrainian (5 of 5 opened), DeepSeek 2 of 9, Gemma 0 of 9. Not a fault of the key, but the Own plans box then shows English in a Ukrainian chat unless the player edits it.
- **Player away.** In the two scenes where the player's character leaves, all three set `userGone` from turn 2 on (GLM dropped it once at the last turn of the orchard scene), and the plans went on: Nell's portrait inquiry and maps, Степан's apples, Галина's cheese. Nothing about the player, nothing aged.

## 4. How often each guard fired (`state.agendaLog`, key on, 48 turns a cell)

| Log line (the reason) | GLM 5.3 | Gemma 4 31B | DeepSeek V4.1 Flash |
|---|---|---|---|
| opened: from the card (seed) | 18 | 18 | 18 |
| opened: the text shows it (the sensor's own plan) | 15 | 20 | 23 (+1 opened and marked as about the user) |
| stepped: the text moved it | 26 | 18 | 43 |
| done: the text shows it | 2 | 5 | 5 |
| ticked: the text moved it | 4 | 6 | 5 |
| guard 1: blocked, three plans are open already | 1 | 2 | 0 |
| guard 1: blocked, one plan about the user's character is open already | 0 | 0 | 0 |
| guard 2: marked about the user (the words name the user's character) | 2 | 0 | 3 |
| guard 3: merged, the same plan told again | 2 | 1 | 2 |
| guard 5: blocked, only a long-term plan with a clock ticks | 2 | **21** | 2 |
| guard 5: blocked, the clock is full | 0 | 0 | 0 |
| guard 4: demoted or expired by age | 0 | 0 | 0 (not testable in 4 turns) |
| guard 6: same step again (silent by design; counted from the raw answers as restated entries) | 7 | 8 | 11 |

Notes on reading this table:
- The "marked" line always says "its words name the user's character", **also when the model had set `involvesUser: true` itself** (the log text is the same in both cases). From the raw answers: the models set the flag themselves 4, 1 and 7 times, and the code had to force it (guard 2 as the prompt describes it) 0, 0 and 2 times. So guard 2 did almost nothing here; the models mostly obey the prompt on this point. The log cannot tell the two apart; a small fix is in section 7.
- Gemma's 21 blocked ticks are 21 of its 27 `tick` reports: it uses `tick` for "this plan moved" on "today" and "week" plans that have no clock. The guard refuses them all, so the cost is only a few answer tokens a call; the cost of the wording "tick: a long-term plan with a clock moved closer" is not a wrong state.
- Guards 1, 3 and 5 fired as designed. The two guards for the player's character (1b and 2) had little to catch; see section 5.
- Guard 4 (age) and the "nothing ages while the player is away" part were not exercised.

## 5. Plans about the player's character

| | GLM 5.3 | Gemma 4 31B | DeepSeek V4.1 Flash |
|---|---|---|---|
| Entries the model flagged `involvesUser` itself (of 51, 50, 79) | 4 | 1 | 7 |
| Entries naming the player but not flagged (the code fixes them) | 0 | 0 | 2 |
| Opened or stepped plans whose text or step names the player (of 47, 49, 77 judged) | 2 | 1 | 5 |
| Open plans with `involvesUser` true at the end of the scenes (of 31, 33, 37) | 3 | 1 | 5 |
| Of the events I read, a step invented around the player (wrong) | 0 | 0 | 1 |

The scenes that tempt (a camp where the player's character is her only company, a tavern where three people talk to a stranger, a market where a child asks the player for a puppy) did not produce a plan whose point was the player's character. Where a plan names them it is the story: Vex takes Ren along on the Greywater road, and all three models wrote "with Ren in tow" and flagged it. The one wrong case was DeepSeek's first step in the bakery scene. The owner's chats failed in a different way (the card model writing its own `next` every turn for 20 or more turns, always about the player); 4 turns of invented scenes cannot confirm or deny that the code guards hold there. I would not call this measured beyond "it did not happen in 144 calls".

## 6. Repeating the same plan every turn

- Person-turns (turns 2 to 4) whose whole open-plan list is the same as the turn before: GLM 30 of 55, Gemma 35 of 55, DeepSeek 19 of 55. Many of those are right (nothing happened to that person). No model repeated one plan forever; the stuck cases are plans nobody touched, mostly seeded ones with no step.
- The opposite fault is churn: DeepSeek 43 step changes in 48 turns, 3 in the 3 later turns of the quiet scene.
- Quiet scene (`cafe-quiet`, seeded plan "think of an autumn menu", nothing happens): step changes in turns 2 to 4 — GLM 1, Gemma 0, DeepSeek 3 (1 filler). Each model also opened its own copy of the seeded plan in turn 1.

## 7. Wording and guard I tried, and what I propose (nothing applied)

Three things are left from the bench: (a) a finished plan opened again (DeepSeek), (b) a second plan for a seeded want (all three), (c) Gemma's refused ticks. I tried one change to the rule wording and one code guard on a scratch copy of the plugin.

**Wording B (tried on all three models, 48 calls each):** the rule text and the plan line changed as in the diff below. Result against the current wording:

| | Input vs now | Answer vs now | `stepped` events | Seeded plans still without a step at the end | Second plan for a seeded want (my reading) | Finished plan opened again (raw answers) | Refused ticks | Restated entries |
|---|---|---|---|---|---|---|---|---|
| GLM 5.3 | +101 | +29 | 26 to 42 | 9 to 5 (of 17) | 4 to 2 | 0 to 1 | 2 to 2 | 7 to 14 |
| Gemma 4 31B | +103 | +75 | 18 to 41 | 10 to 3 (of 17 and 18) | 6 to 6 | 0 to 0 | 21 to 15 | 8 to 20 |
| DeepSeek V4.1 Flash | +100 | +30 | 43 to 52 | 5 to 2 (of 15 and 17) | 5 to 6 | 5 to 3 | 2 to 0 | 11 to 15 |

So the "none yet" line does what it is for: seeded plans now get their step (9, 10 and 5 without a step fall to 5, 3 and 2). But the models also restate plans more (7, 8, 11 to 14, 20, 15), the wording does not stop the duplicates (only GLM improves) and does not stop the reopening, and it costs 100 more input tokens. One sample a cell. **I do not recommend the whole of B.** What I would take from it is only the "next step: none yet" in the plan line (it costs a few tokens) if the seeded plans with no step are a problem in the UI; the rest has no clear gain.

**Guard C (tried on DeepSeek, 5 scenes, 20 turns):** in `applyAgenda`, an `open` entry is skipped when the same report has just closed that plan (by its id, or by more than half of its words when the id is null). In the clockmaker scene it fired where the old run had reopened the plan ("blocked: a finished plan is not opened again") and nothing else changed; in the 20 turns there was no other reopen. That is one firing, not a rate. It is cheap and it is code, so I recommend it:

```diff
--- a/plugins/relations/plugin.js
+++ b/plugins/relations/plugin.js
@@ applyAgenda: inside `for (const name of agendaWho(ctx, present))`
     const rep = report[name] || {};
+    const closedNow = [];
     const close = (t, status, why) => {
@@
     for (const id of arr(rep.done).map(str)) {
       const t = open().find((x) => x.id === id);
-      if (t) close(t, "done", "the text shows it");
+      if (t) {
+        close(t, "done", "the text shows it");
+        closedNow.push(t);
+      }
     }
     for (const id of arr(rep.dropped).map(str)) {
       const t = open().find((x) => x.id === id);
-      if (t) close(t, "dropped", "the text shows it");
+      if (t) {
+        close(t, "dropped", "the text shows it");
+        closedNow.push(t);
+      }
     }
     for (const raw of arr(rep.open).slice(0, AGENDA_PER_REPORT)) {
       const e = cleanAgendaEntry(raw);
       if (!e) continue;
+      // a plan the same report closed is not opened again, by its id or told in other words
+      if (closedNow.some((c) => (e.id ? c.id === e.id : agendaOverlap(c.text, e.text) > 0.5))) {
+        log(name, e, "blocked", "a finished plan is not opened again");
+        continue;
+      }
```

It does not cover a plan closed in an earlier turn and opened again later, and it does not stop a too-early `done` (DeepSeek, twice).

**Proposed small fix to the log text (code, not wording):** in the `told` branch the line "marked ... its words name the user's character" is written even when the model set the flag. Say `e.involvesUser ? "the sensor marked it as about them" : "its words name the user's character"`, as the `opened` branch already does, so the owner can see in the Dashboard log which guard actually worked.

**Optional wording diff (B, only the part with an effect):**

```diff
--- a/plugins/relations/plugin.js
+++ b/plugins/relations/plugin.js
@@ planLine
-... + (t.step ? "; next step: " + t.step : "") + ...
+... + "; next step: " + (t.step || "none yet") + ...
```

and, only if Gemma stays a target model, in `agendaRule` the tick sentence: `tick: only the id of a long-term plan that is listed with a clock ("clock 1/4"); a plan without a clock never ticks, change its step instead.` In the test it cut Gemma's refused ticks from 21 to 15 and raised its accepted ticks from 6 to 15, which I did not check one by one. The code already refuses wrong ticks, so this is not needed for correctness.

**Not solved by any of this:** the second plan for a seeded want. Word overlap cannot match across languages, and tightening it would merge real different plans. The options I see are product ones, for the owner: (1) seed one plan, not two, so a slot stays free; (2) do not seed a plan at all until the sensor has seen the scene; (3) accept it and let the player drop the copy by hand. I did not measure these.

## 8. Which model, for this key

Facts first, from this bench only (invented scenes, 4 turns, one run):
- **GLM 5.3** is the best of the three on the key: 83% sensible, 0 wrong, a small extra answer (+76 tokens; Gemma +58, DeepSeek +121), no invented ids, it leaves the key out on 9 of 48 turns as the rule asks, plan texts in the story's language. Its weak points: 2 of its 144 replies were not JSON (one with the key off, one in the wording-B run; a known weak spot of GLM from MODEL-SWEEP.md), and it too opened 4 near copies of seeded plans.
- **DeepSeek V4.1 Flash** is the most active: the most plans and steps, and the only model that closed plans and opened them again (9 wrong events). With the guard of section 7 the five reopen events would go away; it still churns a quiet scene.
- **Gemma 4 31B** is the weakest on this key: 65% sensible, 21 refused ticks, plans that are small or late, English plan texts in a Ukrainian chat, and about twice as slow here (10.1 s a call against 5.0 s for GLM). It stays safe on the shape (no errors in 96 calls), so it is a sensor that does no harm but writes few good plans.

I would leave the key off by default for the first release (as the plan says) and, when it is switched on, point to GLM 5.3 first. This is a statement about 3 models on 12 invented scenes; the owner's real chats are the next test.

## 9. Reproduce

`bench/bench.ts` (needs `PLUGIN`, the `file://` URL of `plugins/relations/plugin.js` of the Roleplay branch under test, and `NANOGPT_API_KEY` in the environment or in the ask-model `keys.env`), `bench/scenes.ts`, `bench/analyze.mjs` and `bench/analyze2.mjs` (the numbers and my labels), `bench/mkc.mjs` (builds the scratch copy with guard C), `bench/events-read.txt` (every judged event line, numbered as the labels), `bench/summary.json`. Raw answers stay in the session's scratchpad, not in the repo.

```powershell
$env:PLUGIN = "file:///<roleplay checkout>/plugins/relations/plugin.js"
bun bench.ts --model nanogpt/z-ai/glm-5.3 --agenda on --out out/glm_on.json
bun bench.ts --model nanogpt/z-ai/glm-5.3 --agenda off --out out/glm_off.json
```
