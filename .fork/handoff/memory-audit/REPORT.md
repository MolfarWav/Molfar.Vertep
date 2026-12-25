# Roleplay memory: audit and what to borrow (2026-12-24)

Audited: Roleplay `82735ea` (4.207.0). Read only, no app code changed. Live records: the owner's workspace on the desktop
(app 4.204.0), 77 chats with a story record, 1707 active facts. Only counts are written here, no story text.

How to read the proof column: **live** = seen in the real records; **stand** = a script ran the real plugin code on made-up
data; **code** = read only. "Default" says whether a new install with default settings can meet it.

Issues: #689 (A, fixed in Roleplay 4.209.1), #690 (B, fixed in Roleplay 4.209.1), #691 (C), #692 (D), #693 (E), #694 (what to borrow).

## Verdict
The core works. In the 77 live chats every message that left the prompt is held by a chapter (0 lost, 0 scenes waiting,
0 gaps), vectors are present for nearly every ranked item (one chat has none for its 75), budgets are never exceeded, the token reserve matches,
and filtering by who knows a fact holds in the paths that were run. What fails is **time and change**: the record does not
know when some facts were true, does not follow edits of old messages, and a branch does not carry the Dashboard. The
second weak place is the edge of the window in the default "fit" mode.

## Findings

### A. The record tells the model that old facts are the newest (fix first)
The facts block says "listed oldest first; where two disagree, the later one is true now" (`FACT_ORDER`). The order is wrong in three cases:

| Case | Where | Live |
|---|---|---|
| A Dashboard note or lie that became a fact is saved with `src: {from: null, to: null}`; a fact with no place is shown **last** | `moveNotes`, `moveLies`, `inTime` in `buildInsert` | 197 of 1707 active facts, 11 of 55 chats with facts; up to 57 of 172 and 50 of 128 in long chats |
| A merged fact takes the place of its **first** part | `mergeFacts` | 61 of 137 placed merges stand before their newest part, 12 messages too early on average |
| A rewritten fact keeps its old place | `applyRisky`, `applyQuiet`, proposals route | 38 accepted rewrites |

So a note of 30 or more turns ago ("X is inside the shop now") closes the list as the present truth. Stand: "Aria trusts Taras,
no longer afraid" is followed by the older "Aria is afraid of Taras". The same missing place makes a **branch** receive
facts learned after the branch point (`forkFrom` copies facts without `src.to`), and moved facts never roll back on a swipe or delete.

Fix: a moved note takes its own `src` message (the note has it; 158 of 161 live moved notes can still be placed that way), a merge takes the
place of its newest part, a rewrite records where it was rewritten, a fact with no place goes **first**. A one-time migration places old facts.

Effect on a model: see "Measured" below.

### B. Long chats in "fit" mode: a stretch of the story is in neither the history nor the chapters (default)
| Case | Proof |
|---|---|
| The window cut falls inside a scene. `chaptersBeforeCut` takes only chapters that end before the cut, so the start of that scene is nowhere, although its chapter exists. 200 messages: 6, 15, 2 and 19 messages lost at windows of 8k, 9k, 12k, 16k. The chat shows no divider | stand |
| A scene whose chapter is missing or stale: the window drops it anyway, and other chapters go on. 33 messages lost; the divider shows but does not say why | stand |
| History filter "last N" in a big window: 171 of 200 messages lost, no chapter put in, no divider (the `prompt-cut` count stays 0) | stand |
| Impersonate gets the cut history and no memory at all | stand |
| Compact history leaves an old `prompt-cut` record: 140 messages sent both raw and as chapters after the window was raised | stand |
| Small budgets: pinned, change and trait facts fill first, without a limit, and the last chapter gets no room (0 of 60 chapters at 800 tokens, and at 4800 with many trait facts in Cyrillic) | stand |

The owner's chats use "scenes" mode, which cuts on scene borders; that is why nothing is lost there.
Fix: put the cut on a chapter's start and move it in steps. That also stops the history start from sliding every turn (155, 159, 162, 166...),
which today breaks the provider's cache each turn. Reserve room for the last chapter before traits.

### C. The record does not follow edits, and one bad scene stops it (default)
| Case | Proof |
|---|---|
| An edited scene gets a new chapter, but the facts of the old text stay active beside the new ones; deleting the messages or the chapter leaves its facts too | stand; live: 10 facts in 2 chats |
| An edit made while the model writes the chapter: the chapter of the old text is stored with the signature of the new text and is never redone | stand |
| A scene the model always refuses is asked every 10 minutes without a limit, and every later scene, arc and consolidation waits behind it | stand (30 calls, 0 chapters); live: 7 worker failures, none stuck |
| After deleting messages, a stale chapter can never be picked again and holds the cut | stand |
| A finished answer for chat A is thrown away when chat B becomes the newer chat | stand |
| A chat with one place and no scene breaks is cut into 54 to 82 small chapters for 600 messages | stand |

### D. Facts lost or damaged when written (default)
| Case | Proof |
|---|---|
| The duplicate guard (trigram similarity 0.85) drops a fact that **negates** or changes a number in an old one: "has agreed" / "has not agreed" 0.954, "owes 300" / "owes 800" 0.947, the same in Ukrainian 0.939. The old one stays true | stand |
| A merge drops the search words (`also`), `secret` and `suspectedBy`. Facts are in English, chats mostly are not, so without the words only vectors can find them | stand; live: 163 of 163 merged facts have no search words |
| The chapter model sees only the 40 newest facts, pinned and key ones not preferred; an older one can never be corrected by it | stand |
| `knownBy` given as a plain string falls back to everyone in the scene, also for a secret | stand |
| Consolidate fails often: 12 fails against 41 finished runs, 11 of them "empty or invalid reply" | live |

