# Molfar Vertep: project state

Fork of Chrysalis Engine; repo MolfarWav/Molfar.Vertep. Current as of 2026-12-24.
Standing rules: `CLAUDE.md`. The queue of work and how to start a session: `.fork/handoff/START.md`.
Developer handbook, one page per system: `.fork/handbook/INDEX.md` (kept up to date by the rule in `CLAUDE.md`).

This file is the short, current one (cut from 488 KB on 2026-11-14). Sections older than 2026-12-17 are in
`.fork/state-archive/` (word for word, one file per period, `README.md` there). A note that says
`STATE, "SOME SECTION"` may point into the archive: `grep -ri "SOME SECTION" .fork/state-archive`.
When this file passes about 60 KB again, move the sections older than a week the same way.

## Depth prompt reaches the model (#722, 2026-12-25, the owner's word: release without a real model; Roleplay 4.228.0)
- Roleplay PR 334 MERGED (`de0cbbb5`), released as 4.228.0 with one What's new tip and the guide page in all languages. No engine change.
- A card's `studio.depthPrompt` was saved and imported but never sent: `assemble` did not read it. Now it goes into the history at its depth and role. In a group: the speaker's in swap mode, every present member's under `[Name]` in append and narrator mode, then the group's own. Off for one chat: Prompt board, row "Depth prompt".
- The group's field in the author's note window saved nothing at all; it is stored in the group file now, also when the window is closed with Escape right after typing.
- Cards that carry such a note send it from the next reply: their prompts grow by that text. Export still does not write an edited note back into `extensions.depth_prompt`.
- Checked: `test/rp-depth-prompt.test.ts`, types, the whole suite, a browser with a fake model (the text was in the request it got; dark, light, 390 px Ukrainian). NOT checked: a real model.

## Soul tab crash; the card's scenario (2026-12-25, the owner's word: release without a real model; Roleplay 4.227.0)
- Roleplay PR 333 MERGED (`43a447c8`), released as 4.227.0 with one What's new tip and the guide page in all languages. No engine change. The PR had no CI: Actions have never run in that repo.
- The Soul tab closed with "Maximum update depth exceeded" on the first edit of a saved soul, since 4.210.0: `useT()` gave a new function on every render, and the effect that reports unsaved edits depended on it. Fixed in both places: `useT` is steady until the language changes, and `useSideReport` in `soul-tab.tsx`.
- The Scenario field was never removed: it stood last in Core, under all greetings. It now stands above First message (a layout the user arranged keeps its own order). New under it: "Where it goes" (`studio.scenarioPlace`) and "Fill it" (`POST /profile/scenario`). Handbook: `roleplay-prompt-assembly.md`, `roleplay-personas-profile.md`.
- Found on the way: a card's Depth prompt never reached the model (#722, the section above).
- Checked: types, the whole suite in four parts (7199 pass; 2 failures from Windows line endings, both files pass after their sync script and its result has no diff), the crash reproduced in the app on 4.226.0 and gone on the branch, the scenario in a browser with a fake model (dark 1440, light 1440, 390 px dark, 390 px light in Ukrainian). `rp-recall-mrr-bench` alone: 5 pass.
- NOT checked: a real model on "Fill it", a real chat with a moved scenario.

## New character wizard (#629, 2026-12-25, the owner's word: merge and release; Roleplay 4.226.0)
- Roleplay PR 331 MERGED (`b51b313`), released as 4.226.0 with one What's new tip and the guide page in all languages. No engine change.
- Owner chose variant A for the character wizard, the persona wizard and the Personas screen, and agreed to the prompt changes except "the world goes on without the player" (the Dashboard does that). "A persona for one story" is not decided and not built. On 2026-12-25 the owner sent the first build back: it did not look like the approved mock-up. It was rebuilt from the mock-up. Plan and the differences left on purpose: `.fork/handoff/creator-629/UI-PLAN.md`; handbook: `roleplay-creator.md`.
- Built: starting from an idea, notes or a picture; the card in nine parts, each with redo and a lock; checks without a model; the start of the Soul (`begun`, `docs/SOUL.md`) and both directions of Relations; a draft kept in the browser; Save and start chat.
- Next: the first message as a call of its own; the persona on the same shell; the Personas screen.
- Checked on top of Roleplay 4.225.0: types, the whole suite in parts (7187 pass, 0 fail, and the recall bench alone, 5 pass), a browser with a fake model: dark 1440, light 1440 in Ukrainian, 1024x720, 390 px dark and light; redo, version before, locks, lorebook, portrait from a file, second opening, both Saves; notes and picture.
- NOT checked: a real model; a real look at a picture (the reply was a stub in the browser); two tabs with the wizard open at once (the last one to write wins). The Profile form's fields are 32 px high on a phone, as in the editor: left as it is.

## Import from JanitorAI (2026-12-24, the owner's word: release both; engine 1.29.0, Roleplay 4.224.0)
- Engine PR 719 MERGED (`93559682`), tag `v1.29.0`, published 2026-12-24 with all six downloads. Then Roleplay PR 329 MERGED (`376d6a0f`), released as 4.224.0. The window needs the engine's route, so an older engine is told to update.
- `scripts/smoke.ts` read a late answer (`x-late-reply`, an install over 20 seconds) as a failed install: macOS x64 failed on it once and passed after the fix.
- `bun scripts/skill-digests.ts` took about 25 minutes on the laptop (one git call per file and version of the guide): start it in the background, early in a release.
- The site sends the character to Vertep through its own proxy setting. Engine: `src/card-catch.ts` (a listener of its own on 127.0.0.1, one key, 30 minutes; a cloudflared quick tunnel only for other devices). Roleplay: `src/lib/janitor-card.ts`, `src/components/character/janitor-import.tsx`. Details and the reasons: handbook `roleplay-import.md`.
- Owner's decision (2026-12-24): only characters whose author allows proxies; hidden ones with proxies off are not worked around.
- Checked on a real account (2026-12-24): three characters arrived, one hidden, and all were saved in the app; the third with its own lorebook, 9 entries over five messages of one chat. The user's browser sends the prompt, so 127.0.0.1 works without cloudflared. Lorebook entries come in `<context>` of the user's line, only the woken ones; they go into the card's own book. The titles and keywords came after that import; they were checked on the same nine entries, not in a new one. Full suites run in parts on Windows: no new failures. NOT checked: example dialogue, other browsers (a signed-out chat page blocked the address by its CSP), a picture on a real card, what Molfar makes of a real book with a real model.

## "How they changed": a matter that changes again (2026-12-24, the owner's word: merge and release; Roleplay 4.220.0)
- Roleplay PR 326 MERGED (`2794e504`), released as 4.220.0. No engine change.
- Owner's question: she leaves a toxic partner, dates another, is engaged; does the block follow? It did when each proposal was accepted before the next. Two gaps: proposals that waited together stayed side by side, and an update the model called "something new" stood beside the old block. Owner's condition: "something new" stays and is not turned into replacing.
- Built: the target is decided at accept; "Replaces a block…" and "Keep both" in a proposal; the model checks written blocks too. Handbook: `roleplay-forge-agents.md`.
- Three real models, made-up story, an older block that was itself "something new": the new partner was linked to it in 9 of 9 runs (4 of 9 before). A new skill never touched that block (up to 9 runs, a few lost to rate limits).
- Checked: types, the whole suite in four parts without `rp-recall-mrr-bench` (7066 pass, 1 failure: `openCard`, a known file-order one that passes alone), a browser with a fake model (dark 1280 px, Daylight 390 px in Ukrainian).
- NOT checked: a long real play, a group chat or a cast card with a real model. The guide's new paragraph was drafted by a small model and corrected by hand in 12 languages; no native speaker read it.
- Known: going back to an older text keeps the newer title.

