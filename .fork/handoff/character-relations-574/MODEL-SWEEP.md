# Dashboard sensor: model sweep (2026-12-02)

What this is: a one-day measurement of cheap models as the Roleplay "Dashboard sensor" (one call after every reply, JSON answer,
default limit 3000 answer tokens, about 4.4k input tokens), as alternatives to DeepSeek.

## What is measured and what is not

Measured (verified, today, 2026-12-02, from this machine):
- The repo's own pair-events bench (`scripts/pair-events-bench.ts`): 12 invented scenes, the sensor's default prompt + output shape, temperature 0.3, `max_tokens` 3000. Screening: 2 runs a scene (16 "want" calls, 8 "quiet" calls). Finalists: 3 runs a scene (24 "want" calls, 12 "quiet" calls).
- A second small test of general quality: 8 invented scenes with hand labels, 2 runs each (16 calls a model). It is 8 scenes written by me, not a corpus; one failed label is 1 or 2 calls out of 16. Treat differences of 1 or 2 as noise.
- Latency: seconds per call as seen from this machine at the time (one day, one network, providers' load changes by the hour). Average of answered calls.

Not measured (guessed or unknown):
- Real chats: no private data was used or sent. Long or multilingual (Ukrainian) chats, bigger event vocabularies and the real previous state with journals are not covered: the bench uses only the event id `other` plus the pair events.
- The pair-events score is one rule of the sensor. DeepSeek V4.1 Flash itself reports the right pair event in only 12 of 24 wanted calls here, so a model below 50% is not "broken", just less eager.
- Nothing was run on OpenRouter: `OPENROUTER_API_KEY` is empty in keys.env (length 0). Nothing was run on Gemini.
- Prices are the public list prices read from the providers' `/models` endpoints today. NanoGPT's subscription list carries no prices (included in the subscription).

How the runs were made: the repo bench prints neither empty answers, answer length nor time, and has no timeout, so I ran a patched copy of it (same scenes, same prompt construction, same scoring, plus counters and a 150 s per-call timeout). Nothing in the repos was edited or committed. Scripts and raw outputs are in the session scratchpad:
`D:\Hermes\tmp\claude\3fd3940aeb82269e\bb509903-9abd-4266-a60d-75865c49ded0\scratchpad` (`bench2.ts`, `quality.ts`, folders `screen`, `screen2`, `final`, `quality`).

## Exclusions (owner's decision, not tested)

GLM 5.3 Flash (burns tokens on reasoning), every MiMo model (slow to respond at providers), every MiniMax model (recent prompt leak). DeepSeek models are the baseline; DeepSeek V4.1 Flash is in the tables once as the reference row.

## Candidates

All text-capable, context at least 16k (all have 128k or more). "sub" = included in the NanoGPT subscription (no price shown there); the price column is the public list price per 1M tokens, input / output, for reference.

| Provider / id | Public price in / out | Class | Why a candidate |
|---|---|---|---|
| nanogpt/deepseek/deepseek-v4.1-flash | 0.106 / 0.513 (Nous), 0.051 / 0.567 (OpenRouter) | sub (reference) | the baseline |
| nanogpt/google/gemma-4-31b-it | 0.20 / 0.40 (Nous, OpenRouter); OpenRouter also lists `google/gemma-4-31b-it:free` | sub | asked for by name |
| nanogpt/google/gemma-4-26b-a4b-it | 0.09 / 0.30 (Nous) | sub | smaller Gemma 4 |
| nanogpt/qwen/qwen3.8-27b | 0.06 / 1.96 (Nous) | sub | Qwen, non-thinking variant |
| nanogpt/qwen/qwen3.8-flash | 0.15 / 0.47 | sub | Qwen flash |
| nanogpt/qwen/qwen3.6-35b-a3b | 0.10 / 0.89 | sub | small active size, expected to be fast |
| nanogpt/qwen/qwen3-235b-a22b-instruct-2507 | 0.14 / 0.80 | sub | big non-thinking Qwen instruct |
| nanogpt/qwen/qwen3-next-80b-a3b-instruct | 0.10 / 1.10 | sub | non-thinking Qwen instruct |
| nanogpt/mistralai/mistral-small-4-119b-2603 | 0.15 / 0.60 (Small 2603) | sub | Mistral Small family |
| nanogpt/openai/gpt-oss-120b | 0.024 / 0.15 | sub | GPT-OSS |
| nanogpt/inclusionai/ling-3.1-flash | 0.075 / 0.225 | sub | non-thinking "flash" by name |
| nanogpt/tencent/hy4-flash | 0.07 / 0.28 | sub | flash model |
| nanogpt/meta/muse-spark-1.3-contributor | 0.10 / 0.20 (OpenRouter) | sub | Muse Spark; NOTE it trains on its inputs |
| nanogpt/nvidia/nemotron-3.5-lightning | 0.05 / 0.16 | sub | Nemotron, fast |
| nanogpt/moonshotai/kimi-k2.6 | 0.65 / 3.41 (Nous) | sub | Kimi |
| nanogpt/meituan/longcat-2.5-preview | free on the old Nous list; gone from Nous today | sub | LongCat |
| nanogpt/meta-llama/llama-4-maverick | 0.35 / 1.00 | sub | Llama |
| nanogpt/z-ai/glm-5.3 | 0.91 / 2.86 (Nous), 0.07 / 1.40 (OpenRouter) | sub | full GLM 5.3 (not the excluded Flash) |
| nous/anthropic/claude-haiku-5.5 | 0.08 / 0.40 (Nous) | paid | cheap paid option |
| nous/openai/gpt-6-luna | 0.08 / 0.40 (Nous) | paid | cheap paid option |

Not usable today (one line each):
- `nous/upstage/solar-mini4:free`: HTTP 400 "missing tags" on every call (the known quirk of the Nous free models). `nous/stepfun/step-3.7-flash:free` is on the same list; I did not try it because the skill notes the same error.
- Nous free list today holds only those two. The old free LongCat is no longer on Nous (LongCat 2.5 preview exists on NanoGPT, see below).
- OpenRouter free models (`google/gemma-4-31b-it:free`, `nvidia/nemotron-3.5-lightning:free`, ...) exist in the list but could not be tried: no OpenRouter key.
- Nous balance: calls to Nous started answering HTTP 402 "Insufficient available credits" at the end of my runs. I made roughly 100 answered Nous calls (Haiku 5.5 and GPT-6 Luna) worth about 0.08 USD at list price, so I may have used the last cents, or the balance was already almost empty; I cannot see it. This stopped the Haiku quality test (below).

## Screening (pair-events bench, 2 runs a scene)

"Right" = runs that reported the right pair event, out of 16 wanted calls. "False" = pair events that were not allowed for the scene. "User" = rows where the user's character was put into pairEvents. "Bad id" = event ids outside the list. "Cut" = answers stopped by the 3000-token limit. s/call = average of answered calls.

| Model | Right /16 | False | User | Bad id | Empty / cut | s/call | Answer tokens avg | Remark |
|---|---|---|---|---|---|---|---|---|
| deepseek-v4.1-flash (ref) | 9 | 0 | 0 | 0 | 0 / 0 | 3.9 | 384 | |
| gemma-4-31b-it | 9 | 1 | 1 | 0 | 0 / 0 | 7.3 (max 28.7) | 383 | |
| gemma-4-26b-a4b-it | n/a | n/a | n/a | n/a | 0 / 0 | about 42 | 500-600 | 21 calls in the 15 min cap, then stopped; not scored |
| qwen3.8-27b | 3 | 0 | 0 | 0 | 0 / 0 | 3.3 | 612 | |
| qwen3.8-flash | n/a | n/a | n/a | n/a | 5 of 5 cut | 37 | 3000 | thinks first; stopped by me after 5 calls |
| qwen3.6-35b-a3b | 9 | 1 | 1 | 1 | 0 / 0 | 2.3 | 359 | fastest |
| qwen3-235b-a22b-instruct-2507 | 4 | 2 | 2 | 1 | 0 / 0 | 8.0 | 283 | |
| qwen3-next-80b-a3b-instruct | 6 | 5 | 4 | 2 | 1 / 0 | 5.5 | 482 | noisy |
| mistral-small-4-119b-2603 | 1 | 0 | 0 | 0 | 0 / 0 (1 partial JSON) | 3.0 | 352 | |
| gpt-oss-120b | n/a | n/a | n/a | n/a | 10 of 21 cut | 40 | up to 3000 | 21 of 24 calls in 15 min; not scored |
| ling-3.1-flash | n/a | n/a | n/a | n/a | 5 of 5 cut | 32 | 3000 | thinks first; stopped by me |
| hy4-flash | n/a | n/a | n/a | n/a | 6 of 6 cut | 20 | 3000 | thinks first; stopped by me |
| longcat-2.5-preview | n/a | n/a | n/a | n/a | 3 of 3 cut | 59 | 3000 | thinks first; stopped by me |
| muse-spark-1.3-contributor | 16 | 1 | 0 | 0 | 0 / 0 | 6.4 | 1107 (about 920 of it reasoning) | trains on inputs |
| nemotron-3.5-lightning | 0 | 0 | 0 | 0 | 0 / 0 | 2.2 | 453 | reports no pair event at all |
| kimi-k2.6 | 6 | 1 | 1 | 0 | 0 / 0 | 10.4 (max 45.7) | 261 | |
| llama-4-maverick | 6 | 2 | 2 | 0 | 0 / 0 | 5.0 | 269 | |
| z-ai/glm-5.3 | 13 | 0 | 0 | 0 | 0 / 0 | 3.0 | 368 (about 78 reasoning) | |
| nous/claude-haiku-5.5 | 16 | 0 | 0 | 0 | 0 / 0 | 6.1 | 957 (about 650 reasoning), input 5717 | |
| nous/gpt-6-luna | 14 | 2 | 0 | 0 | 0 / 0 | 9.7 (max 17.3) | 1027 (about 860 reasoning) | |

A model that "thinks first" (every row marked cut) returns nothing usable at the default 3000-token limit: the same failure as GLM Flash, so they are out. For models stopped by me, the first calls were all cut, so I did not spend the 15 minutes.

Whole-bench wall time (24 calls, one after another): deepseek 94 s, qwen3.6-35b 55 s, nemotron 53 s, mistral 73 s, glm-5.3 72 s, qwen3.8-27b 79 s, haiku 147 s, muse 155 s, gemma-31b 175 s, kimi 249 s, luna 234 s.

## Finalists (3 runs a scene) with cost per call

Finalists: the best by screening (GLM 5.3, Claude Haiku 5.5, Muse Spark 1.3 Contributor, Qwen 3.6 35B A3B) plus Gemma 4 31B (asked for), plus DeepSeek V4.1 Flash as the reference. GPT-6 Luna was fifth by screening; left out for slowness, two false alarms and the empty Nous balance.

Pair-events bench, 3 runs (24 wanted calls, 12 quiet calls):

| Model | Right /24 | False alarms | User rows | Bad id | Quiet scenes with anything | Empty | s/call (max) | Input tokens | Answer tokens avg (max) |
|---|---|---|---|---|---|---|---|---|---|
| deepseek-v4.1-flash (ref) | 12 | 1 | 1 | 0 | 1/12 | 0 | 3.3 (5.8) | 4367 | 366 (862) |
| gemma-4-31b-it | 12 | 1 | 1 | 0 | 0/12 | 0 | 6.0 (17.0) | 4450 | 388 (604) |
| z-ai/glm-5.3 | 19 | 0 | 0 | 0 | 0/12 | 0 | 3.2 (6.8) | 4355 | 357 (845) |
| qwen3.6-35b-a3b | 19 | 1 | 1 | 1 | 2/12 | 0 | 1.9 (3.2) | 4438 | 388 (718) |
| muse-spark-1.3-contributor | 24 | 0 | 0 | 0 | 0/12 | 0 | 6.0 (11.9) | 4346 | 1059 (2289) |
| nous/claude-haiku-5.5 | 20 | 0 | 0 | 1 | 1/12 | 0 | 6.3 (10.1) | 5717 | 1027 (1665) |

No finalist returned an empty answer or hit the 3000 limit. The answers of Muse, Haiku and Luna include reasoning tokens (the provider counts them in the answer); they stayed under 2300.

General sensor quality, 8 invented scenes, 2 runs each = 16 calls (what was scored: "present" list as the full list, or the previous list when the key is missing, minus anyone in `struck`, the user ignored; outfit/holding change caught (14 calls carry this label); thread opened (4 calls) and resolved (4 calls); an event with the user as a party where the scene has one (4 calls); user never inside pairEvents):

| Model | Valid JSON | Present list right | Outfit/holding change caught | Thread opened | Thread resolved | User event reported | User in pairEvents | s/call | Answer tokens avg |
|---|---|---|---|---|---|---|---|---|---|
| deepseek-v4.1-flash (ref) | 16/16 | 13/16 | 12/14 | 4/4 | 4/4 | 4/4 | 0 | 2.6 | 360 |
| gemma-4-31b-it | 16/16 | 16/16 | 14/14 | 4/4 | 4/4 | 2/4 | 0 | 6.9 | 454 |
| z-ai/glm-5.3 | 16/16 | 16/16 | 10/14 | 4/4 | 4/4 | 4/4 | 0 | 3.6 | 365 |
| qwen3.6-35b-a3b | 16/16 | 16/16 | 8/14 | 4/4 | 4/4 | 3/4 | 0 | 3.3 | 698 |
| muse-spark-1.3-contributor | 16/16 | 15/16 | 13/14 | 3/4 | 4/4 | 4/4 | 0 | 6.2 | 1123 |
| nous/claude-haiku-5.5 | not measured | | | | | | | | the Nous balance ran out after 3 of 16 calls (HTTP 402); those 3 were valid JSON |

Notes from reading outputs (one run, Qwen): it listed the user's character in `present`, put "wearing a leather apron" into `condition` instead of `outfit`, and invented an event from the user's own narration. That is why its change score is the lowest; the JSON itself was always valid.

Cost per sensor call = input tokens x input price + 700 answer tokens x output price (the 700 you suggested; the measured averages above are lower for non-reasoning models, about 360-450, higher for reasoning ones, about 1000-1100). Prices are the Nous / OpenRouter list prices from today.

| Model | Class | Cost per call (700 answer tokens) | With the measured answer length |
|---|---|---|---|
| glm-5.3 | subscription | subscription (list price 0.91 / 2.86 would be about 0.0060) | subscription |
| gemma-4-31b-it | subscription | subscription (list 0.20 / 0.40 would be about 0.0012) | subscription |
| qwen3.6-35b-a3b | subscription | subscription (list 0.10 / 0.89 would be about 0.0011) | subscription |
| muse-spark-1.3-contributor | subscription | subscription (list 0.10 / 0.20 would be about 0.0006) | subscription |
| deepseek-v4.1-flash (ref) | subscription | subscription (list 0.106 / 0.513 would be about 0.0008) | subscription |
| claude-haiku-5.5 | paid only | about 0.00074 USD (5717 x 0.08 + 700 x 0.40 per million) | about 0.00087 with the 1027 measured answer tokens |

## Recommendation

Facts first: of everything tried, only a few non-DeepSeek models both gave valid JSON within the limit and were as good as DeepSeek on this bench.

For subscription use (nothing extra to pay), in this order:
1. **GLM 5.3 (full, `z-ai/glm-5.3`)**: pair events 19/24 against DeepSeek's 12/24, no false alarms, never put the user into a pair event, 3.2 s a call, answers about 360 tokens (a little reasoning, about 80 tokens, never cut). Valid JSON, present list, threads and user events all clean in the general test. Weakest spot: outfit/holding changes (10/14 against 12/14 for DeepSeek and 14/14 for Gemma). It is the best all-round alternative here. Not to be confused with the excluded GLM 5.3 Flash: different model, different behaviour.
2. **Gemma 4 31B (`google/gemma-4-31b-it`, NanoGPT)**: the most faithful to the JSON shape in the general test (present 16/16, outfit/holding 14/14, threads 8/8), no empty answers, about 390 answer tokens, no reasoning. Costs: about twice as slow (6-7 s, with a tail up to 17-29 s), pair events 12/24 like DeepSeek, one case where the user was put into a pair event in 36 calls, and it missed the user as a party of an event in 2 of 4 calls. A good second choice, and a safe one on shape. The OpenRouter free route (`google/gemma-4-31b-it:free`) exists but is untested (no key) and free routes may log.
3. **Qwen 3.6 35B A3B**: the fastest (about 2-3 s), pair events 19/24, but sloppy on the shape (user in `present`, wrong field for an outfit, invented events, 8/14 changes, 2 of 12 quiet scenes noisy, one id outside the list). Only if speed is the one thing that matters and the plugin's cleaning step is trusted.

For paid use (outside the subscription):
- **Claude Haiku 5.5** (Nous, 0.08 / 0.40): pair events 20/24 with 0 false alarms and 0 user rows; about 6 s a call; about 0.0009 USD a call; it reasons about 650-725 tokens a call (bounded, never cut). General quality not measured (balance ran out). It needs a Nous top-up to be used at all today.
- GPT-6 Luna (same price): 14/16 in screening, but two false alarms and 9.7 s a call. Not recommended over Haiku.

Free: nothing usable was found today. The Nous `:free` models answer 400 "missing tags" (the one tried), and the OpenRouter free models could not be tested without a key. So "free" remains untested rather than "no".

Use only with care:
- **Muse Spark 1.3 Contributor**: best score (24/24, 0 false alarms) but it trains on its inputs and reasons about 870 tokens a call. The sensor's input is the user's chat. Fine for the owner's own invented tests, not for anyone's real roleplay. I would not ship it as a sensor default.

Avoid, with the reason:
- Thinking-first, so the default 3000 tokens return nothing: Qwen 3.8 Flash, Ling 3.1 Flash, Hy4 Flash, LongCat 2.5 preview, GPT-OSS-120B (about half of its calls were cut and the rest took up to 131 s).
- Gemma 4 26B A4B: about 42 s a call on NanoGPT today (24 calls did not finish in 15 minutes). The speed may be a bad day at the provider; I did not retry.
- Nemotron 3.5 Lightning: fast and always valid but reported 0 of 16 pair events, so it will never say "kiss" or "betrayal". Mistral Small 4: 1 of 16. Qwen 3.8 27B: 3 of 16. These are "quiet" models, usable only if pair events do not matter.
- Qwen3 Next 80B instruct: 5 false alarms, 4 user rows, 2 ids outside the list, one empty answer. Qwen3 235B instruct and Llama 4 Maverick: user rows and false alarms. Kimi K2.6: 10 s a call with spikes to 46 s, 6 of 16.

## Open points for the owner

- Nous balance looks empty (HTTP 402). Top it up if Haiku 5.5 or any other paid Nous model is wanted.
- OpenRouter key in keys.env is empty: the free OpenRouter models (Gemma 4 31B free, Nemotron free) were not tested.
- If GLM 5.3 becomes the sensor on a long run, it would be worth one real-chat check of its outfit/holding handling, since that is its weakest label here.
- A longer test (more scenes, Ukrainian text, the real event vocabulary) would be the next step before any default changes; this sweep is 2-3 runs of invented scenes on one day.

## Round 2 (2026-12-02, same day, a few hours later)

Owner's follow-up: MiMo and MiniMax stay excluded. Same method as round 1: the pair-events bench (patched scratchpad copy, 3 runs a scene, `max_tokens` 3000, temperature 0.3) and the 8 invented labelled scenes (this time 3 runs each = 24 calls a model, so the numbers are not comparable one to one with round 1's 16 calls). Models ran one after another; the GLM 5.3 row was rerun in the same hour as the others, because it is in the subscription and costs nothing extra. Raw outputs: scratchpad folder `round2` (same path as in round 1).

