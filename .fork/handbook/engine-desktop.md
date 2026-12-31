# The desktop app: Molfar Vertep in its own window

Verified at: branch `claude/desktop-app` (2026-12-26); "A view over other windows" at branch `claude/over-window` (2026-12-30), its tray switches and the check for an old program at branch `claude/desktop-voice` (2026-12-31); links outside at release 1.34.0; "The watcher" at branch `claude/watcher` (2026-12-31).

## What it does
- `desktop/` is an Electron program for Windows, macOS and Linux. It starts the engine without a console, shows the engine's own page, stays in the tray and stops the engine when it quits.
- Why Electron and not Tauri (owner, 2026-12-25): the same Chromium on all three systems. Tauri uses WebKit on macOS and Linux, a second set of browser problems like Firefox's. The price: about 310 MB more on disk, and Chromium's security updates are ours to ship. On Windows memory and start time measured the same.

## Owners
- `desktop/main.cjs` `startEngine`: splash, then the engine, then its page. `createWindow`, `guardSession`, `buildMenus`, `openOutside`, `follow`.
- `desktop/engine.cjs` `Engine`: `prepare` copies the packed engine, `start`, `alreadyRunning`, `stop`.
- `desktop/update.cjs` `WindowUpdate`: `check`, `download`, `stage`, `finish`; `installKind` says how this copy was installed. `desktop/main.cjs` `windowUpdate` asks the person.
- `desktop/lib.cjs` `windowNewer`, `desktopAsset`, `engineAction`, `linkTarget`, `permissionAllowed`, `parseStatus`: the decisions, without Electron, tested.
- `desktop/watch.cjs` `Watchers`: `look`, `toggle`, `sync`, `stop`; `desktop/main.cjs` `findWatchers`, `watchMenu`, `stopEngine`; `desktop/lib.cjs` `watchApps`.
- `desktop/watch/watch.ps1` looks, `desktop/watch/rules.ps1` decides (pure), `desktop/watch/rules.json` holds the programs, sites and default lists.
- `scripts/desktop.ts` `pack`: puts an engine download into `desktop/engine` and runs electron-builder.
- `desktop/smoke.mjs`: starts an installed program from an empty folder and checks it.
- `.github/workflows/desktop-pack.yml`: one system's installers: packs, installs, runs the smoke test, and with a `tag` adds the files to that release. Called once per system by `desktop.yml` (when the app changes; files stay artifacts) and by `release.yml`.
- `desktop/update-smoke.mjs`: an installed program replaces itself with a newer one, on CI machines only.
- `Molfar-Vertep.bat` `window`: this checkout in the window (`bun run desktop`); 9 in its menu remembers the choice in `open-in-window` beside `app-path.txt`.

## Flow
1. One instance: a second start shows the first one's window.
2. `prepare` compares the packed version with the copy in `<profile>/engine` and copies only when that is missing or older. On a Mac the copy is signed ad hoc, as `start.command` does.
3. The engine starts with four variables: no browser, stop when its input closes, a first-run token, and a status file with its address (the same ones the Android app uses).
4. The window loads the address; before any account exists, with `#setup=<token>`.
5. An engine that already serves this data folder is used and left running at quit.
6. Quit closes the engine's input and waits 6 seconds; then the process tree is ended.

## Updates of the window
1. 20 seconds after the start, and every 12 hours, `check` reads the latest release and `desktop/package.json` at its tag. A newer `shell` or a newer Electron there counts; an engine release alone does not.
2. The person is asked before the download, and again before the program closes. "Later" holds for three days. The download waits in `<profile>/update` and is checked against the release's size and SHA-256 each time.
3. `stage` does what can fail while the program runs; then the engine stops; `finish` starts what happens after the program ended: the NSIS installer (`--updated /S --force-run`), a script that swaps the Mac bundle or the AppImage and opens it. A deb is installed in `stage` with `pkexec apt-get`.
4. The next start compares its version with `installing` in `window.json` and says so when the update did not take.
- A copy that cannot replace itself (`installKind` null) gets the download page.

