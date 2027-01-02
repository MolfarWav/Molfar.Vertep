# Molfar Vertep: project state

Fork of Chrysalis Engine; repo MolfarWav/Molfar.Vertep. Current as of 2026-12-30.
Standing rules: `CLAUDE.md`. The queue of work and how to start a session: `.fork/handoff/START.md`.
Developer handbook, one page per system: `.fork/handbook/INDEX.md` (kept up to date by the rule in `CLAUDE.md`).

This file is the short, current one (cut from 488 KB on 2026-11-14). Sections older than 2026-12-17 are in
`.fork/state-archive/` (word for word, one file per period, `README.md` there). A note that says
`STATE, "SOME SECTION"` may point into the archive: `grep -ri "SOME SECTION" .fork/state-archive`.
When this file passes about 60 KB again, move the sections older than a week the same way.

## Text models on this computer (#625; 2027-01-02, engine PR 787 merged `37c0ea75`; prepared for release 1.37.0, the tag is the owner's word)
- `src/gen-local/`, handbook `engine-local-generation.md`, guide page `local-models`. llama.cpp is pinned by sha256; the provider is `this-computer/<id>`; no cloud fallback.
- Checked: the full suite; llama.cpp built from source with a random tiny model through `UserModelService`; the settings screen in Chromium.
- NOT checked: the pinned archives and all five real models, Windows, macOS, graphics cards, memory, speed, quality, translations by a native speaker.
- pi stays at 1.5.2 in 1.37.0 (newer versions need their own change), Electron at 45.8.2 (45.8.3 was three days old). `desktop/` did not change. What nobody checked by hand in #626, #627, #630: issue #792.
- Next: on the desktop download one model, press Test, run `bun run scripts/gen-local-bench.ts` and post the table in #625. Until then the models' groups are a guess from their size.

## An external app may ask to change a card (#626; 2027-01-02, engine PR 788 merged `4f688947`; prepared for release 1.37.0)
- `request_card_change` and `change_status`, `src/mcp/inbound/changes.ts`, the owner's review in the shell. The threat review is in handbook `engine-mcp-inbound.md`. Requests live in memory only.
- Checked: the full suite; Claude Code 2.1.358 connects and lists the server (`mcp list` and `get`, no model session); the SDK client against Roleplay 4.235.0 (ask, apply, disk, undo, stale, refused); the review in Chromium.
- NOT checked: a model using the tools, Claude Desktop, macOS, Windows, a downloaded build, the system notification, translations by a native speaker.

