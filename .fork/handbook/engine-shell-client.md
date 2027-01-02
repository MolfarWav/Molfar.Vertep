# Engine shell client: screens, settings, languages, themes, app framing
Verified at: the `POST /v1/images` line at branch claude/images-input; the bottom row of `LaunchPicker` at branch claude/support-link; molfar.vertep 32fc4f6 (the `loadFrame` lines at branch claude/issues-749-755; the `assets` line of `AppReadsPanel` at branch claude/peer-assets-grant; the cache lifetime lines on the cache branch; the updates-panel and BuildErrors lines read at 2c6d4d0); the Images line (RunPod) at branch claude/batch-471 (#471); the build lines (#523, #524) at branch claude/build-cache-and-feedback; the `open-settings` message at branch claude/molfar-redesign-a; the name, portrait and theme-menu lines at branch claude/agent-identity-662 (#662); "Phone and other devices" at branch claude/desktop-app; the changes button at branch claude/mcp-writes-626 (#626)

## What it does
The shell is the signed-in browser page in `client/src`. It shows a tab strip (the Molfar agent page, app tabs, new-tab launch screens) and hosts each app in a sandboxed iframe. `Shell` mounts the Settings dialog, the update dialogs, the bug report and the install dialog; the launch screen mounts the Store. UI preferences (theme, language, tab strip, split size) live in the browser's localStorage through `prefs`, not on the server. The agent page is a separate app in `client-agent/` with no i18n folder.

## Owners
- `client/src/App.tsx` `Shell`: tab strip, active and pinned (split) tabs, the agent frame at `/agent`, the window message handler for `__molfarAgent` messages (accepted only from the agent frame: `ready`, `ask`, `notice`, `gesture`, `open-app`, and `open-settings`, which opens Settings on the `api`, `agent` or `memory` tab, unfolded at a `provider/modelId` when given; the agent page sends them through `client-agent/src/shell.ts`), and the mounted dialogs.
- `client/src/App.tsx` `AppCanvas`: one app tab; its sandboxed iframe, build and load state, and the handler for `__molfarRuntime` messages from the frame.
- `client/src/App.tsx` `useThemeControl`: theme id, the list from `GET /v1/themes`, and cross-tab sync through the `storage` event.
- `client/src/App.tsx` `LaunchPicker`: the home screen, shown when no app tab is active or the active tab is a new tab. Its bottom row holds the version, GitHub, Discord (`DISCORD_INVITE`), the donation link (`SUPPORT_LINK`), Report a bug and Help.
- `client/src/store.tsx` `useStore`: loads the app catalogue and the "seen" marker. This file is the app Store, not a state container; shell state is `useState` in the Shell component of App.tsx.
- `client/src/prefs.ts` `prefs`: localStorage wrapper that never throws; `RENAMED_KEYS` moves keys from the old `chrysalis-*` names.
- `client/src/api.ts` `api`: same-origin fetch wrapper for `/v1` paths; it throws translated text when the connection is lost.
- `client/src/settings.tsx` `SettingsBody`: the Settings tab list, phone drill-down, and the admin-only tabs.
- `client/src/settings.tsx` `LanguageSection`: the language picker in General.
- `client/src/theme.ts` `applyTheme`: sets `data-color-scheme`, the inline colour variables and the three theme storage keys.
- `client/src/i18n/index.ts` `tr`: string lookup, `{name}` interpolation and fallback.
- `client/src/i18n/locales.ts` `LOCALES`: the list of shipped locales.
- `client/src/model-panel.tsx` `ModelPanel`: one model's parameters, context, price and cache settings; `CacheLifetime` is the Provider's own / Long / Keep alive choice (Long is greyed out when the model's `cacheLong` is false; the keep-alive status line shows `skipped` and `stopped`).
- `client/src/local-embeddings.tsx` `LocalEmbeddings`: download and check of the local embedding model.
- `client/src/updates-panel.tsx` `UpdatesDialog`: app and engine update list; a row with `noSource` ("file" or "local") says why the app has no update.
- `client/src/App.tsx` `BuildErrors`: the build-failed card over an app; its wording follows `built` from the builder status (false: no build ever finished).
- `client/src/App.tsx` `BuildBar`, `buildText`: the thin "Building… 1:23" line above an open app while a build runs, and the clock in the toolbar and phone-menu Rebuild; state from `client/src/build-state.ts` (`setAppBuild`, `useAppBuild`, `useBuildingApps`).
- `client/src/settings.tsx` `DeveloperTab`: Settings > Developer; reads the same store plus `GET /v1/apps/:id/build` (#524).
- `client/src/app-update.tsx` `useAppUpdate`: per-app update state behind `AppUpdateBanner`.
- `client/src/app-reads.tsx` `AppReadsPanel`: the reads an app asked for, answered via `useAppReads`; it and `AppReadsPrompt` add a line about the peer's pictures when a read has `assets`.
- `client/src/app-notices.tsx` `useAppNotices`: messages from apps shown as `AppToasts`, at most three at a time.
- `client/src/inbound-changes.tsx` `InboundChangesButton`: in the top bar only while a change asked by an external app waits (`engine-mcp-inbound.md`).
- `client/src/notice-rules.ts` `shouldShowNotice`: when a system notice is allowed; `appNoticeMode` picks popup, system or none.
- `client/src/bug-report.tsx` `BugReportDialog`: the report form and recent client errors.
- `client/src/pwa.tsx` `setupPwa`: registers the service worker (public/sw.js) and keeps the install offer.
- `client/src/guide/guide-host.tsx` `GuideHost`: help guide and tours; `tipText` in `client/src/guide/guide.ts` picks the tip language.
- `client/public/app-bridge-host.js` `frameSrc`: builds an app's frame URL and storage snapshot; `loadFrame` opens a frame with it (through the engine when the URL would be too long, #755); `pushTheme` tells frames about a theme change.
- `client/public/app-bridge.js` `applyShellTheme`: the frame side of the theme handshake.
- `client/public/sw.js` `CACHE`: offline cache keyed by engine version.
- `src/themes.ts` `listShellThemes`: reads the workspace's `themes/*.json`; `createShellTheme` writes a new one for `POST /v1/themes` (the account menu's "New theme from this one", which sends the colours read back by `shownColors` in `client/src/theme.ts`).
- `client/src/agent-identity.ts` `nameIn`, `refreshAgentIdentity` (and its copy `client-agent/src/agent-identity.ts`): the name and portrait the user gave the agent, kept in the `molfar-agent-identity` storage key. `nameIn` swaps the word "Molfar" (never "Molfar Vertep", "Molfar.Vertep", "MolfarWav") and runs inside `tr` in `client/src/i18n/index.ts`, in `tipText` of both guide copies (`client/src/guide/guide.ts`, `client-agent/src/guide/guide.ts`), and on the agent page at each literal that says Molfar.
- `client/src/agent-identity-settings.tsx` `AgentIdentitySection` is the Settings block; `client/src/molfar-avatar.tsx` `MolfarAvatar` the shell's picture.

## Screens and settings panels
- Settings tabs, in order: General, Backup, Storage, Sync, Connections and models, Speech, Images, Molfar, Memory, MCP servers, Developer; Server and Users only for admins (`SettingsBody`).
- Connections and models (`ApiTab`, `ConnectionModels`): `ModelPanel` opens for a chosen model.
- Images (`ImagesTab`, `client/src/image-settings.tsx`): image endpoints and favourites. A ComfyUI address of the form `https://api.runpod.ai/v2/<id>` (`RUNPOD_ADDRESS`, `isRunpod`; the engine side is `runpodEndpointId` in `src/images.ts`, #471) shows the Models field (typed checkpoint names), makes the key required and leaves the sampler and LoRA lists as plain fields; "Check" asks the worker's `/health`.
- `POST /v1/images` for apps (`parseImageInputs` in `src/images.ts`, `generateImage` in `src/models.ts`): `prompt`, `model`, `aspect` (a wish, dropped when unknown) and `images` (never dropped: a bad one, or a model without `takesImages`, answers 400 before anything is sent). `images` are data URLs or the user's own `/v1/assets/<id>`; no other address, so an app cannot make the engine fetch for it. `takesImages` in `GET /v1/images/models` comes from the pi catalog's `input`, NanoGPT's `capabilities.image_to_image` and, for Gemini, from not being Imagen; the user's own image servers never have it. With `images` and no model, the default is picked among those that take them.
- Connections and models (`ApiTab`) mounts `LocalModels` (`client/src/local-models.tsx`): text models on this computer, see `engine-local-generation.md`.
- Memory (`MemoryTab`; `MemoryMeaningSection` in `settings.tsx` mounts `LocalEmbeddings`).
- Storage (`StorageTab`, `client/src/storage-settings.tsx`): cleanup plan and skipped files.
- Sync (`SyncTab`, `client/src/sync-settings.tsx`): sync settings; conflicts are `ConflictPanel` (`client/src/sync-conflicts.tsx`), sorted by app into closed folders.
- "Phone and other devices" (`client/src/moving.tsx` `MovingHost`, a dialog, not a tab): four rows (`wifi`, `phone`, `move`, `bring`) with steps and a button to the right tab. `openMoving(way?)` opens it from the account menu, the welcome screen (above `WelcomeApps`), Sync without a target and Backup, whose "too large" answer (413) offers Sync. While it is open the tips' card is hidden (`[data-moving]` in `shell.css`): on a phone it lay over the steps. The guide page `moving` says the same things; change both.
- Server (`ServerTab`, `client/src/server-settings.tsx`): paths, phone QR code and engine install via `EngineUpdateButton`.
- App detail (`AppDetail`, `App.tsx`): file tree, `AppUpdateBanner`, `AppReadsPanel`, `ShellAccessSwitch` for an app that is not official (#783), and `AppNoticeSwitch` for official apps and the ones with that switch on.
- Store (`StoreDialog`, mounted by `LaunchPicker`), install (`InstallDialog`), bug report (`BugReportDialog`) and the guide (`GuideHost`, mounted by `Shell`).

## How an app is framed and themed
`AppCanvas` renders an iframe with `sandbox="allow-scripts allow-popups allow-downloads allow-forms"`, so the app has an opaque origin and cannot read shell storage. `frameSrc` returns `/app/<username>/<appId>/` with a base64 storage snapshot in the hash (`__storage=`); `loadFrame` sets it, or, when that URL would pass `MAX_FRAME_URL` (960 KB, under Firefox's 1,048,576-character limit), hands the snapshot to the engine and opens `/app/<username>/<appId>/?__seed=<token>` instead (engine-apps-bridge.md, "Frame seed"). The frame's messages are accepted only when `e.source` is its own window and carry `__molfarRuntime: 1`. The frame gets the shell's theme with the handshake and again on each change (`pushTheme`). An app follows it through `window.molfarShell.theme()`, the `molfar:shell-theme` event, or the `data-shell-theme` and `data-shell-scheme` attributes.

## Languages
- Fourteen locales (`LOCALES`): English plus de, es, fr, it, ja, ko, nl, pl, pt, ru, tr, uk, zh. Each has one dictionary file in `client/src/i18n/`.
- A non-English file is `const dict = { "English key": "translation", ... }` with `export default dict`. `en.ts` has the same keys with empty values.
- The key is the English text. Lookup order is the current locale, then English, then the key itself, so a missing string shows in English.
- To add a string: write `tr("...")` with a literal key, run `bun scripts/i18n-keys.ts` from the repo root to regenerate `en.ts`, then add the key to all 13 other files.
- `test/i18n.test.ts` checks every key is translated (non-empty), no extra keys exist, `{placeholders}` match, and the files match `LOCALES`.
- The language is stored per browser under `molfar-lang` (`setLocale`), not on the account.

## Themes
- Built-in: `vertep` (default), `dark` and `light`, defined as `[data-color-scheme="..."]` blocks in `client/src/styles/tokens.css`.
- Custom: a workspace file `themes/<id>.json` with `name`, `scheme` ("dark" by default) and `colors`, where colours are hex values for the 18 keys in `THEME_COLOR_KEYS`. `src/themes.ts` allows at most 50 files of 16 KB each, and refuses built-in ids. Refused files are returned with a reason by `GET /v1/themes`.
- `applyTheme` writes `molfar-theme`, and for custom themes `molfar-theme-vars` and `molfar-theme-scheme`. `applyStoredTheme` runs at import so the first paint is correct.
- The theme reaches apps through `app-bridge-host.js`, which reads those three keys directly.

## If you change X, also touch Y
- A settings tab: the `TabValue` union, the `tabs` array and both render lists in `client/src/settings.tsx` (phone and desktop), plus the admin gate if it is admin-only.
- A shell string: `scripts/i18n-keys.ts` output and all 13 dictionaries.
- A shell-only route: the route lists in `test/security.test.ts` and `test/malicious-plugin.test.ts` (per the repo's rules file).
- A theme key or colour name: `client/src/theme.ts`, `src/themes.ts` (`THEME_COLOR_KEYS`, which the comment says must match), and the reads in `client/public/app-bridge-host.js`.
- A renamed preference key: `RENAMED_KEYS` in both `client/src/prefs.ts` and `client-agent/src/legacy-prefs.ts`.
- The frame handshake or storage snapshot: `client/public/app-bridge.js` and `app-bridge-host.js` together.
- Notice rules: `client/src/notice-rules.ts` and the two notice tests.

## Traps
- A new shell string that says "Molfar" needs no change: `tr()` swaps the name. A new string on the agent page (English literals, no `tr`) must wrap it in `nameIn(...)`, or a renamed agent shows "Molfar" there (#662). The agent page reloads itself when the name changes, because those literals are written once; the portrait follows without a reload.
- `tr("Molfar")` returns the chosen name. To show the default one, use `DEFAULT_AGENT_NAME` (the Settings placeholder does).
- After a run ends the agent page tells the shell (`run-ended`), and the shell reads `GET /v1/themes` again, so a theme file changed by Assistant or Molfar repaints at once.
- `client/src/store.tsx` is the app Store, not shared state.
- No "app rail" exists in the code; the strip holds tabs of kind `agent`, `app` or `new`.
- The settings tab `models` is redirected to `api` (`SettingsBody`).
- The extraction script only sees double-quoted literals in `tr("...")`; a computed key is missed, and no test compares `en.ts` with the call sites.
- A missing translation falls back to English at runtime without a message. Only `test/i18n.test.ts` catches it.
- `tipText` in `client/src/guide/guide.ts` returns Ukrainian tips only for `uk`; every other locale sees the English tip text.
- A custom theme whose file is gone falls back to Vertep when the list loads (`useThemeControl`).
- The three theme storage keys are read by apps and the agent page; a rename breaks both.
- A notice is hidden while Molfar's page is visible, focused and on screen (`shouldShowNotice`).

## Tests that guard it
`test/i18n.test.ts`, `test/themes.test.ts`, `test/app-bridge-theme.test.ts`, `test/app-bridge-storage.test.ts`, `test/app-bridge-view.test.ts`, `test/malicious-plugin.test.ts`, `test/security.test.ts`, `test/notice-rules.test.ts`, `test/notice-rules-apps.test.ts`, `test/guide-shell.test.ts`, `test/guide-pages.test.ts`, `test/pwa.test.ts`

## Not verified
- Full bodies of `App.tsx`, `settings.tsx` and the panel files; only declarations and key regions were read.
- Guide content under `builtin-skills/vertep-guide`, and `scripts/guide-l10n.ts`.
- How `__ENGINE_VERSION__` in `client/public/sw.js` is replaced.
- The value of the storage snapshot size limit (`MAX_SEED`) in `app-bridge-host.js`.
- Whether CI runs `test/i18n.test.ts`; `package.json` and the workflows were not read.