## A view over other windows
- An app whose manifest says `"overWindow": true` may have one small transparent window, always on top, without a frame or a taskbar button. The app asks with `molfarShell.openOver()` right after a click; the shell opens `/standalone?app=<id>&over=1`; `setWindowOpenHandler` in `main.cjs` sees the address (`overApp`) and calls `openOver` instead of a usual window. One at a time.
- **The click is checked by `clicked`**: a click inside an app's frame never reaches `input-event` of the window, so the program asks the page for `navigator.userActivation` in an isolated world. A click sent by a debugger hides this; test with a mouse message of the system.
- **Still no bridge.** The app calls `molfarShell.over({ size, shape, drag, act })`; the host script checks it (`overRequest`), the page writes it into its own address (`#over=<json>`), `did-navigate-in-page` reads it and `overWish` checks it again. Only a size, rectangles, a drag flag, "open" and "close" can pass.
- `shape` is `setShape`: outside the rectangles nothing is drawn and clicks go to the window below. Without it a transparent window catches clicks on its empty parts. Not used on macOS, where Electron has no `setShape`.
- The lower right corner stays when the size changes (`overBounds`); the window follows the pointer while `drag` is on, and never leaves the screen.
- `window.json` `over`: the app, its name, whether it was open, the corner. It opens again on the next start.
- The tray menu has a switch for every app with such a view, whether or not it was ever opened (`overList`). `findOverApps` asks `/v1/launch` after the engine's start, every 30 seconds and when the pointer comes to the tray icon; signed out there are none.
- **The program is updated apart from the engine**, and one older than 1.34.0 answers the address with a plain black window. The shell reads the program's version from the user agent (`client/src/desktop-version.ts`), opens nothing and asks for an update (`client/src/old-desktop.tsx`). A checkout says 0.1.0 and is let through. Something new that needs the program itself has to be checked the same way.
- `showInactive`: it never takes the keyboard by itself.

## The watcher
- Windows only. An app whose manifest says `"watcher": true` may be told which program is in front and what is playing. The owner, 2026-12-31: it starts and ends with the program; before, Companion had a script of its own that was started by hand and wrote into the wrong copy's folder.
- **The script is the program's own, never an app's.** Code from the Store must not start anything on the computer. An app can only ask, and read what is left for it.
- **Consent is out of the app's reach:** the switches and lists are in `<profile>/watch/<account>/<app>.json`. An app writes its own data and could switch itself on there. Everything is off until the person clicks in the tray menu, and nothing runs until then.
1. `findOverApps` asks `/v1/launch`; `findWatchers` takes the apps that ask, the account from `/v1/me` and the data folder from `Engine.folders`. No answer changes nothing; signed out ends it.
2. `sync` starts one PowerShell per app that has a source on. One that ends is started again at the next look; after three quick ends, only by a click.
3. The script looks every 5 seconds and writes `<app>/data/.cache/watch.json`; it reads `watch-control.json` {paused, clear}, which the app may write too.
4. `stopEngine` ends it before the engine stops, because the chats may be about to move. `-Owner`: it ends by itself when the program is gone.
- What is forbidden is dropped in the script, before the disk. A program it does not know gives its name, never its title. A tab is named only when Windows' media controls carry the same title: a private window of Chrome looks like any other, but its title is withheld there.
- The scripts are outside the asar (`extraResources`): PowerShell reads them from the disk. ASCII only: PowerShell 5.1 reads a file without a BOM in the system's code page.

## Going back
- The menu's "Go back to the previous version" stops the engine and runs its own `rollback`. `prepare` keeps the engine an installer replaces under the same `.old` names.

## Where things are
- Windows: one folder the person chooses in the installer (the owner, 2026-12-26: nothing on C: when the app is on D:). `program/` is the installed program, `runtime/` the profile (window size, cookies, the engine copy, a waiting installer), `data/`, `config.yaml` and `certs/` the engine's home. `chosenFolder` in `desktop/lib.cjs` recognises it by the name `program`; `Engine` passes it on as `MOLFAR_VERTEP_HOME`. The usual place `%LOCALAPPDATA%\Programs` is laid out the same.
- `desktop/installer.nsh` puts the program into `<folder>\Molfar Vertep\program`, for this person only, and allows the root of a disk. **The uninstaller deletes its own folder whole, on every update too: nothing of the person's may ever be under `program/`.**
- `%LOCALAPPDATA%\Molfar Vertep\desktop-path.txt` remembers the folder that has the chats, for a later install elsewhere.
- macOS, Linux and a source checkout: the profile is `MolfarVertepDesktop` in the system's app-data folder, settings and data are the engine's usual ones.