## The release check of the agent epic (#628; 2027-01-02, engine PR 790 merged `8c33767c`; prepared for release 1.37.0)
- `release-check.mjs` (how to run: `browser-check/SKILL.md`, "Before and after"). It ran with the stand-in model only, which says how big the requests are and nothing about a real model's rounds, cost or time.
- With a 200,000-token window the requests of one scripted run add up to (engine's estimate, tokens): guide question, Agent 31,801, Quick answer 6,022; change of one card, Agent 30,185, Assistant 729; lookup over 24 records, without `json_batch` 30,664, with it 19,500.
- Next for #628: the same script with `REAL_MODEL`, `RUNS=3`, on the owner's computer. #624 and the rest of #629 are open, so the epic stays open.
- #630 (Roleplay 4.236.0, PR 346, merged on the owner's word): handbook page `roleplay-look-helper.md` and `look-check.mjs` came with this change. Left there: a real model, a real phone, a backup restore.

## The Molfar page, state by state (#627; 2027-01-02, engine PR 789 merged `ae5e18a9`; prepared for release 1.37.0)
- `.claude/skills/browser-check/molfar-page-check.mjs` plays every state of a run (about 190 checks for each of four screens). Handbook `engine-agent.md`, `cross-engine.md`.
- Checked: the full suite; that script in Chromium at 1280 and 390 px, dark and light, with the stand-in model.
- NOT checked: a real phone, a live model. Left alone: the theme's own muted ink on a tint is a little under 4.5:1 in the light theme (the script lists it).

## Saved keys on request, links for an unofficial copy, sliders in Firefox (#782, #783; 2027-01-01, engine PR 784 merged `d49e1234`, released in 1.36.1; Roleplay 4.235.1: PR 344 merged `494f57b`)
- Keys: "Let me see my saved keys" (Settings > Connections and models), the owner's ask, off by default. `src/key-view.ts`, `client/src/key-view.tsx`; the password turns it on, one key at a time, a signed-in browser only. `SECURITY.md` now names this exception. Known and older than this: a signed-in browser can also take the keys out with a profile export under a password of its choosing.
- #783: both options of the issue. A copy with no install record is compared with the official repository (`verifyRestored`, ref `HEAD`), and "Links to Settings and Molfar" on an app's page opens the shell actions to an unofficial app (`src/apps/shell-access.ts`). Roleplay's refusal text names that switch.
- #782: Roleplay takes `@base-ui/react` 1.10.0. The crash was reproduced in Chromium with the document as the event's target: 1.7.0 throws, 1.10.0 does not; a press that is wholly on the document closes the window in 1.10.0. The shell (1.8.0) and the agent page (1.7.0) have the same library code but no slider in a dialog; not raised.
- Checked: the full suites, and a real Chromium (dark, light, 390 px) with the real Roleplay. NOT checked: Firefox, a phone, a really synced workspace, translations by a native speaker (the app's texts and the guide's two pages in 13 languages).
- Roleplay 4.235.1 names "engine 1.37" in its refusal text, but the switch is in 1.36.1; 4.235.2 (branch `claude/engine-number`) corrects it and goes first: the release notes name it.
- Pins stay in 1.36.1: pi 1.5.2, Electron 45.8.2 (45.8.3 was three days old).

## The watcher is a part of the desktop app (2026-12-31, engine PR 780 merged `cfa283cd`; prepared for release 1.36.0, the tag is the owner's word)
- `"watcher": true` in a manifest; `desktop/watch.cjs`, `desktop/watch/` (moved here from Companion). Handbook `engine-desktop.md`, "The watcher". `desktop/package.json` `shell` is 1.3.0, so it needs new installers. Companion PR 20 removes its own script, so until this is released Companion has no watcher.
- Checked in the real program on Windows, run from source with an empty profile: the menu, both switches, pause, quitting, the start after a restart, the program killed (menu items called by a test, not by a mouse). The packed program of 1.36.0 (the program folder, not the installer) passed the same steps and `desktop/smoke.mjs`. NOT checked: the installer, Companion itself on it.

## Speech on this computer (2026-12-31, engine PR 779 merged `48c52bc2`; prepared for release 1.36.0, the tag is the owner's word)
- NeuTTS Mini 1 in Settings > Speech, eight languages without Ukrainian and Russian, voices from a recording; `src/speech-local/`, handbook `engine-speech.md`. The model files are in the repository Molfar.Vertep-Models.
- Checked on Windows: download, speech, a cloned voice, removal. NOT checked: Linux, macOS, recording from a real microphone, translations by a native speaker. The CHANGELOG and the notes of 1.36.0 say it was tried only on Windows.
- Known: the desktop program refuses the microphone (`SHELL_PERMISSIONS` in `desktop/lib.cjs` has no `media`), so "Record" there says to choose a file. Opening it is the owner's decision.
- Electron stays at 45.8.2 in 1.36.0 (45.8.3 was a day old), pi at 1.5.2.

## The Apple silicon desktop program from an Intel Mac (2026-12-31, engine PR 777 merged `2827a2e4`; prepared for release 1.36.0)
- Handbook `engine-desktop.md`, "In a release". NOT checked: the program has never been started on Apple silicon since this change, nor updated there; both tests are skipped on Intel.

## The tray, an old window, pictures in notifications (2026-12-31, engine PR 774 merged `68dd1d71`; prepared for release 1.35.0, the tag is the owner's word)
- Tray switches for every app with a view over windows, a check for a desktop program older than 1.34.0, `picture` in `molfarShell.notify`. Handbook `engine-desktop.md`, `engine-apps-bridge.md`. `desktop/package.json` `shell` is 1.2.0, so installed programs are offered the new window after a release.
- Checked in the real program on Windows, run from source with an empty profile: the switch before the app was ever opened, on and off (its menu item called by a test, not by a mouse); the program of 1.32.3 with this engine; a notification with a picture while the window was hidden. NOT checked: macOS, Linux, an installed build.

## An app's window over the others (2026-12-30, engine PR 772 merged `9e8e84a1`; prepared for release 1.34.0, the tag is the owner's word)
- `"overWindow": true` in a manifest gives an app one transparent, always-on-top window in the desktop app. Handbook `engine-desktop.md`, "A view over other windows"; ops in `engine-apps-bridge.md`; tests `test/over-window.test.ts`. `desktop/package.json` `shell` is 1.1.0, so it needs new installers.
- Checked in the real program on Windows at scale 1, with mouse messages of Windows: opening by a click, refusal without one, dragging, the remembered corner, the start after a restart, clicks beside the figure.
- NOT checked: another display scale, a second display, macOS, Linux, the tray switch by hand.
- Links clicked in an app's frame no longer ask first (1.34.0): `openOutside` uses `clicked()` too. Checked in the real program on Windows with mouse messages, before and after, by a direct link and by the bridge; an address opened with no click is still asked about.
- Mac installers in a pull request are signed ad hoc now (`CSC_FOR_PULL_REQUEST` in `desktop-pack.yml`); before, the update test there could not pass.

## Pictures sent to an image model (2026-12-30, engine PR 770 merged `8801e8b9`; prepared for release 1.34.0)
- `POST /v1/images` takes `images` (data URLs or own assets), `GET /v1/images/models` marks models with `takesImages`. For apps that edit a picture or keep a character. Handbook `engine-shell-client.md`, the `POST /v1/images` line.
- Left out: ComfyUI, AUTOMATIC1111/Forge and OpenAI-compatible addresses (an edit there needs its own workflow or route), the agent's `image_generate`, a mark in the Images settings.
- NOT checked: a real provider. The request fields are from the providers' documentation (NanoGPT `imageDataUrl(s)`, OpenRouter `input_references`) and pi's own code.

## Donation link (2026-12-30, engine PR 768 merged `5373c73a`; released in engine 1.33.1 on the owner's word)
- "Support the project" (a heart) in the bottom row of the start page, after Discord: `SUPPORT_LINK` in `client/src/App.tsx`, 14 locales, guide page `help-and-bugs.md` with its 13 translations.
- The same link in the three READMEs (a badge by Discord, a line near the end) and `.github/FUNDING.yml` for the Sponsor button. The button shows only from `main`, and on a fork also needs Settings > General > Features > Sponsorships switched on (the owner did, 2026-12-30).

## Issue sweep, second wave: #759 item 1, #521, #564, #404, #562, #356, #758 (2026-12-29, the owner's word "do 564, 404, 356, 562, 521 yourself; 758 as you said; 759 on"; merged on his word: Roleplay 342 `fea6dd06`, Social 80 `512ba3c2`, engine 766 `96516af6`; #758 released in engine 1.33.0, the tag `v1.33.0` is the owner's to push)
- Roleplay 4.233.0, branch `claude/issue-sweep-2`: Tidy facts on by itself with "Only risky ones" (#759 item 1, `autoConsolidateDue`); a room hidden from one map only (`hiddenOn`, #521); rumours spread by talkativeness and ties (`tieFactor`, `talkFactor`, #564); Same news, different reaction on the group editor's Members tab (`POST /profile/group-news`, #404). Handbook pages `roleplay-litopys.md`, `roleplay-places-map.md`, `roleplay-meanwhile.md`, `roleplay-personas-profile.md`.
- #562: the drawn place was already bound to the World record since #278 (`ff6ecde`); a comment says so, the issue stays open for the real image model check.
- Social 0.27.0, branch `claude/forum-looks-356` of Molfar.Vertep-Social: a look per forum category (`forum/boards.json` `look`, `POST /forum/category-look`, `src/screens/forum/looks.ts`). Several separate forums are not built.
- Engine, branch `claude/media-hosts-758` (Unreleased in CHANGELOG, no version yet): picture hosts per user and app (`src/apps/media-hosts.ts`, `UserPaths.mediaHosts` next to the credentials; modes allowlist and closed, no open mode, the owner agreed); a refused host is counted, the Plugins window has "Picture hosts" with Allow (`client/src/media-hosts.tsx`). `media-hosts` is a management subtree for the bridge (`appBridgeAllows`, `app-bridge-host.js`). Handbook `engine-plugin-sandbox.md`, guide `apps.md`. Roleplay's plugin manifest keeps its list of every TLD (the owner, 2026-12-29: "let it stay").
- Checked: typechecks, the whole suites (engine 1690 pass; Roleplay: the 6 known full-run failures only, both files pass alone; Social 1397 pass), the engine client build, lint on the new files. NOT checked: a browser (none in the container), a real model.

## Issue sweep: #759, #432, #570 in Roleplay 4.232.0 (2026-12-29, the owner's ask "issues I can solve alone"; Roleplay PR 341 merged on the owner's word `f91480b`, engine PR 765 merged `7ff3f63`)
- The sort of all 41 open issues (doable alone, his decision, his check, too big) is outside the repo, in the project files (`vertep-issue-audit/2026-12-29.md`).
- #570: `settings.json` `ui.helperModel` (Models > Helpers (all)), tried in every helper chain right after the helper's own fields; Direction ignores it. Handbook `roleplay-dashboard.md`, `roleplay-forge-agents.md`, Roleplay `docs/COUPLINGS.md`.
- #432: the persona on chat rows in Chats; the Emotions badge after a download. #759 items 2 to 8 (item 1, Tidy facts on "Only risky ones", waits for the owner's pick).
- Checked: Roleplay typecheck, the whole suite (the 6 known full-run failures only). NOT checked: a browser, a real model; the guide translations in `l10n/` are not refreshed.

## Locked plugins of an official app (2026-12-28, a Discord report from Social; PR 763 merged on the owner's word `d59a0cc`, release 1.32.4 prepared; the tag `v1.32.4` is the owner's to push)
- Report: Social's Presets window said "no route: plugin crossings is waiting for its routes permission to be approved; ..." for the 10 plugins Social 0.24.0 added; the other 10 had grants. The update route grants new plugins (checked with a test), so the grants were lost on another way (a guess: a sync whose settings.json side won, or an old settings.json put back); the reporter's path is unknown. The shell had no button to approve an app plugin, so the state had no way out.
- Fix: `repairOfficialGrants` in `src/server/app.ts` (handbook `engine-plugin-sandbox.md`): when no plugin answers, a bundled plugin of an official app whose files match the engine's baseline byte for byte, with the same permissions and hosts, gets its grant back, and the route is asked again. The Plugins dialog lists what waits with "Allow" / "Allow all"; the 404 text says where to press it. Guide page `apps`.
- Checked: typecheck, the whole suite, client build, a new test in `test/app-store.test.ts`. NOT checked: a browser (the dialog's new row), the reporter's own copy. The guide page `apps` is translated in all 13 languages (1.32.4).

## Prompt room of installed plugins (#387), lorebooks through Apply (#643), Help articles (#507) (2026-12-28, engine 1.32.3: PR 760 merged `4679d7a`; Roleplay 4.231.0: PR 339 merged `58ba72c`)
- #387: `mayReportCeiling` in `src/plugins/runtime.ts`: an imported plugin answers `insertCeiling` on a declared `hooks` plus the granted `llm`. On installed copies the history budget now follows the plugins' own numbers, so a long chat may send a few more or fewer old messages.
- #643: the agent writes a lorebook only through `/card-ops` and the user's Apply, up to 100 entries on one card. The skills say so; no code stops a direct write. Handbook `roleplay-card-ops.md`.
- #507: all 93 Help articles read against the code; `test/rp-help-sources.test.ts` in Roleplay fails when quoted code is gone. Bugs met on the way: #759, not fixed.
- NOT checked: a browser, a real model, an installed Roleplay in a running engine. The guide page `lorebooks` is not refreshed in the 13 translations.
- Open: Roleplay PR 338 (#659, draft) waits for a look on a screen.

## Big app storage in Firefox (#755), guide gaps (#749), the hook bug (#754) (2026-12-28, engine 1.32.2: PR 756 merged `1159d6a`, the release PR merged on the owner's word; the tag `v1.32.2` on its merge commit is the owner's to push)
- #755: Firefox refuses a URL over 1,048,576 characters, so an app whose storage JSON passed about 740 KB opened blank (Chromium takes 2 MB). `loadFrame` in `client/public/app-bridge-host.js` keeps the hash for anything under 960 KB of URL and otherwise PUTs the snapshot to `/v1/apps/<id>/frame-seed` (shell only, in memory, one token per user and app); the page loads `.molfar-seed.js` before the bridge. After an engine restart the frame stops itself before the app runs and the shell seeds it again. Handbook `engine-apps-bridge.md`, "Frame seed". Tests: `test/app-frame-seed.test.ts`, `test/app-bridge-storage.test.ts`.
- NOT checked: a real Firefox or Chrome (no browser in the cloud container). `window.stop()` stopping the parser before the app's scripts is from the HTML spec, not a run.
- #749: the two 1.32.1 bullets got skip marks in `features.json` (fixes with no screen); the Guide audit workflow closes the issue on the merge. #754 is #750 again, fixed in Roleplay 4.230.0.
## #741 closed: the app update 500, Social's speed, the leftovers (2026-12-27, engine 1.32.1 prepared, Social 0.26.1, Roleplay 4.229.1)
- The 500: isomorphic-git tests a folder against `.gitignore` without the slash, so `apps/.staging/` let `commitAll` stat each child of the staging folder while `discardDir` removed it (ENOENT). `src/paths.ts` `WALK_STOPS` adds `apps/.staging`, `/projects/.staging`, `node_modules` without the slash; `test/git.test.ts` reproduces the exact error without them.
- Speed: the guest remembers `fs.read`/`readMany` within one call (`src/plugins/fs-cache.mjs`, `harnessCode`), `test/plugin-fs-cache.test.ts`. Social needs no change of its own for it.
- Roleplay names `routes` in all 13 plugins (`test/plugin-routes.test.ts` there): 12 plugins asked for a path they do not own cost about 370 ms a request in the container, 0 now. Social: a chat says "Loading…" until it has loaded.
- NOT checked: a real phone, a real model, real data, the engine release on Windows. The full Roleplay suite in one run has 6 failures that are on a clean main too (rp-composer-fill, rp-creator-wizard; they pass alone). The handbook check reports 47 missing anchors on a clean main too.
## The size of a plugin's answer (#727, 2026-12-26, merged on the owner's word, goes out in 1.32.1)
- The reported gateway error (400 KB of base64, 1.26.x) does not reproduce on main or on the code of 1.26.0, and the reporter no longer sees it on 1.30.0. Where it came from is unknown.
- No cap exists; the plugin's 64 MB is the limit. Measured numbers: handbook `engine-plugin-sandbox.md`, "Limits". The app-authoring skill promises 10 million characters of JSON (`test/plugin-answer-size.test.ts`), and "out of memory" now explains itself (`noteLimits` in `src/plugins/sandbox.ts`).
- Left out: a streamed answer, a `maxResponseBytes` in the manifest, raw bytes from a route. Not checked: a phone (the same 64 MB, less memory around it).
## Social: the book of life (2026-12-27, #747, released as Social 0.26.0 on the owner's word, PR MolfarWav/Molfar.Vertep-Social#77, merge `6651fcd`)
- The owner's ask: a "Book of life" on the character that also takes memory from the diary as weekly summaries with dated entries, plus the character's own thoughts on its week (its point of view). Built in Social only (engine has no change): a chapter per character per week, no cap on the book, budgets per surface in Settings > Life, a Book of life tab on the Life card with the character's own lore entries and a token count per week and per surface. Handbook `social-life.md`.
- The owner's decision (2026-12-27): weeks first; months or arcs that fold them are decided once he has seen what a week costs in tokens. Measured: a full Ukrainian chapter with its thoughts is about 200 tokens.
- Checked: Social tests, typecheck, CI; all 14 languages and the guide translated. NOT checked: a real model, a browser (the cloud container could not download one). Open in #747: promises between characters, older meetings recalled, months or arcs.

## The desktop app: Electron (2026-12-25, branch `claude/desktop-app`, released in 1.32.0 on 2026-12-26, the owner's word)
- The owner's choice after a measurement: Electron over Tauri, so that macOS and Linux get the same Chromium. Same memory and start on Windows; about 310 MB more on disk; Chromium's updates are ours to ship.
- `desktop/` (window, tray, engine without a console), `scripts/desktop.ts`, `Molfar-Vertep.bat window`. Handbook: `engine-desktop.md`. Guide page `desktop-app`, README tables, notes `.fork/release-notes/1.32.0.md`.
- The window updates itself (`desktop/update.cjs`, only an installed program): offered when `shell` or Electron in `desktop/package.json` at the newest release's tag is newer, never for an engine release alone. "Go back to the previous version" in the icon's menu runs the engine's own rollback.
- `Molfar-Vertep.bat`: 9 in the menu switches between the browser and the window and remembers it; updates and going back are unchanged. On Windows the installer asks for a folder and everything stays in it (`program/`, `runtime/`, `data/`). A source or portable copy keeps its data in its own folder; the installed app offers to MOVE those chats in (`desktop/move.cjs`; the owner, 2026-12-26: one place, not a shared folder), and the launcher then opens them from there.
- "Phone and other devices" (`client/src/moving.tsx`, guide page `moving`): the owner's ask that people see how to move chats and play on a phone. Plan: `.fork/handoff/moving/UX-PLAN.md`. Measured with an invented 700 MB profile: Backup refuses it (512 MB limit), Sync through a folder carried all 658 files (push 31 s, pull 16 s).
- Moving chats in was checked in the real window on Windows with invented data: from another disk (20,000 files in about 3 minutes from a hard disk), on one disk, with the other copy still running, an app that has chats already, chats of a newer version put back, a cut after every step (tests), a path over 260 letters (the bin refuses it, the app offers to delete). NOT checked: macOS and Linux by hand, a full disk, a power cut on a real machine, the whole launcher file after a move (only its new step was run).
- A release adds the installers itself: `release.yml` `desktop` runs after `publish`, one system at a time through `desktop-pack.yml`. The step that uploads to a release has never run: the first tag is its test.
- Engine fix found on the way (`src/self-update.ts` `mirror`): under a launcher's input pipe the new version froze on Windows right after an update, and a stop within 15 seconds rolled it back.
- Checked on the laptop: the packed program from an empty folder, an export from an app's frame, the window hidden by X with the engine still running, Roleplay 4.228.0 in it, a live update of the engine 1.28.9 (this code) to 1.29.0 in the open window and a second start on 1.29.0, source mode, an engine that was already running, 9 in the launcher's menu and a plain start after it, going back 1.30.1 to 1.30.0 with two real builds. On GitHub's machines, installed from the installer, and then replaced by the program's own update (deb and AppImage too): all five systems pass whole (Windows x64, Linux x64 and arm64, macOS Intel and Apple silicon).
- The chosen folder (2026-12-26): GitHub's Windows machine installs into a folder of its choice, updates there with the chats untouched, finds nothing on the system disk and uninstalls with the chats left. On the laptop: the root of a disk, odd names, a folder called "program" that is somebody else's. The owner got a test installer 1.30.0 packed with `shell` 0.9.0 (not committed), so that 1.32.0 offers itself as a newer window; he moved his real chats with it (3 GB, one disk, 2026-12-26). From that: progress on the screen, "Try again" for a held folder (his first three tries met one; what held it is unknown) and an id of its own for the taskbar icon.
- NOT checked: Sync through Google and a real phone with the new steps, the tray icon's menu and the "keeps running" note by hand, notifications, the warnings of Windows and macOS on a downloaded file, a real desktop session on macOS or Linux, Roleplay for long, a phone connected to it, an update of the window from a real GitHub release (the test serves its own).
- Open: paid signatures.

## A plugin is run only for its own paths (2026-12-26, PR 740, released in 1.31.0 on the owner's word)
- Found while testing the update Social 0.23.0 to 0.24.0 (10 plugins became 20): every route took 0.4 to 1.1 s instead of 0.14 to 0.28 s. The dispatcher asks the plugins in turn, and each question evaluates the plugin's whole source.
- Manifest field `routes` (`src/plugins/route-paths.ts`, checked in `runPluginRoute`): path prefixes, whole segments. No list, or a list with an entry that is no path: asked about everything, as before. The 404 names the plugins that were not asked.
- Social 0.24.0 (its PR 70) names the paths of all its plugins and goes out right after this release. Roleplay's plugins name none yet: the same gain is there to take.
- Open: #741 (an app update can answer 500 at the last step, Social's repeated file reads, smaller things). pi stays at 1.5.2 in this release; newer versions exist and were not looked at.

## UI audit and the first fixes in Roleplay (2026-12-24, the owner's ask; PRs 314 and 315 released as Roleplay 4.210.0, merge `34b18f6`)
- The audits of the three apps, the owner's decisions and how to continue: `docs/ui-audit/README.md` on branch `claude/ui-audit` of the private dev repository. Order: Roleplay first, one app at a time; the UI skills (one shared core, three thin app skills) come last.
- PR 314 fixes the four places that lost work: Undo for deleted messages, soul edits in Save changes, a reset that keeps the user's things, a start-up clean-up that leaves branches and groups alone.
- New versions of the marked screens: #703. The owner picked Chats B (a shelf of covers with a popup) and reply lines A (a button with a number and a popup). Both are built in Roleplay PR 315 (4.210.0). The other three (the Characters header, the card editor header with seven tabs, Lorebooks) are released as Roleplay 4.215.0 (2026-12-24, PR 321, merge `86c5c459`), the guide in all languages. #703 is closed. The skills come last, after Social and Freemarch.
- Second batch (53 findings done, 7 in part): **released as Roleplay 4.219.0** (2026-12-24, PR 325, merge `ca598a4`), with four What's new tips and the guide in all 13 languages. Checked: typecheck, lint, the whole suite in parts except `rp-recall-mrr-bench` (7050 pass), a browser with a fake model (1440 dark, 1024, 390 px, partly in Ukrainian). Not checked: a real phone, a real model, the Marketplace. What is left: #715; most of it needs drawings first.
- Third batch: Roleplay 4.221.0 is out (https://github.com/MolfarWav/Molfar.Vertep-Roleplay/pull/327, `ab0f8fc`). Section windows stand in a ladder that shows every title; the rare buttons are in "⋯"; Escape closes one window, not two. The card's wardrobe and the Dashboard's "Outfit and things" are a dressed figure (`src/lib/garments.ts`, no model call; a wardrobe item may hold `shape`; the words are known in English, Ukrainian and Russian). Checked: typecheck, lint, the whole suite, a browser (dark, light, 390 px, English and Ukrainian). Not checked: a real phone, a real model, the World DM's plain lists in a browser. The owner's side menu stays as it is. Home of a new account (variant A, the owner's choice) is out in Roleplay 4.222.0 (https://github.com/MolfarWav/Molfar.Vertep-Roleplay/pull/328, `1927403`); checked on an empty account in a browser, not on a real phone or with a real model service.
- One way of saving (variant B, the owner's choice, with a bigger button): **released as Roleplay 4.223.0** (2026-12-24, https://github.com/MolfarWav/Molfar.Vertep-Roleplay/pull/330, merge `78ef654`). The card editor and the persona page share one draft and one bar (Show changes with before and after, Put back per field, Discard that can be undone, a big Save changes); the persona no longer writes on every key press. Checked: typecheck, lint, the whole suite (7106 pass), a browser (dark, light, 390 px, English and Ukrainian, a failed save, two editors dirty at once). Not checked: a real phone.
- The rest of the Roleplay audit (variant A everywhere, the owner, 2026-12-25): **released as Roleplay 4.225.0** (2026-12-25, https://github.com/MolfarWav/Molfar.Vertep-Roleplay/pull/332, merge `230f8b9`). Help with five first questions, "?" instead of tours, the phone's sections in four groups, one Appearance page with a chat sample, the save bar for lorebooks, Dashboard settings and CSS, colours with one meaning, the first half of the small text. Checked: typecheck, lint, the whole suite (7132 pass, and `rp-recall-mrr-bench`), a browser with a fake model (dark, partly light, 390 px). Left: about 230 small texts in other windows. Not checked: a real phone, a real model, Marketplace results.
- 4.215.0 checked: typecheck, lint, the whole suite in parts except `rp-recall-mrr-bench` (6969 pass, on main 4.214.0), a browser with a fake model and 27 invented cards (dark 1440, light 1024, 390 px). Not checked: a real phone, a real library of hundreds of tags. Once, on a loaded machine, the test browser's tab crashed during a 30 s wait; it did not come back in the later runs. Left out: merging tags that differ only in letter case.
- PR 315 checked: typecheck, the whole suite in parts except `rp-recall-mrr-bench`, a browser with a fake model (dark 1440, light 1024, 390 px). Not checked: a real phone, a shelf of hundreds of characters. The guide is translated into all languages.
- Checked: typecheck, the whole suite in parts, a browser with a fake model (dark 1280, the reset dialog in light, the notice at 390 px). Not checked: a real phone, a page closed during the ten seconds of Undo.
- `rp-groups-section.test.ts` can fail when the suite is split so that a file which leaves `window` behind runs before it; main does the same.
- The tails (2026-12-25): **released as Roleplay 4.229.0** (https://github.com/MolfarWav/Molfar.Vertep-Roleplay/pull/335, merge `aa75a418`). Every screen in Ukrainian (about 1550 new keys, a test walks every screen), no text under 12 px, plain words on the Plugins tab, `cta` for everything picked (`test/ui-colour-roles.test.ts`), the short personality in Core, the Worlds tab opens on a world. Checked: typecheck, lint, the whole suite (7662 pass), the recall bench, a browser (dark and light, 1440 and 390 px; after the last commit only Home, Worlds, Characters, Groups and the card). Not checked: a real phone, a real model. In part: `P37`, `U-03`.
- The skill is written: `.claude/skills/ui-design/` (core with rules C1 to C23, `references/roleplay-vertep.md`). Two external models solved three tasks from its text alone; what they read two ways (what waits for Save, one loud button per surface, "i" or "?") was made exact. Social City's reference (`references/social-city.md`, #744) is written after its audit was finished in Social 0.25.1; two external models solved three tasks from the text, and what they got wrong (where a question from a "..." menu goes, where a new place goes) was made exact. Writing it showed four deletions the audit had missed: released in Social 0.25.2 (MolfarWav/Molfar.Vertep-Social#75). Next: Freemarch, with its reference in its own private repository.

## Release 1.30.0 (2026-12-25, the owner's word: merge and release)
- PRs 734, 735 and 737: the issues #723, #724, #725 and #728 to #731. #726 and #727 did not reproduce: questions for the reporter are in both, a proxy on their side is only a guess.
- pi stays at 1.5.2 (1.11.0 is four days old; 1.10.0 is old enough, but the steps between are breaking and need their own change).

## Leftovers of #723 to #731 (2026-12-25, PR 737 MERGED, released in 1.30.0)
- #724: a plugin manifest takes the update's `origin`/`source` stamp before the text merge (`sameStamp` in `src/apps/update.ts`), so a user's `limits` beside the stamp no longer conflict. The issue's claim that the manifest is skipped by the merge did not reproduce.
- #725: `image_look` (`src/agent/image-look.ts`) and the tick "sees images" on a connection's model. Attached pictures were already sent to a model that sees; a text model now gets their address instead of nothing.
- The first write of a plugin makes the app's `data/` folder.
- Checked with a real text model and a real vision model in a browser: a picture read right, a memory entry deleted behind the card, and a `print` broken in the shell restarted it with only the file that was asked for deleted. NOT checked: an update of an installed app in the browser (tests only), a real phone.
- Trap: `timeout N bun script.mjs` kills Chrome a moment before the script, and Playwright reports "Page crashed". It is not the page.

## Plugin host and memory gaps: #728 to #731 (2026-12-25, PR 735 MERGED, released in 1.30.0)
- #728 `headers` on a route's answer (`src/plugins/route-headers.ts`: content-disposition, cache-control, last-modified, nothing else). #729 `host.fs.writeBase64`. #730 one meaning of `networkHosts` (`src/plugins/network-hosts.ts`); a bare `*` is NOT accepted as the issue asked, because the list is what the user reads before allowing the network; the refusal explains the rule. #731 `memory_propose` with `replaces` and no `entry` removes the entry behind a Remove / Later / Keep card.
- Left out: a route still answers text or JSON, not bytes (a picture goes as base64 in JSON).
- Checked: `test/plugin-host-gaps.test.ts`, `test/network-hosts.test.ts`, `test/memory-topics.test.ts`; a browser with a fake model (download from an app frame, the card dark and light at 390 px). The full suite: the 3 laptop failures `main` has too, and A4 bcrypt, a timing test under load.

## The agent's shell cannot delete files by mistake; #723 (2026-12-25, PR 734 MERGED, released in 1.30.0)
- Found while checking #723: an empty file list from the shell's python3 was read as "everything was deleted". Reproduced in a browser on `main`: one command removed `.gitignore`, `AGENTS.md` and `models-shown.json`; the protected `persona.md` stopped the rest by chance. A deletion now needs a complete list, the same start of the sandbox and a second answer from its file system.
- #723: the result of `bash` names what the shell does not see, `agent.shellDiskMb`, 8 MB a file, text before pictures, removed folders, all files of a big batch, no overwriting of a file the shell never got, a real `date`. The total stays 64 MB: 128 MB doubled the wait for the first command (27 s against 13 s).
- Handbook: `engine-shell-sandbox.md` (new). Not taken from the issue: the false " D" of `git status` (it reads the real disk, so a partial mount cannot cause it; not reproduced).
- Checked: `test/sandbox-sync.test.ts` (a real wasmsh session and a real folder), a browser with a fake model on 5 and 150 MB. The full suite: 4 failures on the laptop, 3 of them the same on `main` (`app-git`, `bug-solution`, `git-cli`), the fourth (A4 bcrypt) passes alone. NOT checked: a phone.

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

## Roleplay 4.205.0 (2026-12-24, the owner's word: release what is there)
- Holds PR 301 (who is heard and who answers), 302 (World DM events fit the scene), 303 ("How they changed" corrects) and 304 (the Summary). Release PR 305, merged as `d40c9a31`. No engine release: the engine's Unreleased is empty.
- Eight guide pages refreshed in 13 languages, only the paragraphs whose English changed (the English page a translation was made from is found in git by its `source` hash). Trap found on the way: a model translates interface labels too, though the app has them only in English and Ukrainian, so the labels were compared with `src/lib/i18n.ts` and put back.
- Checked: typecheck, the whole suite in parts, the release build in a browser (the Summary: desktop, phone, a cast card). Not walked again in the release build: "Scene and story" and the group settings.
- GitHub Support has a ticket from the owner (2026-12-24) to take both repositories out of the ProjectChrysalis fork network and keep issues and PRs. Nothing is agreed yet: before they start, make a full copy of both repositories with issues and PRs. Never press "Leave fork network" (it erases them).

## A sync keeps an app's code whole (2026-12-24, #682, branch `claude/sync-app-code`)
- Cause seen in a real workspace: Roleplay 4.205.0 here, 4.204.2 pushed from a phone, "take the synced one" for all: 28 older code files over the newer ones, the Profile tab crashed.
- `src/sync/app-code.ts`: code changed on both sides goes whole. Two untouched installs: the newer version, no question. Otherwise one "App code" question with both versions. The push says `apps[id].intact`; a push from an older engine leads to the question.
- The guide page `devices` changed: its 13 translations are stale until the release refresh.
- Checked: typecheck, client build, full tests (1548 pass; three symlink tests fail on Windows the same way on main; one `security.test.ts` test timed out under load and passes alone), and a real browser with two devices on one folder store: the question, both answers' result on disk, the no-question case, dark, light, 390 px, English and Ukrainian. NOT checked: Google Drive as the store, a real phone.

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