## CI: the git error between tests (2026-12-24, branch claude/ci-unhandled-git, NOT merged: waits for the owner's word)
- `statusRows` in `src/git.ts` started `readBlob` and then read the file in the same `Promise.all`: with the folder gone (a test's cleanup) the file read threw at once and the blob's own error had nobody to catch it. "0 fail" and still exit 1; in the engine it would end in `fatalExit`.
- Not the reason for most red runs on `main`: those have every required job green and the two optional macOS jobs cancelled ("not acquired by Runner"), which paints the whole run red. Left as it is; the owner decides.

## Rumours go round groups and places (#564, 2026-12-24, the owner's word: merge and release; Roleplay 4.218.0)
- Roleplay PR 322 MERGED (`bd488088`), released as 4.218.0. A carrier may tell a whole group or everybody at a place; the player overhears it when the story comes there. Code finds who belongs from the records' texts, because `members` is almost never filled. No extra model call. Design and numbers: `handbook/roleplay-meanwhile.md`, "Rumours round groups and places".
- Checked: types, the whole suite on the merged code (the two known failures of a Windows checkout), a browser with a fake model (dark, light, 390 px), three real models on an invented story.
- NOT checked: a long real play. Belonging is read from texts, so somebody who only once lived at a place may count as its people. The guide translations were drafted by a small model; only their new paragraphs were read.

## Memory ideas (#694, 2026-12-24, the owner's word: merge and release; Roleplay 4.217.0)
- Roleplay PR 323 MERGED (`446d3793`), released as 4.217.0. No engine change. CI has never run in the Roleplay repo, so the local suite was the gate; it passed on the merged commit.
- Built, points 2, 3, 5, 6, 7: settled facts above the history; a fact that names the question it answers (`slot`) and takes the older answer's place; one word-for-word passage of the same chat; recollections that tell what their owner does not know are held back; "Only when asked" on a fact. How: handbook `roleplay-litopys.md`, "Memory ideas".
- Point 4 (better word search) was measured on four long local chats and gave nothing beyond the error: taken out. Point 8 (check a reply against the facts) is left to #396: a model call a reply, and the same thing as Continuity watch.
- Measured: uncached tokens a reply 3604 to 3313 on the local chats (all in the full record), 2132 to 846 on a made-up chat of 400 messages. With a real small model: facts above the history were used as often as at the end (12 of 12 each); slots came right in nine made-up chapters, none where nothing changed.
- Checked: types, the whole suite in parts, an outside review of the diff (one real leak found and fixed), a browser (dark, light, 390 px).
- NOT checked: a long real play with the new slots, a branch in the browser. The guide translations were made by a small model; only Ukrainian, Russian and German were read.

## Memory follows the story, and the rest of the Dashboard audit (#691, #692, #693, #706; 2026-12-24, the owner's word: merge and release; Roleplay 4.214.0)
- Roleplay PR 320 MERGED (`9fa9ce87`), released as 4.214.0. It brought PR 319 (`claude/dashboard-706`) in. No engine release: the engine's main held only notes since 1.28.0. What changed: the 4.214.0 part of the Roleplay `CHANGELOG.md`. #691, #692 and #693 are closed; #706 stays open for what is not checked.
- #706: a pair a card states is believed until the story turns it (the owner's decision), locks on a garment and the place, a check of clothes and presence every few turns, the exact insert kept beside its reply, one guide to the app's notes for the presets. Handbook: `roleplay-dashboard.md`, "The rest of the audit".
- The two together: conflicts only in CHANGELOG and docs/DATA-FORMATS.md. Three small faults of the locks with branches and deleted history were found and fixed: `forkStory` copies `placeLock` only when the branch's scene stands in that place; item edits go into the carried reading too (`readingsOf`); the locks can be taken off when every read message was deleted.
- Checked: each issue has tests that fail on the old main; independent reviews of each part and of the two together, what they found is fixed; simulated chats with random edits, deletions, hides and swipes; typecheck and the whole suite on the joined code (what fails is files that share a process; they pass alone); a play-through in the real plugin sandbox (read, branch, small edit, delete from the top, delete the branch).
- NOT checked: a browser (the refused-scene block, the locks, Generation data), a live model, a real bill, a long real chat after the update, a branch of a group chat.
- The owner's to decide: how much of an old message may change before the Dashboard reads anew (now: up to three words by a letter or two); whether to clear, once, the files that chats deleted earlier left behind (they stay now).
- Left on purpose: facts of scenes edited before the update stay (a clean-up could take true ones); deleting a chapter by hand keeps its facts, as the dialog says.

## Intimacy in the Profile, with its own Summary (2026-12-24, the owner's word: merge; Roleplay 4.213.0)
- Roleplay PR 318 MERGED (`4aa82e59`), released as 4.213.0. The Sexuality section became Intimacy: Closeness (new: touch, affection, letting someone in, treasures, afterwards) and Sexuality, each with its own switch, both off by default, and one Summary for the two. Handbook: `roleplay-personas-profile.md`, "Intimacy".
- The owner's decision: no check of the age in code; the sections are off by default and the prompt answers NONE under 18.
- Checked: types, the suite in three parts (what fails is line endings, load and the known two of a Windows checkout; all pass alone), a browser with a fake model (dark 1280, light 390 px, Ukrainian), three real models on made-up cards. A hug: without the section the character answers about the quarrel; with the fields or the Summary she plays the touch as written. An ordinary shop scene did not drift. Fields against Summary: no clear difference in single replies.
- NOT checked: a long real chat, explicit scenes, How they changed on this Summary with a real model.
- For the owner to give to the built-in agent: `.fork/handoff/profile-intimacy/workspace-agent-task.md` for the workspace copy of the card skill.

## Meanwhile: news reaches the player (2026-12-24, the owner's word: merge and release; Roleplay 4.212.0)
- Audit: events were made and kept, but most never reached a prompt. Now a queue brings at most one piece of news into a reply, the sensor says whether the player learned it, and the player can pull it in, leave it or remove it. How it works and the numbers: `handbook/roleplay-meanwhile.md`, "News into the scene".
- The card became a window: Tools, the Dashboard (a block the player may pin beside the chat), the DM sheet, the World page.
- Not checked: a long real play (how often news comes over hundreds of replies). The measurement was made before 4.211.0 changed the Dashboard's prompt and was not repeated.
- Next, agreed but not begun: a day's routine for people off screen.

## The Dashboard's prompt, checked and fixed (#697 to #702, 2026-12-24, the owner's word: merge and release; Roleplay 4.211.0, engine 1.28.0)
- Roleplay PR 316 MERGED (`d1a587d9`), released as 4.211.0. Engine PR 705 with the release commit of 1.28.0 (also ships #682); the tag `v1.28.0` goes on its merge commit, pushed by the owner.
- What: an audit of what the Dashboard puts into the prompt, six issues, one step for each. Roleplay branches `claude/dashboard-honest-insert`, `-clock`, `-who`, `-sensor`, `-pairs`, `-size` stand on each other; the last one holds everything and main 4.210.0 (merged now). Engine branch `claude/dashboard-turn-text`: the label `userText` reaches the hooks, and a Claude model keeps the chat history in its cache (#702). The app works without it (a fallback), so the order of the releases does not matter.
- Handbook: `roleplay-dashboard.md`, "The prompt audit".
- Checked: the whole engine suite; Roleplay typecheck and suite in parts; eight chats over HTTP in a real engine with a fake model (plain, strict, single, Anthropic payload; this engine and main), which found one more bug, fixed. In the suite, what fails is files that share a process (they pass alone).
- NOT checked: a browser, a real model (the sensor's prompt changed: sleeping people, a lasting condition), a real long chat.
- Open for the owner: whether a pair written in a card holds against the sensor's first word. Ideas left: locks on a garment and the place, a full check every few turns, the insert kept beside its reply.

## Roleplay 4.209.0: agreements, meetings, mood (#675 points 2 and 5, 2026-12-24)
- What: "I will come tomorrow at eight" becomes a record; when the story clock gets there, the Dashboard's insert says whether the person comes, is late, calls it off or forgot (a roll made by code). Two absent people whom events put at one place may meet. An event can leave a person in a mood, and the reply knows why. PR 312, merge `48390c8d`. No engine release needed. #675 is done. Design, numbers and screen: `.fork/handoff/offscreen-675/AGREEMENTS.md`. Handbook: `roleplay-dashboard.md`, `roleplay-meanwhile.md`.
- The owner's open question (who brings the person into the scene) went by the recommended option: the Dashboard, so it works with the World DM off.
- Works only while Meanwhile is on, and not in the sensor's fast mode.
- Checked: typecheck, lint, the whole suite in two halves (6555 pass, 6 fail: the known five on a Windows checkout, and the couplings pointers test that ran out of 5 s under load and passes alone), the sensor, the meeting and the reply on real models with invented people, a browser with a fake model (dark 1280, light 390 px in Ukrainian; the whole way from the player's words to the closed record).
- NOT checked: a long real play, a group chat, a real phone.

## Roleplay 4.208.0 (2026-12-24, the owner's word: release both)
- Ships "Fill it" for the example dialogue (#679) and life off screen that counts (#675, points 1, 3 and 4) through one release branch, PR 311, merge `5e260a68`. Both sections are below. No engine release needed.
- Checked on the combined code: typecheck; the whole suite in two halves (3314 and 3202 pass, 6 fail: the known five, and the setup of `rp-book-stubs` that ran out of 5 s under load and passes alone, 15 tests); a browser with a fake model on the release build (off screen at 1280 dark and 390 px light in Ukrainian; example dialogue with Use these, Replace, Undo, Save; both What's new tips).
- Trap: `ls test/*.test.ts` leaves out the 49 `.test.tsx` files. Take the list from `git ls-files` and compare the count with the last run. A "(unnamed)" failure is a file's setup: its tests did not run at all.
- The heavy benches make one half of the suite take five minutes when they fall together: run it in the background. The first build of the app in the browser takes about 70 s.

## Life off screen counts (#675, 2026-12-24, released in Roleplay 4.208.0)
- What: Meanwhile's events move fronts (World DM) and relations (Dashboard), each counted once and taken back by a swipe; a pass moves one step of one absent person's own plan by a roll; an absent person comes with who they are, what they want, their ties and where they went. Two switches in the Meanwhile card, the roll in the log, no extra model call. Handbook: `roleplay-meanwhile.md`. Design and what is left: `.fork/handoff/offscreen-675/DESIGN.md`.
- Checked: typecheck, lint, the whole suite (6520 pass, 2 fail: the known generated-block and recipes tests on CRLF), the plan step on three real models (12 of 12), a browser with a fake model (dark 1280, dark and light 390 px in Ukrainian), and the files of that browser pass read by the World DM and the Dashboard: counted once, not twice.
- NOT checked: a long real play, a group chat, a real phone.
- Agreements, meetings and mood came next, in 4.209.0 (the section above).

## Example dialogue: "Fill it" (#679, 2026-12-24, released in Roleplay 4.208.0)
- What: a button in the card editor writes example scenes from the card; the user reads them and takes, adds, replaces or throws away. Handbook: `roleplay-personas-profile.md`. Screen plan: `.fork/handoff/example-dialogue-679/UI-PLAN.md`.
- Checked: typecheck, tests, 92 scenes on three real models (no secret of the card given away), a browser with a fake model (dark 1280, light 390 px in Ukrainian).
- NOT checked: a cast or narrator card, a group, a real model through the app's own screen, a real phone.

## Release 1.27.2 (2026-12-24, Sergey's word: update the engine to 1.27.2 with PR 677 only)
- Holds PR 677 (longer app downloads) and nothing else users would see: the app code sync (#682, PR 688) was already on `main` and stays in CHANGELOG "Unreleased" for the next release.
- Made from the merge of PR 677 (`ad00f44f`), not from the tip of `main`. The release commit is `e6ffa076` and the tag `v1.27.2` goes on THAT commit. The release PR brings it into `main`, which `release.yml` asks for.
- `main` says 1.27.2 in `package.json` although it also holds #682; the next release bumps it as usual.
- Checked: full CI on `ad00f44f`. NOT checked: a browser, a phone, a really slow connection. The guide audit has one gap, #682, for the next release.

## Memory audit of Roleplay (2026-12-24, no app code changed)
- Report: `.fork/handoff/memory-audit/REPORT.md` (what is broken, what is right, what to borrow, order of work). Issues: #689 (old facts shown as the newest, first in line), #690 (story lost at the window's edge in "fit" mode), #691 (edits, a refused scene), #692 (duplicate guard, merges), #693 (Dashboard memory), #694 (ideas).
- Checked: the real plugin code on made-up chats, and 77 real records read only (0 lost messages in "scenes" mode). NOT checked: a browser, live model calls inside the app, a real group chat, sync, Data Bank in depth.
- The effect of the fact order on five play models (NanoGPT, made-up records): 31 of 50 answers used the outdated fact in the old order, 5 of 50 in the right one.
- **Roleplay 4.209.1 is out (2026-12-24, Molfar.Vertep-Roleplay#313, merge `973a163`)**: #689 and #690 together, by the owner's word. Not checked: a long real chat played on after the update.
- #690: The owner's records replayed in "fit" mode, read only: messages told nowhere 306 to 176 at 8k of history room, 234 to 87 at 16k, 141 to 31 at 32k, 82 to 0 at 64k; every one left belongs to a scene with no chapter yet. About a tenth fewer word-for-word messages in the prompt.
- #689 adds the memory test without a model (`test/rp-memory-story.test.ts`, first item of #694). A dry run on the 77 real records, read only: facts with no place 197 to 3, merges before their newest part 62 to 0, no text changed. NOT checked: the app in a browser (no screen changed), a long real chat after the migration.

## Roleplay 4.207.0 (2026-12-24, the owner's word: merge both and release)
- Ships PR 306 (a story changes the Summary) and PR 308 (sprites) through one release branch, PR 310, so users were offered one update. Both sections are below.
- Rule that came out of it: the updater compares the head commit of Roleplay's `main`, not the version, so **a merge is already a release**. Merge an app PR only together with its version bump. A branch that waited through a release has its CHANGELOG lines under the released version after a clean merge: move them to a new section by hand.
- Checked on the combined code: typecheck, the whole suite (6471 pass, the known 5 fail), the timing tests alone (32 pass), a browser with a fake model on one card with both (dark 1280, light 390 px), the prompt read back from the engine.
- The suite runs in about 75 s on the laptop as two halves at once plus the five timing files alone; one after another it took ten minutes.
- Guide translations: characters, memory and sprites are fresh in all 13 languages (new sentences only, read by eye, not by native speakers).

## A story changes the Summary itself (#678, 2026-12-24, Roleplay PR 306, released in 4.207.0)
- What: on a card that sends the Summary, an accepted "Updates the card" block of "How they changed" stands where the sentence it replaced stood, only in the chats where it acts. The card and other stories keep the old sentence. "Only with", something new and sentences not found stay in the separate part. Handbook: `roleplay-forge-agents.md`, "A growth block in the Summary". Plan, numbers and what differs: `.fork/handoff/profile-summary-678/GROWTH-SUMMARY-PLAN.md`.
- Screens: Memory > How they changed ("Summary in this story", the proposal in its paragraph, "In the Summary" / "Separate part", "Find all"), one line under the Summary in the Profile tab.
- Measured, made-up cards, three play models, 60 replies each way: in place against the separate part is a tie (the change shows 8.96 against 9.04, the old behaviour comes back 0.88 against 0.76 out of 10). The gain is one text without a contradiction that the player can read, not better play.
- Checked: tests, typecheck, lint, a browser (dark 1280, light and Ukrainian 390 px, fake model), and the prompts of two stories of one card read back from the engine.
- NOT checked: a real large card in a long chat, a group chat with a real model, the "Character growth" agent in a chat with a real model.
- Known, left as is: a sentence over 500 characters is not replaced; World DM, Direction, Letters, Litopys and the engine's macros read the card's own words.
- #678 is done with this. Next by the plan: #679 (example dialogue).

## Sprites: better faces, a view per place (2026-12-24, Roleplay PR 308, released in 4.207.0)
- What: a new matcher (`readEmotion`), the Dashboard's mood as a second source, nearest faces so a set of twelve works, a view for the portrait beside a reply and for the windows (settings plus per chat), "Add a folder", a window that no longer blinks. Handbook: `roleplay-pictures-sprites.md`.
- Measured on 180 replies written by another model: the half kept out of the tuning went from 20 to 44 right of 90; false alarms on 14 neutral texts from 11 to 0.
- Checked: typecheck, the whole suite, a browser (dark, light, 390 px) with drawn sprites. NOT checked: a real Dashboard mood in the browser (tests only), a narrator card or a group in the browser, real art.
- Idea left open: show Social's character art in Roleplay by link, without copies (a granted read with `assets` can already open them).

## Dice that fit the scene (2026-12-24, the user's ask; released as Roleplay 4.206.0)
- What: code rolls for an action by itself only in tense scenes (choice "When to roll"); the note says what a failure may cost here (scene, genre, pause); a guard against runs of failures; a dice button by the message box; one judge per reply; "The world breaks in" lives with the events and works with the check off; marks and the log say who rolled, why, what fell and what set the price. Handbook: `roleplay-world-dm.md`.
- Changes for chats that already use the dice: the new default is "In tense scenes". A stored share of world intrusions stays silent while the dice are off, until one of the two is saved again.
- Text compared on invented scenes: `.fork/handoff/dice-fit/RESULTS.md` (the subject is kept better, 44 firm votes to 23; the roll is felt no worse).
- Checked: typecheck, lint, the whole suite in parts (the recall benches time out on a loaded laptop, two picture tests fail by file order, one by CRLF: known, not from this), a browser with a fake model: dark, light, 390 px, English and Ukrainian.
- The "tab crash" of the browser walks was the script's own `timeout`: killing the script kills Chrome, and Playwright reports "Page crashed" (0xc0000005) at the limit. Give a walk its own end, not a shell limit.
- Merging to Roleplay `main` already offers the change to users: the updater compares the head commit, not the version. Merge a feature together with its release bump.
- NOT checked: a long real chat, a real phone, Sola's preset with the check off and the world on (its own line about [LIFE] sits inside its dice block, so only the note itself explains it).

## Longer app downloads (2026-12-23, Sergey's ask; PR 677, merged on 2026-12-24 by Sergey's word; released in 1.27.2)
- `src/apps/git.ts` `CLONE_LIMITS`: 30 minutes for a whole clone (was 2), 2 minutes of silence (git's `http.lowSpeedLimit`/`lowSpeedTime`, HTTP only). Without a git program (Android) `limitedHttp` applies the same two to isomorphic-git, which had no limit at all: a dead connection hung for ever. A plugin import keeps 2 minutes (`PLUGIN_CLONE_LIMITS`).
- `src/server/late-reply.ts` and `client/src/late-reply.ts`: import and update answer after 20 s with a space every 20 s and the real status in the body, so no browser or proxy drops a silent request. `stagingRuns` in `src/server/app.ts`: a second preview of the same repository joins the running download, and nothing else may use its folder.
- Freemarch 0.9.0 is a 247 MB pack (measured 2026-12-23; about 210 MB earlier the same day).
- Checked without the repo's packages: the new limit and late-reply tests, a real 85 s reply on the listener's 65 s idle timeout, a real clone of Freemarch through `gitClone`. The full suite, typecheck and lint: CI on the PR. NOT checked: a browser, a really slow connection, Windows.
- Left: the install dialog only says "Inspecting…" for as long as the download takes. The agent's own `git clone` (`src/sandbox/network.ts` `CLONE_TIMEOUT_MS`) keeps its 5 minutes.

## Roleplay 4.205.0 (2026-12-24, the owner's word: release what is there)
- Holds PR 301 (who is heard and who answers), 302 (World DM events fit the scene), 303 ("How they changed" corrects) and 304 (the Summary). Release PR 305, merged as `d40c9a31`. No engine release: the engine's Unreleased is empty.
- Eight guide pages refreshed in 13 languages, only the paragraphs whose English changed (the English page a translation was made from is found in git by its `source` hash). Trap found on the way: a model translates interface labels too, though the app has them only in English and Ukrainian, so the labels were compared with `src/lib/i18n.ts` and put back.
- Checked: typecheck, the whole suite in parts, the release build in a browser (the Summary: desktop, phone, a cast card). Not walked again in the release build: "Scene and story" and the group settings.
- GitHub Support has a ticket from the owner (2026-12-24) to take both repositories out of the ProjectChrysalis fork network and keep issues and PRs. Nothing is agreed yet: before they start, make a full copy of both repositories with issues and PRs. Never press "Leave fork network" (it erases them).

## Summary in place of the Personality lists (#678, 2026-12-23, Roleplay PR 304 MERGED, released in 4.205.0)
- What: `molfar_profile.summary`, free prose at the bottom of Profile > Personality; chats get the lists or the Summary, never both. Handbook: `roleplay-personas-profile.md`. Screen plan and what differs from it: `.fork/handoff/profile-summary-678/UI-PLAN.md`.
- Measured on made-up cards, three models, the real plugin code. Writing (3 texts per card and model): nothing lost, doubts kept in every text; two models added nothing, one adds 0 to 8 small claims per text on a card of a dozen words, so the user reviews every text and sees a warning when it grew over three times. Play (9 scenes each way, scored by a model): doubt shows 7.0 against 6.2 with the lists, true to the card 8.6 against 8.4, one-note 2.7 against 3.2. A small gain on a small sample, not a proof.
- Not checked: a real large card in a long chat. "How they changed" with a Summary: the section above.
- For the user's workspace copies of the card skills: `.fork/handoff/profile-summary-678/workspace-agent-task.md`, after the release.

## "How they changed" replaces instead of adding (2026-12-23, Roleplay PR 303 (`84d3830a`), released in 4.205.0; Summary #678, example dialogue #679)
- Owner: the portrait mostly adds to the card instead of correcting it. Roleplay branch `claude/growth-replaces` (`49f510bd`, from main `72a11e4b`); this repo's branch of the same name holds only the handbook page and this section.
- Causes found in code: the helper got the first 4000 characters of description + personality, so on a long card it never saw the personality; a quote with the persona's name did not match {{user}}; in a list line ("Flaws: a, b, c") only the whole line could be cut. All three fixed, plus a third kind of block, "only with" one person, that cuts nothing. Details: handbook `roleplay-forge-agents.md`.
- Checked on three real models with a made-up long card: "changed" blocks that take the card's line out went from 5 of 11 to 34 of 34 with the final prompt (hand button); the ready agent 2.5.0 quoted the right line in 9 of 9. Tests: every file passes (26 failed under load in the full run, all pass alone; the generated-block test fails only on a CRLF checkout, passes on an LF copy). Browser: Memory tab and form, dark 1280 px and Daylight 390 px.
- The browser run caught what the tests did not: a top-level name declared twice in `plugins/agents/plugin.js`. The engine's runtime refuses the whole file, Bun accepts it. `test/rp-plugin-names.test.ts` now guards every plugin.
- NOT checked: a long real play, a group chat and a cast card with a real model, the "Most tokens" field of the Input card in a browser. The guide's `memory` page has changed text, its translations are stale.
- Where the blocks came from in play: nearly all through the notice "The story may have changed ..." (Update portrait) and the Memory tab's button, one shared route (`/agents/growth/update`); the ready agent is not needed for the fix.
- Roleplay's GitHub Actions have never run (0 runs; the repo is a fork, so they probably wait to be enabled once in the Actions tab): PR 303 had local checks only.
- Plan of #678 (screen, data, states): `.fork/handoff/profile-summary-678/UI-PLAN.md`; code branch `claude/profile-summary` in the Roleplay repo.
- Next in the agreed order: #678 (built, see the section above), then growth editing the Summary per story (built, the first section), then #679.

## Roleplay: World DM events fit the scene (2026-12-23, Roleplay PR 302 MERGED, released in 4.205.0)
- Owner's word: large turns land in quiet scenes and nobody acts where someone should. Design and where the code differs: `.fork/handoff/dm-scenes/DESIGN.md`; benches: `STATUS.md` there.
- The Dashboard names one of 27 kinds of scene; each carries events up to a size. Code draws the size and the purpose, the DM writes. A big event in a quiet scene waits off stage. The story has a type with neighbours. The DM sees people of the cards who have been away. World DM sheet > "Scene and story": switch, two pickers, neighbours, log. On by default, old chats too.
- Checked: typecheck; the suite in two halves (failures are only the known ones: two generated-block tests on CRLF, `openCard` and two `onImageError` by file order); three sensor models on the prompt with the kinds; a browser with a fake model: dark and Daylight at 1280 px, Daylight at 390 px in Ukrainian.
- Found and fixed in that check: a neighbour tapped right after a new story type wiped the other neighbours.
- The DM reads the card once before it plays (POST /world/read): type, neighbours, what the story is about, how it is told. Shown and editable in "Scene and story", sent to the DM and to the writing model. Results on real models: `STATUS.md`.
- Fourteen story types and the user's own genres (`world/genres.json`). A type the player picks is asked for, not only a limit.
- Not checked: a long game with a real model as the DM, the new blocks in Daylight; one test game stopped with a "Spread syntax" error that did not repeat. Guide translations of world-dm and dashboard are stale: refresh before the release.

## Roleplay: who is heard and who answers (2026-12-23, Roleplay PR 301 MERGED as `72a11e4b`, released in 4.205.0)
- Owner's word: build the first three of seven proposals for better play; combat is deferred, the other four are agreed in principle and not built.
- 1. The player's stage direction and a regenerate's hint are the last thing the model reads (World, Direction and Agents add their text before it). A World event, a life event, a returning person, a rule's note and a secret's hint wait for a directed reply, three in a row at most.
- 2. In a natural group whoever a reply addresses by name is picked more often on an empty send; "Members answer each other" (off by default, in new groups too, because each answer is one more model call) lets them answer at once, one or two replies. "Why this member" in Generation data. A member the player names answers even right after their own reply.
- 3. Until the Dashboard has read a reply (three replies at most), the insert is built from the cards: the bond and the stated pairs (`startInsert`).
- Checked: typecheck; the full suite before the last two small fixes (6283 pass, 4 fail: the recipes test on CRLF, `openCard` and two `onImageError` by file order), then the 27 files of the touched areas (539 pass); a real browser with the fake model (a chain of three replies that stops at two answers, the popup on desktop dark and at 390 px light, the group editor in Daylight).
- Not checked: a real model on any of the three; the guide translations of characters, dashboard, direction and world-dm are stale.

## Open issues that need no decision (2026-12-23, #641, #642, #644, #649 RELEASED as Roleplay 4.204.2; #561 here, PR open)
- Owner's ask: go through the open issues and take what can be solved alone. Roleplay 4.204.2 (PR 300, merge `d01b1bb0`; no engine release needed), engine branch `claude/open-repo-issues-9b11f4`.
- #641: a lorebook Cooldown without Sticky starts at the firing (as in SillyTavern); a swipe of the same reply fires the entry again. Books that carry a Cooldown and no Sticky fire less often from now on. #642: regex keys ignore Case sensitive. #644: the hints for Max recursion, Context % and Overflow alert, and DATA-FORMATS, say what the code does. #649: `useComposer` also watches the message list, so the map button moves down when a group's bars load.
- #561: `bun run test` is green on Windows (1542 pass, 6 skip, 0 fail). Skipped there: POSIX modes, starting a shell script as the program, sandbox git (the runtime's Node helper gets a path with the drive twice), and the symlink tests on an account without that right (`test/fixtures/can-symlink.ts`; never skipped off Windows). The per-test limit is 20 s: under `--parallel` Windows passed Bun's 5 s.
- #455 was already shipped (engine 1.18.0): closed.
- Checked: Roleplay typecheck, full suite in three parts (6217 pass; 2 `onImageError` tests failed in their part and pass alone), the new tests fail on the old code, browser at 390 px dark (a group chat: the old code opens the map on a tap at the turn-style button, the new one opens the turn style). Without symlink rights: simulated with a preload, 180 pass, 11 skip.
- Not checked: a real phone, a real model, the laptop. Guide: `lorebook-entries` is translated in all 13 locales; characters, dashboard, litopys, soul, sprites and world-dm were stale then and are fresh since 4.207.0 (78 files, 14 changed lines per locale; the line counts match, so only those lines need translating).
- External models on 2026-12-23: the NanoGPT key answers 401 "Invalid session", Nous and Gemini have no credit, only OpenRouter free answered.
- `test/rp-world-stage2.test.ts` in Roleplay does not load alone or under `--parallel` (needs a `location` another file sets).

## Release 1.27.1 and Roleplay 4.204.1 (2026-12-22, the owner's word: merge, a mini release of each)
- Engine: branch `claude/release-1.27.1` from main `7f0c834` (PR 670, #669): version, CHANGELOG, release notes, two skip marks in the guide catalog. Full tests ran in CI on PR 670; its optional macOS arm64 run got no runner from GitHub.
- Roleplay: version and CHANGELOG for its PR 298 (New world shows on a desktop too, above Import), merged on 2026-12-21 without a bump. Not seen in a browser.
- pi stays at 1.5.2 (npm has 1.11.0): not upgraded in a patch release.

## Builder frame that only warms up (2026-12-22, #669, PR 670, released in 1.27.1)
- `src/builder/browser/host.ts` `BuilderFrame`: a start-up failure always has a handler and drops the frame (console line), so the shell no longer prints it in red and the next build gets a new frame; `dispose` ends the start-up timer; an app closed while its builder starts is not reported as a failed build. A build that waits for the frame still ends in the error.
- Checked: `test/builder-frame-start.test.ts` (3 of 4 fail without the fix), the six other builder test files, typecheck, `build:client`, four cases in Chrome on a throwaway engine. The full test run passed in CI. NOT checked in Opera, where it was seen; why the frame was slow there is not known.

## Release 1.27.0 (2026-12-20, Sergey's word "Готуй 1.27.0")
- Branch `claude/release-1.27.0` from main `8f46bb1` (after PRs 666 and 667): version, CHANGELOG, `.fork/release-notes/1.27.0.md`, `apps` guide page refreshed in all 13 locales (a subagent from the old translation plus the new English, stamped), feature marks and catalog (0 gaps), digests rebuilt from the whole history (vertep-guide 70; PR 666 had rebuilt them in a shallow clone, 2 left).
- Checked: typecheck, `bun run test` 1542 pass 0 fail, `build:client`; handbook cross pages up to date, check-handbook 38 missing (already there, not this release's).
- pi stays at 1.5.2: npm has 1.10.0 (2026-12-11); not upgraded in a release, it breaks its API in minor versions.
- The tag is Sergey's to push after the merge (`git tag v1.27.0 origin/main && git push origin v1.27.0`).

## Roleplay 4.201.0 (2026-12-20, Sergey's ask: sprite behind the text on a phone, then a release)
- Released (Roleplay PR 287, merge `7e8b751`): on a phone the sprite window's gear shows "Windows are" with In front and Behind the text plus Text backing; `reserve` shows in front on a phone (`phoneVisiblePlace`). The same version ships the wardrobe slots 2A and 2B (Roleplay PRs 285, 286, merged without a bump). No engine release needed for Roleplay.
- Checked: typecheck, `bun test test/` 6124 pass, 3 fail (the same 3 as main). The Roleplay repo has no CI runs (Actions never ran there). NOT checked: a real phone or any browser. The `sprites` translations were refreshed for 4.207.0.
- Engine main still has PR 666 (peer pictures) Unreleased.

## Peer pictures for app reads (2026-12-19, MERGED as PR 666, in CHANGELOG Unreleased, not released)
- Pass 1A of the card plan (Sergey's word "Почни з дозволу в рушії"; the plan is outside the repo). A `reads` entry may add `assets: true` (`parseReads` keeps only a literal `true`; an entry may ask for pictures only). The grant record keeps `assets`; `readState` treats a grant without it as "ask". `assetPeers` (reads.ts) feeds `assetVisibleTo`'s new `peers` argument in `GET /v1/assets/:id` only; the list route is unchanged. The peer's pictures count by the store's `apps` owner field, so pictures with no recorded owner stay hidden from peers.
- Shell: `GET /v1/apps/:id/reads` returns `assets`; the consent prompt and the Home panel add "Also the pictures saved by {peer}." (14 locales). Handbook `engine-apps-bridge.md`, `engine-shell-client.md`, guide page `apps.md`, CHANGELOG Unreleased.
- Checked: typecheck, full `bun run test` (1542 pass), `build:client`; lint adds one `noNonNullAssertion` in a test, same style as the file. NOT checked: the prompt in a real browser (one conditional text line in an existing dialog); Roleplay does not declare `assets` yet and Social does not ask for it yet (passes 1B and 1D).

## A sync keeps an app's code whole (2026-12-24, #682, branch `claude/sync-app-code`)
- Cause seen in a real workspace: Roleplay 4.205.0 here, 4.204.2 pushed from a phone, "take the synced one" for all: 28 older code files over the newer ones, the Profile tab crashed.
- `src/sync/app-code.ts`: code changed on both sides goes whole. Two untouched installs: the newer version, no question. Otherwise one "App code" question with both versions. The push says `apps[id].intact`; a push from an older engine leads to the question.
- The guide page `devices` changed: its 13 translations are stale until the release refresh.
- Checked: typecheck, client build, full tests (1548 pass; three symlink tests fail on Windows the same way on main; one `security.test.ts` test timed out under load and passes alone), and a real browser with two devices on one folder store: the question, both answers' result on disk, the no-question case, dark, light, 390 px, English and Ukrainian. NOT checked: Google Drive as the store, a real phone.

## Firefox app-frame downloads (2026-12-18, #660, branch `claude/firefox-frame-src`)
- One header: the shell page's CSP (`serveClientFile` in `src/server/app.ts`) gets `frame-src 'self' blob:`. Assertion in `test/apps2.test.ts` ("serves the client shell with CSP"), handbook line in `engine-apps-bridge.md`, CHANGELOG Unreleased.
- Checked: the three security and app test files give the same 81 pass / 9 fail as main (the nine are Windows symlink and file-mode tests); typecheck passes. NOT checked in Firefox (none here): the reporter's evidence, Mozilla bug 1862553 and the AWS note on `blob:` in `frame-src` agree with the fix. The agent page (`/agent`, same-origin frame) is covered by the same header.

## Release 1.26.0 (2026-12-18, Sergey's word "Так, реліз")
- Branch `claude/release-1.26.0` from main `f3d20eb` (after PRs 661 for #660 and 663 for #662, both merged the same day): version, CHANGELOG, `.fork/release-notes/1.26.0.md`, catalog, digests rebuilt from the full history, guide pages `molfar` and `settings` refreshed in all 13 locales (a cheap external model from the old translation plus the new English, structure and `{{agent}}` checked, stamped).
- Handbook: `cross-engine.md` rebuilt; two #662 bullets rewritten so their anchors resolve (a bullet that names a file and a symbol in another file fails the check). Issues #660 and #662 stay open until the release is out; then each gets its "How it was solved" comment.
- pi stays at 1.5.2 (not re-checked for a newer version this time).
- Not checked: #660 in a real Firefox; the crop in Firefox and Safari; a real model with `{{agent}}` and the theme hint.

## Name and portrait for the built-in agent, and themes with Assistant (2026-12-18, #662; branch `claude/agent-identity-662`, PR open)
- Owner asked for all of #662 at once ("робимо 662, повністю"). Done: Settings > Molfar "Name and portrait" (name up to 24 characters, square portrait cropped to 256 px in the browser); stored in the workspace `identity/` (`src/agent-identity.ts`), refused to the agent (`AGENT_WRITE_DENYLIST`), routes `/v1/settings/agent-identity` and `/v1/settings/agent-avatar`, WS event `agent_identity_changed`.
- The name: the three "You are Molfar" lines take it (`agent.ts`, `small-window.ts`, `quick.ts`) plus a one-line note that guide and skills still say Molfar; `{{agent}}` in persona.md is filled when the prompt is built (not `{{char}}`, that is Roleplay's macro). Shell: `tr()` swaps the word "Molfar" (never "Molfar Vertep", "MolfarWav") via `nameIn`; the agent page does it per literal and reloads itself on a rename.
- Themes: Assistant gets the theme format when a picked file is `themes/<id>.json` and its result is checked (keys, hex, text contrast 3:1) with one repair; `POST /v1/themes` and the account menu's "New theme from this one" (makes the file from the colours on screen, offers a draft that asks Assistant to recolour it); the shell rereads themes when a run ends.
- Checked: new `test/agent-identity.test.ts` (21), i18n, guide, assistant and prompt tests pass; typecheck passes; browser run (dark, light, 390 px) with 24 checks incl. upload, rename, agent page, theme file written. The suite's known 9 Windows symlink/mode failures and `malicious-plugin` symlink test are the same on clean main.
- Not checked: Firefox and Safari (canvas WebP encoding falls back to what the browser gives); a real model following the `{{agent}}` token or the theme hint; guide translations in `l10n/` are stale for `molfar` and `settings` (refresh before release with `bun scripts/guide-l10n.ts --stale`). Issue #662 stays open until a release ships it.

## Where things stand (2026-12-09, read from GitHub and the manifests)
- Engine: 1.22.2 released 2026-12-09 (the loop guard #596, mandatory thinking from the model lists #588); 1.22.1 released 2026-12-08 (sync conflict folders and #609, one choice per chat; the model-list fix; #588). pi 1.7.0 is now old enough to take (pinned 1.5.2; not taken in a patch). Roleplay: 4.193.0 prepared in a PR of branch `claude/card-relations-suggest` (#615 step 2, Suggest; section below; not merged); 4.192.0 merged 2026-12-09 (#615 step 1, PR 270, merge `4fe9708b`); 4.191.0 merged 2026-12-09 (#612, PR 269); 4.190.0 released 2026-12-09 (#566, the #588 tail; PR 268, merge `3bf3e669`; section below); 4.189.0 released 2026-12-08 (#606, section below); 4.188.0 released 2026-12-08 (#605, section below); 4.187.0 released 2026-12-07 (#576 sensor models, #573 closed; section below); 4.186.1 released 2026-12-07 (the portrait picker's thumbnails overlapped: the grid scrolled itself inside the dialog's flex column; PR 264); 4.186.0 released 2026-12-07 (stuck plans, facts oldest first, #600; section below); 4.185.0 released 2026-12-07 (#511, section below); 4.183.0 released 2026-12-06 (Try tab replay, #211, section below); 4.182.0 released 2026-12-06 (the batch section below); 4.181.0 released 2026-12-06 (Roleplay PR 256, merge `a478656a`: PR 254 Relations with World people, PR 255 a world by hand, the letter reader, the bench reading the cards; guide translations of the four pages refreshed). Social: 0.23.0. No open pull requests in the three repositories.
- The queue is GitHub (`gh issue list --state open`); `.fork/handoff/START.md` has the owner's order where one is written (parts of it are older than this file: check an item against the sections below and the CHANGELOG).
- Next pieces that follow from the last sections: a pair with a World person reaching the reply prompt, lorebook-only names in Relations. #566 leaves only what play will show: whether cutting a whole line of a compiled Profile card takes too much.

## What the engine has (all shipped; details in the CHANGELOG)
- Agent context: `src/agent/context-budget.ts`, `compact.ts`; small-model mode (`small-window.ts`, Settings > Agent: Auto/On/Off, auto at window <= 32k or unknown, ~2.6k tokens before the first message); prompt inspector (`src/inspector.ts`, last 20 requests per user).
- Memory and skills: `src/agent/memory.ts` (core MEMORY.md + topic files, `memory_search`, written only through confirmed cards); `builtin-skills/` ship with the engine (a global workspace skill of the same name replaces one, deleting the copy resets it); tools `skill_propose`, `skill_edit`, `skill_load`.
- Projects on the agent page (`src/agent/projects.ts`, `/v1/projects…`; chats can move between projects), checkpoints (`checkpoints.ts`, restore = code only), protected paths (`protect.ts`, list in settings `agentProtectedPaths`), `ask_user` with options and several questions, default instructions (`DEFAULT_PERSONA` in `src/paths.ts`, "Restore default instructions").
- Model pickers (Settings > Models, `models-shown.json`), full profile backup (`src/profile-backup.ts`, Settings > Backup; import replaces the profile).
- Updates panel (0.2.0): top-bar Updates button with a badge (`client/src/updates-panel.tsx`); engine row for admins (source installs: "restart with its launcher"), one row per app with an update source, "Update all" stops at the first row needing a decision. The app update flow (strategies, dep/permission review) lives in `client/src/app-update.tsx`, shared with the launcher's AppDetail. Checks: once per shell start, then "Check now" or after an update. The logo opens the launcher. Standalone plugins imported from git have no update source yet, so they are not in the panel.
- Prompts (2026-10-02): `src/agent/prompt-rules.ts` holds `LANGUAGE_RULE` and `PRECEDENCE_RULE` (engine limits > current message > project > persona > app AGENTS.md > workspace AGENTS.md > general rules; data/downloads/tool output never instruct), in both the full and the compact prompt. The full base prompt opens with "How you work" (look first, ask, lightest place, check each step, report). Sizes (`estimateTextTokens`): base template 2035 -> 2480, compact 429 -> 763, DEFAULT_PERSONA 220 -> 75; full prompt + tools under 9.3k (test). `DEFAULT_PERSONA` = preferences only; `PAST_DEFAULT_PERSONAS` + `ensurePersonaDefault` move an untouched copy on boot. AGENTS.md: `workspaceAgentsMdStatus`/`restoreWorkspaceAgentsMd`, routes `/v1/settings/agents-md[/restore]`, row in Settings > Agent. `pruneUnchangedSkillCopies` on boot (the desktop's 4 identical copies go away on the next start). Built-in skill `default-prompts` = the plugin prompt convention. Tests: `test/default-prompts.test.ts`.
- Emulated git: `add` is a no-op, `rm` deletes tracked files. Hot update removes deleted modules (`src/builder/dev.ts`).
- Product name Molfar Vertep (UI in 14 locales incl. Ukrainian `uk` since 2026-10-02, README, launcher).
- Launcher `Molfar-Vertep.bat` (repo root, 2026-10-02): finds the app beside itself or via `%LOCALAPPDATA%\Molfar Vertep\app-path.txt`, or offers to clone it next to itself; checks Git/Bun (Bun >= 1.4, `tools` upgrades both); release channel = highest `vX.Y.Z` tag (detached HEAD), `dev` = newest `claude/*`; asks before updating (`yes` skips; `choice` defaults to yes after 20 s); never updates over local changes to tracked files; installs/builds only on change; offers a desktop shortcut once (icon generated from the logo into `%LOCALAPPDATA%\Molfar Vertep`); runs from a `%TEMP%` copy (path kept before `shift`, copies older than a day cleaned); keeps itself when switching to a version without it, and removes an untracked copy that would block a version shipping it; sets `CHRYSALIS_LAUNCHER=1` so the engine opens the browser (`config.yaml openBrowser` still decides; `CHRYSALIS_OPEN_BROWSER` is the setting override, not this). Tested on the desktop with a Cyrillic path with spaces: fresh clone, remembered path from a copy elsewhere, offline, local changes, v0.2.0 -> v0.3.0, `dev`, back to a release without the launcher, no-console default. Not tested: missing Bun/Git (needs uninstalling), Bun older than 1.4, answering N. `.fork/start-chrysalis.bat` forwards to it; `.fork/Chrysalis.bat` removed.
- Independent of upstream (2026-10-02, user's decision): no merges from ProjectChrysalis, no new upstream PRs (the open `claude/upstream-context-fixes` stays). Store catalog: own repo `MolfarWav/Molfar.Vertep-Store` (`apps.json`, `scripts/validate.ts --clone`, CI), `DEFAULT_STORE_URL` points there, `PAST_DEFAULT_STORE_URLS` moves old config.yaml values on load. `OFFICIAL_SOURCES` = MolfarWav only. Visible strings and prompts say Molfar Vertep; workspace AGENTS.md is version 14. Docker image and issue/security links are ours. Internal names stay (`chrysalis` command, `CHRYSALIS_*`, data paths, `Chrysalis-*` archives, window globals like `ChrysalisBuilder`) until a rename handoff on the user's word.

## Roleplay and Litopys
- Roleplay never updates from ProjectChrysalis again: it lives in `MolfarWav/Molfar.Vertep-Roleplay` (fork of Roleplay-Chrysalis). Code on disk: `data/users/<name>/apps/roleplay` (desktop `molfarwav2`); no separate checkout; assembled in a scratch copy for releases.
- Engine: `FORKED_APPS`/`forkOf`/`adoptForkedApps` (`src/apps/store.ts`, run on boot) switch existing installs to the fork source and restamp the baseline's plugin manifests; `OFFICIAL_SOURCES` includes `https://github.com/MolfarWav/`. Plugin manifest `replaces: [ids]` keeps a sibling on disk but never runs it.
- Roleplay is at 4.180.1 (2026-12-03; PR 254 is merged after it and waits in its CHANGELOG "Unreleased"). It has no tags: it updates from the head of `main`, and a release is a merged PR with the version in `manifest.json` and `APP_VERSION`. Social is the same. The old per-version lines (4.19.1, 4.19.2: Litopys replacing Archivarius, the summary prompt) are in `.fork/state-archive/2026-11-25-to-11-27.md`.
- Workspace work (apps, plugins, skills, memory) belongs to the built-in agent; for it write a copy-pasteable prompt (example: `.fork/handoff/v094/workspace-agent-task.md`).

## Open, known, not fixed
- Workspace `data/_debug/` still exists on the desktop.
- 12 engine tests fail on Windows (shell, 0600 modes, self-update, the source watcher) and on main too.
- Fixing a syntax error may not hot-apply (`runtime.ts` `apply` re-runs only modules that were live); a guess from reading, untested. Issue #90 (this and three other engine edge cases) was closed on 2026-11-21 as not observed by anyone; reopen it if it shows up. The runtime part of the deleted-module fix is not checked in a browser.
- Not tested on Windows: the profile import's folder swap (fails safe on locked files).
- The workspace has no backup off the user's disk (no remote).
- `test/agent.test.ts` has 2 failures and 1 error on Windows (`app_check` timing out, "service was stopped"); the same with `src/models.ts` on main (checked 2026-12-04). The Roleplay tests `rp-guide` and `rp-world-stage2` pass in the full run and fail alone or under load (a timeout, `location is not defined`).

## Traps
- Bun: session containers ship 1.3.14, the project needs 1.4.0 (`npm i -g bun@1.4.0`).
- `/v1/models` without `?all=1` returns only the shown models.
- `bun scripts/skill-digests.ts` reads every shipped version from git history: in a shallow clone it silently drops the old digests. `git fetch --unshallow origin` first.
- The app bridge allowlist exists twice (`appBridgeAllows` in `app.ts`, `client/public/app-bridge-host.js`); new shell-only routes need no change there, but go into the lists in `test/security.test.ts` and `test/malicious-plugin.test.ts`.
- A session's system prompt is cached per agent instance: anything that changes it must `evictAgents` or change the docs/project stamp.
- The workspace AGENTS.md is overwritten on boot when the engine's marker version is newer (a user's edited copy keeps its text only through the digest).
- Browser checks: skill `browser-check` (`.claude/skills/browser-check/`). Real model runs need a mock OpenAI-compatible server (the skill has one).
- Launcher: edit `Molfar-Vertep.bat` as ASCII with CRLF line endings (`.gitattributes` has `*.bat -text`); `shift` moves `%0`; no paths inside `( )` blocks (a `)` in a folder name ends the block); test with a separate `LOCALAPPDATA` and a pre-made `shortcut-asked` marker, or the test puts a shortcut on the real desktop. The laptop's `D:\ROLEPlay\Chrysalis.bat` is an old external copy (newest `claude/*`); an untracked `start-chrysalis.bat` in the desktop repo root is an old copy too.
- Known Windows-only test failures (13, 2026-10-02): file mode 0600 (credential relocation x3, home flow), sandbox shell prelude git, app foundation source watcher, S5 session id path separators, installing a release x6 (`tar`). CI on Linux is the reference.
- `browser-check` on Windows: `pw.mjs` finds the installed Chrome or Edge; `stop.sh` also stops what listens on the engine and mock ports (taskkill), since killing the Git Bash PID can leave bun.exe running (fixed 2026-10-11).
- Tags are pushed by the user from a terminal (the session proxy cannot push tags); `release.yml` creates the GitHub release itself (title "Molfar.Vertep X.Y.Z", body from `.fork/release-notes/X.Y.Z.md`, Docker image to ghcr.io/molfarwav). Release assets are named `Molfar-Vertep-<version>-<target>` since 0.9.1 (`Chrysalis-*` before; `self-update.ts` matches both).
- `APP_API_VERSION` (1.0.2, `src/install.ts`): what app `engine` ranges are checked against; raise it only when an upstream merge changes the app contract.

## Closed with the user: do not reopen
- UI redesign: designed by Hermes; the brief is queued (handoff 4), do not start it before the user says so.
- Release 0.1.0 title on GitHub reads "Molfar.Vertep 0.1.0"; update checks read `tag_name`.
- Delegation rule (Opus/Fable orchestrate, other models execute) is in `CLAUDE.md` and `~/.claude/CLAUDE.md`. `ask-model`: the personal copy on the desktop (`~/.claude/skills/ask-model`, keys in its `keys.env`) and, since 2026-10-11, a repo copy `.claude/skills/ask-model` for the laptop and cloud (keys from env; in the cloud also the hosts in Allowed domains, set by the user in the project's cloud environment); `adaptive-agent` is a Claude Code skill pair, not for Hermes.
- Launcher: one `.bat`, source mode, update channel = latest release tag, `dev` = newest `claude/*`. Versions: significant = minor, patch = patch.
- Parallel Molfar chats (#69, owner, 2026-10-23; the full text is in the archive, section "DECISIONS for parallel Molfar chats"): no cap on parallel runs; two chats on one file get a note in the write tool's result (`neighbours.ts`), nothing in the system prompt; no `running_chats` tool; a background chat is stopped by opening it. Do not reopen without a new reason.