Where each model was reached:
- Gemma 4 31B (`google/gemma-4-31b-it`), GLM 5.2 (`z-ai/glm-5.2`) and GLM 5.3 (`z-ai/glm-5.3`): NanoGPT subscription list, no cost.
- Claude Haiku 5.5: NOT in the NanoGPT subscription list. It is in the NanoGPT pay-per-use list (`anthropic/claude-haiku-5.5`, list price 0.10 in / 0.50 out per 1M tokens) and was called through the `nanogpt-paid` endpoint, which spends balance. The Nous route used in round 1 is out of credits. OpenRouter was not used (no key).
- GLM 5.2 also has a `:thinking` variant on NanoGPT; only the plain id was tested.

Spend of this round (estimate from usage tokens x list price, not read from the NanoGPT balance): Haiku 5.5 used 205,752 + 142,335 = 348,087 input tokens (0.035 USD) and 46,871 + 27,968 = 74,839 answer tokens (0.037 USD), about 0.07 USD in total, 60 calls. That is under the 0.50 USD cap; no paid call was stopped early. Everything else was subscription.

### Pair-events bench, 3 runs (24 wanted calls, 12 quiet calls)

| Model | Right /24 | False alarms | User rows | Bad id | Quiet scenes with anything | Empty | Cut at 3000 | s/call p50 (max) | Input tokens | Answer tokens avg (max) |
|---|---|---|---|---|---|---|---|---|---|---|
| gemma-4-31b-it | 15 | 0 | 0 | 0 | 0/12 | 0 | 0 | 5.5 (11.2) | 4450 | 405 (626) |
| z-ai/glm-5.2 | 12 | 1 | 1 | 0 | 1/12 | 0 | 0 | 2.9 (5.3) | 4349 | 403 (742) |
| z-ai/glm-5.3 | 21 | 1 | 1 | 1 | 2/12 | 0 | 0 | 3.0 (6.7) | 4355 | 347 (749), about 90 of it reasoning |
| claude-haiku-5.5 (NanoGPT paid) | 20 | 1 | 1 | 1 | 2/12 | 0 (3 answers were partial JSON) | 2 | 15.7 (54.4) | 5715 | 1302 (3000) |