### E. Dashboard memory
| Case | Proof |
|---|---|
| "Said" (vows, threats, lies) keeps 8 live entries a character (12 for the strongest) and nothing ages out: when full, new ones are dropped for ever | stand; live: 28 of 128 characters are full, one has recorded nothing since turn 14 of 57 |
| A branch gets no Dashboard (relations, notes, promises, quests), no chain link and no Meanwhile; the first reading then sees only the last 12,000 characters | stand |
| Editing or deleting an **old** message drops every later snapshot and note, and one call re-reads only the last 12,000 characters. By design (`standingFrom`), but a typo fix in message 1 costs the whole relationship (notes 6 to 0, trust 30 to 2 in the delete run) | stand |
| Notes and lies carried into a continued chat vanish after 30 turns: the Dashboard ages them out, the move to facts skips `src: "inherit"` | stand |
| A pinned note is sent twice: in the Dashboard block and as a fact | stand |
| A message or swipe sent while the sensor reads: the old answer is saved under the new message, which is then never read | stand. Live timing shows no trace of it: the 29 snapshots that sit on a player's message fit ordinary background catch-up |
| Deleting a chat leaves files | stand; live orphans: `prompt-cut` 40, `registry` 38, `dashboard/voices` 12, `meanwhile/state` 5, `agents/state` 5 |

## Checked and correct
Send, next, swipe and continue all get memory. A failed or unparsable answer does not mark a scene as recorded. Saves are guarded by
`rev`. A hand-edited chapter is never overwritten. A non-JSON sensor answer keeps the old state. Archived chats spend no call.
Pinned facts always went in. A chapter's cast and a fact's knowers are filtered in a single-speaker reply.

Not checked: the app in a browser, live model calls inside the app, Data Bank and snapshot books in depth, persona and world
memory, a real group chat, two devices in sync.

## Measured
- **Repeated tokens.** In the 13 chats with 40 or more facts the facts block is 4,489 tokens on average and sits after the history, so it is paid in full on
  every reply. Between two neighbouring turns inside one scene 100% of its lines were the same (one knowledge state replayed two messages apart).
- **Wrong order of facts.** Ten made-up records, each with a newer fact and an old Dashboard note that contradicts it, and a question about the present. One small
  model, one run each, no examples. Today's order (the old note last): 9 of 10 answers wrong. The right order: 0 of 10 wrong. The model does what the header says, so the
  header is not the fault, the order is. A small test with direct contradictions.
- **The same on five play models** (later that day, the same ten records, one run each). Outdated answers, today's order against the right one: 8 and 1, 5 and 2, 4 and 0,
  6 and 1, 8 and 1; together 31 of 50 and 5 of 50. Four of the five misses in the right order are
  one question (does Bram know who Ilse is), so its wording is the likely cause.
- The empty answers of the free models earlier that day were partly the measuring script's fault (it left the input open and the call waited for it), so they say nothing about those models.

## What to borrow
Sources were opened by a research pass; numbers are the authors' own and none was measured on long roleplay in Ukrainian. Ideas already in the app are left out.

| # | Idea | From | In our app | Cost |
|---|---|---|---|---|
| 1 | A memory test that runs without a model: a made-up story with replaced facts, secrets, a lie, an ended plan, an edit, a branch; check what the prompt holds | own proposal; a published audit of the LoCoMo benchmark shows why a model as judge is weak | The first half of #447, as a test in the repo. Every fix above gets a case | 0 calls |
| 2 | A changing fact has a slot (who, what about) and one current value; a new value closes the old one and keeps it as "was" | MemStrata (arXiv 2606.26511), Graphiti | The chapter model returns `slot` for facts that can change (place, state, attitude, owner). Replaces guessing by text similarity | the same call |
| 3 | Settled memory above the history, only fresh memory at the end | Mastra Observational Memory, Manus, Summaryception | Facts older than the last closed scene go to the cached block; the tail keeps new, changed and recalled ones. Word-for-word passages move to the tail | 0 calls, saves tokens |
| 4 | Better word search: a rare name weighs more, each recent message is its own query, the neighbour scene comes along | Marinara Engine 2.5 `advanced-memory-ranking.ts` | `rankFacts`, `rankChapters`; keep search words in the chat's language on every fact, merged ones too | 0 calls |
| 5 | From a strong fact to its original lines | arXiv 2601.00821, 2603.02473: raw text beats summaries when search is good | Facts already know their messages; one short excerpt from the **same** chat when the scene asks about it. Today passages come only from earlier chats | 0 calls |
| 6 | A leak check on recollections: drop one that repeats four words in a row of what the person cannot know | Marinara Advanced Memory | `cleanViews` | 0 calls |
| 7 | "True, but do not bring it up" on a fact | arXiv 2610.09470 (weak evidence) | One more state beside pin and retire | 0 calls |
| 8 | Compare a reply with the facts and put one correcting note into the next prompt | Smart Memory | An optional ready agent; overlaps "Continuity watch" in #396 | 1 call, off by default |

Not worth it now: graph databases (Zep, Cognee, MemOS), memory the chat model searches with tools (extra calls and delay, needs a trained model),
trained retrievers, a random share of memories (RisuAI), memory decay by age alone, entity graphs of Lumiverse and OpenVault (repeat our facts and arcs).

## Order of work
1. Idea 1 for the cases of A to D, so each fix is guarded.
2. A (small, reaches every long chat) and the search words of merged facts from D.
3. B: the cut on a chapter's start.
4. C: facts follow their scene, a limit on retries.
5. E: "Said" that ages, the Dashboard in a branch.
6. Ideas 3, 2, 4, then the rest.
