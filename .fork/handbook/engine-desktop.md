# The desktop app: Molfar Vertep in its own window

Verified at: branch `claude/desktop-app` (2026-12-25).

## What it does
- `desktop/` is an Electron program for Windows, macOS and Linux. It starts the engine without a console, shows the engine's own page, stays in the tray and stops the engine when it quits.
- Why Electron and not Tauri (owner, 2026-12-25): the same Chromium on all three systems. Tauri uses WebKit on macOS and Linux, a second set of browser problems like Firefox's. The price: about 310 MB more on disk, and Chromium's security updates are ours to ship. On Windows memory and start time measured the same.

## Owners
- `desktop/main.cjs` `startEngine`: splash, then the engine, then its page. `createWindow`, `guardSession`, `buildMenus`, `openOutside`, `follow`.
- `desktop/engine.cjs` `Engine`: `prepare` copies the packed engine, `start`, `alreadyRunning`, `stop`.
- `desktop/lib.cjs` `engineAction`, `linkTarget`, `permissionAllowed`, `parseStatus`: the decisions, without Electron, tested.
- `scripts/desktop.ts` `pack`: puts an engine download into `desktop/engine` and runs electron-builder.
- `desktop/smoke.mjs`: starts an installed program from an empty folder and checks it.
- `.github/workflows/desktop-pack.yml`: one system's installers: packs, installs, runs the smoke test, and with a `tag` adds the files to that release. Called once per system by `desktop.yml` (when the app changes; files stay artifacts) and by `release.yml`.
- `Molfar-Vertep.bat` `window`: this checkout in the window (`bun run desktop`).

## Flow
1. One instance: a second start shows the first one's window.
2. `prepare` compares the packed version with the copy in `<profile>/engine` and copies only when that is missing or older. On a Mac the copy is signed ad hoc, as `start.command` does.
3. The engine starts with four variables: no browser, stop when its input closes, a first-run token, and a status file with its address (the same ones the Android app uses).
4. The window loads the address; before any account exists, with `#setup=<token>`.
5. An engine that already serves this data folder is used and left running at quit.
6. Quit closes the engine's input and waits 6 seconds; then the process tree is ended.

## Where things are
- Profile (window size, cookies, the engine copy): `MolfarVertepDesktop` in the system's app-data folder. Settings and data: the engine's usual folder, shared with a download.

## In a release
- `release.yml` `desktop` runs after `publish`: the release is out first, each system adds its files when its own check passes. A Mac that GitHub cancels holds nobody back; "Re-run failed jobs" on the release's run page adds its files later.
- Only the `attach` job can write to the release, and it runs nothing but `gh release upload`.

## Limits
- The page has no Node, no preload and no bridge. App code from the Store must not get more than in a browser tab. Do not add a bridge for a small convenience.
- Electron grants every permission by default: `permissionAllowed` is the list. The shell page gets notifications, clipboard, full screen and a picture of its own window; an app's frame gets clipboard writing and full screen.
- Links outside go to the system browser. Without a click or key in the last 10 seconds the user is asked first: Electron has no popup blocker.

## Traps
- **Names of the installers.** Older copies choose their update by the end of the file name (`pickAsset`), so a `.zip` or `.tar.gz` ending in `-windows-x64` would replace a plain engine with this program. `test/desktop.test.ts` checks the names.
- **The input pipe after an update.** On Windows a child that inherits a pipe its parent is reading hangs. `mirror` in `src/self-update.ts` gives the new version its own pipe. An engine up to 1.29.0 as the packed one still hangs after its first update.
- **A test engine on PATH.** The first start of a downloaded engine puts `molfar-vertep` on the user's PATH. A test writes `data/.cli-linked` first.
- Playwright takes over downloads: `Browser.setDownloadBehavior` `default` gives them back.
- electron-builder run by Bun never finished on Windows; it runs under Node.
- On Linux closing the window quits: many desktops show no tray.

## Not built
- An update of the program itself (Electron). The engine updates itself; a new Electron needs a new installer.
- Paid signatures: Windows SmartScreen and macOS Gatekeeper warn.

## If you change X, also touch Y
- `artifactName` or the targets: the README's install table and the guide page `desktop-app`.
- `MOLFAR_VERTEP_STATUS_FILE`, `SETUP_TOKEN` or `EXIT_ON_STDIN_CLOSE`: `desktop/engine.cjs` and the Android `EngineService.java`.
- The output of `molfar-vertep paths`: `dataDirOf`.
- A new browser permission the shell needs: `SHELL_PERMISSIONS`.

## Tests
- `test/desktop.test.ts`, `test/self-update.test.ts` ("under a launcher's pipe"), `desktop/smoke.mjs`.