## Whose chats
- One program, one place (the owner, 2026-12-26: opening the launcher's folder in place was confusing): the chosen folder on Windows, the engine's usual one, shared with a download, elsewhere. A source copy (`Molfar-Vertep.bat`) and a portable one keep theirs in their own folder, so their chats are moved in: `desktop/move.cjs`, asked by `findChats` on a first start without an account (Windows: `nearbyChats` looks at an earlier install, `app-path.txt` and a download's folder) and by `bringChats` ("Move chats here from another copy…" in the menu).
- What moves: `data/`, `config.yaml`, `certs/`. Where a rename works it is a rename. Otherwise a copy into `chats-arriving/`, compared by SHA-256, and the old folder listed again: anything written meanwhile stops the move.
- The last step is a list of renames kept in `move.json` in the profile (`applyRenames`): run again after a cut, it finishes; it names only what was there when it was made, or a second run would take the chats that had just arrived.
- What the window shows meanwhile: `moveChats` tells `onStep` (count, copy, check), `moveStep` in `desktop/lib.cjs` makes the text, `splash` in `main.cjs` puts it on `splash.html`, which counts the time itself. On one disk the move is over at once and the wait is the engine's first start in the new place (65 seconds for the owner's 3 GB on a hard disk); it cannot say how far it is, so the page says what it does and counts.
- The old folder goes in `endMove`, after the engine answered with an account: only when its fingerprint is unchanged, renamed to `Molfar Vertep old chats` and given to the system's bin. An engine that refuses the chats (a newer data format) offers "Put the chats back" (`undoMove`).
- Chats the app had are put aside in `before-move-<time>/` beside its data and can be moved in again.
- The old copy gets `data/moved-to.txt`; `Molfar-Vertep.bat` reads it and sets `MOLFAR_VERTEP_HOME`, so it opens the same chats. A launcher from before 1.31 does not know it and starts empty; `endMove` says which one it is.

## In a release
- `release.yml` `desktop` runs after `publish`: the release is out first, each system adds its files when its own check passes. A Mac that GitHub cancels holds nobody back; "Re-run failed jobs" on the release's run page adds its files later.
- The Apple silicon program is packed on an Intel Mac (`macos-15-intel`): `macos-latest` was cancelled for want of a machine in release after release. It cannot be started there. The step "Every program inside is for the right Mac" checks each Mach-O file and the ad-hoc signature; the smoke test and the update test are skipped with a warning (`STARTS=no`). On an Apple silicon runner they run by themselves. `scripts/desktop.ts` takes the processor from the engine's name.
- Only the `attach` job can write to the release, and it runs nothing but `gh release upload`.

## Limits
- The page has no Node, no preload and no bridge. App code from the Store must not get more than in a browser tab. Do not add a bridge for a small convenience.
- Electron grants every permission by default: `permissionAllowed` is the list. The shell page gets notifications, clipboard, full screen and a picture of its own window; an app's frame gets clipboard writing and full screen.
- Links outside go to the system browser. Without a click or key just before, the user is asked first: Electron has no popup blocker. `openOutside` asks `clicked` (above), so a link clicked in an app's frame counts.

## Traps
- **One taskbar icon per id.** Windows remembers the icon of an AppUserModelID. A source window (electron.exe) with the installed program's id gave it Electron's icon, whatever its own were. `main.cjs` has two ids, and `installer.nsh` writes the installed one into the shortcuts.
- **Names of the installers.** Older copies choose their update by the end of the file name (`pickAsset`), so a `.zip` or `.tar.gz` ending in `-windows-x64` would replace a plain engine with this program. `test/desktop.test.ts` checks the names.
- **The input pipe after an update.** On Windows a child that inherits a pipe its parent is reading hangs. `mirror` in `src/self-update.ts` gives the new version its own pipe. An engine up to 1.29.0 as the packed one still hangs after its first update.
- **A test opens real chats.** `app-path.txt` on a developer's machine points to the real copy, and `findChats` offers to MOVE it. A test sets its own `LOCALAPPDATA` and `MOLFAR_VERTEP_DESKTOP_PROFILE`.
- **A test engine on PATH.** The first start of a downloaded engine puts `molfar-vertep` on the user's PATH. A test writes `data/.cli-linked` first.
- Playwright takes over downloads: `Browser.setDownloadBehavior` `default` gives them back.
- electron-builder run by Bun never finished on Windows; it runs under Node.
- On Linux closing the window quits: many desktops show no tray. The same menu is behind Alt.
- electron-builder signs nothing in a pull request, and the update test refuses an unsigned Mac copy: `CSC_FOR_PULL_REQUEST` in `desktop-pack.yml`.
- electron-updater is not used: its Mac half needs a paid signature.
- The Windows installer opens the program through the desktop, without the environment of the old one, so a test there runs in the folder it was installed into.
- Windows does not always say where programs go: `$INSTDIR` was once `\Molfar Vertep`, the root of the current disk. `mvUsualFolder` in `installer.nsh` catches it.

## Not built
- Paid signatures: Windows SmartScreen and macOS Gatekeeper warn.

## If you change X, also touch Y
- Anything in `desktop/` a user gets: raise `shell` in `desktop/package.json`, or installed copies never hear of it. Electron counts by itself.
- What `watch.json` holds: Companion's `plugins/moments/plugin.js` `watchOf`.
- `artifactName` or the targets: `desktopAsset`, the README's install table and the guide page `desktop-app`.
- `MOLFAR_VERTEP_STATUS_FILE`, `SETUP_TOKEN` or `EXIT_ON_STDIN_CLOSE`: `desktop/engine.cjs` and the Android `EngineService.java`.
- The output of `molfar-vertep paths`: `dataDirOf`.
- A new browser permission the shell needs: `SHELL_PERMISSIONS`.

## Tests
- `test/desktop.test.ts`, `test/over-window.test.ts`, `test/watcher.test.ts`, `test/self-update.test.ts` ("under a launcher's pipe"), `desktop/smoke.mjs`, `desktop/update-smoke.mjs`.