For reference, round 1 with 3 runs: DeepSeek V4.1 Flash 12/24, Gemma 4 31B 12/24, GLM 5.3 19/24, Haiku 5.5 on Nous 20/24. So Gemma's pair score moved from 12 to 15 between two samples of the same model, and GLM 5.3's false alarms from 0 to 1: this is the size of the noise, about 3 calls out of 24.

### General quality, 8 invented scenes, 3 runs = 24 calls

Scoring as in round 1 (present list, outfit/holding change on 21 of the 24 calls, thread opened 6 calls, thread resolved 6 calls, user as a party of an event 6 calls).

| Model | Valid JSON | Present right | Change caught | Thread opened | Thread resolved | User event | User in pairEvents | s/call p50 (max) | Answer tokens avg |
|---|---|---|---|---|---|---|---|---|---|
| gemma-4-31b-it | 24/24 | 24/24 | 21/21 | 6/6 | 6/6 | 6/6 | 0 | 6.6 (13.2) | 458 |
| z-ai/glm-5.2 | 24/24 | 22/24 | 19/21 | 6/6 | 6/6 | 6/6 | 0 | 2.8 (4.4) | 435 |
| z-ai/glm-5.3 | 23/24 | 22/24 | 18/21 | 6/6 | 6/6 | 5/6 | 0 | 3.3 (5.3) | 379 |
| claude-haiku-5.5 (NanoGPT paid) | 24/24 | 24/24 | 21/21 | 6/6 | 6/6 | 3/6 | 0 | 10.0 (55.8) | 1165 |

