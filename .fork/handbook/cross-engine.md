# Engine: traps and "change X, touch Y", collected from every page

Built by a script from the pages of this handbook; do not edit by hand. When a page changes,
rebuild this file. The page named in each heading has the detail.


## From `engine-agent.md`

Change X, touch Y:
- Any system prompt text, including `LANGUAGE_RULE` and `PRECEDENCE_RULE`: the stamp in `instructionDocsStamp` or an eviction in `app.ts`. The small-window prompt repeats both rules.
- A new tool: `buildUserTools` or `buildRunTools`; `WRITE_TOOLS` if it writes; `GROUP_OF`, `CORE_TOOLS` and the description maps in `small-window.ts`; `AUTO_CHECKPOINT_TOOLS` if it changes an app.
- A new write path that skips the tools: call `agentWriteDenied` and `protectedRefusal`.
- The auto-compact threshold: the literal 0.8 in `app.ts`, and the setting's range check in the same file.
- The session record: `persistRun`, `loadSessionDialogue`, `sessionListCache`, and the quick run record in `runQuick` (marked `runMode: "quick"`), and the Assistant record in `runAssistant` (`runMode: "assistant"`).
- The model pick: `pickAgentModel` serves `create` and `quickModel`, so a quick answer uses the model an Agent run would, unless this device gives Quick answer or Assistant to a model of its own (`localFor`, `engine-local-generation.md`); then `runQuick` also sends less (`QUICK_LIMITS.small`).
- The client: `client-agent/src/api.ts` (`sessionsApi`, `mailboxApi`, `memoryApi`) and `MailboxTab.tsx`, shown in the header's Inbox (`Inbox.tsx`, redesign A6; the bell counts proposals and finished chats, the brain button counts nothing). Card texts call the mailbox the Inbox; `leaveInMailbox` says "Inbox (the mailbox)" to the model.

