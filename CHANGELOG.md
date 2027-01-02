# Changelog

Molfar Vertep is a modified version of [Chrysalis Engine](https://github.com/ProjectChrysalis/Chrysalis-Engine)
(AGPL-3.0-only), maintained at [MolfarWav/Molfar.Vertep](https://github.com/MolfarWav/Molfar.Vertep).
Every change below was made in this fork; the upstream project's own history is in git.
Versions here count from 0.1.0 and are independent of upstream's.

## Unreleased

## 1.37.0 (2027-01-02)

- Added: **a text model on your own computer.** Settings > Connections and models > "On this computer (optional)" downloads a small free model (five, in three groups, 1.3 to 5.7 GB) and runs it without the internet. Test shows how it does on your computer. Give it Quick answer, Assistant or the background tasks of apps on this device; if it fails, the text is never sent to the cloud instead. A sync or a backup never carries the model or these choices. (#625)
- Added: **an external app may ask to change a card, and you decide** (#626). In Settings > MCP servers each app has a new switch, "May ask to change cards", off until you tick it. The app can then ask for a change of one text field of one card. A button "Changes to review" appears in the top bar: you read the old and the new text, with characters you would not see shown as codes, and press Apply, Refuse, or "Refuse and stop this app asking". Nothing is written before that, a card that changed meanwhile is left alone, and Undo works for almost an hour. Names, lists, lorebooks, habits, the Soul and pictures stay out of reach.
- For developers: `.claude/skills/browser-check/release-check.mjs` compares a guide question, a card change and a lookup over many records, the old way and the new way, with a stand-in or a real model (#628).
- Fixed: **a reply on the Molfar page no longer shows twice or takes your message away** when it ends just as the page hears about it (#627).
- Fixed: **a run that failed stays in the chat after a reload**, marked "Failed" with the reason in plain words, and "Try again" when nothing had been done yet.
- Fixed: **a message sent while Quick answer or Assistant is working is no longer lost**: it stays in the box.
- Changed: **the cost bar says in words when a run is near or over its estimate**, not by colour alone. Quick answer shows how many calls it made, and lookups that run side by side keep their own names.
- Fixed: cut lines, weak contrast and overlapping notes on the Molfar page, on a phone above all.

## 1.36.1 (2027-01-01)

- Added: **you can look up a key you saved.** Settings > Connections and models has "Let me see my saved keys", off by default. Turning it on takes your password; then "Show saved key" works for connections, image servers, speech endpoints and web search. A key is shown one at a time and hides itself after a minute. Apps, plugins and Molfar never get keys, and a subscription sign-in has none to show. While it is on, anyone at a browser where you are signed in can copy your keys, so turn it off when you are done.
- Fixed: **an app brought over in a synced or copied folder can be official again** (#783). It had no install record, so its links to Settings and Molfar stayed off for good and "update the app" changed nothing. Molfar Vertep now compares such a copy with the official repository, as it does for a backup, and says which of the two it is.
- Added: **"Links to Settings and Molfar" on an app's page on Home** (#783), for an app that cannot be official: your own edited copy, or an app you made. Off by default. It opens the shell's links and notifications only: no keys and no engine settings.
- For apps: `/v1/launch` and `/v1/apps/:id/updates` carry `standing` (`official`, `restored`, `unrecorded`, `community`), and `/v1/launch` carries `shell`, the user's switch.

## 1.36.0 (2026-12-31)

- Added: **speech made on your own computer.** Settings > Speech downloads NeuTTS Mini 1 with one button (about 140 MB). It speaks English, German, Spanish, French, Italian, Portuguese, Korean and Chinese without the internet, and **makes a voice from a short recording**. A voice you make is yours alone and travels with your profile. It does not speak Ukrainian or Russian: the Edge voices stay for them. Made for Windows, Linux and Macs with Apple silicon, tried so far only on Windows; not in the Android app yet. The desktop app keeps the microphone closed: choose a file there.
- For apps: `POST /v1/audio/speech` takes `provider: "local"` with a `voice` from the new `local` list of `GET /v1/audio/voices`, and answers with a WAV and the time of every word (`words`, in ms). A text in a language the model does not speak gets 422 with `code: "language"`.
- Desktop app, Windows: **an app can know what you are doing, if you allow it.** For a companion that comments on what you watch, write or play. The menu of the tray icon has "What … may see" for every app that asks: which program is open, what is playing, a pause and the lists of what it must never look at. Everything is off until you switch it on, and the app cannot do that itself. It starts and ends with Molfar Vertep; nothing has to be run by hand. No pictures of the screen, no connection to the network. For apps: `"watcher": true` in the manifest, then `.cache/watch.json` in the app's data.
- Desktop app: **the installer for Macs with Apple silicon is packed on an Intel Mac**, because GitHub rarely has the other kind free and recent releases came without it. What is inside and its signature are checked there; the program itself is not started before a release.

## 1.35.0 (2026-12-31)

- Desktop app: **the tray menu keeps an app over your other windows from the start.** Every app with such a view has its switch in the menu of the tray icon. Until now it was there only after the app itself had opened the window once.
- Fixed, desktop app: **an old window asks to be updated instead of opening a black one.** The program around Molfar Vertep updates apart from what runs inside it, and one older than 1.34.0 cannot make a transparent window. "Keep over windows" now says so and leads to the update.
- Added, for apps: **a notification can carry a small picture**, for example the face of the character who speaks: `molfarShell.notify({ title, text, picture })`, a PNG, JPEG or WebP data URL.

## 1.34.0 (2026-12-30)

- Added, desktop app: **an app can stand in a small window over your other windows.** For apps that should stay in sight while you work elsewhere (a companion, a timer). The window has no frame and a transparent ground, never takes the keyboard by itself, and clicks beside what is drawn go to the program below (not on macOS). It keeps its corner, opens again on the next start, and the tray menu switches it off. It opens only from a click in the app. For apps: `"overWindow": true` in the manifest, then `molfarShell.canOver()`, `openOver()` and `over({ size, shape, drag, act })`.
- **For apps: `POST /v1/images` takes pictures as well as words.** An optional `images`, up to four data URLs or `/v1/assets/<id>` of the user's own (PNG, JPEG or WebP, 12 MB together), is sent along to a model that can edit a picture or keep a character: Gemini image models, OpenRouter's and NanoGPT's that say so. `GET /v1/images/models` marks them `takesImages: true`. A picture that cannot be used, or a model that draws from words only, is an error before anything is sent: until now an unknown field was dropped in silence, and the user paid for an unrelated picture. Image servers of your own (ComfyUI, AUTOMATIC1111/Forge, an OpenAI-compatible address) still draw from words only.
- Fixed, desktop app: **a link you click inside an app opens at once.** The program asked "Open this address in your browser?" for links in an app's page too, because it never heard clicks made there. Now it asks the page whether someone has just clicked; a page that opens an address by itself still has to ask.

## 1.33.1 (2026-12-30)

- Added: **"Support the project" at the bottom of the start page**, next to GitHub and Discord. It opens the author's donation page (donatello.to) in your browser. Nothing pops up and nothing is locked behind it.

## 1.33.0 (2026-12-29)

- Added: **Picture hosts in an app's Plugins window** (#758). Before, the sites an app's pages could show pictures from came only from its plugins' manifests, so a picture from a new site needed a hand edit of a plugin file. Now the Plugins window lists "Picture hosts": the sites you add (an exact name, or "*.example.com" for its subdomains) join the plugins' own, "No pictures from other sites in this app" closes the gate for every site, and "Pictures that did not load" lists the sites the engine refused lately, how often and when, with "Allow" beside each. There is no "open" setting on purpose: each site a picture loads from learns your address, so every site is one somebody chose. The list is kept per user and per app next to the credentials, not in the workspace, so an app or the agent cannot widen it; an app page cannot reach these routes. A plugin's own network access and the page's connection rule still read the manifests only.

## 1.32.4 (2026-12-29)

- Fixed: **an app whose plugins lost their permission works again, and a plugin that waits for one can be allowed.** A Social user's Presets window said "plugin crossings is waiting for its routes permission to be approved" for the 10 plugins Social 0.24.0 added, and nothing in Molfar Vertep could approve them. Now the plugins of an official app (Roleplay, Social) get the permission their update gives back by themselves, but only when their code is exactly the official one; the request is then answered as usual. Any other plugin that waits (edited code, a community app) shows "Waiting for your approval" in the app's Plugins window with "Allow", and "Allow all" when several wait; the error names that window. How these permissions went missing is not known: an app update grants them (a test checks it), so a sync or an older settings file put back is the likely way.

## 1.32.3 (2026-12-28)

- Fixed: **an installed app's plugins can say how much room they need in a prompt** (#387). The engine asked for a permission that no installed plugin can ever get, so the question went to nobody and Roleplay fell back to its own fixed table for the Dashboard, Litopys, World, Meanwhile and agents. A plugin that declares hooks and may use your models is asked now, the same rule as for changing a request. The answer is only numbers.

## 1.32.2 (2026-12-28)

- Fixed: **an app with a lot of saved data opens in Firefox and Zen again** (#755). An app's saved data rode in the address of its frame, and Firefox refuses an address over 1 MB, so once an app kept about 740 KB (a few pictures are enough) it opened as an empty area with no error, while Chrome and Edge showed it. Data that big now goes to the engine first and the address carries only a short key; the app still reads everything at once when it starts. Nothing changes for an app with less data.

## 1.32.1 (2026-12-27)

- Fixed: **an app update could answer with an error although it had worked** (#741). The update put the new files in place, but the record of it in the history was not made and the page showed an error. The cause: the history walk went into the folder where the update had unpacked the new version while that folder was being deleted in the background. The workspace's ignore file now stops the walk at that folder (and at `node_modules`, which it used to look through on every save); old workspaces get the lines on the next start. A test reproduces the exact error without the fix.
- Faster: **a plugin reads a file once per call** (#741). Within one call the engine remembers what a plugin read, so a file read through several helpers crosses into the engine once; a write keeps what was written, a delete forgets it, and the next call reads fresh. Social's forum home read its settings file 33 times in one request. Measured: 150 reads of one file take 14 ms instead of about 160 ms.
- **How big a plugin's answer may be is written down, and an answer that is too big says so.** A route has no cap of its own, but its answer lives in the plugin's 64 MB of memory. 10 million characters of JSON always fit, and plain text such as a picture in base64 goes through to about 44 million. This was in no document, and past it the page got a bare "out of memory", which reads like a full computer. The error now names the plugin's 64 MB and says that a big answer goes in pieces. The app-authoring skill lists the limits of a route: answer, time, request (#727).

## 1.32.0 (2026-12-26)

- **Molfar Vertep in its own window: a desktop app for Windows, macOS and Linux.** It starts the engine without a console window and shows it without a browser, with an icon in the tray or the menu bar. The window is the same Chromium on every system, so a page behaves the same whatever browser a person has. On Windows the installer asks for a folder, on any disk, and everything stays in it: the program, chats, settings and updates; removing the program leaves the chats. On macOS and Linux settings and data are the ones a download uses. The engine updates itself in it as usual. The window with its Chromium updates apart: the app asks before the download and before it closes to install, and only when a release brings another window. Its menu can also go back to the engine from before the last update. A release adds the installers (`Molfar-Vertep-Desktop-...`) a few minutes after it is out. From source on Windows: 9 in the menu of `Molfar-Vertep.bat` switches between the browser and the window and remembers it, with updates and going back in the same menu as before; `Molfar-Vertep.bat window` is for one start.

- **Phone and other devices: the way to your chats, asked in plain words.** A new entry in the account menu asks what a person wants (a phone while the computer is on, an Android phone without it, another computer, bringing chats here), shows the steps and opens the right screen. The welcome screen of an empty copy asks about chats somewhere else before it offers apps. A profile too large for one backup file (over 512 MB) is pointed to Sync, which carries any size.

- **The desktop app moves in the chats that are already on this computer.** On its first start on Windows it finds the copy started with `Molfar-Vertep.bat`, or the chats of a download, and offers to move them into the app's folder, so they are in one place. Every file is compared first, the old place is cleared only after the app has opened the chats, and an old copy on another disk goes to the Recycle Bin. The window shows how much is done, how fast it goes and how long is left. A folder that another program holds open gets "Try again". A move that is cut off goes on at the next start; chats this version cannot read go back with one button. `Molfar-Vertep.bat` then opens the same chats from their new place. "Move chats here from another copy…" in the app's menu does it later and for any other copy; chats the app already had are put aside, never mixed.

- **An update no longer freezes under a launcher.** When another program starts the engine and stops it by closing its input, the new version froze on Windows right after an update, and stopping it within 15 seconds brought the old version back. Both are fixed.

## 1.31.0 (2026-12-26)

- **An app with many plugins answers faster.** For every request the engine asked the app's plugins one after another, and each question loads that plugin's whole code. A plugin can now name its paths in its manifest, `"routes": ["/chat"]`, and is left alone for all others. A plugin that names none is asked about everything, as before, so older apps work unchanged. When no plugin answers, the error names the ones that were not asked.

## 1.30.0 (2026-12-25)

- **A broken python3 in the agent's shell no longer deletes workspace files.** After every command the engine asks the shell which files it has and deletes on disk what is not there any more. A command that broke python3 inside the shell (for example replaced `print`) made that list empty, and the empty list was taken for "everything was deleted": `.gitignore`, `AGENTS.md` and `models-shown.json` went, and the rest was kept only because the protected `persona.md` came next. Now a file is deleted only when the list is complete, comes from the same start of the shell and the shell's file system, asked directly, does not have the file either. Otherwise nothing is deleted, the shell restarts and the agent is told.

- **The shell says what it does not see (#723).** It loads up to 64 MB of the workspace, and past that it left files out without a word, so the agent called them missing. The result of every command now names what was left out while that is so. Cloned repositories and pictures are left out first; before, it was whatever came last on disk. Files up to 8 MB are loaded (2 MB before), and `agent.shellDiskMb` in `config.yaml` sets the total (16 to 1024 MB; the first command waits for it to load, about 13 seconds for 64 MB on a laptop).

- **More of what the shell does reaches the disk, and nothing it did not see is overwritten (#723).** A folder removed in the shell is removed on disk too when nothing is left in it. A command that writes or deletes more than 500 small files saves all of them (the ones past the 500th could be dropped). A new file is not written over one of the same name that the shell was never given. `date` in the shell tells the real time instead of 2026-01-01.

- **Molfar can delete a memory entry (#731).** He could add and replace entries, and deleting one meant opening Memory and skills yourself. Now he can propose that too: a card shows the entry with Remove, Later and Keep, and nothing goes without Remove. When a phrase fits several entries, he has to name one more exactly before you are asked. The line under his reply counts it ("memory −1").

- **A plugin route can name the file it sends (#728).** The answer of `handleRoute` takes `headers`: `Content-Disposition` (a file name in any alphabet), `Cache-Control` and `Last-Modified`. Cookies, security and redirect headers stay the engine's; one that was left out is named in the plugin log.

- **A plugin can save a picture or an archive (#729).** `host.fs.writeBase64(path, base64)` writes the bytes to the app's `data/`, up to 16 MB, the pair of `readBase64`. Until now a plugin could write text only.

- **A refused address says why (#730).** An entry of `networkHosts` is an exact host name or `*.example.com` for subdomains. The refusal now says so and names the entries that can never match, such as `*` or a full URL. A bare `*` still opens nothing, and it no longer reaches the app frame's own network rule, where it did. Capital letters and international names in an entry now work.

- **An app update keeps your `limits` in a plugin's manifest without asking (#724).** The update stamps every bundled plugin's manifest with its own commit, and a line you added right after the stamp conflicted with it, though nobody else had touched it. Your copy now takes the stamp first and is merged after that. A host list that both you and the update changed is still your choice.

- **A plugin's first file no longer fails in an app without a `data/` folder.** The write was refused with a misleading "symlink?"; now it makes the folder.

- **Molfar can look at a picture (#725).** A new tool, `image_look`, sends a picture file from the workspace, or one kept as an asset, to a model that sees and gives him its answer to his question. It is the vision model from Settings > Connections and models, else his own model if it sees; with "Auto" and a model without eyes he asks you first. When you attach a picture and his model cannot see it, he is told where it is; before, it was dropped without a word and he guessed.

- **A connection's model can be marked "sees images" (#725).** A provider that does not say which of its models take pictures, a local server for example, left them all blind. The mark is in the manual models list of the connection, next to "thinking".

## 1.29.0 (2026-12-24)

- **An address for characters sent from JanitorAI.** Roleplay's new window "From JanitorAI" asks the engine for a temporary address that a chat site can use as "your model". The address belongs to a listener of its own with one path and one random key, never to the engine. It works on this computer only, or, on request, on the internet through the `cloudflared` program if that is installed, and closes with the window or after 30 minutes. Admin only, official apps only; what arrives stays in memory.

- **A folder deleted while its history is being saved no longer stops the engine.** When a workspace folder went away at the very moment the engine compared its files with git, one of two reads was left with nobody to catch its error, and such an error closes the engine. The file is now read first. The same error made the tests on GitHub fail now and then with every test green. File `src/git.ts`, test in `test/git.test.ts`.

- The start check of a build no longer fails on a slow machine: an install that takes more than 20 seconds is answered late and wrapped, and `scripts/smoke.ts` now reads such an answer.

## 1.28.0 (2026-12-24)

- **A sync no longer mixes two versions of an app (#682).** App code was compared file by file like data, so a pull between two devices with different Roleplay versions could leave new screens over an old dictionary ("The profile could not be shown. Cannot read properties of undefined (reading 'replace')") and plugins of two versions. An app's code now goes whole: when both devices hold untouched installs, the newer version is kept without a question; when one was edited by hand, Settings > Sync asks once under "App code" and names both versions. A push now records whether each app's code is untouched, so until the other device has this engine too, you get the question.
- **An app's hook is told what the player wrote (#699).** The request label `userText` (up to 2,000 characters) reaches `llmRequest` hooks, so the Dashboard no longer has to guess the player's line among the parts of a preset.
- **Claude keeps the chat history in its cache (#702).** Notes an app adds beside the newest turn change every time and stood before the only cache mark, so the whole history was paid for as new on each reply. The end of the last reply is marked too now. For Claude at Anthropic and through OpenRouter; other providers are sent what they were.

## 1.27.2 (2026-12-24)

- **Large apps install and update on a slow connection.** The engine stopped every app download after 2 minutes, so an app the size of Freemarch (247 MB) needed about 16 Mbit/s and ended in "clone failed: Cloning into...". A download may now take 30 minutes, enough for the same app at about 1.1 Mbit/s. A connection that goes silent is still given up on after 2 minutes (without git on the device, as on a phone, it used to hang for ever), and both cases say what happened in plain words. The page no longer loses the reply to a long download (Firefox drops a silent request after 5 minutes), and pressing Install again while an app is still downloading waits for that download instead of starting over in the same folder.

## 1.27.1 (2026-12-22)

- **No more red "The app builder did not start" text when nothing failed.** The hidden builder frame that warms up for an open app could be slow to answer on a busy computer, or be closed before it answered; the shell then printed the error at the bottom of the page although the app worked. Such a frame is now dropped quietly (a line in the browser console) and the next edit starts a new one (#669). A build that really cannot start still shows its error.

## 1.27.0 (2026-12-20)

- **An app can ask to see another app's pictures.** A `reads` entry in an app's manifest may add `"assets": true`; the question that asks you to allow the read then also names the other app's pictures. Once you allow it, the app can open a picture of the other app by its id (for example Social showing Roleplay's character art); it still cannot list or browse them. An answer given before an app asked for pictures does not cover them, so you are asked again, and "Stop allowing" closes the files and the pictures together.
- The list of built-in skill versions is rebuilt from the whole history again (70 versions of the guide; the last change had rebuilt it in a shallow clone, with only the newest two), so a workspace copy of an older guide counts as unedited and the new guide replaces it. The Apps guide page is translated into every language.

## 1.26.0 (2026-12-18)

- **Exports from apps work in Firefox again (#660).** Exporting a preset, lorebook, chat, card or backup from Roleplay (or any app) showed "done" and saved no file in Firefox, because the page that holds the app frame did not allow `blob:` frames. The shell page's policy now has `frame-src 'self' blob:`; Chrome and the shell's own Settings > Backup were not affected.
- **You can name Molfar and give him a portrait (#662).** Settings > Molfar has a new block, Name and portrait. The name shows across the app (the tab, buttons, notifications, the guide) and in his instructions to the model, so he answers to it; write `{{agent}}` in your standing instructions where he should say his own name. The picture is cropped to a square and kept at 256 px. Both live in the workspace folder `identity/`, so a backup and a sync carry them, and Molfar himself cannot change them. The default name and picture come back with one button.
- **Colour themes are easier to start and safer to change with Assistant (#662).** The Theme list in the account menu has New theme from this one: it saves the colours you see now as `themes/<name>.json`, switches to it and offers a message that asks Assistant to recolour it. When Assistant changes a theme file it is told the format (the 18 colour keys, hex only) and its change is checked the way the engine will read it, text contrast included, before you see Apply, so a misspelt key no longer makes the engine drop the whole theme. The shell reads the themes again when a run ends, so the colours change at once.

## 1.25.0 (2026-12-16)

- **The @ list's search line and kind chips show only while the list is open (#651).** They sat in the Molfar message box all the time.
- **Another AI app can read your cards (#626).** Settings > MCP servers has a new block, Access for external apps (administrator only). Add an app such as Claude Desktop or Claude Code, choose how long the access lasts and whether it may read lorebooks, and paste the line it shows into that app. The app can then list your cards and read their fields and lorebook entries while Molfar Vertep runs on the same computer. It cannot change anything and never gets chats, memory or keys; Remove access stops it at once. Off until you turn it on. Field names need Roleplay 4.197.1.
- **Quick answer knows the features each guide page covers.** The guide now has a catalog of features (from this changelog) and the pages that describe them, with the words people use for them in Ukrainian and Russian. Quick answer shows it next to each page when it picks pages, so a question that names a feature finds its page even when no heading mentions it. An audit lists the features no page covers yet, and a GitHub issue tracks them. The guide's Molfar page now says that an app can ask before Molfar changes its data.
- **Quick answer now answers questions about the app instead of sending them to Agent.** It sent almost every question to Agent mode: its instruction read any "how do I..." as work with several steps, and with no guide page found it answered as a general chatbot. Quick answer is now the guide's reference desk in two model calls: the first gets the guide's table of contents (the engine's and every installed app's book) and picks up to three pages, the second answers from those pages read whole, with the steps. It sends you to Agent only when you ask it to do or check something in your workspace, and when the guide does not cover a question it says so and names the closest pages. When the pick names no page, a word match that knows Ukrainian and Russian word endings picks them ("агента" now finds "Агенти"). A quick reply that only sent you to Agent no longer goes into the Agent's history. The Ukrainian guide pages about Molfar and about projects and chats are current again.

- **Assistant works on more kinds of files, and you set how many calls it may take.** Pick up to 3 files with @: a card, lorebook, preset, persona, group, world, agent, chat or Chronicle record, or any text file. Assistant answers about them (sums up a chat, judges a card) or changes one of them with the usual Apply / Don't apply; chats are only read. Beside Assistant in the mode menu you pick the most calls per message: 1-2 (default), 2-3, 3-5 or 5-7. A bigger budget lets a long change go in steps with one Apply at the end; if the calls run out, you get the part done so far.
- **The @ list has a search line and a filter by kind.** It shows what you typed after @ and chips for each kind (characters, lorebooks, chats, Chronicle and the rest, or only files). Each kind gets its share of the list, so characters no longer fill it.
- **A new chat keeps the model.** In a project, a new chat starts with the model and reasoning you picked last in that project.
- The guide's Molfar page is current in every language again (the @ list, Assistant's files and call budget, the model a new chat starts with). The handbook's Assistant line names the files that hold it.
- **The guide and other built-in skills reach every workspace again.** 1.24.0 shipped a list of only the newest one or two versions of each built-in skill (it was rebuilt in a shallow clone), so a workspace copy from an older version counted as edited and kept the old guide. The list is rebuilt from the whole history: 60 versions of the guide. The new Access for external apps page is translated into every language.
- **A card with its portrait inside is no longer "too large" for Assistant (#652).** A picture stored in a file as a data URL counted against the 48,000-character limit, so a card of a few hundred words was refused. Assistant now shows the model a short mark in its place, so the picture is not sent, does not count and does not fill the diff, and it is put back unchanged when you press Apply.

## 1.24.0 (2026-12-15)

- **Assistant mode works: Edit one file (#621, #627).** In the run bar, Assistant changes one file you pick with @. The model proposes exact replacements, code checks them, and you see a diff with Apply / Don't apply; nothing is written before Apply, a plan-only chat gets a preview, and a file changed while the card was open is not overwritten. A request too big for one file ends with "Ask again as Agent". The request carries only the task's instruction and that file, under its own cache key, with at most one repair. Task contract in `src/agent/assistant-contract.ts`; failures are typed and saved on the run.
- **Where the model runs, and what a reply took (#627).** A chip next to the model says "On this machine", "Cloud" or "Location not known". The line under a reply counts model and tool calls ("2 model calls · 6 tool calls · 12.0k tok") and says "usage not reported" instead of 0. The prompt inspector marks Quick answer and Assistant requests and lists them with their chat.
- **A plugin may write a file of up to 16 MB (#631).** `host.fs.write` refused anything over 4 MB, so a Roleplay card with inline sprites (10 to 15 MB) could not be saved by the app's card operations. Measured in the sandbox: a 15.8 MB card applies within the 64 MB heap.
- **An app route can ask the user before the agent writes (#632).** `app_request` marks its request `from: "agent"`. A route that answers 428 with `{ confirm: { question, detail, yes, no } }` gets the user's card, in every mode, and only on yes the engine sends the same request again with `confirmed: true`. A page's request can set neither field. Roleplay's card operations use it for apply and undo.

## 1.23.0 (2026-12-15)

- **Molfar's page, redesigned (variant A).** A run bar above the message box picks Quick answer or Agent, the model, reasoning and permissions; the header is one row with an Inbox bell and a ⋯ menu (Memory and skills, prompt inspector, search, help); on a phone the header is one row too. A reply shows its steps as an open ledger, with read-only steps folded into "Looked around · N reads" and a Master view (raw tool names, arguments, durations) that the page remembers. An approval shows inside the step that waits for it. A project's page and side pane are gone: a gear beside the project in the sidebar opens its settings as cards (instructions, memory, skills, checkpoints, files, default model, chats), and a click on the project folds its recent chats in and out. Memory and skills opens as cards too (About you, each project's memory, Skills, My commands, Templates, prompt inspector). Proposals and finished chats moved to the Inbox.
- **A run report with Undo.** Under a reply that changed something: "Changed 3 files · memory +1 · 2 questions", with What changed (the list) and one Undo that puts each app back to its checkpoint and forgets the memory entries the run saved. It replaces the per-app "Changed <app> · Undo" line.
- **A budget bar against the estimate.** Once you agree to a big task's estimate, a thin bar over the message box sets what the run has spent against it ("80% of the estimate · $0.40 of $0.50"), with Review and Stop. It only measures; nothing stops at 100%. The engine now sends the run's spend after every model call (`spend` stream event).
- **Quick answer (#621, step 1).** `POST /v1/agent` takes `runMode: "quick"`: one model call with no tools and no history, grounded in up to 4 matching sections of the installed guides. When the question needs real work the reply says so and offers "Ask again as Agent". The run is saved marked as quick, so a later Agent run in the chat sees it.
- **Molfar queries and changes many JSON files in one call (#622).** `json_batch` selects, filters, sorts, groups, compares and checks records across files and returns only the answer; `json_batch_set` changes fields in several files after checking all of them first, with one approval and one commit. On small windows both sit in the `batch` tool group. Measured on a stub model: 9 model rounds down to 3, estimated input 81k down to 28k tokens.
- Smaller page changes: one in-app confirm instead of the browser's window; toasts instead of the banner strip; deleting a chat has a 10-second Undo; permissions are per chat, with names that say what they do ("Works on its own", "Asks before commands", "Only plans"); a new chat stays in the project you are in; click the chat title to rename it; cost and context figures explain themselves on tap; a stopped run says "Stopped" under its reply.

- **A picture changed while an app is open now shows.** The app's hot update kept the old copy: the new file never reached the built app, so a replaced sprite sheet ran under its new frame list until a full rebuild. This covers pictures the app imports, links from a stylesheet or `index.html`, or uses in a worker. An app that already shows an old picture needs one full rebuild.

## 1.22.2 (2026-12-09)

- **Molfar no longer goes in circles until you stop him (#596).** One run tried the same draft of an agent 236 times after it was done and was stopped by hand at about 19.5M tokens. The same call giving the same answer is now noted on the third time, refused from the fifth, and after ten refusals the run is told to reply and then ends, with a line saying why. A change the run has not made before starts the count over, so "edit, test, edit, test" is untouched. And after every 150 tool calls he asks whether to go on (not with cost checks off).

- **A model newer than the built-in catalog that cannot switch thinking off is also asked for its lowest level (#588).** 1.22.1 read this from the catalog, which knows nothing of the newest models: they copied a neighbour's levels. OpenRouter's model list says it per model, and the engine now reads it.

## 1.22.1 (2026-12-08)

- **Settings > Sync: "Changed on both devices" is sorted into folders.** It was one flat list of file paths, and `world/snaps/<chat id>` said nothing about what it was. The list is now grouped by app (Roleplay, Social, Molfar, engine settings) and under each into closed folders (Chats, Presets, Lorebooks, World, Memory, City...), each with its own Mine / Synced for everything inside. A state file named by an id now shows the chat's, profile's or card's name, with the path under it. A line beside the pull button says how many are left to choose.

- **Settings > Sync asks less, and a chat is one choice (#609).** Files Roleplay and Social write for themselves (where everyone is, the forum's counters, the last look for missing vectors and the like) no longer wait for "Mine or Synced": the newer side wins, and the list says how many were settled that way. A Roleplay chat, its World, Dashboard and memory are one choice now; they were separate rows, so a pull could end with the messages of one device and the World of the other. Rollback snapshots, dice and traces go where their chat goes. The version not kept is now saved under `data/backups/sync-conflicts` for "Mine" too (in its `synced/` folder), as the list already promised.

- **Removed: the "Load the active app's rules when Molfar first touches the app" switch (`appContractOnDemand`, #174).** It was off by default since 1.7.3 and waited for real runs. Measured on DeepSeek V4.1 Flash with the real Roleplay app (seven tasks per mode, the two most telling three times): it cut the prompt by 5.7k tokens a call, but runs took far more steps (141 to 409 over the seven tasks, 6.1M to 20.3M tokens) and followed the app's rules worse (a change that belongs in `data/` went to the app's source once in three and never finished once; with the rules in the prompt it landed in `data/` three times in three). The active app's `AGENTS.md` and `data/README.md` stay in every system prompt, as they were by default. A workspace that had the switch on gets the default behaviour; the key leaves `settings.json` with the next settings change. The bench that measured it is `.claude/skills/browser-check/contract-bench.mjs`.

- **A model that cannot switch thinking off no longer spends a plugin's whole output limit on thinking (#588).** Roleplay's Library failed every 10 minutes with "empty or invalid reply" on Gemini 3.8 Flash through OpenRouter: the chapter call allows 2000 tokens, the model thought for 1916 of them, and the JSON answer came back cut. Plugins ask for no thinking, and for a model whose thinking is mandatory the engine then sent no reasoning field at all, so the provider used its default ("medium"). Now such a model (pi's catalog maps its "off" to null) is asked for its lowest level ("low" for 3.7 and 3.8 Flash). And a background call whose output reached the limit with at least half of it spent thinking is asked once more with three times the limit, capped by the model's own ceiling. That covers every plugin at once, where the World DM (#549) and Social (#556) had each raised their own limits. A streamed reply and a call that ran tools are never repeated; the cost counts both calls.

- **A connection's model list no longer disappears until a restart when one ask for it fails.** A connection set to "auto" (NanoGPT, OpenRouter, a custom endpoint) gets its models from the provider's own `/models`. The engine asked once per run and kept the answer only in memory, so one timeout, or a start with no network, left the connection without models for the whole run and every call named "its connection is missing, offline, or has no usable key" with the key fine (seen in a real log: a timed-out list at 09:48 and the same error every minute for the rest of the day; and 1618 errors on 24 to 25 November after a start with no DNS). Now a call that names a model the lists do not hold asks them first (a plugin call right after start, before any picker), a failed list is asked again at most once in 30 s (by such a call or by opening a picker), the last good list of each connection is kept in `credentials/<user>/model-lists.json` (outside the workspace) and serves a start with no network, and the error says "the model list of its connection could not be loaded (why)" when that is the cause. A named model that is truly missing is still an error, never swapped for another.

## 1.22.0 (2026-11-29)

- **pi-ai and pi-agent-core 1.2.0 -> 1.5.2 (#558), pinned to the exact version.** 1.5.2 is the newest release that is at least 7 days old with no hotfix after it (1.6.0 had a hotfix five days later, 1.7.0 is two days old). The engine's code needed two changes. (1) Since pi 1.4 an agent loop attributes its requests to pi; on OpenRouter that means `HTTP-Referer: https://pi.dev` and `X-OpenRouter-Title: pi`. The engine never sent attribution, so the built-in agent now passes `identity: { attribution: null }` (`AGENT_IDENTITY` in `src/agent/agent.ts`). (2) The catalog moved OpenCode Zen and Go from `opencode.ai/zen` to one path per protocol under `opencode.ai/inference`. A custom connection saved with the old URL would have lost the model sizes the catalog gives it (the context window would show as unknown). `MOVED_ENDPOINTS` in `src/providers/custom.ts` maps the old URLs to the new ones. pi 1.5 checks tool arguments with its own JSON Schema validator instead of TypeBox's. The engine still builds its tool schemas with TypeBox, which it imports itself, and uses none of the TypeBox-only features that the change drops. The built-in catalogs go from 1644 to 1767 entries: 270 added, 147 gone. The gone ones are models that pi's new catalog source (models.dev, since 1.5.0) no longer lists, plus realtime and image models that are no longer offered as chat models. OpenRouter models missing from the bundled list still come from OpenRouter's live list. pi's own fixes that reach users here:
  - more gateway errors are retried (upstream failures, "service temporarily unavailable", streams dropped after a reply began);
  - streamed tool-call arguments are parsed once instead of again on every piece, which made a large file write slow and heavy;
  - whitespace-only tool output no longer gets a 400 from some providers;
  - malformed final tool arguments now fail validation with the raw text, instead of running with half the fields;
  - OpenAI-compatible endpoints no longer get `"tools": []` in a request with tool history but no tools.
  
  Tests: `test/agent-identity.test.ts` (the attribution headers are off; a control run shows pi's default sends them), `test/apps.test.ts` (curated providers: old and new OpenCode Go URL). Checked by hand: agent turns with a tool call and a TypeBox schema, streamed, on NanoGPT (DeepSeek V4.1 Flash and GLM 5.3). Not checked: OpenRouter, Gemini and Anthropic on real keys (none on the machine used), and models that think on Anthropic-style APIs.

## 1.21.3 (2026-11-29)

- **The prompt inspector marks its total as an estimate (#388).** One prompt showed two totals: the inspector counts with the engine's own character estimate, which is also the budget and errs high on purpose (13% to 27% above a BPE count on prose), and Roleplay's prompt peek counts with a BPE tokenizer. Both stay as they are; the inspector now writes its total as "≈4.3k", and its tooltip says that "in / out" beside it is what the provider counted. The guide page Molfar says the same in one sentence (`client-agent/src/Inspector.tsx` `sizeLabel`).

## 1.21.2 (2026-11-28)

- **An open app catches up on edits it missed, and a build that missed one is no longer recorded as current (#535).** The engine sends a `build_needed` event only to the pages connected at that moment, so an edit made while a page's event socket was down (Vertep in the background on Android, a network blip) never reached it. The next edit then built only its own file from a builder session that still held the old copy of the missed one, and the engine stamped the module graph with the hashes on disk, so `needsBuild` was false, `app_check` said OK, and only Rebuild showed the missed change. Three changes: (1) the page re-checks `GET /v1/apps/:id/build` when its socket reconnects and when it becomes visible again, and builds what differs (`ensureBus`, `AppBuild.catchUp` in `src/builder/browser/host.ts`); (2) every update, also on a live session, merges the engine's list of files that differ from the last build (`GET /build/resume?graph=0`, the list without the graph) into the event paths; (3) the page sends the paths it built with the output and the ack, and the engine takes from disk only those hashes and keeps the previous build's for the rest (`stampGraph`, `partialHashes` in `src/builder/server.ts`). A build that is still behind its sources gets a status revision that never matches (`behindRev`), so the next open rebuilds the missed files from the saved graph and `app_check` asks for a build. A page from before this sends no list and is stamped as before. Tests: `test/builder-resume.test.ts` (the issue's case, an ack, a removed folder, an old page). Not checked: the reconnect on a real phone.

- **Sync asks once for a long chat, parts included (#537).** Roleplay is moving a long chat's older messages into a folder beside it, `chats/<id>.parts/<n>.jsonl` with an `index.json` (Roleplay PR 217 to 219, released in Roleplay 4.164.0). The conflict choice of a sync grouped files by their name up to the first dot inside their own folder, so each part was its own question; answering "mine" for the chat and "theirs" for a part would leave the chat's meta listing parts that are not the ones on disk. `groupConflicts` (`src/sync/manifest.ts`) now puts a file in a folder `x.parts/` in the group of `x`, so a chat with its parts is one choice and its title is read from its meta as before. Tests: `test/sync.test.ts`.

## 1.21.1 (2026-11-26)

- **An app update keeps the app's build, so the first build after it is no longer cold (#523).** The update route deleted the whole `dist/` of the app after every applied update (`src/server/app.ts`, in the code since the first engine release, before the module graph of #181 existed). The first build after each Roleplay update then bundled every package and built every module again on the device: about 22 MB sent and 3 to 10 minutes on a phone, against 13 MB and 24 to 36 s for a manual Rebuild of the same code. `dist/` now stays. Its status carries the old source revision, so the app counts as needing a build, and the build that follows resumes from the saved module graph (`GET /v1/apps/:id/build/resume`): only the files whose content differs are rebuilt, and the packages bundle is reused while `depsKey` matches. The old checks still send a full build when `package.json`, a lock file, `index.html`, `tsconfig` or `public/` changed, when the packages were reinstalled, or when the builder version differs. A page that is open when the update lands used to force a full build as well (`app_changed` with `updated`); it now asks for the resume first and builds everything only when the graph cannot be used (`src/builder/browser/host.ts`, `rebuild(why, true)`). Differs from the proposal in the issue: `index.html` and the build status are not dropped, because the resume needs the status and the page already waits for the build (the revision differs). A build that fails after an update shows the app's previous front, like any failed edit. Tests: `test/app-store.test.ts` (the build survives an update). Not checked: a real update through the Updates dialog with a page open.

- **A running build is visible, also on a phone (#524).** The shell showed a build only before the app's first paint, and a phone had no sign of one after that. Now: a thin "Building the app... 1:23" line above an open app while a build runs, also after pressing Rebuild; the centre overlay carries the same clock, the part being built ("Building app code...", "Bundling packages..."; `BuilderEnv.phase`, called by `DevSession.full`) and, after 15 seconds, a line saying a build can take a few minutes, longer on a phone, and to keep the page open. The toolbar Rebuild and the phone menu's Rebuild entry turn into a disabled "Building... 1:23". Settings > Developer says "Built and up to date", "Built earlier. It rebuilds when you open it", "Not built yet. It builds when you open it", "Build failed" or "Building..." with the clock, and refreshes when a build ends (its old labels described live editing, not the build). The state is shared through `client/src/build-state.ts`. A build that died inside the page (the watchdog stop, the output not landing) is now written to the engine log: the page calls the new shell-only `POST /v1/apps/:id/build/report` and the log gets `[build] <user>/<app> did not finish: ...`, at most one line per app every 10 seconds; the route is refused to app frames like the other `/build/*` ones. Three strings removed and six added in the 14 locales. Tests: `test/build-ack.test.ts`, the route lists in `test/security.test.ts` and `test/malicious-plugin.test.ts`. Checked in a browser on a throwaway engine (cold build, Rebuild on desktop and phone, Developer, the log line, resume on open); a real cold build of Roleplay on a phone was not.

- **An app can hand a short name to the app it opens.** `molfarShell.openApp(id, view)` takes an optional `view` (a letter first, then letters, digits and dashes, 32 at most, the same rule as the names an app declares for its settings page). The opened app hears it through `molfarShell.onView`, also when it was not running yet. It is meant as the short id of work handed over from one app to another (a fight from a Roleplay chat to the RPG app and the result back); the data itself travels in files the apps read from each other. An engine older than this opens the app and drops the view.

## 1.21.0 (2026-11-21)

- **The agent no longer mistakes a cut result for an empty one, and its grep reads a single file (#482, #483, #484).** Three causes of "the agent writes from memory and reads in a loop" are closed. (1) `grep` with a path that was one file searched nothing and answered "(no matches)", so the agent concluded text it could see was absent: a file path now searches that file (credentials and protected files still refused), a missing path is an error, a leading `(?i)` works, `p{L}` is a Unicode class, and an empty answer says how many files were searched. (2) To save tokens an older tool result is cut on each model call; the cut looked the same as an empty or failed result. The marker now names the call (a batched read lists its files), says the result was not empty and the call did not fail, and says to read again before quoting or editing; the system prompt and the small-window rules carry the same line and forbid quoting or editing file content from memory. The cut sizes are unchanged, so cost is the same. (3) `memory_propose` with `replaces` removed the whole entry that held the phrase: the confirmation card now shows that entry, and the tool description says the new entry must keep what should stay. An entry that brought its own date no longer gets a second one. Not done: a tool that fetches an earlier cut result back (a read again does it for files). Tests: `test/grep-tool.test.ts`, `test/context-fold.test.ts`, `test/agent-memory.test.ts`.

- **A plugin can read many files in one call: `host.fs.readMany(paths)` (#432).** Roleplay read each of its regex scripts (161 on a big workspace) as its own host call, which cost about half a second on every pass that builds a prompt. `readMany` takes a list of paths and answers a list of texts (null for a path that is missing or a folder), under the same jail as `read`: a path out of the data folder, or one that goes through a link, is refused. At most 5,000 paths and 32 MB of text a call. Measured in the real sandbox with 161 files: 440 to 530 ms one call each, 35 ms with `readMany` (`.fork/bench/fs-readmany.ts`). A plugin has to check that it exists (an older engine has no `readMany`). Tests: `test/plugin-fs-readmany.test.ts`.

## 1.20.0 (2026-11-20)

- **A Script card may run three times longer (#471).** The Script card's time limit was 0.5 s, read off the clock, so a busy computer or several agents at once pushed the stock Repetition guard (0.2 to 0.5 s alone on a laptop, measured) over it and it failed on every run with "the script ran longer than 500 ms". A script now has 1.5 s, the worker is ended after 3.5 s of wall time, and the scripts of one run may use 4 s together (they were 0.5, 2.5 and 2 s). Hostile scripts stay bounded by the same three limits and the memory cap. Files: `src/plugins/script-box.ts`; the Roleplay side is a cheaper stock Repetition guard (same output, about half the time).

- **ComfyUI on RunPod Serverless (#471).** In Settings > Images, a ComfyUI server whose address is `https://api.runpod.ai/v2/<endpoint id>` draws on a RunPod Serverless worker: the same filled workflow is sent as a job (`/run`), its status is asked until it ends (`/status`, every 2 s; a cold worker takes up to half a minute), and a job still running after 10 minutes is cancelled (`/cancel`). The key is your RunPod API key (required); the picture is read from `output.images[]` as base64 or as a link (fetched from the public internet only), and from `output.message` for workers older than 5.0.0. A worker cannot list its checkpoints, so the form shows a Models field for their file names; "Check" asks the worker's `/health`, which tells a wrong endpoint id or key at once. No new setting and no new kind: the address says it. Not checked against a real RunPod endpoint (tests run on a mock). Files: `src/images.ts` (`runpodEndpointId`, `runpodGenerate`), `client/src/image-settings.tsx`, one string in the 14 locales; tests in `test/images.test.ts`.
## 1.19.0 (2026-11-20)

- **The engine ships painted place icons and ready map plans (#454).** Roleplay's new places map draws every place as a painted icon (90 kinds: a fantasy town's tavern, forge, castle, cave... and a modern city's hospital, police station, cafe, skyscraper, metro entrance, gas station..., three to eight pictures each, 256 px WebP with alpha, 366 files) and can put a ready painted plan under the places (two packs: 32 fantasy plans and 40 modern-city plans, with thumbnails, about 14 MB together). `GET /v1/place-icons` lists the icon kinds with their variant counts and `/v1/place-icons/<kind>-<n>.webp` returns one; `GET /v1/map-packs` lists the packs and `/v1/map-packs/<pack>/<map id>[-thumb].webp` returns a map; both are read-only, need a signed-in user, and an app frame may read them (the bridge's allowlist, engine and browser copies, got the two GET rules). The pictures come from the owner's own pictures through `scripts/place-icons.py` (a magenta background keyed to alpha) and `scripts/map-packs.py`, with the kind-to-file list in `scripts/place-icons.json`; a release build copies `builtin-assets/`. An older Roleplay ignores all of it; an older engine makes the new Roleplay keep its emoji and the dotted grid. Files: `src/place-icons.ts`, `src/map-packs.ts`, `src/server/app.ts`, `client/public/app-bridge-host.js`, `scripts/dist.ts`; tests `place-icons.test.ts`, `map-packs.test.ts`, and the bridge cases of `malicious-plugin.test.ts`.

- **An engine picture in an SVG `<image>` loads inside an app (#460).** The app frame swaps a `/v1/` address for a `blob:` URL (a plain load in the frame carries no session) but only did it for `src`, `poster`, `srcset` and `style`, so an SVG `<image href="/v1/assets/...">` showed the broken-image icon. It now also rewrites `href` and `xlink:href` of `<image>` and `<feImage>`, including ones an app adds or changes later. Social's relationship map had worked around it. Tests: `test/app-bridge-assets.test.ts`.

- **An app reads another app's file of any size, in pieces (#467).** `host.peer.read(app, path)` refuses a file over 2 MB, so an app with read access to Roleplay could not open a long chat (one 717-message chat is 3.8 MB). `host.peer.read(app, path, { offset, maxBytes })` now returns one piece of at most 2 MB, cut after its last line break (or before a character it would split), with `next` for the following piece and the file's `size` and `mtimeMs`, so the pieces join back into the file and a change between them shows. The same checks run as before (declared paths, the peer's folder, no links), each call still holds at most 2 MB, and a call without the third argument works as it did. Tests: `test/app-reads.test.ts`.

## 1.18.1 (2026-11-19)

- **Settings > Memory: the embedding model is saved when you press Enter, leave the field or pick it from a list (#465).** It used to save only through the small Save button: a name typed on a phone and left with Enter or a tap elsewhere was lost, and a saved key, a provider change or a downloaded model refreshed the field and wiped an unsaved name. Now an unsaved name is kept and marked "Not saved yet". For OpenRouter (its public embedding catalog, with prices) and for your own API connections (their `/models` list) the field offers a list to search (`GET /v1/embeddings/models`, shell only). With Automatic, the "Default" line names both defaults (`defaults` in `GET /v1/embeddings/config`): API connections get `text-embedding-3-small`, OpenRouter `qwen/qwen3-embedding-4b`. Saving the choice leaves a line in the log.

## 1.18.0 (2026-11-18)

- **`POST /v1/images` takes a shape (#455).** An optional `aspect` (`"square"`, `"wide"` or `"tall"`; anything else is ignored, never an error) asks for the proportions of the picture. Not pixels: each backend maps it to what it supports. ComfyUI and AUTOMATIC1111/Forge keep the endpoint's own pixel budget from Settings > Images and change only the proportions (1024 x 1024 becomes 1344 x 768 wide), without an `aspect` the endpoint's own width and height are used as before. An OpenAI-compatible endpoint gets the sizes `gpt-image` (1536 x 1024, 1024 x 1536) and `dall-e-3` (1792 x 1024, 1024 x 1792) list, any other model the reshaped budget, and if that server refuses the size the call is repeated once with the endpoint's own size, so a shape never turns a picture into an error. NanoGPT gets the model's listed size nearest to the shape (a model that lists none keeps its default). Gemini gets `aspectRatio` (Imagen) or `imageConfig.aspectRatio` (Gemini Image). Models reached through the pi-ai catalog and OpenRouter's image endpoint have no way to take a shape and ignore it. Tests: `test/images.test.ts`. Social's place and district pictures ask for `wide`.

## 1.17.1 (2026-11-18)

- **A damaged `users.json` no longer makes the Windows program close without a word (#440).** After a power cut or a forced shutdown the accounts file could be left empty or cut off (it was rewritten in place), and the program printed its first log line and closed at once, with no way to read why. Now `users.json` and `sessions.json` are saved through a temp file and a rename, and a file that still cannot be read stops the start with a message that names it, says the accounts' data in `users/` is untouched, and what to do (rename the file, start again, create the account again). Nothing is reset silently. Every fatal exit of a downloaded program on Windows now prints the reason in one line with the log file's path and waits for Enter, instead of the window vanishing; the long stack stays in the log file.
- **An app frame's storage writes are cheaper (#418).** The frame's snapshot of the app's storage (kept in its address so a reload keeps what was typed) was base64-encoded one character at a time, about 120 ms of every write with 1.2 MB stored. It is now encoded in slices (same output, about 20 ms). The bigger fix for the typing lag is in Roleplay's message box, which now saves the draft after a pause instead of on every key.

## 1.17.0 (2026-11-17)

- **Updates dialog, apps with no update source (#318).** An app made on this device or copied in by hand now gets a quiet row too ("No update source", with a reason), next to the apps installed from a zip, so "where is my app" has an answer there.
- **The engine row's warning about apps names the right thing (#318).** It said an app "needs a different version of Molfar Vertep" and "may stop working after the update", but the app's `engine` range is checked against the app contract, not the release, and the apps named already failed today. It now says "app contract", shows the contract this engine supports, and lists only your own apps (it scanned every account's).
- **An app whose `engine` range this engine cannot satisfy is refused at install (#318).** A Git or Store install and a zip import stop with a message saying which contract the app asks for and which this engine has; before, the mistake (a release number such as `>=1.12.0` written there) showed only at the app's first update.
- Tooling: the browser-check skill's echo board compiles again, its Allow helper goes through "Review permissions", and the browser starts in English (#407).
- **The build-failed card tells a first build from a later one (#337).** When no build of an app has ever finished, the card and the app's own window say the first build failed and there is nothing to show yet, instead of "the app shows its last good build". Carries **Roleplay 4.136.2** as an app update: a lorebook file in the app's own format keeps its names, folders and settings on import (#295), a message you stopped no longer comes back into the box (#384), and the gallery's attach keeps the 8-attachment cap.

## 1.16.10 (2026-11-17)

- **Which embeddings source a device uses is no longer synced (#431).** The choice (the model, the source, the model connected on this computer) sat in the workspace's `settings.json`, which a sync and a backup carry, so a computer with a model of its own broke the embeddings of a phone that has only an online connection after every sync ("local" on a phone gives no embeddings at all). It now lives in `credentials/<user>/embeddings.json` (`src/embed-settings.ts`), a file neither a sync nor a backup carries. A device without the file takes over the old keys once (a connected local model that is not ready on this device is dropped, "local" goes back to "Automatic") and removes them from `settings.json`; a phone that already pulled the computer's old choice starts on Automatic. Not changed: the connections themselves (`connections.json`) still sync, and Automatic skips a local server that does not answer. Tests: `test/embed-settings.test.ts` (two devices through a sync, a backup, the one-time take-over). The guide pages Settings and Devices say it. Carries **Roleplay 4.136.1** as an app update: Stop shows at once on Regenerate (#382) and a streamed reply no longer loses its first words (#383).

## 1.16.9 (2026-11-17)

- **The 30 s a plugin asks for now reaches installed apps, and their hooks (#422).** A send on a phone failed with "...exceeded the maximum allowed time limit (ran 10.2 s, engine CPU 10.4 s, script stood still 1.1 s: the plugin's own work took this long)". The 1.16.8 note showed the call stopped at 10 s, not the 30 s the Roleplay plugin asks for. Installing or updating an app from its repository marks every bundled plugin "imported", and `limits.executionMs` was honoured only for "local" plugins. So 1.16.3 and 1.16.7 never reached the Roleplay people run; they were checked on plugins that were not installed that way. Now every plugin gets its `limits.executionMs` (10 to 30 s), in its routes and in its hooks (an `llmRequest` hook runs before every reply). This gives an imported plugin nothing new it could not already take: `limits.passes` let it run up to 12 passes of 10 s. Roleplay 4.135.2 asks for 30 s in its Dashboard, Litopys, World DM and Agents plugins too.
- Handbook: an installed app's plugins are imported, and the claim that the official Roleplay plugins are "local" is corrected.

## 1.16.8 (2026-11-16)

- **A plugin call that runs out of time now says where its time went (#422).** "The script execution has exceeded the maximum allowed time limit" kept coming back on a phone after 1.16.7, once on a new chat of under 50 messages with a small lorebook, where the plugin's work takes about a second. The limit is a wall clock, so it also counts time the plugin did not run, and the error never said which. The error now ends with a note, which the toast shows. The note gives how long the call ran, how much CPU the engine got, and how long the script stood still. It also names the likely cause: the device gave the engine little CPU (a phone pausing the engine app in the background, a busy computer), other calls shared the worker, or the plugin's own work took that long. Any call of 5 s or more is also written to the log with the waits for the data folder and for a worker. Nothing else changes: same limits, same scheduling.
- Corrects 1.16.7's note on the cause. The "25 ms" bench never reached the pass that builds the prompt. Measured in the sandbox, that pass took 6.8 s on a long chat with a 100-message lorebook window, and Roleplay 4.134.1 cut it to 4.3 s.

## 1.16.7 (2026-11-16)

- **A send may take up to 30 s in the Roleplay plugin (was 10 s).** `limits.executionMs` of a plugin manifest (10 to 30 s, a plugin with origin "local" only) applied to read routes only since 1.16.3 (#391). A send of a long chat on a slow phone or a busy computer still hit the 10 s default: "plugin roleplay__engine route POST /chats/<id>/send failed: The script execution has exceeded the maximum allowed time limit". Now the limit applies to every method of the plugin's routes; Roleplay's manifest already asks for 30 s, so only the engine needs the update. An imported plugin keeps 10 s.

## 1.16.6 (2026-11-15)

- **Cache lifetime per model, and keep-alive (#112).** Settings > Connections and models > a model > "Cache lifetime": "Provider's own" (as before), "Long" (asks the provider to keep the prompt cache for an hour with Claude, up to a day with GPT: no extra requests, but writing the cache costs more) and "Keep alive" (after a chat reply the engine sends a small request about every 5 minutes for up to 40 minutes, so a short cache does not lapse before your next message; it writes nothing to the chat). Keep-alive is off by default, needs the model's prices, is not used with tools or with thinking on Claude (other thinking models work: a thinking Gemini answered a 16-token request with an empty reply and still renewed its cache), stops by itself when the provider does not read the cache, and the panel counts its requests and says why it did not start (no price, no cached tokens on the reply, tools, Claude with thinking). "Long" is offered only where it was seen to work (Anthropic, Claude through OpenRouter, OpenAI): through NanoGPT a Claude model ignores the one-hour ttl and Argon answers 503 to the `prompt_cache_key` that comes with it, so there it is greyed out and never sent. Until now the engine never asked for a long lifetime, so every pause over 5 minutes paid the whole prompt again on Claude.
## 1.16.5 (2026-11-15)

- **A big backup zip no longer times out in a plugin that never reads it.** The archive travels inside the request body, and every route plugin of the app is asked in turn, so each one got a copy of the whole string in its sandbox call. A 70 MB library (a SillyTavern data folder) ran past the shared sandbox's 20 s in the first plugin (Roleplay's Agents), before the importer was asked, and the import ended with "sandbox call timed out" after its progress bar reached 100%. The archive is now taken out of the body handed to plugins (`bodyWithoutZip`); only a plugin with the `zip` permission gets it, through `host.zip`.
- **Plugins read a long text file of a zip as text up to 16 MB** (it was 2 MB; a larger one arrived as base64 and the importers skipped it without a word). A chat transcript of 2 to 3 MB now imports; the importer still cannot write a chat file over 4 MB.

## 1.16.4 (2026-11-12)

- **Plugins get embeddings lined up with the texts they asked for.** The engine does not embed blank text, so its list could be shorter than the plugin's; a plugin that paired `texts[i]` with `vectors[i]` got shifted pairs after the first blank one. `host.llm.embedResults[key]` now has one entry per text, `null` where the text was blank (Roleplay's lorebook embed pass was the one caller that could hit it).
## 1.16.3 (2026-11-12)

- **File names with a long dash or Cyrillic download again.** `Content-Disposition` was built from the raw name in four routes (assets, project export, files), and a character outside Latin-1 made the response fail with a 500. `src/server/disposition.ts` sends an ASCII fallback plus the RFC 5987 `filename*` form.
- **The per-app update check reports why it failed (#390).** `GET /v1/apps/:id/updates` caught nothing before it asked the repository; what `restoredState` or `codeModified` threw became a bare "internal error". It now logs the stack and answers with the error code. The cause on the reporter's phone is not found.
- **A trusted plugin may ask for up to 30 s on a read route (#391).** `limits.executionMs` (10000 to 30000, default 10000) in the manifest, for `origin: "local"` plugins and GET/HEAD routes only. The Roleplay engine plugin asks for 30000.
- Roleplay 4.115.0 and Social 0.15.0 come with this release as app updates: Roleplay keeps the vectors of a device that had not updated (#389), a reply from someone's view cuts the scenes that character missed (#392), the Dashboard tells kinds of kiss apart and whose deed an event is (#394), a clearer Scenes count; Social has an `@` popup list in forum replies (#393).

## 1.16.2 (2026-11-12)

- **Stop works while the prompt is still being built.** A Stop pressed after Send but before the model request opened (a few seconds on a cold start, longer with big memory) was dropped, and the reply was written anyway. The engine now parks that Stop for the chat's running route; the request that opens next is cancelled before it reaches the provider. `/__abort` answers `active: true` only for a generation that is really running (a finished one used to count), plus `pending: true` when it parked a Stop.

- Roleplay 4.114.0 comes with this release as an app update: Continue from someone's view, Dashboard "Not in the scene", the Vertep Medium preset, a Stop that keeps the half-written reply and stays quiet, a warning when the World DM deck comes back short. Docs from the handbook crawl: `.fork/RELEASE.md` now says what the code does; a test records that imported plugins do not run the insert ceilings of the memory plugins (not changed, awaiting a decision).

## 1.16.1 (2026-11-11)

- **Embeddings: one name per model, and vectors that stay on the device (#374).** The same bge-m3 is `bge-m3` on this computer and `baai/bge-m3` on OpenRouter, and a stored vector of another name is made again, so a laptop on the local model and a phone on OpenRouter rewrote each other's vectors after every sync. The engine now records the model that made the vectors under one canonical name (`src/embed-model-names.ts`: bge-m3 with its OpenRouter, Hugging Face and Ollama names, and OpenAI's three embedding models with and without the `openai/` prefix); the endpoint still gets the name it knows. Different models stay different. Switching one device between the local bge-m3 and OpenRouter's keeps its vectors. Roleplay 4.112.0 (an app update) moves the vectors themselves, and the embeddings status, out of the synced folders into the app's local cache, so a computer and a phone can use different models without touching each other's vectors; the memory itself (chapters, facts, chats) is still synced. Settings > Memory and its guide page say so.
- Roleplay 4.112.0 comes with this release as an app update: the matching-by-meaning vectors and the embeddings status stay on each device (#374); FRANKENX and Molfar tell the model what the app's notes in square brackets are (Litopys, Dashboard, World DM, directions, stage directions), as Vertep Lite already did, and Vertep Lite lists the stage directions note it was missing.

## 1.16.0 (2026-11-10)

- **A plugin's file write is atomic (#243).** `host.fs.write` truncated a file and then filled it, so a read that landed in between (the Roleplay engine plugin loading a chat while Dashboard, Litopys, World DM or an agent was rewriting it) saw an empty or half-written transcript. The content now goes to a temp file beside the target and is renamed over it, so a reader gets the old file or the new one; a plugin's settings file (`store/`) is written the same way. On Windows a rename can be refused while another program holds the target open without sharing; it is retried for about 150 ms and then falls back to the old in-place write, so a save is never lost to it. The temp file is `.<name>.<pid>.<random>.tmp` in the same folder and is removed when the write fails.
- Roleplay 4.110.0 comes with this release as an app update: a name in a lorebook key finds the same name in the other alphabet (Kael / Каел) under the book's Word forms switch (#254); Dashboard, Litopys, World DM and the agents report their own insert ceilings for the history budget, about 0.3 s more per send (#220); the recollection editor shows no wrong limit while the setting loads (#235). Details in `.fork/release-notes/1.16.0.md`.

## 1.15.0 (2026-11-10)

- **Molfar's mailbox takes skills (#198).** A skill card (`skill_propose`, `skill_edit`) now has Later beside Save and Skip, like a memory card: Later, a card nobody answered and a run with nobody to ask leave the whole skill (with its extra files) in the Mailbox tab of Memory and skills, shown as its full text or as a diff against the skill you have now, and a yes writes it and commits. A Skip is remembered, so the same skill is not asked for again; a revised version is a new proposal. A chat that finished while you were in another chat now waits in the Mailbox too (Open, Dismiss) and counts in the number on the brain button.
- **The mailbox number no longer lags.** The badge read the list every 30 seconds, so it stayed behind after Later or when a run ended; it now reads again half a second after a run ends, a card is answered or a background chat finishes.
- Help: a tip and the Molfar guide page describe the mailbox.
- Roleplay 4.109.0 comes with this release as an app update: a broken letters model now shows as a red Letters failure in the inbox after three failed checks in a row (Molfar.Vertep#198).

## 1.14.1 (2026-11-10)

- **The engine no longer dies when the local embeddings model reloads after a pause (#352).** On Windows the whole engine crashed (Bun: `napi_define_properties`, in `onnxruntime_binding.node`) when a hand-closed scene made Litopys embed new items after the model had been idle for a while. The model ran in a Bun Worker that was let go after 10 idle minutes and made again, which loads the native addon a second time in one process. It now runs in a Bun process of its own: a crash costs only that embedding (the call fails with the process's last words, the next call starts a fresh process), and letting the model go really frees its memory. The cause is a reading of the code and the report, not a reproduction; the real model on Windows was not run through the new process yet.
- Roleplay 4.107.0 comes with this release as an app update: **Suggest scenes** (a Scenes card at the top of a chat's record asks the model where the story turns, in the messages no scene holds; you tick the ones to keep and save them), the scene dialog rebuilt as a list of messages (tap the first and the last), the Characters column of the record no longer clips fact cards (#353), a pacing die and dice-reading If rules for the World DM and agents (#155). Nothing else in the engine changed.

## 1.14.0 (2026-11-09)

- **App settings are in the shell's Settings (#334).** Roleplay's chat look and behaviour (Chat Behavior, spell check, streaming, themes) were only on Roleplay's own "Roleplay settings" page, and nothing in the shell's Settings pointed there. An app can now name a settings page of its own in its manifest (`settingsView`); Settings lists such apps in an **App settings** group at the top, and a click opens the app on that page. Apps listen with `window.molfarShell.onView(fn)`; a name sent while the app is still opening waits for up to a minute. Apps that do not name a page are not listed. This needs an app update to show anything: Roleplay and Social name their pages in their next releases.

## 1.13.2 (2026-11-09)

- No engine code changed. This release carries **Social 0.3.0** as an app update (#309, #311, #312 to #316, #320, #322): the forum (search, pages, closing and removing topics, Back button), **Life** (a diary per character, first messages in the messenger, an optional daily feed of outside news), an emoji picker with its own colour emoji font, a page for your own personas ("Your profile"), a Model tab and a generated picture for each profile, a week of its own for every character, and the app following the language and theme of the shell. See the Social CHANGELOG (0.3.0).
- **Social asks to read Roleplay again.** Its manifest now also lists `litopys/portraits.json` in `reads` (so the portrait of a character can come along with an import). A permission you gave before covered only the files that were shown then, so the engine asks again on Home the first time Social opens after the update. Allow it once more.
- Social's Life plugin is the only plugin of the app with the `network` permission and a list of hosts; by the engine's code an official app's update is applied without the permission review that other apps get (read in the code, not tried on a real update yet).

## 1.13.1 (2026-11-09)

- **Apps can send you Home.** An official app calls `window.molfarShell.openHome()` and the shell switches to Home, where each app's details and its "Access to other apps" setting are. Social uses it in the "no access" dialog of the Roleplay import. Only the app on screen is heard; an engine without the call has no `openHome`, and the app keeps its text hint.

## 1.13.0 (2026-11-09)

- **Apps can tell you something is waiting (#310, step 5).** An official app calls `window.molfarShell.notify({ count, title, text })`: the number goes on its tab in the shell, and the message shows as a short popup in the bottom right corner (or as a system notification when the window is not in front; nothing while you look at the app). A switch per app on its page on Home ("Notifications from this app", on by default); the browser's own permission and the Settings switch for system notifications still decide the system notification. Official apps only; plain text, capped (80 and 200 characters), one message per app every 5 seconds.
- **Apps can read other apps, with your say (#310, step 2).** An app's manifest may list files of another app it wants to read (`reads`). The first time such an app opens you are asked once ("Allow <app> to read your <other app> data?"); the answer is kept outside the workspace (an app cannot grant itself access), covers only the files that were shown, and is changed any time on the app's page on Home ("Access to other apps"). A plugin with the new `peer` permission then gets read-only `host.peer.read/list/stat/apps` for exactly those files: no links followed, 2 MB per file, no host paths in errors. New shell-only routes `GET /v1/apps/:id/reads` and `PUT /v1/apps/:id/reads/:peer`, blocked for app frames. Not on Windows-only paths: the symlink cases of the new tests need a Linux/CI run.
- **Apps can follow the shell's theme (#310, step 7).** Every app frame is told the shell's colour theme at the handshake and on each change: `window.molfarShell.theme()` ({ id, scheme, vars }), `data-shell-scheme` on the root and a `molfar:shell-theme` event. Data only.

## 1.12.2 (2026-11-08)

- Docs: the guide page "Settings" is translated again in all 13 languages (it had been stale since 1.11.0; the reader showed English). The browser-check mock model can answer "No endpoints found that support tool use" (`POST /__refuse-tools`), for checking how a chat behaves with a model that refuses tools. No engine code changed.
- This release carries **Roleplay 4.103.0** as an app update (#235, #274, #304): six new Help articles (the Canvas chat shelf, the World tabs, the Constellation map, the card-task model, the opening hint of a continued chat, the /gallery dialog), the guide pages Canvas, Litopys, Long chats, Memory and World DM translated again in 13 languages, Enter saves a number field in the Litopys settings.

## 1.12.1 (2026-11-08)

- No engine code changed. This release carries **Roleplay 4.102.0** as an app update (Molfar.Vertep#264): **deep memory over the archived chats of a story**. A chat that continues another now finds, by its words, the original messages of the earlier chats of the same story and brings one or two word-for-word passages into the reply (on by default; the index is made when the earlier chat goes to the Archive; a switch in Library > Litopys settings), What fired counts it over the whole chat, and an experimental switch, off by default, lets the meaning of a chapter open an old chapter as well. See the Roleplay CHANGELOG (4.101.0 and 4.102.0).

## 1.12.0 (2026-11-08)

- No engine code changed. This release carries **Roleplay 4.100.0** as an app update (Molfar.Vertep#288): a story of many chats keeps its beginning (the three nearest earlier chats are read whole, every older one comes in as one condensed part; a setting for its share), **turning points** (events the story turns on, kept nearly word for word with how each character feels about them, a new Library tab, a chapter you marked always proposes one, one built on a lie is marked untrue for everyone who does not believe it), a Data Bank book of an earlier chat now reaches the whole chain, the far part is its own source in What fired, the lorebook entry panel opens from the left over the whole book, and World settings look like the Litopys settings. See the Roleplay CHANGELOG (4.100.0).

## 1.11.8 (2026-11-08)

- No engine code changed. This release carries **Roleplay 4.99.0** as an app update (Molfar.Vertep#263 and #293): a finished story can be **archived** (a status on the chat, read only, out of the list and Home), the earlier chat of a continuation is archived by itself (Canvas link, Continue in a new chat, the new-chat step; a switch in Library > Litopys settings, on by default, with an Undo toast), a long quiet chat gets a "Long chat · archive?" tag, an archived chat costs no model call, and the guide's translations in 13 languages were refreshed.

## 1.11.7 (2026-11-07)

- No engine code changed. This release carries **Roleplay 4.98.0** as an app update (Molfar.Vertep#184 P7, P8 and step 8): a memory fact can be known to a whole group (a guild; a card tag `group: Name` or `faction: Name`, or Members on a World group or place record), the ties between characters reach the Dashboard part of the prompt, a folded line under the newest reply says what the Dashboard recorded, and a chat that continues earlier chats can carry word-for-word passages of any chat of the chain (off by default; words only, found by rare shared words). The Agents guide page lists the four run lanes, and the architecture docs and README describe what is built. See the Roleplay CHANGELOG (4.98.0) for details.

## 1.11.6 (2026-11-07)

- No engine code changed. This release carries **Roleplay 4.97.0** as an app update (Molfar.Vertep#184 P4 and P5): a lie told in front of others is believed by the people who heard it, an old lie becomes a Belief fact in Litopys, you can say what was a lie, and the Library's Suggestions get a third mode, "Only risky ones" (the default of a new install), where routine changes apply at once with an Undo and risky ones wait with the reason. See `.fork/release-notes/1.11.6.md`.

## 1.11.5 (2026-11-07)

- Sync: after a pull the engine tells open apps which of their data files it wrote (`look_changed`), so a pulled preset shows without a reload even where the file watcher does not run. The log lists the files a push or pull moved, grouped by area. (Molfar.Vertep#180, cause of the missing preset still open)
- App routes: a route queues a workspace commit only when it can have changed something (a non-GET/HEAD call, or a read that wrote a file). A read no longer starts a full status walk, which slowed the next call when an app held a large `node_modules`. (Molfar.Vertep#163)
- Edge TTS: when the refused handshake carries no `Date` header (Bun 1.4.0), the engine reads the server time with a plain HEAD request, so the clock-skew retry works. (Molfar.Vertep#143)
- Tests: the request pacer uses a monotonic clock. (Molfar.Vertep#173)
- Carries **Roleplay 4.96.0** as an app update: helper models get the persona and character names instead of raw `{{user}}` and `{{char}}`, a chat with Litopys off on the Prompt board stops background model calls, and the memory-insert reserve counts "who knows what" in a normal chat whose card has several names. (Molfar.Vertep#156)

## 1.11.4 (2026-11-07)

- No engine code changed. This release carries **Roleplay 4.95.0** as an app update: **folders for lorebook entries** (nested up to three levels, drag and drop with the mouse, six colours, optional `folder` on an entry and `folders` and `folderTones` on a book), an entry opens in a **drawer from the right** on a computer, **Chat CSS** in a chat's More menu (`css` in the chat meta), and a long lorebook entry no longer traps scrolling on a phone (reasoned fix, not reproduced).

## 1.11.3 (2026-11-06)

- No engine code changed. This release carries **Roleplay 4.94.0** as an app update: the **Draw places that have no picture** switch is always listed in World > Backgrounds (greyed out with the reason while something is missing), a drawn place or portrait **no longer fails with 402 "Insufficient available credits"** on a funded account (the description call now caps its output), a place with a person's name in it is described **in the story's own setting**, and a new **Look of the pictures** field adds a few English words to every background drawn for a chat.

## 1.11.2 (2026-11-06)

- No engine code changed. This release carries **Roleplay 4.93.0** as an app update: **a long chat's vectors no longer stop the chapters** (a 3072-number embeddings model passed the 4 MB limit for plugin writes; vectors now go on in extra files, for chats, the Data Bank and the lorebook cache), **Letters from cards** have a one-tap Turn on card at the top of Characters and in Home, **portraits for cards that have none** (Draw in the card editor and Draw missing portraits, with a choice of image model, a local ComfyUI or an API model), **places drawn on the spot** in World > Backgrounds, **Botbooru** as a Marketplace source, and small fixes (#210, #266, #267). Details: Roleplay's CHANGELOG, `.fork/release-notes/1.11.2.md`.

## 1.11.1 (2026-11-06)

- No engine code changed. This release carries **Roleplay 4.92.0** as an app update: a **Request size** button in the chat header (tokens of the last request and the model that got it, coloured against a limit you set; past the limit a popup offers to continue in a new chat, in one click, with the preset, persona, model, agents and the story), **What fired** (the Lore button is now Fired and shows what went into the last reply), and a guide page on long chats. Details: Roleplay's CHANGELOG, `.fork/release-notes/1.11.1.md`.

## 1.11.0 (2026-11-05)

- New (#255): **an embeddings model on this computer, one click.** Settings > Memory has a block "On this computer (optional)" with two models, bge-m3 (recommended, 587 MB, best on Ukrainian, Russian and English) and EmbeddingGemma 2 (346 MB), and a button **Download and connect**. The engine first installs the program that runs the model (85 MB, once), then downloads the model (checked against its checksum, an interrupted download continues from where it stopped, the window may be closed), and connects it: it comes first in Automatic and the online connection stays as a backup. It is free, nothing leaves the computer after the download, and it takes memory (about 1.1 GB or 0.6 GB) only while it works and for ten idle minutes. Delete gives the space back. It runs when the engine runs from source or from the npm bundle (under Bun), not in a compiled build or the phone launcher. Plugins may say whether a text is a "query" or a "document" (`kinds`), which EmbeddingGemma 2 needs for its prefixes.
- Embeddings pick their source by themselves (#184): in Automatic, a model on your own computer (LM Studio, Ollama; no key needed, its embedding model is found in its model list) comes first, then API connections with a key, then OpenRouter. Settings > Memory says so.
- Reply requests carry `scanModel` (the embeddings model that made the scan vector) so a memory plugin ranks by meaning only against vectors of the same model.

## 1.10.6 (2026-11-05)

- Roleplay 4.90.0 comes with this release as an app update: voice colors that hand themselves out (a card of several characters colors each person by itself; any other chat has "Voice colors" in the chat menu; colors are all different, kept with the chat, and a card with its own colors is left alone), and a fix for the Dashboard stalling on a long chat with "exceeded the maximum allowed time limit" (#245, a regression of 4.88.0: the first update of an old chat now takes 2.5 s instead of over 10 s, later ones 0.9 s instead of 3 to 5 s on a real chat). Engine code is unchanged.
- `.fork/bench/dashboard-update/`: scripts that time the Dashboard update in the engine's own plugin sandbox (a built long chat, any plugin file, per-function timers).

## 1.10.5 (2026-11-04)

- Roleplay 4.89.0 comes with this release as an app update: presets can read which app features are on in a chat as `vertep.*` flags, in `{{#if}}` and section conditions (#237); Write for me, Polish and the continue nudge follow the preset's picks; a "Works with" line in the Preset panel; Vertep Lite says Vertep is the app; Export and Import keep a preset's Choices, conditions and groups (#238); SillyTavern presets import as shipped: modules that are off stay off, `[PICK n: TAG]` tags and ↑/↓ pairs become Choices, "do not touch" blocks are locked, the authors' explanations become hints and notes (#239).
- The in-browser build no longer stops after a fixed 5 minutes while it still works (#190): it stops after 3 minutes without progress (time hidden does not count) or 30 minutes in all, and a second tab no longer forces a second build beside a slow one.
- The repository stops tracking `.agents/` (a local copy of the skills that 1.10.4 shipped by mistake, with a key file; the key was revoked).
## 1.10.4 (2026-11-04)

- Roleplay 4.88.0 comes with this release as an app update: one identity for every person, thing and place of a chat, shared by the Dashboard, the World DM, Litopys and agents (one person is no longer two Dashboard characters; merge and "different people" in the Person tab; a thing keeps its identity on a person, on the floor and in another place, and a place keeps what was left in it) (#240); the Dashboard sensor reads whole replies with a word scan, the card's Attire line and a ledger of worn and held things, and asks the writer to show clothes after six turns (#236); agents can change Dashboard fields with Undo (#132); a chat no longer jumps to its oldest message during background refreshes (#241). The engine itself has no code changes. Details in `.fork/release-notes/1.10.4.md`.

## 1.10.3 (2026-11-03)

- Roleplay 4.87.0 comes with this release as an app update: ten more Help articles (new chat, the Chats page, chat files, What this chat carries, the "+" menu, Sprites, Backup and restore, display switches, Arcs, Home customizing), help inside the agent editor (a folded "What goes in and out" block in the Card tab and three articles on agents), a Message format pick in Vertep Lite (on by default), a card's Dialogue highlight that now colours its own quotes, a setting for the length of one recollection, and a fix: "Reset look and local settings" no longer deletes folders, the Backgrounds list and connection profiles (#145, #148). The engine itself has no code changes. Details in `.fork/release-notes/1.10.3.md`.

## 1.10.2 (2026-11-03)

- App routes answer in tens of milliseconds instead of a second (#232). Measured on 1.10.1 in a throwaway engine with a 3000-file workspace: a route of the smallest plugin 975 -> 17 ms, a 4000-item GET 1010 -> 50 ms, a POST that writes a file 1020 -> 21 ms, four GETs at once 3970 -> 200 ms, eight at once 7800 -> 170 ms. Two causes: every plugin call of the whole engine ran on one sandbox worker, one after another, and every route ran a `git status` walk over the whole workspace before it answered.
- Plugins: the sandbox is now a pool of 2 to 4 workers (`MOLFAR_VERTEP_SANDBOX_WORKERS` sets the number, up to 8). An idle worker ends after 5 minutes, and a worker past 192 MB of wasm memory is replaced. Calls that may write an app's data dir (POST, PUT, DELETE, tools, hooks) run one at a time per app, so a handler that reads a file and writes it back never loses an update; GETs of one app still run side by side. Without this guard eight parallel read-modify-write calls left 2 in the counter instead of 8.
- A route that had finished its work could come back as "sandbox aborted ... JS_FreeRuntime" when the wasm runtime failed while being freed. The answer now leaves the worker before the runtime is freed, so the failure costs the worker, not the answer. A worker that is still freeing its runtime gets no new call, and calls queued behind one that fails run again on another.
- App routes commit after they answer. The commit goes through an ordered queue with one status walk per batch, and `/v1/git/log`, commit and restore wait for the queue first. Files of an app whose route is still running wait for that route's own commit and are not labelled `out-of-band`. Known change: routes that arrive while a commit is running share one commit (`app(notes): GET /big (+38 more)`), so history has fewer, larger entries. A commit still queued when the engine is killed is lost as a commit; the files stay on disk and the next commit labels them `out-of-band`.
- New: a user guide in Help > Guide, ten linked pages in the engine's book plus every app's own guide, translated for the 13 other locales. Molfar reads the same pages when a user asks how something works, instead of reading code (#230, #225).

## 1.10.1 (2026-11-02)

- An app that never builds now says why. The in-browser builder used to wait for its hidden frame with no limit: when the browser never started it (a reverse proxy in front of the engine that passes neither the `Host` header nor `X-Forwarded-Proto: https`, so the frame's Content-Security-Policy names the wrong address; a frame-blocking extension), the tab stayed on "Building the app" for ever, with no CPU use, no log line and no console error in the main window. The frame now has 30 seconds to start (the esbuild download does not count, so slow phones are not hit) and esbuild two minutes more, and the error says what the usual cause is and what to look for in the console (#224).
- A refused build request is shown as an error. Behind a proxy that rewrites `Host` the engine refuses every write as cross-origin, and the tab showed "Another open tab is building this app" for ever (about one request a second). It now shows the engine's own message, at once or after three refusals in a row while waiting.
- Checked in a real browser against a throwaway engine with several proxies: the unfixed code stayed on "Building" for 150 s without an error, the fixed one shows the error in about 34 s (frame) or within 5 s (refused request); direct addresses and proxies that pass the headers still build in about 9 s. Whether the reporter of #224 has such a proxy is not known, so that issue stays open.

## 1.10.0 (2026-11-02)

- Roleplay 4.86.0 comes with this release as an app update: a journal for each character in the open Dashboard (a thought, how they see the people they know, what they want after a scene; no extra model call, the thought fades after 3 turns, settings under Dashboard > Journal, its own part "Dashboard · journal" in the prompt inspector), and the Dashboard clock fixes (#207): the date no longer falls a day behind after "the next morning", the story model is told "about 09:00" instead of inventing an hour, and a scene with your character alone keeps its date and time. The engine itself has no code changes.

## 1.9.7 (2026-11-02)

- Fix: a reply could come back empty or a few tokens long once a chat filled the model's context window (Discord report: a 64k window, long chats, "works when unlocked"). The model library lowers the output limit of every request to what is left of the window after its own estimate and a 4096-token margin, never below 1; Roleplay already trims the prompt to the window minus the reply, so the margin took all the room and `max_tokens` went out as 1. When an app names the output limit, the engine now sends it as it is. The agent keeps its own limit.
- Plugins: a new optional hook `insertCeiling` lets each plugin report how many prompt tokens it may add to a chat; a sibling's route called with `?insertceilings=<chatId>` reads the answers as `host.insertCeilings` (#217). Nothing uses it yet: Roleplay keeps its own table until it declares ceilings, so no app update is needed for the fix above.

## 1.9.6 (2026-11-02)

- Roleplay 4.85.0 comes with this release as an app update: search words for new facts and chapters (the memory finds an old fact when you ask in other words), the history leaves room for every kind of memory block on a small context window, and an optional hidden "who knows what" plan for narrator replies, off by default, plus the memory-injection changes already on Roleplay main (answer language, newest recollection by your message, memory shapes behavior, soul temperament). The engine itself has no code changes. Details in `.fork/release-notes/1.9.6.md`.

## 1.9.5 (2026-11-01)

- Roleplay 4.84.0 comes with this release as an app update: chapters follow who saw the scene (a character's reply no longer carries a chapter that character was not in), a warning under a reply when a character acts on a secret it should not know (#184, P2 and P3), Lorebooks gets an Export menu and the right arrow for Import, and the "..." menu of a fact in the Memory overview can be pressed again (it sat under the scrollbar). The engine itself is unchanged in this release.

## 1.9.4 (2026-11-01)

- Roleplay 4.83.0 comes with this release as an app update: characters know less than the player (#184). A character's reply carries only the story facts that character knows (a fact only the player or another character knows no longer reaches it), a narrator reply gets a short "who knows what" list (on by default, Settings > Memory), a new fact with no "who knows it" is known to the people of that scene, a group in narrator mode gets each character's notebook, and a Data Bank file scoped to one character goes in only when that character speaks. Measured on 16 synthetic scenes: a local 9B model leaked a secret in 16 of 24 replies without the filter and in 0 with it; the narrator list cut 14 leaks of 24 to 4. The engine itself is unchanged in this release.
- Dev: `scripts/leak-scenarios/` in the Roleplay app (leak scenes judged by a model) and a long-chat bench, `.fork/STATE.md` has the numbers.

## 1.9.3 (2026-11-01)

- Roleplay 4.82.0 comes with this release as an app update: trying an agent on a real chat (#137), two ready map agents and a `grid` widget (#140), agent sets with "used by N chats", the last set per character and one switch for notes (#138), a permissions dialog with model roles, plain error texts and drag reorder in the Forge (#139).
- Dev: skill `browser-check` has a Forge check run on the real Roleplay app with the fake model (#141); the real-model checklist stays manual (`.fork/handoff/forge-checks/MANUAL.md`).
- Molfar: a new tool `agent_dry_run`. It runs a Roleplay agent (a draft or an installed one) over a real chat and reads back what happened: what the chat gave the agent (an empty Dashboard field is marked), the question each model card would ask, what every wire carried, and what the agent would write and show. Nothing is written to the chat. By default no model is called: cards get an example answer or one Molfar passes in, to see how the agent copes with a bad one. A run on the chat's model costs tokens, so the user confirms it first (no question for a local model or with cost checks off). Needs Roleplay with the trial route (#137).

## 1.9.2 (2026-11-01)

- Molfar's mailbox (#175). Memory suggestions Molfar cannot settle with you right now wait in `memory/mailbox/` instead of blocking the end of a run or being lost: the end-of-task suggestions, a card nobody answered, a run with nobody to ask, and the new "Later" answer on the live card. Memory and skills has a Mailbox tab and a count on its button; Save is the same write as a card's (a commit, text editable first), Skip is remembered so the same entry is not suggested again. Routes `GET /v1/agent/mailbox`, `POST /v1/agent/mailbox/accept` and `/skip`. Skills and other kinds follow (#198).
- Roleplay 4.81.0 comes with this release as an app update: letters from cards (#72, off by default, Characters, More, Letters from cards), a fix for the crashing Characters, More menu, and agents reading Dashboard fields (#132).

## 1.9.1 (2026-11-01)

- Roleplay 4.80.2 comes with this release as an app update: four fixes on Home. "Open in Marketplace" opens that card's page, "From your library" shows text, tags and a played line instead of a blank space, "Waiting on you" lists what waits, "Pick up the story" frames the portrait.
- Settings > Sync: the progress line ("Downloading 120 of 4000...") stays on screen while a pull started from the "Changed on both devices" panel runs; before, only the plain Pull button showed it.
- Release builds and CI use Bun 1.4.4 (was 1.4.0). Under 1.4.0 the Edge voice could not correct a skewed PC clock and failed with a bare 403 (#143); 1.4.4 passes the headers the retry needs.

## 1.9.0 (2026-11-01)

- Roleplay 4.80.1 comes with this release as an app update: the phone menus take the rail's colours (with an Agents tile), New chat is the one filled button of the chats list, and the fixes of a browser check of 4.80.0 (sheet widths, Home's header on a phone, the World DM Profile select and dimmed switches, the Lorebooks column, text under 12 px on the new screens).
- Roleplay 4.80.0 comes with this release as an app update: the interface overhaul (#191). A shared base (five named text sizes with a 12 px minimum, one look for folds, setting rows, sections, cards and buttons), then screen by screen: the World DM panel as three task cards, the Dashboard Sensor tab, the chat header, a side panel with a colour per item and an Agents link, a Home bento you can customize, Characters with always-visible folders, and Lorebooks with a wide list and the entry editor in a side panel. Settings left the side panel for now (open Roleplay settings from Home) and the empty Memory tab is gone.
- Roleplay 4.79.0 comes with this release as an app update: Personas, a new look (#186). The overview shows cards with a portrait, a one-line summary, tags, chats, tokens and how much of the profile is filled, with a preview panel, search, four sorts, tags and folders, and a select mode. A persona's page has a banner and tabs (Core, Profile, Bindings, Lorebooks, Memory, Colours, Gallery), a model for the card's tasks, and "Generate image" for a portrait. New persona is a chooser: write it yourself, a short interview, or from a file. The preset list marks the default preset with a star.
- Roleplay 4.79.1 comes with this release as an app update: the World book fills itself from the story whatever the DM's level (#185), and the Dashboard keeps what characters wear and hold and where everyone stands. The sensor reports changes, the plugin keeps the lists, so outfit details no longer drop piece by piece; a switch in Dashboard settings turns the "where everyone stands" block off.
- Molfar: the built-in `ux-review` skill, which Molfar reads before it builds or changes an interface, now sets a design bar (practical, native, designed, client-first), asks for a short plan with variants before the code, and says how a fold must look (a visible header with a summary when closed, never a fold inside a fold). It also asks that the one button that commits something stands out from the rest, and that no text is smaller than 12 px. A workspace copy of the same name still replaces it.

## 1.8.1 (2026-10-31)

- A reply a provider cut short now says why. A stream that ends with `finish_reason: "error"` used to show only "Provider finish_reason: error" (reported with Argon through Nous); the error now carries the host's own reason (OpenRouter's `native_finish_reason`, an error on the choice, or the chunk's other fields) and the whole chunk goes to the engine log. Not covered: the built-in agent's replies, and a retry of a reply cut mid-way (`upstreamStreamError` in `src/models.ts`).
- Roleplay 4.78.1 comes with this release as an app update: one character is no longer listed twice on the Dashboard and in the Litopys when the card's Soul is keyed by the first name, and a button on the character card takes a character off the Dashboard.

## 1.8.0 (2026-10-30)

- Roleplay 4.78.0 comes with this release as an app update: the World DM is on by default and builds places, things and what people wear and carry from the story, with a short "World · here" note on every reply; a World book, a Places tab and backgrounds bound to places; the side Dashboard is wider with coloured tabs, change counters and an animated weather tile; the open Dashboard gets Here, Outfit and things, a World button and full screen. The engine only changes its version (#176, follow-up #185).

## 1.7.3 (2026-10-30)

- Roleplay 4.77.0 comes with this release as an app update: sprites in outfits and per character, tags as folders in Characters, a World build model row, cause links between Litopys facts, and a faster preset import.
- Apps: reopening an app after a change no longer rebuilds everything (#181). `docs/`, `test/`, `scripts/` and top-level markdown files leave the source fingerprint unless the last build read them; every dev build saves its module graph with a hash per source file, and an open that needs a build asks `GET /v1/apps/:id/build/resume` and updates only the changed modules, or acknowledges the open when nothing the build reads differs. Anything unusual falls back to the full build.
- Storage: Settings > Storage finds pictures in the asset store that nothing references and are older than 7 days and moves them to `assets-store/.trash`, kept 30 days with restore and a confirmed empty (#171). Shell-only routes under `/v1/storage/assets`; the scan counts any 64-hex string in any text file of the user's folder; the trash is not in backups or sync. `putAsset` refreshes `storedAt` on every upload and the asset manifest is written atomically.
- Molfar: setting `appContractOnDemand` (off by default, a checkbox in Memory and skills) sends the active app's `AGENTS.md` and `data/README.md` with the first tool result that touches `apps/<id>/` instead of in every system prompt; a first call that would change the app is held back once and answered with the rules (#174).

## 1.7.2 (2026-10-29)

- Roleplay 4.76.0 comes with this release as an app update: a persona and a saved World DM world carry their own long memory across chats, like a card does, off until a chat switches it on (#99).
- Molfar: after a task of 8 or more steps in which the model proposed no memory itself, one extra call with the same model looks back and may suggest up to three changes to the memory: add an entry, replace an outdated one, or remove one that no longer holds. Each comes as the usual Save/Skip (or Remove/Keep) card after the reply; nothing is written without a yes. On by default; the switch "Suggest memory after long tasks" is in the Memory and skills dialog (`memorySuggest` in settings.json). The extra call shows in the prompt inspector as `agent-memory`, not in the run's token chip (#99).
- Molfar: a memory card that nobody answered (Stop, a lost connection) used to save the marker text "(stopped)" as the entry; it is a skip now (#99).
- Molfar: the run's token chip on the agent page shows where the input went (prompt, tools, earlier tasks, this task's steps, tool results) in its tooltip, and every run record keeps the split (#101).
- Molfar: tool descriptions are shorter in every mode, not only for small windows: the tool list is about 23% smaller (7,033 to 5,395 tokens with every group shown) on every model call. Parameters are unchanged; the facts the model acts on stay in the text. The small-window text for `checkpoint` wrongly said data/ is never touched; it now says it is left alone unless files are passed in `data` (#101).
- Molfar: `edit_file` takes `edits: [{oldText, newText}]` for several changes to one file in one call (up to 20, applied in order, all or nothing, one commit); before, each change was its own model step (132 of 2,208 steps in one workspace). The replacement text is now literal: `$&` or `$1` in it were treated as patterns before (#101).
- Molfar: after two single lookup steps in a row (read_file, grep, json_get, a looking bash command), and again every third step of such a streak, a one-line reminder rides on the newest tool result: ask for independent lookups in one reply. Only the copy sent to the model changes (#101).
- Molfar page: the "Chats in this project" block on the project page folds to its header and count with a click (remembered per project, open by default), and each project in the sidebar has a "+" that starts a new chat inside it (shown on hover, always visible on a phone and with a touch screen).

## 1.7.1 (2026-10-29)

- Roleplay 4.75.0 comes with this release as an app update: named boards for the Chat links canvas (#108), Marinara exports import (#96), the shared progress card for the Regex and Memory imports (#116), small phone fixes (#146). Details in the Roleplay changelog.
- The program is now called `molfar-vertep` (`molfar-vertep.exe`) instead of `chrysalis` (#66, step 2). Archives hold only the new name. An update from 1.2.3 or newer renames the program for you and keeps the old file as `.old` for a rollback; a copy older than 1.2.3 cannot update across this and needs one manual download. The `molfar-vertep` command replaces `chrysalis` on your PATH (the old link is removed where it is ours).
- The rest of the internal names moved with it, and what an old install left behind is carried over: the app-data folder (`%LOCALAPPDATA%\MolfarVertep`, `~/Library/Application Support/MolfarVertep`, `~/.local/share/molfar-vertep`) is renamed from the old one on first start, `logs/molfar-vertep.log` takes over `chrysalis.log`, `MOLFAR_VERTEP_*` variables are read before `CHRYSALIS_*` (both work), the session cookie is `molfar_vertep_session` (a browser signed in under the old one stays signed in), and the browser-stored preferences (theme, language, tabs, drafts) move to `molfar-*` keys. The Docker volume is `/molfar-vertep`; a setup that still mounts `/chrysalis` keeps working and gets a note. The Android library is `libmolfar-vertep.so` and the app's Java package `io.github.molfarwav.vertep` (the app id and its updates are unchanged).
- For apps: `window.molfarShell`, `window.molfarStorage`, the `molfar:storage` event and the `molfar:beforeUpdate` / `afterUpdate` / `beforeFullReload` hot-reload events are the new names, `x-molfar-app` the new header. The old names (`chrysalisShell`, `chrysalisStorage`, `chrysalis:*`, `x-chrysalis-app`) keep working, so installed apps need no change. An app's saved browser storage moves to the new key on its next save. Build status moved to `dist/.molfar-build.json`.
- Kept as they are on purpose: the profile backup's `kind` and the AGENTS.md marker (file formats an older Molfar Vertep still reads), the opencode client header, archive names up to 0.9.0 in the update check, and the AGPL notice naming the upstream project.

## 1.7.0 (2026-10-29)

- Roleplay 4.74.0 comes with this release as an app update: expression sprites keep their quality and the limit on how many a card holds is gone (#167), imported SillyTavern presets keep the card's post-history instructions, narrator groups no longer forbid writing the user outright, and the Dashboard sensor and Litopys read replies without the blocks a preset hides (#85).
- Images: Gemini API as an image backend (#62). With a Google (Gemini) key in Connections, the Imagen and Gemini Image ("Nano Banana") models the key can call join the image model list, so Molfar's `image_generate`, Roleplay and Settings > Images pick them up as they are. The list is read live from Google (cached ten minutes); the picture goes into the asset store like any other backend's. A bad key, a prompt the model refuses and a filtered Imagen picture each come back in plain words. Not tried against a real key yet.
- Plugin sandbox: when one call takes the shared worker down (out of memory, a timeout), the other calls that were in flight no longer fail with a bare "worker exited (1)". Their error names the plugin, route and reason that did it, the log says so too, and a safe read (a GET) that was only a bystander is run again on the fresh worker even when the culprit timed out (#162).

## 1.6.1 (2026-10-28)

- Roleplay 4.73.1 comes with this release as an app update: a big imported library no longer stops the app from starting (#159). `GET /bootstrap` sent every lorebook whole, and a SillyTavern import brings a book per character, so past roughly 1,000 characters the plugin ran out of memory ("Can't reach the engine ... out of memory") and an import running at the same time died with "worker exited". Books now come as summaries and a whole book loads when it is opened; sending a message no longer parses every book file either. The fix is in the app, so it reaches you with the Roleplay update whatever the engine version.
- Models whose id ends in `:batch` are no longer offered, from any provider. OpenRouter and Nous list a batch twin for many models (for example `google/gemini-4-argon:batch`), only the provider's batch API serves them, and a reply to one failed with "404 ... cannot be used with the chat/completions endpoint". The model list (`UserModelService.available`) now leaves them out whatever catalog they came from (#160).

- OpenRouter service tiers (#161): a model's parameter block takes `serviceTier` (`default`, `flex`, `priority`, `ultrafast`), sent as `service_tier` in the request body. Flex is cheaper and slower, priority and ultrafast cost more and answer faster; OpenRouter bills by the tier that served the request, so the cost Molfar Vertep shows (from the catalog price) can differ. It is offered in Settings > Models > a model's panel, for OpenRouter models only (every block, plugin blocks included), with a line under the field saying what the chosen tier trades. It is sent only on the wires that carry sampling parameters (OpenRouter's Claude models use the Anthropic wire, where the field shows "not sent by this provider"), and a tier left in the file for another provider is never sent. A `service_tier` typed into Custom parameters still wins. `:nitro` and `:floor` model variants are not added.

## 1.6.0 (2026-10-27)

- Restore Roleplay from the launcher (#157): `Molfar-Vertep.bat restore`, or 8 in the menu, lists what keeps the app from starting (a merge conflict marker left by an update, a plugin that does not parse) and what would change, asks, then writes the version the app shipped in over its code. `data/`, the manifest and the packages are never touched, the built interface is dropped (it rebuilds on the next open), and one workspace commit keeps the replaced files in history. The same is `chrysalis restore-app <app> [--yes] [--user <name>]` (Molfar Vertep must be stopped). Without `--yes` it only lists. It stops where the saved copy of the shipped version is missing or broken itself.
- Roleplay 4.73.0 comes with this release as an app update: the dice for the World DM, an Agents segment in the chat header bar. Details in the Roleplay changelog.


## 1.5.2 (2026-10-27)

- Roleplay 4.72.0 comes with this release as an app update: the context window is the model's alone (a preset carries none; an unknown window is 32768 and the chat says so), Litopys no longer cuts a chat that fits the window (the cut is a ceiling, the window decides; recent messages default 100), an optional cut by scenes, coloured dialogue of other characters in your own message, the Agents sheet lets you set how often an installed agent runs, the Input card gets a message count and a token cap, Try shows the prompt size, and replies can name eight bundled fonts in Latin and Cyrillic (#126). No engine code changed.

## 1.5.1 (2026-10-26)

- App updates: a template an app ships (an underscore file under `data/`, like Roleplay's `_vertep-lite.json`) is now replaced when it changed; before, only a missing one was added, so a changed built-in preset never reached a workspace that already had the old template. The workspace is committed before the update writes, so the old text stays in its history.
- Roleplay 4.71.0 comes with this release as an app update: built-in presets now follow the shipped text on update (this is what brings the HTML panels pick to an existing Vertep Lite), a new Vertep Lite pick, Fiction frame, a block for agent results in the chat, and 66 Help articles. Update the engine first, then press Update on Roleplay.

## 1.5.0 (2026-10-26)

- Roleplay 4.70.0 comes with this release as an app update: the agent forge (Canvas > Agents: build agents from cards on a board, try them on a made-up turn, panels, choices and notes in the chat, a model and a call limit for each agent, the cards Dice, Pick, Extract and Cut) and Litopys memory waves 1 and 2 (memory size up to 16000 or Auto, the whole record when it fits, quiet suggestions, ranking by meaning). Agents with several model calls in a row and ranking by meaning need this engine; its own changelog is in the Roleplay fork.
- CI is green on `main` again (#114). A plugin's `fs.stat` of a folder now reports size 0 on every system (Linux used to report the folder's block size, 4096); the edge TTS tests run against a local fake of the service and are skipped where the runtime drops response headers. Nothing else in the shipped program changed.

- Plugins can ask for more room for model work. A plugin manifest may carry `limits: { passes, concurrency }`: `passes` (3 to 12) lets a hook or route take more rounds of model calls than the usual 3, for a chain of calls that depend on each other; `concurrency` (1 to 4) runs the requests of one round side by side, at least 250 ms apart, and tries a request again after the provider answers 429 (pauses of 2, 4 and 8 s, and every other request of the account waits the same pause). Plugins without `limits` behave as before. The first user is the Roleplay agents plugin (Agent forge, #127).

- An `llmRequest` hook can read the embedding of the scan window. A route's `turn` labels may carry `scanVec`, a list of at most 4096 finite numbers (the embedding of the pending line and the last messages); a hook gets it as `ctx.turn.scanVec`, so it can rank by meaning without a second embedding call. Anything else in `scanVec` drops the whole list. `turn.contextTokens` carries the context window the prompt was budgeted against, so a hook can size what it adds. The first user is Roleplay's Litopys (memory wave 2).

## 1.4.2 (2026-10-25)

- Roleplay 4.69.0 comes with this release as an app update: dialogue set off by dashes is coloured like quoted speech and a Narrator card's voices are found when the story spells a name in another script (Ember as Эмбер), a speech paragraph that names nobody takes the speaker of the narration before it, the Dashboard scene keeps a rated character the story names again and again even when the sensor skipped them, and Vertep Lite asks the model to name the speaker (#93 follow-up, #130). No engine code change.
- Roleplay 4.68.1 as an app update: a greeting follows the persona you switch to before the first reply (#128).

## 1.4.1 (2026-10-25)

- Undo on the agent page now covers data the run changed (#89). When Molfar edits a card, a lorebook or another file under an app's `data/`, the line under the reply reads "Changed roleplay · 2 data files · Undo" (a run that changed only data now gets the line too). Undo names the files and puts them back with the code. A file you edited after the run is left as it is and the banner says so; chats and saves the run did not touch stay.
- A draft the shell refused to store (its storage is full) now survives a full reload of the shell while the tab stays open (#89): the shell keeps a spare copy in the tab's session storage and the app's frame starts from it, listed as unsaved. Closing the tab still loses it.
- Roleplay 4.68.0 comes with this release as an app update (pictures in backups, safer reply HTML, Narrator voices, a World DM that invents); its own changelog is in the Roleplay fork.

## 1.4.0 (2026-10-25)

- Roleplay 4.67.0 through an app update: character skills are renamed habits, Write for me translates your own message in place, the Prompt board and Backgrounds fit a phone better. No engine code change for it.
- Molfar Vertep installs as an app (#56). The account menu has **Install app**: Chrome, Edge and Samsung Internet show their install dialog; on an iPhone the menu says where Safari keeps it (Share, Add to Home Screen); on a plain `http` address it explains why the browser offers nothing and links to the new README section "Install as an app" (Tailscale `tailscale serve`, or your own certificate). The installed app opens full screen without the browser's bar, keeps the controls inside the notch and home bar, and paints the status bar in the theme's colour. The engine serves a web app manifest (icons 192, 512 and maskable) and a small service worker that does one thing: when the engine is off, a page load shows a "not reachable" page that reloads by itself. It caches nothing else, so an engine update reaches an installed app like a browser tab. No engine data format changes.
- Settings > Images: the provider's error messages (wrong key, no credit, rate limit, unknown model, server not reachable, timeout and the rest) are shown in the interface language; the engine sends a `code` and the pieces beside its English text (#88). Check, Edit, Add server and the footer links (GitHub, Discord, Report a bug, Help) are 40 px tall on phones.

## 1.3.5 (2026-10-23)

- Roleplay 4.65.0 through an app update: the Dashboard's threads become quests (main, side, everyday, with steps under a main quest). A quest that does not fit its limit, or that the story left alone for long, waits under Suggestions for your answer instead of being dropped or left open forever. Story, move can pick a quest or a step, or add a Twist (something outside the quests). Event ids the sensor makes up are matched to the nearest known event, and the ones nobody can place are listed under Not recognised in Dashboard settings. No engine code change.

## 1.3.4 (2026-10-23)

- Roleplay 4.64.0 through an app update: Groups have their own section in the menu, right after Characters (on a phone: in More), instead of a Characters | Groups switch inside Characters. Characters has a plain New character button, Groups has New group, and a card opened from a chat lands in its own section.
- An app built in the browser (Roleplay) no longer reloads its whole window at start and about once an hour with "Reloaded: live editing could not patch a change in place" (#83). On Windows the file watcher reports files nobody wrote (indexers, antivirus, backup and sync tools touch attributes or access times); an event on `index.html` or `bun.lock` made the builder run a full build and every open page reload. The engine now remembers each build source's size and modification time and passes a change on only when one of them moved.

## 1.3.3 (2026-10-23)

- Molfar works in several chats at once (#69). New chat, or opening another chat, no longer stops the run: it goes on, and opening the chat again shows its live text. A chat that is not open shows in the list a spinner (working), an amber question mark (waits for your answer) or a green check (finished while you were elsewhere), and a strip under the header lists those chats, so a question that waits is not missed on a phone. The engine lists `running` and `waiting` per chat, announces a run's start and end (`agent_run`), refuses a second run in a chat that is already working (409; a message there is a correction) and refuses to delete a working chat. A new chat gets its id when you press Send. No limit on parallel runs: a rate-limited model reports its own error in that chat.
- Chats that run at once know about each other's files: when `edit_file`, `write_file` or `json_set` changes a file that another chat, still working, changed too, the tool result says so (which task, how long ago, and the `git log` to look at). Nothing is added to the prompt, so the prompt cache is untouched; files changed through shell commands are not tracked. A page opened while a chat is running (a reload, another tab) shows the message of that run.
- System notifications (user, 2026-10-05, asked again 2026-10-23): when you are not looking at Molfar, the browser shows a notification in the corner of the screen. Said: Molfar asks a question, a run finished in a chat, a run stopped with an error, a chat that is not open began to wait for an answer. "Not looking" means another window or tab, a minimized browser, or another app of Molfar Vertep in front. Clicking it brings the window forward and opens that chat. On by default for each browser; the browser asks for its permission at your first click, and Settings > Molfar > Notifications has the switch, the permission state and Send a test. Not in the Android app (its web view has no notifications API).
- Molfar can look after your chats (user, 2026-10-23): the new `chats` tool lists them (by words, by how long they were not used), archives, renames, moves them into a project or out of one, and deletes them. Deleting always shows a card with the names and waits for your Delete; it never touches the chat the request came from or a chat that is working. The tool is hidden until needed (the Show more tools switch), so it costs no prompt room. Also closed: the file tools could overwrite a chat transcript in `agent/` (outside git, no way back); `agent/` is now read-only for them.
- A model call whose stream breaks in the middle (a free provider closing the socket on a long chat: "The socket connection was closed unexpectedly. For more information, pass `verbose: true`...") is asked again up to three times, after 2, 6 and 15 seconds, instead of ending the run. The words the broken call had written are taken back and a note says why the page waits. If all tries fail, the error says in plain words that the connection closed, and what to do (send again, compact the chat, pick another model). The browser asks for the notification permission at your first click inside Molfar's page too, not only on the shell's own buttons.
- **Apply proposal** under a reply shows only in Plan mode, where Molfar proposes and changes nothing, and pressing it leaves Plan mode (Full) before it sends the message. Before, it sat under every reply and, pressed in Plan mode, asked for a change that mode could not make.

## 1.3.2 (2026-10-23)

- Roleplay 4.63.0 through an app update; the engine has no code change in this release. The chat header carries the story tools (Note, Lore, Record, World, what the chat carries) as coloured buttons with their state, and the strip under it is gone (#109). Lorebooks have an icon per kind, a wider list, import and export buttons (#63). The card editor header on a phone is three rows, with the chats count opening the Chats list of that card (#63). The Litopys settings are seven titled blocks. "Show me" in What's new and Help no longer promises a place it cannot open (#87). New character on Home is the ordinary primary colour.

## 1.3.1 (2026-10-22)

- Roleplay 4.62.0 through an app update; the engine has no code change in this release. A narrator card with several characters is split by Structure it, and Fill empty works on every character (#115). The Dashboard blocks have tinted title bars by kind and marks coloured by meaning. Every import (characters, presets, lorebooks, personas, regex, chats, backups, links) shows a progress card with Cancel between files (#116).

## 1.3.0 (2026-10-22)

- Roleplay 4.61.0 through an app update: a chat that continues another carries its Dashboard (#100), a card has a long memory with a Memory tab (#102), skills a character is given and earns in play (#106), a stricter list of what was said (#98), a strip of what a chat carries (#107), memory parts that say what they are for (#110), and Rebuild from scratch no longer empties a chat with no closed scene. Notes `.fork/release-notes/1.3.0.md`.
- Engine: a custom connection to a model marked as reasoning sends the system prompt as `system`, not `developer` (Chub and other strict servers, #59; confirmed by the reporter). The NanoGPT compat test follows.

## 1.2.14 (2026-10-22)

- Roleplay 4.60.0 through an app update: the card editor keeps a draft until **Save changes** (#103; Discard, a guard when leaving, a choice when the card changed meanwhile), exported cards mark the Profile sections with headings and import takes them out again (#105), and a card or Settings > Card tasks picks the model for Structure it, Fill empty and the Soul rating, with limits from the model's real window and long cards read in parts (#104). No engine change.

## 1.2.13 (2026-10-22)

- A connection can carry its own **Cost checks** choice (#91): Follow the global setting (default), Ask before spending, or Never ask, in the Add and Edit forms in Settings → Connections and models. It covers that connection's models; `MOLFAR_VERTEP_COST_CHECKS=off` still wins over it. With the checks off for a model, the agent page also drops its price figures (the phone header line, run summaries, the Inspector); tokens stay and the cost stays in the data. `ModelInfo.costChecks` rides the existing `/v1/models` list.
- The size line on an app's page is translated ("{files} files · ~{kb} KB" in the 14 locales), the launcher footer wraps in whole items at 390 px in Ukrainian, and the icon-only buttons in Settings → Images are 40 px on phones (#88, the rest of it stays open).
- Roleplay 4.59.1 to 4.59.3 through an app update: the inbox opens at the first click with a section open; "Change the background by scene" is back on the chat's Backgrounds tab; places typed in the set builder show as chips; "Add from existing" and a search in Tools → Backgrounds; a Cancel for card, field and lorebook translation; one total on the Prompt board on a phone; the Dashboard shows when sensor facts were left out and the sensor prompt says whose facts they are, with the last ten sensor runs kept in debug (#97).

## 1.2.12 (2026-10-21)

- A builder session that no longer matches what is built is replaced before it builds (#26): after an app update another tab or device could leave an open tab keeping a deps bundle that had gone, which showed as "build output keeps dev/deps-… which dist does not have" and one automatic retry. Cause inferred from the report, not reproduced; the engine check and the retry stay.
- Roleplay 4.59.0 through an app update: SillyTavern preset import with structure (groups, Choices, text variables, regex scripts, macros) and a report of what came over (#57); a Marinara regex file imports; pictures in a card's greeting load (#84); unsent attachments survive a reload (#31); Canvas wires to a card above their source go round the cards (#41); a Dashboard thread the sensor resolves stays closed (#81).

## 1.2.11 (2026-10-21)

- A correction sent while Molfar works now says when it will be read: under your message, "Molfar reads this after its current step. Stop ends the run now." stays until the model has taken it in (#73).
- Answering a question card that has already timed out no longer ends in a red "no pending question": during a run the words go to Molfar as a correction (#73).
- Signing in to a subscription (Claude and the like) from a browser on another machine now has a box to paste the redirect URL or code (#80). The engine's own callback port is only reachable from the machine it runs on, so on a VPS or in a container the sign-in page's redirect failed with nowhere to put it; the sign-in step now shows the link and the paste box, and finishes by itself when the callback does arrive.
- Settings → Molfar → **Cost checks** (#77): Molfar's questions about money (the estimate card before a big task and the plan-first wait that follows it, the confirmation before a paid test generation, the one before a paid picture) are skipped for a model on your own machine or network (localhost, LAN addresses, container names such as `llama-swap` or `host.docker.internal`). Choose Always ask or Never ask to override; `MOLFAR_VERTEP_COST_CHECKS=off` switches them off for the whole instance (a container). With the checks off Molfar's prompt no longer mentions `run_budget`.
- A new app made by Molfar now shows up in the app switcher (#78). A file written into `apps/<id>/` where that folder has no `manifest.json` is refused with "call app_create first", which also shows the app tools; the prompt (full and small-model) and the app-authoring skill say that an app is made with `app_create`, and that the user opens it in the app switcher, never at a localhost address.
- A card's page on JannyAI (and any site an app links to that its plugins do not list) opens from an app (#58). A tab opened from the app's frame inherited the frame's Connection-Allowlist and answered ERR_NETWORK_ACCESS_REVOKED; links to other sites (`target="_blank"`, Ctrl-click, `window.open`) now go through the shell, which opens them as ordinary tabs, after a click only, never to an engine page.
- Roleplay 4.58.0 through an app update: the inbox rows can be dismissed one by one or in a batch (Select, Select all, Dismiss N), and Soul reviews of deleted cards no longer show up as a blank "..." row that opens nothing (#82). Details in the app's own changelog.
- The engine log says which changed files made an open app rebuild (`[apps] <user>/<app> build_needed: ...`) and whether a build was a hot update or a full one that reloads open pages.

## 1.2.10 (2026-10-21)

- Molfar's approval cards (a change to an app's protected files) no longer get lost (#76). When the model asked to edit the same protected app twice at once, the page showed one card and the other edit waited for the engine's 10 minute timeout with no buttons. Questions of one chat now come one at a time, a second edit in the same app reuses the answer to the first, and the page asks the engine for a waiting card after a reconnect, when you come back to the tab, and every few seconds during a run. A question that times out now closes its card on the page (part of #73).
- Molfar's question now pops up at the right edge of the shell when the agent tab is not on screen (another tab is open, no split view), with the question text and an Open Molfar button. The card to answer stays on the agent page.
- Two edits to the same protected file made at once no longer lose one of them: after the question the second edit is redone on the file the first one changed (`edit_file`, `json_set`).
- The "send now" arrow next to Stop shows for the whole run, dimmed while the box is empty, so a correction can be found before you type (#71).
- A stream that holds only an error text and the end marker (Chub's `upstream timed out`) now fails the reply with that text instead of an empty `...` (#59). Custom connections to a host other than api.openai.com no longer send OpenAI's `store` field, the one body field Marinara and plain curl do not send.
- When the app page reloads because the builder rebuilt it, the cause is written to the browser console and to the recent errors a bug report carries (#24).
- Docs: open work lives in GitHub issues; state notes for Roleplay 4.55.0.
- pi stays at 1.2.0: 1.3.0 is younger than the 7 days a new pi version waits.

## 1.2.9 (2026-10-20)

- Settings → Connections and models → a model's settings: **Check the cache** sends a prompt of about 2,500 tokens two or three times, one call after the other, and says whether the provider read it from its cache, with the token counts and times. A provider that reports no token counts is named as such. Shell only: apps cannot spend tokens through it.
- pi stays at 1.2.0: 1.3.0 is younger than the 7 days a new pi version waits.

## 1.2.8 (2026-10-20)

- Ships Roleplay 4.57.0 (an app update): the prompt cache works again. The Dashboard and Litopys notes changed every reply and sat above the history, so the provider read the whole history again each time, in every preset; they now sit just before the newest turn (78% of the prompt cached over 40 turns instead of 62%). Vertep Lite's world info moves below the history too.
- Roleplay 4.57.0: a thinking model (GLM, Gemma) no longer leaves Vertep Lite's `<plan>` in the story; it goes into the reply's thinking. Chat info shows how much of the last prompt came from the cache, and its Context line counts the cached part.
- pi stays at 1.2.0: 1.3.0 is younger than the 7 days a new pi version waits.

## 1.2.7 (2026-10-20)

- Ships Roleplay 4.56.0 (an app update): Polish my message works (#15). The button next to Send has the chat's own model correct the draft and make it more vivid, keeping its actions, speech, language, person and tense; the result goes back into the box with an Undo. Before, every press ended in "the helper model gave nothing usable".
- Roleplay 4.56.0 also adds a third built-in preset, Vertep Lite: about 2k tokens instead of 13k, long replies with a length choice, a hidden micro plan, a Muse with one fresh idea per reply, and the notes of Litopys, the Dashboard and the World DM built in. What changes per reply sits after the newest message, so the prompt cache holds.
- Roleplay 4.55.0, already out as an app update since 1.2.6: New world builds a world before any chat, and the Characters page has one header bar.
- pi stays at 1.2.0: 1.3.0 is younger than the 7 days a new pi version waits.

## 1.2.6 (2026-10-19)

- Ships Roleplay 4.54.0 (an app update): the World section with DM profiles, records you edit by hand and real lorebook keys for them (or a pin that keeps a record in every prompt), a world built from the cards before the first message, saved worlds and New chat in this world, and backgrounds drawn for a world and picked by scene (#52, #61). Also from Molfar's workspace: the Dashboard re-reads the story after an earlier message changes (#48), and the card editor groups its tabs on a phone (#63). A streaming reply no longer jumps when a display regex hides a thinking block.
- The prompt Inspector keeps the last 50 requests instead of 20: a Roleplay reply can now bring three more calls (Dashboard sensor, World DM, Litopys), and the reply itself fell out of 20 fast.
- pi stays at 1.2.0: 1.3.0 is younger than the 7 days a new pi version waits.

## 1.2.5 (2026-10-18)

- Ships Roleplay 4.53.0 (an app update): the World DM (#52), a game master per chat that keeps the world's records in the chat's own lorebook and, from Living world up, moves the world and brings events into the next reply. The card skill copy (`.fork/app-skills/roleplay/edit-large-card/SKILL.md`) knows a book with `ownerChatId` is one chat's world book.
- Custom connections: a host that answers with text instead of a reply (Chub's "This service is not available in your country.", #59) now fails the reply with that text. Since 1.2.4 it showed as an empty reply.

## 1.2.4 (2026-10-18)

- Custom connections (OpenAI-compatible) no longer fail every reply with "malformed server-sent event JSON" (#59). Since 1.2.2 the OpenAI library rejects any stream event that is not JSON; such connections now read the stream through a tolerant reader: `[DONE]` with trailing text ends the stream, several JSON lines in one event are split, and other non-JSON events are skipped and logged (`[custom-provider:<id>] skipped a stream event that is not JSON`). A plain-text error inside a successful stream now shows as an empty reply, with the log line saying why.
- Molfar takes a correction while he works (#70): during a run the message box keeps Stop and also sends (Enter, or the arrow beside Stop); Molfar reads the message at his next step and goes on with it. The message stays in the chat where it landed and in the history later runs see (`steers` on the run record). Text only: attaching waits until the run ends.
- Sync: "Replace the sync with this device" (#45), for a device that does not want what the sync holds. It sits under the "Pull first" notice, behind a confirmation; the sync then holds exactly this device's files (the keys too), and the other devices drop what only the sync had on their next pull (`POST /v1/sync/push {replace: true}`).
- Roleplay 4.52.0 through app updates: the inbox (#55), Consolidate facts (#51) and recency in the story record (#50) in Litopys, previews that hide what the chat hides (#44), plain section names in the Molfar preset (#42), a Prompt board that folds long presets by group and keeps its total in view (#39, #40, #43).

## 1.2.3 (2026-10-18)

- Molfar's chat takes files besides pictures: text, Markdown, JSON, CSV and other text formats, plus Word and OpenDocument documents (their text). A file is saved under `uploads/<day>/` in the workspace (outside git, kept by backups, read-only for the agent), and the message names it as `@uploads/...`, so the existing mention reader puts it in (64 KB cap, a big JSON as its outline). Notepad's UTF-16 is converted; other encodings and PDFs are refused with the reason on the file's tile (`PUT /v1/agent/uploads/:name`, shell-only). Mentions now take names in any script.
- Files Molfar names in a reply open with a click: a markdown link or an inline workspace path opens `GET /v1/agent/file` (shell-only: what the agent may read, never `.git` or `auth.json`, nothing that leaves the workspace through a link, up to 20 MB; html, svg and scripts are served as plain text under a sandbox policy), with a download icon beside it. Molfar is told to link the files it makes.
- ComfyUI (Settings > Images): a workflow from Export (API) works as it is. Saving it puts `%prompt%`, `%negative_prompt%`, `%seed%`, `%width%`, `%height%` and `%model%` in their places; "Import workflow file…" and "Take the settings from this workflow" also move its steps, CFG, sampler, scheduler, denoise, clip skip and LoRAs into the form (`POST /v1/images/workflow/adapt`, shell-only). The editor's format is refused with how to export the API one.
- OAuth sign-ins (Anthropic and others) no longer break after a refresh: refreshes of one file are queued, and a refresh that changes nothing keeps the stored sign-in instead of deleting it (inferred cause of "invalid_grant" on model checks). The error now says to sign in again under Settings > Connections.
- `Molfar-Vertep.bat` opens a start menu (#65): numbered keys: 1 Start, 2 start without updating, 3 Update, 4 Dev branch, 5 Previous release, 6 Check the setup, 7 Reinstall, 0 Quit; it starts by itself after 10 seconds, and any argument skips it. In a console at least 101 columns wide it shows the star and the name in colour (`scripts/logo.ans`), with the menu beside them; the launcher's messages are coloured by kind (a step, done, a note, a failure).
- The program's new name, step 1 (#66): updates and rollbacks accept `molfar-vertep[.exe]` next to `chrysalis[.exe]`, the command `molfar-vertep` works next to `chrysalis`, and settings read `MOLFAR_VERTEP_*` before `CHRYSALIS_*`. Releases still ship `chrysalis[.exe]`.
- Roleplay 4.51.0 through app updates: the Dashboard no longer shows an earlier persona of the chat as an NPC, and the card Profile can describe several characters.

## 1.2.2 (2026-10-18)

- pi-ai and pi-agent-core 0.85.1 -> 1.2.0, pinned to the exact version (no range: pi breaks its API in minor releases). The built-in catalogs grow from 1227 to 1554 chat models. The agent keeps sending one system prompt with only the visible tools (the library now carries both inside the transcript); image models moved into the main registry. Models the old catalog had and the new one drops (Moonshot's Kimi K2 ids, DeepSeek's `deepseek-v4-flash`, six Z.AI Coding CN models, some OpenCode ids) are no longer offered; a chat set to one asks for another model (#60).
- Anthropic's newest models now come from the library's catalog instead of the engine's copies of older siblings (`src/model-additions.ts` is gone). The copies sent settings those models refuse (inferred cause of the HTTP 400 seen on them through OAuth).
- OpenRouter, DeepSeek and Moonshot add the models their live `/models` lists and the bundled catalog does not know yet (`src/providers/live-catalog.ts`); the catalog stays the source for every model it knows. OpenRouter's list quotes windows and prices; the others leave the window unknown.
- A connection whose model list fails (its `/models` refused, timed out or moved) is now logged with the reason (`[models] <id>: model list failed: ...`); it used to be dropped silently.
- Settings > Connections: typing a second character into a manual model id no longer turns the whole app black (#59).
- The `azure-openai-responses` provider is now `azure`; connections and stored keys move on first start.
- Going back to the version before the last update (`src/rollback.ts`), on a computer: `chrysalis rollback` (a downloaded copy; on Windows also `Restore-previous-version.cmd` next to the program) and `Molfar-Vertep.bat previous` (from source: the release tag before the one checked out). A downloaded copy now keeps the program it replaced (`*.old`) until the next update instead of deleting it after the first healthy start. Every change of version copies the engine's account files (`users.json`, `sessions.json`, `format.json`, `credentials/`) to `data/.update-snapshot` before migrating, kept until the next change of version; a rollback puts them back only when the newer version moved the data format, so sign-ins and accounts changed since stay. Workspaces are git and never touched. The first rollback-ready update is the one from 1.2.2 on; the Android app and apps are not covered yet.

## 1.2.1 (2026-10-18)

- Molfar draws pictures (#54): a new agent tool, `image_generate`, lists the user's image models (the same list as `GET /v1/images/models`), draws one picture through the same backends as `POST /v1/images`, keeps it in the asset store and returns `/v1/assets/<id>`, which Molfar writes into a card's avatar, a gallery or a background. A paid model asks the user before each picture; ComfyUI and AUTOMATIC1111/Forge draw without asking. Not offered in plan mode; its own `image` group in small-window mode. The Roleplay card skill (`edit-large-card`) says where the URL goes.
- Molfar's chat shows each picture it draws under the drawing step (click opens it full size); a failed draw shows as a failed step.
- Settings > Images: your own list of image models (`images.json` `favorites`: ref, name, what it is for), starred from a searchable model list under each connection and server. The first is the default for a call that names no model (before: the first listed); without a list a local ComfyUI/Forge model comes first. Molfar picks from the list by each model's use; `GET /v1/images/models` returns it for apps; `PUT /v1/images/favorites` is shell-only.
- Settings > Images: ComfyUI and Forge servers get the sampling settings Marinara has, and every server can be edited: prompt prefix, sampler and scheduler (picked from the server's own lists, `GET /v1/images/endpoints/:id/options`, shell-only), a fixed seed, denoise (ComfyUI), clip skip, up to five LoRAs with strength, a prompt style (Danbooru tags or a description) and prompt guidance. The built-in ComfyUI workflow chains the LoRAs and a CLIP skip; your own workflow gets `%sampler%`, `%scheduler%`, `%denoise%`, `%clip_skip%`, `%LORA_1%`…`%LORA_5%` and `%LORA_1_strength%`… (an empty slot reads `None`, as rgthree's Lora Loader Stack expects). Forge gets the LoRAs as `<lora:name:strength>` in the prompt. `GET /v1/images/models` returns each server model's style and guidance; Molfar's model list shows them and Roleplay 4.50.0 follows them.
- Roleplay 4.50.0 (#53): a Prompt style setting for image generation, Danbooru tags for tag-trained checkpoints on ComfyUI and Forge; the image model picker lists the user's image models first.

## 1.2.0 (2026-10-17)

- Image generation beyond OpenRouter (`src/images.ts`): NanoGPT (the existing NanoGPT key, its public image catalog with prices) and your own image servers in a new Settings > Images tab: a local ComfyUI (a built-in text-to-image workflow or your own API-format workflow with placeholders), AUTOMATIC1111/Forge, or any OpenAI-compatible `/images/generations`. Their models join `GET /v1/images/models`, so apps such as Roleplay offer them unchanged. Keys live in `auth.json` bound to the server's address; servers may be on this computer or the LAN, never link-local; redirects are not followed; failures come back in plain words with a fitting status instead of a raw 500.
- Plugins: `host.fs.stat(path)` and `host.fs.stat([paths])` give size, change time and a folder flag without reading files (a list in one call), inside the same jail as `fs.read`; apps get a local cache folder `apps/<app>/data/.cache/` kept out of git, backups and sync. Roleplay 4.49.0 builds its character index there and starts with 2,000 characters in about 2 s (#46).

## 1.1.1 (2026-10-16)

- Sync: a Google Drive sync folder in the trash stops check, push and pull with a clear message; Drive takes uploads into a trashed folder, so a push used to land in the trash and report success (#45).
- Sync: the error of a refused push stays on screen (the status check after a push cleared it), and a device that never synced reads "This sync already holds X's files" instead of "X pushed since this device last synced" (#45).

## 1.1.0 (2026-10-16)

- Sync between devices (`src/sync/`, #38): Settings → Sync and "Sync devices" in the account menu. Push and pull like git, by hand: a three-way compare against each device's last sync, content-addressed blobs, only changed files travel, deletions too; files changed on both sides are listed with keep mine / take Drive's, and the version not kept goes to `data/backups/sync-conflicts/`. Stores: Google Drive (`drive.file` scope, a built-in Desktop OAuth client, your own client in Settings) and a folder on this computer. Keys travel only sealed with a passphrase (scrypt + AES-256-GCM, as the profile backup). Design: `.fork/handoff/sync/DESIGN.md`.
- Apps install on drives git does not trust (exFAT USB drives, folders another account owns): git commands the engine runs in a repository it made itself carry `-c safe.directory` for that folder only (#34).
- App frames may start workers from `blob:` URLs (`worker-src blob:`): Roleplay's display regex scripts run in one and were silently blocked, so blocks a preset hides stayed visible (#36).
- Plugins: `host.zip.build([{ name, text }])` packs a zip natively and returns it as base64, without a permission; Roleplay's export uses it (#37).

## 1.0.10 (2026-10-15)

- The in-app guide in the shell (`client/src/guide/`): What's new after an engine update, a first-run tour that starts with connecting a model, tours for the start page, an open app, Settings and the Store, and Help (account menu, start page footer) with a searchable list and Show me. Settings → General → Guide turns tours off or replays them.
- The same guide on Molfar's page (`client-agent/src/guide/`): Help in the header (sidebar on a phone), tours for a chat and a project page; it waits while the Molfar tab is hidden.
- The guide's state is the `guide` key of `/v1/settings`, validated by `src/guide-state.ts`; saving it does not evict agents. Both frames re-read it before a write, so neither drops the other's ids.
- The launcher stops when Git refuses the folder ("dubious ownership") and offers to add that one folder to `safe.directory`; any other Git error stops it too. README notes for the launcher and from source (#33).
- App and plugin imports retry removing a held staging folder, move it aside, or answer 409 naming the folder (`src/clear-dir.ts`), instead of a raw EPERM (#34).
- The built-in `app-authoring` skill: a feature Molfar builds in an app with a guide gets a tip.
- The Roleplay app 4.47.0: the help list with Show me and tours for the chat menu, Dashboard, Soul, Library, Characters, Groups, Lorebooks and Presets.

## 1.0.9 (2026-10-15)

- Molfar fixes a reported bug: "Ask Molfar first" in the bug dialog opens a chat with the report and the `fix-bug` skill; the `bug_solution` card opens a pre-filled GitHub solution form with the app's code since the checkpoint as a patch (`GET /v1/agent/bug-patch`), or the ordinary report when it was not fixed.
- A restored official app checks itself against its repository on both update checks and becomes official again when the code matches; changed code gets "Check needed" with a confirmed exact "Replace with official version", a failed check gets "Check again".
- App storage over the bridge: unchanged writes are not sent, each write is acknowledged or refused with a reason (`window.chrysalisStorage.unsaved()`, `chrysalis:storage`), and a reloaded frame takes the shell's newer copy (Discord tracker BUG-011/013/014, #25, #27, #28).
- An unchanged build records its revision (`POST /v1/apps/:id/build/ack`, shell only), so an edit no module reads no longer causes a full build and reload on the next open (BUG-018, #32).
- The app page header fits a 390 px screen.
- The Roleplay app 4.46.0: What's new and short tours, safer drafts (Write for me bound to its chat and draft, failed sends restored, an unsaved-draft line), a two-row phone composer, number fields without a stuck 0, the context ring on the model's window, Structure it on long cards, faster Dashboard and Litopys ranking (#21-#23, #29, #30).

## 1.0.8 (2026-10-14)

- Anthropic connections list Claude Opus 5.5, Sonnet 5.5 and Haiku 5.5. The bundled pi-ai catalog stops at Opus 5 and Sonnet 5; the engine adds the newer models as copies of their closest sibling with their own limits and prices (`src/model-additions.ts`) until the pi-ai 1.x upgrade.
- Visible names say Molfar Vertep: the network name example in Settings, the profile download (`molfar-vertep-<user>-<date>.zip`) and the git URL examples.
- The Roleplay app 4.44.0: the Canvas Prompt board (every part of a chat's request with its tokens, per-chat switches, the history filter; switched-off Litopys, Dashboard and lorebooks do no work), and the Chat links board filled one chat at a time from a list.
- The Roleplay app 4.45.0: quick moves (Continue, Write for me, Another) and the big editor under a long draft, a half-screen big editor, compact phone pages for Characters and Lorebooks, a clearer empty Library, readable group dialogue colours on light themes, five more Dashboard events.

## 1.0.7 (2026-10-14)

- Apps: a message being typed is no longer wiped when the app reloads itself (a new build of the app landed, or the engine restarted). An app frame's storage now survives its own reload; before, every write since the frame opened was lost (GitHub #18).
- Custom OpenAI-compatible connections send the output limit as `max_tokens`. Chub's endpoints ignored the field the library sent and cut every reply near 500 tokens (GitHub #19). `api.openai.com` keeps `max_completion_tokens`.
- Apps can ask whether a chat's reply is still being written (`GET /v1/apps/<app>/__generating?chatId=`): Roleplay 4.43.0 uses it to keep a reply across a reload (GitHub #13).
- An app request may carry 8 MB instead of 1 MB (GitHub #17).
- The Roleplay app 4.43.0: a texting scene stays in the Dashboard (#16), a reply survives a reload (#13), a full-width message box for long drafts (#20), dice rolls with a reason and difficulty (#14), gallery images in the asset store (#17).

## 1.0.6 (2026-10-13)

- The Roleplay app 4.41.1: a card edited outside the app (by Molfar, a script or by hand) no longer takes the app down with only "Script error" on screen; a page that still fails to draw shows what went wrong, with "Copy details" and "Try again"; on Chrome and Brave for Android the lower part of sheets and menus scrolls by touch again while an expression sprite is shown.
- Windows: Update now no longer fails with a "Can't set time" warning for every file. The downloaded zip is unpacked by Molfar Vertep itself instead of Windows' tar.exe.
- "Report a bug" in the account menu (also inside apps) and the Apps page footer: describe the problem, add the device and browser, take a screenshot on desktop, then open a pre-filled GitHub issue or copy the text for Discord. Versions, screen, language and the last errors the shell and apps caught go with it. Nothing is sent by the engine. The GitHub bug form is rewritten to match and links our Discord.
- App errors in live editing now show their real message ("TypeError: … is not a function") instead of a bare "Script error.": the app's scripts load in CORS mode inside the sandboxed frame.
- Molfar can undo its own edit of an app's data file (a card, a lorebook, settings): checkpoint restore takes the data files to put back, one by one, after you confirm. Chats and saves written since stay. Before, a restore only put back code and answered "nothing to restore" after a card edit.

## 1.0.5 (2026-10-13)

- The Roleplay app 4.41.0 (its own CHANGELOG has the details): a new phone chat header (portrait, scrolling name, a context ring, one Menu button) and a side menu; tab rows on phones show the hidden tabs; chats scroll by touch again on Chrome and Brave for Android; a reply is recovered after the phone locked or switched apps; moving dots while the model writes; swipes keep their own text after Stop; the dashboard skips empty replies; "Save as my default" for preset choices; "Regenerate with a hint"; translation per card field and per lorebook; replies shown as they are written or only when finished.
- Browser check: the mock model can wait before answering and stream a reply word by word.

## 1.0.4 (2026-10-12)

- The Roleplay app 4.40.0 (its own CHANGELOG has the details): a group chat has its own turn settings on top of the group's defaults (a Turns button above the chat, and the generation mode in the new-chat step), so one group can be played by a narrator in one chat and turn by turn in another; "Only the member you pick" gets a "Who answers?" row above the message box; self responses and auto mode get plain names and a line of help; a narrator group left on manual answers again.

## 1.0.3 (2026-10-12)

- The small fixes from the UX audit. Shell: deleting a connection asks first; desktop Settings has a close button; a connection's status dot carries a word; the models counter reads "N shown · M available" and "Show every model" is a checkbox; a hint says what the star and sliders do; "Add connection" is the primary button; the New app dialog has labels and says why Create is off; the theme menu shows a swatch per theme; an app's delete button is a 40 px trash icon on phones.
- Agent page: the mode switch reads "Mode: Full" and each mode says what it allows; chats in the list show their time; "Continue" sits on its own row above the templates; the context shows once ("context 5k of 32k · 16%"); "Apply" is "Apply proposal"; template titles wrap on phones; the phone header names its icons.
- The Roleplay app 4.39.0 (its own CHANGELOG has the details): the Chats panel opens the cards, group, persona, preset and lorebooks it names, and the audit's small fixes across the app.

## 1.0.2 (2026-10-12)

- Molfar: `ux-review` is a built-in skill. When Molfar builds or changes an app or a plugin, it checks that a user can find, understand and use the new UI on desktop and on a phone; `app-authoring` and `finish-change` point to it. The `edit-large-card` card skill writes profile fields and lets the Roleplay app compile the card's text.
- The Roleplay app 4.37.0 and 4.38.0 (their own CHANGELOG has the details): groups get their own colour and generate their own scenario and openings; the Chats page becomes a list grouped by time with a panel for the picked chat, and chats can be pinned; FRANKENX's prose language is a pick of 14 languages; group members differ in how much they talk.

## 1.0.1 (2026-10-12)

- Connections: an OpenAI-compatible connection to a local server (llama.cpp, vLLM, LM Studio) can say its models think. The engine then sends `enable_thinking`, so a preset's reasoning level turns thinking on and Off really turns it off. Before, such a model got no thinking setting at all and could think through its whole reply limit.
- The Roleplay app 4.36.0 (its own CHANGELOG has the details): the relationship dashboard follows the chat preset's thinking settings and no longer comes back empty on thinking models; importing many cards no longer rates each one with a model call; a bigger event vocabulary.

## 1.0.0 (2026-10-12)

- Group chats, through the Roleplay app 4.35.0 (its own CHANGELOG has the details): a group has its own card and editor, a narrator mode voices every member in one reply, each member's dialogue takes its own colour. The engine itself is the same as 0.9.11.

## 0.9.11 (2026-10-11)

- Molfar runs the model its picker shows when you never picked one: it used to show the first model you ticked in Settings > Models but run the first of the whole catalog, which on OpenRouter is the `~anthropic/claude-fable-latest` alias, and bill it.

## 0.9.10 (2026-10-11)

- Molfar never swaps the model you picked: when the picked model (or a project or default one) is not in the engine's list, the request now fails with "The model … is not available" (HTTP 503) instead of quietly running on the next default or the alphabetically first model, which billed one player for a Claude model while Kimi K2.5 was selected. The live model catalogs refresh before the pick.
- Custom OpenAI-compatible connections keep a reply whose stream ends without a `finish_reason` (Chub's Soji did this); it used to vanish halfway with "Stream ended without finish_reason". A `finish_reason` that comes is still read.

## 0.9.9 (2026-10-11)

- Roleplay 4.34.0 through app updates: each tool's settings live with it. Litopys settings (on/off, chapter and arc prompts) open from a gear in the Library, and Settings > Memory points there; the dashboard's own settings gain the note age and the soul, nudge and fast prompts, and a gear before the first build; the Litopys and dashboard panels in Tools are gone. Every built-in prompt restores to its default on its own, including utility prompts in an editable preset copy. "Open dashboard" moves to the top of the strip, in the accent colour.
- README: a download button and the Discord link at the top, the card profile and Persona in "What's already inside", the "Work in progress" block removed.

## 0.9.8 (2026-10-11)

- Roleplay 4.33.0 through app updates: the character card split into fields (identity, appearance with measurements, personality, behaviors, goals, background, circles, trauma, relationships, an opt-in adult block, notes) that write Description and Personality; every section has an on/off switch (an off section keeps its fields and writes nothing); "Structure it" sorts the card's text into the fields, "Fill empty" proposes values for empty fields, "Read from picture" reads the appearance from the portrait or an attached picture, each as a draft to Accept with the old text in Versions; personas get the same form, "Five questions" and "Structure it"; Export offers PNG, CHARX and JSON; editor tabs have icons and groups.
- Vision model: Settings > Connections and models picks the model apps send pictures to (Auto = the cheapest shown model that reads pictures, by catalog price, or the user's choice; `GET /v1/models/vision`, `PUT` from Settings only). Plugin llm requests can carry up to 4 pictures; one with no `model` goes to the vision model, and a model that does not read pictures refuses the request instead of getting a placeholder.
- Molfar's page, redesigned: the sidebar folds to an icon rail; the header holds the model chip, a context meter (amber at 75 %, red at 90 %), the connection dot, inspector, search and memory; the project opens as a resizable pane beside the chat or a full-width page with tabs; on phones a Chat | Project switch and a strip with model, reasoning, context and cost.
- Molfar: task templates (`/card`, `/lorebook`, `/preset`, `/fix`, `/skill`) in the "/" menu and as starter cards in an empty chat; Shorter, Simpler and Apply under the last reply; chips under a reply for the skills it loaded (with their tokens) and the memory entries it looked up, each opening the panel; a per-reply line with steps, tokens and cost.
- Molfar: `run_budget` prices a big task (steps, tokens, cost, files) and asks Go on / Smaller / Stop; writes to an app's code or to more than 3 files wait for that answer (off in Accept and Plan modes).
- Molfar's new tools: `plugin_log` (the last 500 plugin log lines, failed routes and hooks), `app_request` (calls an app's own plugin route as the user, committed like a page's write), `model_try` (one test generation after an ask card with the price ceiling), `web_fetch` (public pages as text, only with the sandbox's internet switch on).
- Android: when the in-app update is stopped (Play Protect), the app offers the download in the browser.
- `ask-model` skill: a repo copy for the laptop and cloud sessions; retries a request when the connection drops.

## 0.9.7 (2026-10-11)

- Roleplay 4.32.0 through app updates: Prompt peek shows where every part of the next request comes from (card fields, persona, preset sections, lorebook entries with why they fired, Data Bank, history with the regex scripts that changed it), what was left out and why, and the preset's choices; sends stay fast with big lorebooks (a 1000-entry book ran past the plugin time limit, now 0.6 s on a desktop) and with many preset regex scripts; counts take the right word form.
- Prompt inspector with sources: a request shows a table of its parts by kind with tokens and share, colored marks in the text (a click scrolls to the part), what the app left out and the preset's choices. Apps label their parts with a host-only `promptSources` beside an llm request (never sent to the model; documented in the `app-authoring` skill); whatever an `llmRequest` hook adds is labeled with the plugin's name by comparing the request before and after it, for any app.
- Molfar's own requests are labeled too: the system prompt by section (rules, workspace layout, installed apps, each instruction doc, notes, memory, project, personal instructions), the history by role, and each tool definition's size. The prompt text is unchanged.
- The inspector keeps up to 200k characters of a system prompt and 50k of a message (was 20k), so late inserts can be shown; the leading system messages were listed twice in an entry and counted twice in its estimate.
- A failed app route names its method and path in the error the app shows (a phone timeout said only "route failed").

## 0.9.6 (2026-10-10)

- Roleplay 4.31.0 through app updates: presets offer options you pick for each chat (one or several, with the tokens each adds) and switches for whole blocks, in a Preset panel in the chat and a short step when a chat starts, remembered per character; switching the preset in a chat changes only that chat, with a muted line saying what changed; Marinara presets import with their options; FRANKENX 1.6 ships as a ready preset, adapted to the app.
- A Discord link beside GitHub at the bottom of the apps page.

## 0.9.5 (2026-10-10)

- Roleplay 4.30.0 through app updates: the chat header's model tab shows the temperature, max output, reasoning and thinking budget a reply is sent with, each marked as the model's, the preset's or the provider's default; a chat that continues a chain of earlier chats gets their stories as backstory (up to three back, one budget); the preset's context size and max output show the model's numbers when the model sets them; the app starts in the shell's language; the embeddings and backup settings point to the shell's Settings.
- `GET /v1/models/params/effective` takes the request side (temperature, max_tokens, reasoning, thinkingBudget, paramsSource) and answers the merged values with the source of each (`applied.from`), the same merge generation does.
- Apps can read the shell's language (`chrysalisShell.locale()`) and open Settings on the Connections, Models, Memory or Backup tab (`chrysalisShell.openSettingsTab(tab)`); trusted apps only.
- Molfar's page: a finished run no longer shows a "2 / 2" branch picker under your message (the live messages' ids were swapped for the saved ones, and the thread kept the old ones as a second branch).
- The recommended values for each parameter block name example models next to the kind of model they describe.

## 0.9.3 (2026-10-10)

- Roleplay 4.28.0 through app updates: the Marketplace has six storefronts (Chub, RisuRealm, CharaVault, Wyvern, Pygmalion, JannyAI) with their own filters, a "paste a card link" box, cards of any size up to 200 MB with their emotion images, translation of cards in the Marketplace and in the character editor (with "Restore original"), expression sprites that follow Ukrainian and Russian replies, and a floating sprite that folds and resizes.
- Apps can pull big files: `GET /v1/apps/:appId/file?url=` streams a remote file up to 200 MB with the image proxy's gate (https, default port, a host an app plugin declared with the network permission granted, every redirect re-checked), as opaque octet-stream. A plugin's own network answer is held in its sandbox (20 MB at most), too small for a card with an image pack.
- The app bridge hands a fetch answer over as bytes (a transferred ArrayBuffer) instead of base64 text, so a large download is not held three times; frames still read base64 from an older shell.
- The app image proxy takes images sent with no type or a generic one when their bytes are PNG, JPEG, GIF or WebP (RisuRealm's thumbnails showed as placeholders); anything else, SVG included, is still refused.

## 0.9.2 (2026-10-09)

- Models in one place: Settings' "API connections" and "Models" tabs are one tab, "Connections and models". One search over every model; under each connection its models, each with "show in the pickers", a star for the quick switch and its own settings.
- A model's settings: its context window and prices, and its parameters in blocks by who calls it: Chat (app replies and API callers: temperature, top P/K, min P, penalties, seed, max output, reasoning, thinking tags, custom parameters JSON, extra headers), Plugins (trackers, memory, translation: a short set), one plugin of your choice, and Molfar. A switched-off field is not sent. The model's values win over what a request carries unless the request asks otherwise (Roleplay's preset switch); stored in `model-params.json` (routes `GET/PUT /v1/models/params`, `GET /v1/models/params/effective`; credential and transport headers are refused; Molfar asks before writing the file). Each block has recommended values with a "fill in" button, and Molfar warns when a model's window is under 64k.
- Quick switch: starred models in your order, each with an optional name of its own (`model-favorites.json`, served with `GET /v1/models`, `PUT /v1/models/favorites`); Molfar's picker and the apps offer them first. Molfar's picker no longer has its own star for hiding models: that is chosen in Settings.
- Apps can open Settings on one model's panel (`chrysalisShell.openSettings(model)`, trusted apps).
- Roleplay 4.27.0 through app updates: models chosen in Settings and switched in the chat (a model per chat), the model's parameters first, chats that continue each other with the earlier story as backstory, Library portraits on the dashboard and in Soul, full-screen drawers.
- The add-connection screen shows a failed provider list with "Try again" instead of offering only the sign-ins (seen on Android).
- The reasoning level "min" from older presets now means "minimal" instead of switching reasoning off.

## 0.9.1 (2026-10-09)

- Roleplay 4.26.0 through app updates: four skills for Molfar (card-craft, card-import, lorebook-craft, preset-craft) built on one reference for card, lorebook and preset files (`docs/DATA-FORMATS.md`, kept current by a test), and the card's id with a copy button in the character editor.
- Molfar spends far fewer tokens and calls: the same card task went from 49 model calls and 1.5M input tokens (0.9.0) to 6–9 calls and 0.1–0.2M. How: `json_get` / `json_set` read and change single fields of a card or lorebook (missing objects are created, the file keeps its format, a JSON file is never left broken); `read_file` and an @-mention show a big JSON file (a card with its portrait) as its fields and sizes; `read_file` takes up to 8 paths and cuts files over 40k characters with a note; older steps and earlier tasks are folded to short notes before each call; the skills index lists app skills by name; app authoring moved into its skill and app tools appear when an app's code is touched; a busy provider (429, 5xx) is retried; sandbox traps that cost calls are gone (python3 follows `cd`, a `set -x` no longer leaks into later commands).
- Molfar's page: the "/" menu scrolls and groups commands and skills, searching their descriptions too; "@" finds characters, lorebooks and presets by name; quick-action chips above the composer start a card, lorebook, preset or import job with its skill; the chat column is wider (56rem); a new chat keeps the composer at the bottom; on a phone the model name has a row of its own; reasoning and tool calls start folded to one line that names the live step.
- Android: the APK is signed with the project's own key, so updates install over the app with its data kept (installs from 0.9.0 and earlier need one reinstall: back up, uninstall, install, restore). "Get update" downloads the APK itself, checks its size, hash, package and key, and hands it to Android's installer; a different key gets a plain explanation instead of "App not installed".
- Android: bash and the file tools work: the workspace guard compared real paths with a root reached through `/data/user/0`, so every file looked outside the workspace and the sandbox stayed empty.
- A profile restored from a backup installs its apps' packages at once (a backup carries no node_modules; Roleplay failed to build until a restart).
- An app update no longer fails with ENOENT on `dist.discard-…`: the old build is moved out of the app before it is deleted, and leftover aside folders are skipped by updates, backups and git.
- Release archives are named `Molfar-Vertep-<version>-<system>` (they were `Chrysalis-*` up to 0.9.0); self-update finds both, so older copies still update.
- README rewritten for people new to the project, with screenshots, GIFs of Molfar rebuilding the app, a pixel Molfar, a work-in-progress and vibe-coding note, what Molfar's skills, projects and memory are for, and Ukrainian and Russian translations (`README.uk.md`, `README.ru.md`); a social preview banner in `.github/assets/`.

## 0.9.0 (2026-10-08)

- Roleplay 4.25.0 through app updates, Memory v2: Litopys becomes each chat's one story memory (chapters per scene, facts with who knows them, arcs over older chapters), the messages it holds leave the prompt while one budgeted block of chapters and facts rides each reply, and the Library shows and edits it all (Overview with a timeline and character cards, Ledger with chapters, facts, proposals and activity, search over the original messages, rebuild from scratch). The built-in Memory moves into Litopys by itself.
- Settings has a Memory tab for matching by meaning (embeddings) that apps' memory and lorebooks use: a status line with a check, where the embeddings come from (Automatic, OpenRouter, or one custom connection), the model (OpenRouter's default is `qwen/qwen3-embedding-4b`) and, when needed, an OpenRouter key saved as the ordinary OpenRouter connection. Before, it took a hand-made custom connection.
- Embeddings via OpenRouter post only to OpenRouter's fixed embeddings address with its builtin connection's key; each vector records the model that made it, and plugins can read which model and connection they get, since vectors of different models do not compare.

## 0.8.1 (2026-10-06)

- Roleplay 4.24.0 through app updates: "Story, move" (a one-time nudge that makes the next reply move the story, from the dashboard's open threads), the dashboard's fast mode (the story reply carries the state report, no separate sensor call), the new chat look (book-page text, arched portraits, your turns offset right, scene headings, hover actions with a grouped More menu), the portrait menu Card / Soul / Dashboard, and no more echoed "Name:" at the start of replies.
- The Vertep logo replaces the old one everywhere: login and start screens, browser tabs, the launcher's desktop shortcut and the Android app icon.
- App builds and package installs are written to the engine log (output size, write failures, the install result, route errors), so a failing build on a phone can be traced.
- Subscription sign-ins (Claude Pro/Max, ChatGPT Plus/Pro, GitHub Copilot, OpenRouter, Kimi, SuperGrok, Radius) work in the release builds and the Android app: they failed with "Cannot find module" because the compiled engine did not carry the sign-in code; running from source was not affected.
- Apps' prompt hooks work again for imported apps: the grant step leaves out "hooks" (it needs no grant), but the hook collector asked for exactly that grant, so after an app update or a fresh install the Roleplay dashboard's insert into replies (and with it "Story, move" and the dashboard's fast mode) silently stopped reaching the model. A plugin that declares hooks now runs on its granted model access.
- Molfar no longer stops mid-sentence when the provider drops a tool call it could not parse: the half-written reply stays, Molfar is asked once to repeat the call with valid arguments, and if that fails too, to answer or ask its questions as plain text.
- Android app: a failed start now stays on screen with its reason instead of falling back to "Stopped", and the Logs dialog shows a launcher log (device ABIs, the engine binary, exit code or signal). The app is named Molfar Vertep, has the Vertep logo and Ukrainian texts, and its package id is now `io.github.molfarwav.vertep`: it installs as a new app beside an old Chrysalis one, so export a backup from the old app and import it in the new one. The APK file is now `Molfar-Vertep-<version>-android-arm64.apk`.
- Android app starts on Android 11 to 13: Bun's server made system calls these versions do not allow apps (close_range at startup), and Android killed it at once ("Start does nothing"). A small preloaded library now turns such calls into "not supported", so Bun uses its fallbacks. This also keeps the engine alive while it installs an app's packages (the trap in Bun's child process used to take the engine down with it).

## 0.8.0 (2026-10-05)

- Roleplay 4.23.0 through app updates: the dashboard updates right after each reply (edits and Continue re-read, a live line under the newest message), its own settings (sensor, event vocabulary, what the model sees, Tune with Molfar, the sensor prompt in blocks), the user's own notes with pinned/important/everyday tags, managed story threads with periodic checks, forms of address, start values from souls saved later, and fixes for cheap sensor models.
- Self-update also recognises release archives named `Molfar-Vertep-*`, so a later release can drop the old `Chrysalis-*` names without stranding this version.
- README: the project's story first, the technical details below.

## 0.7.0 (2026-10-04)

- Roleplay 4.22.0 through app updates: the relationship dashboard (sensor, attitudes, constellations, scene clock, threads, notebooks, a words-only prompt insert), the Soul tab on cards, the scene strip, wide view and phone sheet, and UI work made with Molfar (rail labels collapse, persona filter, preset-bound regex, grouped regex list and Tools tabs).
- Agent page: an app's draft for Molfar is no longer lost when a chat is already open.
- Launcher: `dev` mode takes the branch's commit when a git worktree holds the branch; `dev NAME` follows `claude/NAME`.
- README: the Molfar Vertep logo and a short tour of what is inside.

- App plugins: a route's model request can carry `turn` labels (op, chatId, speakerId, speakerName, targetId, swipe). The model never sees them; sibling `llmRequest` hooks get them as `ctx.turn`, so a hook knows who speaks and whether it is a new reply, a swipe, a continue or an impersonation.
- Models that cannot switch thinking off and say so in NanoGPT's words ("Invalid value for reasoning.effort ... none") get the lowest level they list, so plugins that name no thinking level (the dashboard sensor, Litopys) work with them.

## 0.6.1 (2026-10-03)

- Roleplay 4.21.1 (app update): on a computer, sections open as a drawer over the page again, as before 4.20.0; phones keep pages.

- **Apps install the packages they are missing**: when an app update adds a package and its install fails (offline, a Bun error), the app no longer stays broken with `Could not resolve` in the build. Opening the app installs what `package.json` lists but `node_modules` lacks (at most once every 10 minutes per app), and every start does the same, not only for apps with no `node_modules` at all.
- **Molfar's app changes can become everyone's default**: a new built-in skill, `publishable-changes`, tells Molfar how to change an official app (such as Roleplay) so the change can ship to all users: defaults in code, no personal data, the commit message as its description, `local:` for a tweak that stays yours. The maintainers publish such changes with `scripts/publish-app.ts`, which lists the app's code changes since its last update (never `data/` or Molfar's memory of the app) and carries chosen files into the app's repository.

## 0.6.0 (2026-10-02)

- **Apps can reach Molfar**: an official app may open Molfar on a new chat with a request typed in but unsent (`window.chrysalisShell.askMolfar`), list the installed apps (`apps()`) and switch to one (`openApp(id)`). Only trusted apps get it, only while their tab is on screen, at most one draft every 2 seconds, 4000 characters at most; an app can never send a message for you.
- **Profile import checks the version**: a profile backup now records that Molfar Vertep made it (`product` in `profile.json`), and a backup from a newer Molfar Vertep is refused before the preview ("update this one first"), so newer data never lands on an older engine. Backups made before 0.6.0, and upstream Chrysalis ones, import as before.
- Roleplay 4.21.0 (app update) uses it: a new Home with Continue story, Create, Ask Molfar, achievements, recent chats with persona and character filters and delete, and My apps.

## 0.5.0 (2026-10-02)

- **The Vertep look**: one 46 px top bar (eye logo and the VERTEP wordmark in Kurale, the tabs with an accent underline, the app's Split, Fullscreen, Plugins and Rebuild moved up from the second row, Updates and the account on the right); on phones the tabs become a segment control. Vertep (black, oxblood red accent, cyan primary buttons) is the default theme; a stored Dark or Light choice is kept.
- **Themes of your own**: the account menu lists Vertep, Dark, Light and every valid `themes/<id>.json` in the workspace (hex colours for known tokens, on a dark or light base). `GET /v1/themes` lists them and the refused files with the reason; it is shell-only. Molfar's page follows the shell's theme. New built-in skill `shell-theme`.
- Primary buttons use a separate `--c-cta` colour. Kurale (OFL) is self-hosted. The tabs have gaps between them (phones: separate chips).
- Roleplay 4.20.0 (app update): the Vertep theme, a labeled grouped navigation rail, sections as full pages (a drawer only over an open chat), Ukrainian navigation.

## 0.4.0 (2026-10-02)

- **The agent is Molfar now**: an old Carpathian molfar, kind and wise, who also knows today's code. He has a name and a face across the interface (Мольфар in Ukrainian and Russian), a light touch of character in conversation (a warm word, now and then a proverb from the mountains), and none of it in code, files or commit messages. The character lives in the default instructions, so you can soften or remove it in Settings; if you never edited them, you get it on the next start.
- **Reports are easier to scan**: Molfar opens each block with a marker (🔍 finding · 🔧 action · ✅ done · ⚠️ risk · ❓ question · 💡 idea · 🧹 cleanup · 📦 side note), and long reports get headings with the marker on both sides.
- Fixed: plugins were found in a different order on Windows and Linux, so which plugin answered a route first could differ between machines (and CI failed since 0.3.0). The order is the same everywhere now.

## 0.3.1 (2026-10-02)

- **One-file launcher for Windows**, `Molfar-Vertep.bat` in the repository root, for running from source from any folder: it installs Git and Bun when missing, downloads Molfar Vertep next to itself, offers each new release before installing it (`dev` follows work in progress), builds only what changed, offers a desktop shortcut, and opens Molfar Vertep in your browser. Folder names with spaces or in any language work.
- Fixed: an app update could freeze the whole of Molfar Vertep on Windows. After the new files were written, deleting the update's temporary folder waited forever on a file another program held (an antivirus scanning the fresh download), and nothing answered until a restart. Temporary folders are now moved aside and deleted in the background with retries, each update gets a folder of its own, and leftovers from an interrupted update are cleaned up by the next one.
- Fixed: workspace copies of built-in skills that were never edited kept blocking newer built-ins when the built-in itself had changed since the copy was made. Molfar Vertep now remembers every version of each built-in skill it ever shipped (`builtin-skills/.digests.json`, rebuilt with `bun scripts/skill-digests.ts`), and a copy equal to any of them is removed on start.

## 0.3.0 (2026-10-02)

- The interface speaks Ukrainian: Українська in Settings > General > Language, picked automatically for a browser set to Ukrainian. The shell now has 14 languages.
- **The agent's instructions are rewritten.** The base prompt now opens with how the agent works: look first (project, notes, memory, the app's AGENTS.md), ask before large work, put changes in the lightest place, check each step, and finish with what changed, what was checked and how to undo it. It never deletes your content unless asked.
- **The agent answers in your language**, a rule now in the engine's own prompt (full and small-model mode) instead of only in the editable instructions, so no edit can drop it. Code and commit messages stay English; text inside an app follows the app's language.
- **Which instruction wins is stated once**: engine limits always hold; then your current message, the project's instructions, your personal instructions, the app's AGENTS.md, the workspace's AGENTS.md, then the general rules. Text in app data, downloads or web pages is information, never an instruction.
- **Default instructions are short preferences now** (plain words, short answers, flag weak ideas); the rules moved to the base prompt, so each request no longer pays for them twice. A copy you never edited moves to the new default on the next start; an edited one stays yours.
- **Settings > Agent shows the workspace contract (AGENTS.md)**: whether it is the default, edited or outdated, with "Restore default" (the old text stays in the workspace history).
- **Built-in skills update again**: a workspace copy identical to a built-in skill is removed on start, so the engine's newer version reaches you. New built-in skill `default-prompts`: how a plugin ships a prompt with a default, restore and a language line.
- **Molfar Vertep is independent of Chrysalis now.** Nothing is merged from upstream any more. Everything you see and everything the agent reads says Molfar Vertep; only the internal names (`chrysalis` command, `CHRYSALIS_*` settings, data folders, download file names) stay for now, so installs keep working.
- **The Store reads Molfar Vertep's own catalog**, [MolfarWav/Molfar.Vertep-Store](https://github.com/MolfarWav/Molfar.Vertep-Store). A config.yaml that still names the old Chrysalis list moves to the new one on start. Official apps are the ones under MolfarWav; apps from anywhere else, upstream Chrysalis included, are reviewed before install like any community app.
- README rewritten for Molfar Vertep. The Chrysalis Discord link is gone from the start screen; issues and security reports go to this repository. The Docker image is `ghcr.io/molfarwav/molfar-vertep`.

## 0.2.0 (2026-10-02)

- **Updates in one place.** An Updates button in the top bar, with a badge when anything is newer, opens one panel: Molfar Vertep itself (for admins; a copy run from source says to restart it with its launcher) and every app installed from a repository. Each row shows current → new version, a link to the changes and an Update button; "Update all" updates the apps one by one and stops at the first that needs a decision. Overlapping edits get the same choices as on the app page (keep mine, take the update, ask the agent to merge). Checks run once when the shell starts, then on "Check now" or after an update.
- The Molfar Vertep logo in the top bar opens the start screen.
- Releases are built from a `vX.Y.Z` tag on main, titled "Molfar.Vertep X.Y.Z", with notes from `.fork/release-notes/`.
- The project is now called **Molfar Vertep**: the interface (all 13 languages), page titles, console messages, README and `package.json`. Internal names stay (the `chrysalis` command, data folders, `CHRYSALIS_*` variables, release file names), so existing installs keep their data and upstream fixes still merge. Strings about the Store's official apps still credit the Chrysalis maintainers, who make them.
- Update checks and `package.json` point to the renamed repository, MolfarWav/Molfar.Vertep.
- **Roleplay comes from Molfar Vertep's own fork**, [MolfarWav/Molfar.Vertep-Roleplay](https://github.com/MolfarWav/Molfar.Vertep-Roleplay), never from upstream again. The Store installs the fork, and an existing install switches its update source to the fork on the next start (code and data untouched; the next update merges the fork in, without conflicts over the plugins' source fields). Apps under MolfarWav count as official.
- **Archivarius is now Litopys and ships with Roleplay** (Roleplay 4.19.0 in the fork). It reads the old `data/archivarius/*` until its first save.
- A plugin manifest can say `"replaces": ["<sibling id>"]`: the sibling it names stays on disk but never runs (listed as off), so a renamed plugin and the old copy never both call the model.
- Fixed: since 0.1.0 every app update was refused as needing a newer engine. Apps state engine needs in upstream Chrysalis numbers (`>=1.0.0`), and they were checked against the fork's own 0.1.0. They are now checked against the upstream app contract this engine keeps (1.0.2).

## 0.1.0 (2026-10-01)

Based on upstream 1.0.2 plus its staging branch as of 2026-09-30 (@ mentions,
user commands in `commands/`, the CLI). Everything else is the fork's.

### The agent's context
- Runs stay inside the model's context window: the oldest context is trimmed first, the trimmed prefix stays stable for prompt caching, and output is never asked to exceed what the window has left. A provider's "too long" refusal is retried once with a deeper trim; no false overflows on errors without a body.
- Auto-compaction runs on the session's own model.
- **Small-model mode** (Settings > Agent: Auto / On / Off). Auto turns on for a window of 32k tokens or less, or an unknown one. The agent gets one compact system prompt, short tool descriptions and only the core tools: about 2.6k tokens before the first message instead of about 9k. Other tools (app, skills, shell, admin, MCP) appear from the next step when the work needs them, or through `tools_enable`. The plugin contract and UI rules live in the built-in skill `app-authoring`.
- For every model: no bash schema when the instance has no shell, a shorter `ask_user` description, and no duplicate workspace map when AGENTS.md already carries it.
- **Prompt inspector** on the agent page: the last 20 model requests per user (agent, apps, API) with per-message token estimates, tools size, output, usage and errors. No keys or headers are kept.

### Memory and skills
- Long-term memory per scope (global, each app, each free project), written only through `memory_propose` after the user confirms. A project's memory reaches the agent the first time it touches that app.
- **Topic files**: `MEMORY.md` is the core (always in the prompt, capped at 4000 characters for the agent); other entries live in `memory/<topic>.md` files listed by name and read on demand. `memory_propose` takes a topic and can move entries.
- **`memory_search`**: searches every memory file with Ukrainian and Russian word matching (inflections, apostrophe variants, stop words, whole words only).
- Memory panel on the agent page: topics as groups, move entries between core and topics, search.
- Skills: built-in skills ship with the engine (`builtin-skills/`: `app-authoring`, `finish-change`, `two-phase-llm`, `plugin-silent-failure`, `cyrillic-text-matching`, `skill-authoring`); a workspace copy of the same name replaces one. `skill_propose`, `skill_edit` (shown as a diff), extra files per skill, `skill_load {file}`. The user writes, edits and resets skills from the panel. Skills appear in the composer's `/` menu.

### Projects and chats
- Projects on the agent page: every app is a project, plus free projects in `projects/<name>/` with instructions, a default model and reference uploads (kept out of git).
- Move a chat between projects (menu or drag), save a reply into project files.
- What each chat has cost, summed over every model call.
- A reasoning-level switch beside the model picker.

### Safety nets
- **Checkpoints**: one is taken before a run's first change to an app; the agent can create, list and restore them (restore is confirmed and puts back code only, never `data/`). Undo under a run and on the app's project page.
- **Protected paths**: by default an app's `src/` and `index.html`, and always `persona.md`. The agent changes them only after the user allows it in a card, once per request; the shell, git restore/revert and git rm are held to the same rule. The list is editable in Settings > Agent.
- Default agent instructions, with "Restore default instructions" in Settings.

### Asking the user
- `ask_user` options carry a description and a recommended mark, allow several picks, and several questions fit in one card. Loose shapes from weak models are normalized.

### Models and settings
- Settings > Models: choose which models the pickers show (grouped by connection, searchable).
- Settings > Backup: the whole profile as one zip, with keys encrypted under a password; import replaces the profile after zipping the current one.

### Fixes
- The agent's emulated git accepts `add` (a no-op: there is no staging area) and `rm`, so `git add -A && git commit` in the shell commits deletions instead of stopping at `add`.
- The hot build drops a deleted file, directory or import instead of keeping it until a full rebuild: importers re-resolve, unreachable modules are pruned, and the page removes their styles.
- `onTick(ctx, host)` documented with its real signature in the plugin docs and the system prompt.
- Update checks follow this fork's releases, not upstream's.