Where the misses were: GLM 5.2 lost the present list in one scene (ring-returned, 2 of 3 runs). GLM 5.3 returned one answer that was not valid JSON (scene rope-taken, run 0, 370 answer tokens, so not a length cut) and missed some outfit/holding changes. Haiku 5.5 never reported the user's own action as an event in the rope scene (0 of 3), though it did in the promise scene (3 of 3).

Both rounds together for the two subscription models (the same prompts, different hours):
- Gemma 4 31B: pair events 27/48, valid JSON 40/40, present 40/40, outfit/holding 35/35, threads 20/20, user event 8/10.
- GLM 5.3: pair events 40/48, valid JSON 39/40, present 38/40, outfit/holding 28/35, threads 20/20, user event 9/10.

### Cost per sensor call (list price, 700 answer tokens as in round 1)

| Model | Class | Cost per call | With the measured answer length |
|---|---|---|---|
| gemma-4-31b-it | subscription | free (list 0.20 / 0.40 would be about 0.0012 USD) | free |
| z-ai/glm-5.2 | subscription | free (NanoGPT pay-per-use list 0.53 / 1.79 would be about 0.0036 USD) | free |
| z-ai/glm-5.3 | subscription | free (NanoGPT pay-per-use list 0.60 / 1.10 would be about 0.0034 USD) | free |
| claude-haiku-5.5 | pay-per-use only | about 0.00092 USD (5715 x 0.10 + 700 x 0.50 per million) | about 0.0012 USD with the 1165 to 1302 measured answer tokens |