Traps:
- The agent's own name is written in exactly three prompt places (see `src/agent-identity.ts` above). A new prompt that says "You are Molfar" must take `agentNameOf(paths.root)` too, and the skills and the guide stay "Molfar" on purpose (#662).
- The agent page hears a run twice: the answer of `POST /v1/agent` and the socket, in any order. After the answer, late socket words must be dropped until the run's "end" (`settled`, `endedFirst` in `client-agent/src/store.ts`), or the reply shows twice; `reloadCurrent` must not write over a run started since, or the new message vanishes and comes back as "2 / 2" (#627).
- A step that began before a correction belongs to the earlier bubble: route its events with `eventTarget` (`client-agent/src/runs.ts`).
- assistant-ui's `Unstable_TriggerPopover` renders its children in place while it is closed. Its own primitives hide themselves; anything else in `client-agent` checks `scope.open` first (#651).
- `appTools` does not reach this loop.
- The request field `mode` is the permission choice (normal, accept, plan); the run mode is `runMode`. A quick or Assistant run sits in `activeRuns` as a `QuickRun` (Stop aborts it); `/v1/agent/steer` refuses it. After a quick run the route drops that chat's cached agents, so the next Agent run reloads the history with the quick exchange in it.
- A repeat is the same call giving the same answer, counted per run. `noteResult` notes the third (`REPEAT_NOTE`), `checkCall` refuses from the fifth (`REPEAT_LIMIT`), ten refusals (`REFUSALS_TO_STOP`) tell the model to reply, and a few more calls end the run (`terminate`). A change not made before in the run (`changes`: `WRITE_TOOLS` except a looking `bash`, a non-GET `app_request`, `ask_user`) starts the count over, and so does a steer.
- A call pi refuses itself (unknown tool, arguments that do not fit, another gate's block) reaches no hook: `countRejected` counts it from the agent's events, in `create`.
- `json_batch_set` names its files in `writes[].path`, not in `path`: a new gate that reads `args.path` must read `batchPaths(args)` too (memory scope, `planGate`, checkpoints do).
- A batch write is not a transaction: each file is re-read just before its write, and a failure halfway reports applied, failed and skipped files. It never replays a written file, and the same call twice writes nothing.
- A result handle of `json_batch` lives 10 minutes in the run's tools and is refused when a source file changed.
- The step question (`STEP_CHECKPOINT`, 150) is a cost question: not asked with cost checks off or with nobody to ask. It is asked in Accept mode too. Any answer but "Go on", no answer included, ends the run with a report.
- `planGate` is off when cost checks are off. In `auto` mode that happens for a model on a local endpoint, so such a model can write many files without a plan.
- `transformContext` must not throw. When it does, the window can overflow with no retry.
- The system prompt is frozen per cached agent; an input missing from the stamp goes stale until restart.
- `saveEntry` swallows git commit errors.
- The post-run pass costs one more model call after runs of 8 or more steps.
- `KEEP_PER_APP` (30) drops old checkpoint records, so their commits can no longer be restored by id.
- Plan mode also removes `memory_propose` and `checkpoint`.
- Since pi 1.4 an agent loop attributes its requests to pi (on OpenRouter: `HTTP-Referer` https://pi.dev, `X-OpenRouter-Title` pi). `create` passes `AGENT_IDENTITY` (`attribution: null`) so the engine sends none, as before 1.5.2; `test/agent-identity.test.ts` fails if pi moves this.


## From `engine-apps-bridge.md`

Change X, touch Y:
- `appBridgeAllows` in `src/server/app.ts` (it lets an app frame read `/v1/assets/*` and `/v1/place-icons*`, GET only): also `allowedRequest` in `client/public/app-bridge-host.js`, and the cases in `test/security.test.ts` and `test/malicious-plugin.test.ts`.
- `APP_MANAGEMENT_HEADS` in `src/server/app.ts`: also `MANAGEMENT_HEADS` in `client/public/app-bridge-host.js`.
- A new shell op: `molfarShell` in `client/public/app-bridge.js`, `shellRequest` in `client/public/app-bridge-host.js`, a branch in `onShellRequest` in `client/src/App.tsx`, and the op list in `test/security.test.ts`.
- The notify limits in `shellRequest`: also the notify cases in `test/security.test.ts` and `client/src/notice-rules.ts`.
- `patternMatches` in `src/apps/reads.ts`: also `seg` and `matches` in `peerSvc` in `src/plugins/sandbox-worker.mjs`.
- `parseReads` or the `reads` manifest shape: also `validateAppManifest` in `src/apps/manager.ts`, `peerMounts`, and `test/app-reads.test.ts`.
- `userPaths` in `src/paths.ts`: also `readGrants` and `writeGrants` in `src/apps/reads.ts`.
- `GET /v1/apps/:id/build` answers `built` (dist/index.html exists); `src/builder/browser/host.ts` puts it on an error status so the shell and the standalone page can say "nothing to show yet" instead of "last good build" when no build ever finished (#337).
- `POST /v1/apps/:id/build/report` (shell only, like the other `/build/*` routes): a build that died inside the page (watchdog stop, saving failed) says so and the engine logs `[build] <user>/<app> did not finish: ...`, one line per app per 10 s (#524). `host.ts` `report`.
- The builder status carries `since` (when the build started) and `step` (`app` or `packages`, from `BuilderEnv.phase` that `DevSession.full` calls); `client/src/build-state.ts` keeps it per app for the toolbar, the phone menu and Settings > Developer.
- An app update keeps `dist/` (#523): the status keeps the old source revision, so the next open resumes from `dev/graph.json` (only changed files, packages bundle kept when `depsKey` matches). An open page does the same on `app_changed` with `updated` (`AppBuild.rebuild(why, true)`); only a graph that cannot be used (package or lock change, `index.html`, `public/`) becomes a full build.
- A builder frame that never answers (30 s, `host.ts` `BuilderFrame`): a build waiting for it ends in the `FRAME_STUCK` error; a frame that only warms up is dropped with a console line, so the next build gets a new frame, and `dispose` ends the start-up timer. The rejection must keep a handler: an unhandled one is printed on the shell page by `client/src/index.tsx`. Tests: `test/builder-frame-start.test.ts`.
- An open page that missed `build_needed` events (socket down, phone asleep) catches up (#535): `host.ts` `ensureBus` calls `resync` when the socket reopens or the page turns visible, and `AppBuild.catchUp` builds when `GET /build` says `needsBuild`. Every update, live session too, merges `GET /build/resume?graph=0`'s `changed` into the event paths. The page sends those paths with the output PUT and the ack; `writeOutput` / `ackUnchangedBuild` then stamp only them from disk (`stampGraph`, `partialHashes`) and keep the previous build's hashes for the rest. A build behind its sources gets status rev `behindRev(rev)`, so `needsBuild` stays true and `app_check` does not trust it. No list (a page from before #535): disk hashes, as before.
- The delete and rename routes in `buildApp`: keep calling `forgetGrants`, `forgetPeer` and `moveGrants`.

Traps:
- Frame seed (#755): Firefox refuses a URL over 1,048,576 characters (`network.standard-url.max-length`) and leaves the frame blank with nothing in the console; Chromium takes 2 MB. Storage JSON over about 740 KB made the hash snapshot that long. `CH.loadFrame` (`client/public/app-bridge-host.js`) now PUTs a snapshot whose URL would pass `MAX_FRAME_URL` (960 KB) to `PUT /v1/apps/<id>/frame-seed` (shell only, `frame-seed` is in both `MANAGEMENT_HEADS`; 8 MB cap) and opens `?__seed=<token>`. `serveFrameFile` (`src/server/app.ts`) puts `<script src=".../.molfar-seed.js?t=<token>">` before the bridge tag and sends `referrer-policy: no-referrer`; that script sets `window.__molfarSeed` (null for a token it does not know, compared with `timingSafeEqual`). One copy and one token per user and app, in memory only. While a frame is seeded, `handleStorage` re-PUTs after each write (`refreshSeed`, one request at a time), so the frame's own reload starts from it; its hash keeps only the reload guard. After an engine restart the seed is null: the bridge calls `window.stop()` before the app's scripts, sends no write, and on the handshake posts `seed-missing`; the shell seeds and reopens it (more than twice a minute: hash only). Tests: `test/app-frame-seed.test.ts`, the #755 block of `test/app-bridge-storage.test.ts`. Not checked in a real Firefox (no browser in the cloud container): `window.stop()` stopping the parser there is from the HTML spec.
- An app's `localStorage` write costs the size of the app's whole storage, twice: the frame (`writeSnapshot` in `client/public/app-bridge.js`) stringifies, base64-encodes and writes all of it into its own address hash on every write, and the shell (`handleStorage` in `app-bridge-host.js`) parses, size-checks and rewrites all of it. With 1.2 MB stored that was about 190 ms in the frame alone (the base64 loop was 120 of them, now sliced) and about 0.4 s per typed letter before Roleplay's composer saved its draft after a pause (#418). An app that writes on every key or every stream tick should debounce.
- The allowlist exists twice. A route added to one copy only is a gap, or a block the other copy does not share.
- Every shell op needs `trusted` or the user's switch (`app-shell.json`), including `notify`. Any other app gets "not allowed for this app" for all of them; Roleplay's `shell-bridge.ts` matches those exact words.
- For a copy with no install record `installSourceOf` answers `restored: true` and the ref `HEAD`, never the manifest's ref: the workspace can write the manifest, and a ref can name somebody's pull request in the official repository.
- `notify` skips the on-screen check, so a background app can change its count.
- `parseReads` lives in `src/apps/reads.ts`, not `src/apps/manager.ts`. The manager only calls it.
- A decision covers only the patterns it was made for. A manifest that asks for a new pattern makes the user answer again.
- The worker's matcher is a separate copy and must stay in step with `patternMatches`.
- The frame's `fetch` is the bridge: a request body over 32 MB (`TOO_BIG` in `client/public/app-bridge.js`) is refused inside the frame, before any network, and the app's own error wrapper shows it as a lost connection. An app that has more to send sends it in parts (Roleplay's backup import does, `splitLibrary`).
- A frame cannot load an engine picture by itself: a plain subresource request carries no session. The frame's rewriter (`rewriteElement`, `scanTree` and the MutationObserver in `client/public/app-bridge.js`) fetches each `/v1/` address over the bridge and swaps in a `blob:` URL, in `src`, `poster`, `srcset`, `style` and `<style>`, and in `href` / `xlink:href` of an SVG `<image>` or `<feImage>` (#460). A `/v1/` address in any other attribute stays broken: add it to the rewriter and to the observer's `attributeFilter`.
- A download started in an app frame (`<a download>` on a `blob:` URL, the export of every app) is checked by Firefox against the CSP of the page that frames the app, the shell. Without `frame-src` in `serveClientFile`'s policy it falls back to `default-src 'self'`, which a `blob:` URL does not match, and the file is dropped with no error (#660). The shell's policy therefore carries `frame-src 'self' blob:`; keep it when editing that header. Chromium does not care.
- No server code handles app notices. The `notify` op stops in the browser. The `bus.emit` call in `src/server/app.ts` is the agent's event bus, not an app notice.
- The browser copy decodes the path with `decodeURIComponent` and refuses a path that does not decode. The server relies on the router's decoded path.


## From `engine-desktop.md`

Change X, touch Y:
- Anything in `desktop/` a user gets: raise `shell` in `desktop/package.json`, or installed copies never hear of it. Electron counts by itself.
- What `watch.json` holds: Companion's `plugins/moments/plugin.js` `watchOf`.
- `artifactName` or the targets: `desktopAsset`, the README's install table and the guide page `desktop-app`.
- `MOLFAR_VERTEP_STATUS_FILE`, `SETUP_TOKEN` or `EXIT_ON_STDIN_CLOSE`: `desktop/engine.cjs` and the Android `EngineService.java`.
- The output of `molfar-vertep paths`: `dataDirOf`.
- A new browser permission the shell needs: `SHELL_PERMISSIONS`.

Traps:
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


## From `engine-local-generation.md`

Change X, touch Y:
- The catalog: new revision, size and sha256 together, from the publisher's API. A new program release: read its server options against `serverArgs`.
- An argument: `serverArgs` and its test. Never add one that opens tools, a proxy, a page or downloads.
- A new role: `GEN_ROLES`, the place that asks `localFor`, `ROLES` in the screen, the guide page local-models.
- A new route: the lists in test/security.test.ts and test/malicious-plugin.test.ts.

Traps:
- With HTTP_PROXY set and no exception, Bun's `fetch` sends even 127.0.0.1 to the proxy, so the text and the secret would leave the computer. `keepLoopbackDirect` adds the exception to the engine's environment.
- llama-server reads `LLAMA_ARG_*`: a variable of the user could switch on tools or another address. `serverEnv` removes them all.
- `--n-gpu-layers 0` alone may still hand single operations to a graphics card (the server has a separate switch for that); "Processor only" also passes `--device none`.
- The server keeps up to 8 GB of old prompts by default; `--cache-ram 0` turns that off.
- The model object's `baseUrl` is a placeholder on port 0. Code that calls `model.baseUrl` itself reaches nothing; `generateResolved` skips `abortLocalGeneration` for it.
- After three deaths in ten minutes the model is not started again until Test, Unload or a changed setting.


## From `engine-mcp-inbound.md`

Change X, touch Y:
- A new operation: `operations.ts`, the tool list and its annotations in `bridge.ts`, the guide page `external-apps`, this page, `test/mcp-inbound.test.ts`.
- A route of Roleplay's card operations or `characters/summaries`: `operations.ts` and `changes.ts` read their shape. `wholeText` also knows where a Profile text is stored.
- A wider write (another field kind, a book, more than one field) needs the review below done again first: preview and approval inside Vertep, never a consent from the client.
- A new decision route: the lists in `test/security.test.ts` and `test/malicious-plugin.test.ts`, and `fromOwnShell` in front of it.

Traps:
- The bridge's stdout is the protocol: nothing on its path may print (`log.info` writes to stdout).
- The grant file path is in the client's config. Renaming the account moves the file: add the client again.
- A Profile field that holds a list is named in `mayAskToChange` when `writableFields` does not know it as one; asking is then refused.
- A Roleplay before 4.197.1 has no `/card-ops/catalogue`: `capabilities` then names no fields, and no change can be asked for.


## From `engine-models-embeddings.md`

Change X, touch Y:
- A plugin request field: `request` in src/plugins/sandbox-worker.mjs, the strip list in `runPassRequests`, `GenerateRequest` in src/models.ts, and `LLM_PATCH_FIELDS` if hooks may set it.
- A parameter block field: `SHORT`, `NUMERIC`, `validateBlock` and `mergeParams` in src/model-params.ts.
- A local model: `LOCAL_MODELS` (revision, sizes, sha256), the `LocalModelId` type, and `FAMILIES` in src/embed-model-names.ts if a remote copy exists.
- Embedding order or defaults: `embed` and `readEmbedSettings` in src/models.ts, `src/embed-settings.ts`, and the PUT check in src/server/app.ts.
- A provider wire: `buildProvider` in src/providers/custom.ts and the registration in src/models.ts. Keep `tolerantSseFetch` on custom connections.
- Pacing: `DEFAULT_PACE` and the bounds in src/plugins/llm-pace.ts.
- A new cache mode: `CACHE_MODES` in src/model-cache.ts, `ModelInfo.cache`, the PUT route, `CacheLifetime` in client/src/model-panel.tsx, and the "shell only" lists in test/security.test.ts and test/malicious-plugin.test.ts.

Traps:
- `embed` drops blank texts before embedding, and `runPassRequests` returns the shorter list unchanged. A plugin can get fewer vectors than texts; check the length and align by position.
- A default model is swapped silently when its connection goes offline; a named one throws, and so does a default that is a model of this computer.
- `this-computer` is no connection: its context, price and place in the pickers come from `src/gen-local/`, and an override in the workspace is ignored for it.
- A custom connection's bare model ids get their sizes from the built-in catalog only at the same endpoint (`catalogEntry` in src/providers/custom.ts). When a pi release moves a provider's URL, a saved connection with the old URL loses its sizes (the context window becomes 0) unless the old URL is in `MOVED_ENDPOINTS` (OpenCode Zen and Go since pi 1.3; `test/apps.test.ts`, curated providers). Diff the catalog's base URLs on each pi bump.
- Vectors of different models do not compare; `embedInfo` says which model made them.
- `host.llm.results` exists only in the next pass.
- A cancelled stream commits nothing; a rate-limit retry does not happen after streamed text was sent.


## From `engine-plugin-sandbox.md`

Change X, touch Y:
- `CALL_OVERHEAD_MS` or `CALL_TIMEOUT_MS`: every plugin call's wall clock; see "Plugin sandbox clocks" in `.fork/COUPLINGS.md`.
- `POISONED` or the retry rule in `evalAttempt`: `test/plugins.test.ts` timeout and memory cases.
- A host capability or key: the harness in `src/plugins/sandbox-worker.mjs`, `runPassRequests`, `passWants`, and the header of `src/plugins/runtime.ts`.
- A permission name: `PluginPermission`, `hasCapAny`'s alias map, `declaredPermissions` and `grantsFor` in `src/server/app.ts`, and the approve route's default set.
- `PLUGIN_HOOKS`: the `source.includes` pre-checks in `collectSiblingLlmHooks` and `collectInsertCeilings`.
- `LLM_PATCH_FIELDS`: what an `llmRequest` hook may change.
- `writeFileAtomic`: also used by `src/plugins/store.ts`, `src/users.ts` and `src/sessions.ts` (#440); `test/atomic-write.test.ts`.

Traps:
- The fs cache of one call keys a path by its spelling: a read through a symlinked folder and a write through the real one would not see each other within the call (writes through a link are refused, reads are not).
- A full pool queues a call on the least loaded worker, and the worker's message handler is async: the two calls take turns on its one thread in small slices, and each one's clock runs for both. Measured with one worker: two calls of 1.5 s of work each both took 5.6 s. Calls of one app with `fs` cannot meet this way during a write (the gate gives a write the data folder alone), but reads of one app can, and so can calls of different apps or without `fs`.
- Every plugin that is asked costs an evaluation of its whole source (30 to 70 ms on the laptop for 50 to 270 KB), also when it only returns null. Social with 20 plugins and no `routes` lists took 0.7 to 1.1 s for a route.
- Clocks apply per pass. A route with three model rounds makes three worker calls, and `runPluginRoute` sets no overall limit.
- Store writes from a failed pass still apply: `applyStoreWrites` runs before the `!r.ok` check. Files written before a crash stay on disk, and a 500 queues no commit.
- `hooks` is declared and never granted: the approve defaults and `declaredPermissions` leave it out. So for an imported plugin (every plugin of an app installed or updated from its repository) both hooks that need it, `llmRequest` and `insertCeiling`, run on a declared `hooks` plus the granted `llm` (`mayReportCeiling`, #387; before it no installed app's ceilings were ever asked, and the caller used its own table). A plugin that is not imported needs only the declared `hooks` for `insertCeiling`.
- The first write of an app without a `data/` folder makes the folder (`withinNewFile`); engines up to 1.29.0 refused it with "path resolves outside app data dir (symlink?)". A dangling link in its place is refused.
- A manifest without `origin` is trusted: `hasCapAny` asks for grants only when origin is `imported`.
- An imported plugin with no grant answers nothing: every request it owns reads as "no route" (the 404 names it and says where to press Allow). Before branch claude/social-plugin-grants the shell had no button for it, so a grant lost on the way (a sync whose settings side won, an old settings.json put back) locked the plugin for good. A Social user saw 10 of 20 plugins locked in 2026-12; the update path itself grants new plugins (tested).
- `PluginPermission` lists `fs:${string}`, but `hasCapAny` matches only the exact name `fs`.


## From `engine-shell-client.md`

Change X, touch Y:
- A settings tab: the `TabValue` union, the `tabs` array and both render lists in `client/src/settings.tsx` (phone and desktop), plus the admin gate if it is admin-only.
- A shell string: `scripts/i18n-keys.ts` output and all 13 dictionaries.
- A shell-only route: the route lists in `test/security.test.ts` and `test/malicious-plugin.test.ts` (per the repo's rules file).
- A theme key or colour name: `client/src/theme.ts`, `src/themes.ts` (`THEME_COLOR_KEYS`, which the comment says must match), and the reads in `client/public/app-bridge-host.js`.
- A renamed preference key: `RENAMED_KEYS` in both `client/src/prefs.ts` and `client-agent/src/legacy-prefs.ts`.
- The frame handshake or storage snapshot: `client/public/app-bridge.js` and `app-bridge-host.js` together.
- Notice rules: `client/src/notice-rules.ts` and the two notice tests.

Traps:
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


## From `engine-shell-sandbox.md`

Change X, touch Y:
- The frame's messages: `Request` in `frame.ts` and `FrameReply` in `host.ts`.
- A limit: the comment in the `config.yaml` template (`src/config.ts`), this page.
- A name in `MOUNT_SKIP_DIRS`: the `bash` description.

Traps:
- A file the sandbox was never given is not overwritten: `isNew` in a write, `refused` in the answer. The shell's own copy is then removed.
- `git` in the shell is answered by the engine from the real disk, so inside one command it does not see that command's changes yet.
- wasmsh's own `date` says 2026-01-01 and ignores `-d`; the prelude's function asks python3. `ls -l`, `stat` and `find -newer` still show no real times. A script run as a file, or `xargs`, does not get the functions.
- wasmsh does not take a function back with `unset -f`, and splits `"$@"` in a `for` list on spaces.
- Changing `apps/*/src` from the shell asks the user first (`areasInCommand`): a browser check that names such a path waits on a card.


## From `engine-speech.md`

Change X, touch Y:
- A new version of the library: `SPEECH_PROGRAMS`, and compare neutts.h with the struct offsets and signatures in the worker.
- A new shell-only route under `/v1/audio/local`: the lists in test/security.test.ts and test/malicious-plugin.test.ts.

Traps:
- The library's usage counts are off twice: `telemetry` 0 in the options and `NEUTTS_TELEMETRY=0` in the environment. Keep both.
- `bun:ffi` cannot take a struct by value, so the worker writes the options by hand.
- NeuTTS is under its own licence with a revenue limit, not AGPL. It stays a separate download and a separate process.
- A processor without AVX2 cannot load the library; the call fails with the process's last words.


## From `engine-sync.md`

Change X, touch Y:
- A synced path rule: `skippedInWorkspace` in `src/profile-backup.ts` (shared with the profile backup), then `workspacePathOk` and `inScope` in `src/sync/manifest.ts`.
- A private plain file: `PLAIN_PRIVATE` in `src/profile-backup.ts`; `scanLocal` and `syncPathOk` read that list.
- A key file: `SECRET_FILES` in `src/profile-backup.ts`, then `readSecretBundle` in `src/sync/local.ts`.
- A store: implement `SyncStore` in `src/sync/store.ts`, then `storeFor` in `src/sync/service.ts`.
- The manifest or blob format: bump `SYNC_FORMAT` in `src/sync/manifest.ts`; check `encodeBlob` and `decodeBlob` in `src/sync/engine.ts`.
- A new data folder in Roleplay or Social that is keyed by a chat id: add it to `CHAT_CONTENT` or `CHAT_UPKEEP` in `src/sync/settle.ts`, or the chat's choice leaves it behind. A new bookkeeping file nobody edits: add it to `SERVICE`.
- A new data folder in Roleplay or Social that can collide: add it to `DATA_KINDS`, or it lands in "Other"; a new folder kind also needs a name and a place in `KINDS` in `client/src/sync-conflicts.tsx`, in 14 locales.
- A route or setting: `src/server/app.ts`, `viewOf`, `client/src/sync-settings.tsx`, `test/sync-routes.test.ts`.
- What a pull changes for open apps: the pull callback in `src/server/app.ts`.

Traps:
- With the "media" switch off, an app's own pictures stay out of the code choice and can be of the other version.
- A pull does not move the install baseline, so an app that got its code from a sync counts as edited until its next update here. This matters only when its code changes here again without an update.
- The agent's name and portrait (`identity/`, #662) travel as ordinary workspace files. With the "media" switch off the portrait stays behind (`MEDIA` matches `.png`, `.webp`), the name still goes.
- `BUILTIN_CLIENT` in `src/sync/drive.ts` holds a client id and secret in the code, while the design doc says the client is empty until registered. Review this; the value is not copied here.
- The design doc lists three private files; `PLAIN_PRIVATE` has four. Code wins.
- "Newer" is approximate: the sync keeps no time per file, so a file here is compared with the time of the whole push.
- `SERVICE` and the chat lists name `roleplay` and `social` by app id; an app installed under another id gets a question for each file.
- Workspace-root `.cache/` is synced. Only `apps/<id>/data/.cache/` is excluded.
- Drive has no compare-and-swap. Push re-reads the head, but a race window of seconds remains.
- The refresh token and passphrase sit in plain JSON in `sync.json`.
- Pull applies files one by one after the checks; a failure midway leaves the base unchanged.
- `replace` deletes remote files that are in scope here but absent here.
- Sync is manual; an idle device stays stale.


## From `engine-update-release.md`

Change X, touch Y:
- `APP_API_VERSION` (`src/install.ts`): app `engine` ranges, and `.fork/RELEASE.md` ("Keep apart"). Only on an upstream app-contract change.
- Archive names: `pickAsset` (`src/self-update.ts`) and the build outputs in `build.yml`.
- `version` in `package.json`: the tag check in `release.yml`, CHANGELOG, release notes.
- `DEFAULT_STORE_URL` (`src/config.ts`): add the old URL to `PAST_DEFAULT_STORE_URLS`.
- `SNAPSHOT_FILES` (`src/self-update.ts`): both the engine update and `rollBack` depend on it.
- The late reply's header or body shape (`src/server/late-reply.ts`): `client/src/late-reply.ts` reads it.
- Tag format: the `v*` filter in `release.yml`, `MV_TARGET` in `Molfar-Vertep.bat`, `.fork/RELEASE.md`.

Traps:
- The staging folders must stop git's walk (#741): isomorphic-git tests a folder against `.gitignore` without the trailing slash, so `apps/.staging/` alone let `commitAll` list the folder and stat each child, and a child the background `discardDir` removed in between threw ENOENT: the update answered 500 and made no commit. The workspace ignore file also carries `apps/.staging`, `/projects/.staging` and `node_modules` without the slash (`src/paths.ts` `WALK_STOPS`, added to old workspaces by `ensureGitignoreEntries`).
- The launcher picks only tags of the form `vX.Y.Z` (`MV_TARGET` runs `git tag -l "v*"`); `0.1.0` is never picked. The in-app update check drops a leading `v`, so it reads both. `.fork/RELEASE.md` says so since d8ef627 (branch `claude/handbook-findings`).
- CHANGELOG.md had no `## Unreleased` heading at 8310b23; d8ef627 adds an empty one. Keep it after each release (step 4).
- Staging copies follow `staging-latest`. Its title must read `Staging <version>`.
- A tag that does not match `package.json`, or is not on main, fails `release.yml`.
- An app's `engine` range is the app contract, not the engine version. Do not bump `APP_API_VERSION` for an ordinary release.
- The fatal exits of `src/index.ts` (`main().catch` and the `uncaughtException` / `unhandledRejection` handlers) go through `fatalExit` (#440): a binary prints one plain line plus the log path, keeps the full stack in the log file only, and on Windows with a console holds the window ("Press Enter to close.") like `fail()`. A double-clicked `molfar-vertep.exe` loses any error that bypasses both. `UserService` throws `DataFileError` (readable, names the file) for a `users.json` that cannot be parsed and never starts with an empty list; `users.json` and `sessions.json` are written with `writeFileAtomic` (temp file and rename).
- `rollback` for a downloaded program needs the `.old` files; the error text says 1.2.2 or newer keeps them.