### What changed against round 1 and what is still unknown

- Haiku 5.5 on NanoGPT pay-per-use behaves differently from Haiku 5.5 on Nous: p50 15.7 s instead of 6.3 s, two answers stopped at the 3000-token limit (both in the "betrayal" scene) and about 1300 answer tokens a call instead of about 1000. I do not know why (a different reasoning setting at the route is a guess). Its general quality is now measured and is as good as Gemma's, except for the user event in one scene. As a sensor on this route it is slow and it is not free; I would not choose it.
- Gemma's long latency tail from round 1 (up to 29 s) did not repeat in this round: max 11.2 s on the bench and 13.2 s in the general test, 60 calls. Provider load varies by the hour, so this says the tail is not constant, not that it is gone.
- GLM 5.2 is no better than DeepSeek on pair events (12/24, the same as DeepSeek in round 1) and is not better than 5.3 on shape. It is the fastest of the four (about 3 s) and clean in the general test, but I see no reason to prefer it to GLM 5.3.
- Still true as in round 1: invented scenes only, no Ukrainian, no real event vocabulary, one day.

### Recommendation for a subscription user, as the sensor default

Default: **Gemma 4 31B** (`google/gemma-4-31b-it` on NanoGPT). In two rounds it was the cleanest on the part of the sensor that every chat needs: valid JSON in 40/40, present list 40/40, outfit and holding changes 35/35, threads 20/20, no empty answer, no cut, no user in pair events in the 60 calls of this round. Price for that: about 6 s a call (p50 5.5 to 6.6 s, max 13 s in this round) and fewer pair events than GLM 5.3 (27/48 against 40/48; the same level as DeepSeek).

Second choice, when speed or pair events matter more: **GLM 5.3**, about 3 s a call and the most sensitive to pair events (40/48), but less tidy: one invalid JSON in 40 general calls, outfit and holding changes 28/35, and in this round one false alarm, one user row and one id outside the list in 36 bench calls.

Not as a default: GLM 5.2 (no gain over 5.3) and Haiku 5.5 via NanoGPT pay-per-use (slow, not free, answers cut twice in 36 calls).
