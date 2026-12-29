# App plugins: the sandbox, the host API, hooks and limits
Verified at: the picture hosts (`media-hosts.ts`, #758) at branch claude/media-hosts-758; `repairOfficialGrants` and the waiting list at branch claude/social-plugin-grants; the size of an answer (`noteLimits`, measured) at branch claude/plugin-answer-size-727; the manifest's `routes` (`wantsRoute`) at branch claude/plugin-route-paths; route headers, `writeBase64` and `networkHosts` at branch claude/plugin-host-gaps (#728 to #730); molfar.vertep 9b8c1fc (the `writeFileAtomic` lines, #440); the `host.peer` pieces at branch peer-read-chunks; the rest at: molfar.vertep 1593219; Timing and the Traps on a shared worker at branch claude/sandbox-timing (1.16.8); `executionMs` for every plugin and its hooks at branch claude/limits-imported (1.16.9); the SCRIPT_LIMITS line at branch claude/batch-471 (#471); `host.fs.readMany` at branch claude/fs-readmany-432 (#432); the fs cache of one call (`FS_CACHE_CODE`) at branch claude/issue-741 (#741); the 16 MB `fs.write` and `req.from`/`req.confirmed` at branch claude/card-ops-631-633 (#631, #632); the missing `data/` line at branch claude/plugin-manifest-merge

## What it does
An app plugin is `plugins/<id>/plugin.js` with a `manifest.json` beside it, inside an app folder. Each call evaluates the current source in a QuickJS runtime owned by a pooled worker thread. The plugin asks for models and the network through `host`, and the engine does that work between passes. A call that fails or overruns ends its worker. Manifest permissions gate each capability.

## Owners
- `src/plugins/runtime.ts` `discoverPlugins`: reads manifests and `plugin.js`, cached by mtimes.
- `src/plugins/runtime.ts` `discoverAppPlugins`: ids become `<app>__<id>`; file scope is the app's `data/` dir.
- `src/plugins/runtime.ts` `hasCapAny`: permission check; only imported plugins need a grant.
- `src/plugins/runtime.ts` `runPluginRoute`: route pass loop; a failure becomes a 500.
- `src/plugins/route-paths.ts` `routePaths`, `wantsRoute`: the paths a manifest names in `routes`; a plugin is not run for any other.
- `src/plugins/runtime.ts` `hookPasses`: hook pass loop; a failure returns `ok: false`.
- `src/plugins/runtime.ts` `runPassRequests`: runs embed, net, script and llm requests host-side.
- `src/plugins/runtime.ts` `syncSchedules`: arms `onTick` timers.
- `src/plugins/sandbox.ts` `PluginSandbox`: worker pool, per-data-dir gate, retries in `evalAttempt`.
- `src/plugins/sandbox.ts` `call`: wall clock per call; a timeout ends the worker.
- `src/plugins/sandbox.ts` `noteLimits` and `src/plugins/sandbox-timing.ts`: where a call's time went; the slow-call log line and the note on a time-limit error (#422). It also adds the note on an out-of-memory error (#727).
- `src/plugins/sandbox-worker.mjs` `harnessCode`: wraps `plugin.js` and picks the hook.
- `src/plugins/sandbox-worker.mjs` `fsSvc`: the `host.fs` jail.
- `src/plugins/atomic-write.mjs` `writeFileAtomic(full, content, newFileMode?)`: temp file, then rename over the target; an existing file keeps its mode, `newFileMode` is for a new one (#440).
- `src/plugins/store.ts` `PluginStoreService`: per-plugin JSON store.
- `src/plugins/script-box.ts` `SCRIPT_LIMITS`: limits for `host.script` runs.
- `src/server/app.ts` `dispatchAppRoute`: app route entry; queues the commit of a route's writes.
- `src/server/app.ts` `declaredPermissions`: grants recorded on git import, without `hooks`.
- `src/server/app.ts` `repairOfficialGrants`: when nothing answered an app route, a bundled plugin of an official app that waits for a grant gets the one its update would have given, if its files match the engine's baseline of the official tree byte for byte and its manifest asks for the same permissions and hosts; then the route is asked once more. `GET /v1/apps/:id/plugins` runs it too and lists `waiting` (declared, not granted) per plugin; the shell's Plugins dialog has "Allow" for them (`POST /v1/plugins/:id/approve`).
- `src/server/app.ts` `syncUserSchedules`: keeps timers in step.

## The host API
Every call gets `host` from `src/plugins/sandbox-worker.mjs`. Permission in brackets.
- `host.log(...)`: up to 200 lines of 500 characters.
- `host.store.get/put/delete/keys`: JSON store, 1 MB cap per plugin, written after the pass. [store]
- `host.llm.request(key, req)`: model call, 16 per pass; the answer arrives in `host.llm.results[key]` on the next pass. `req.images` takes up to 4 pictures of 8 MB each. [llm]
- `host.llm.embed(key, {texts, model?, kinds?})`: embeddings, 8 per pass; vectors in `host.llm.embedResults[key]`, the model in `host.llm.embedInfo[key]`. [llm]
- `host.net.request(key, {url, method, headers, body, form, json, binary, timeoutMs, maxBytes, followRedirects})`: fetch run by the engine with no credentials, 32 per pass, answer in `host.net.results[key]`. [network; host listed in `networkHosts`] What an entry means is in one file, `src/plugins/network-hosts.ts` (`cleanHost`, `hostAllowed`, `hostRefusal`), also used by the image and file routes and by the app frame's `connection-allowlist` in `src/server/app.ts`: an exact name or `*.` and a name (subdomains only). A bare `*`, a URL, a port match nothing, and the refusal names such entries (#730). The image and file routes (`appRemoteTarget`) also take the user's own picture hosts for the app, `src/apps/media-hosts.ts` (#758): `allowlist` (default, the plugins' hosts plus the user's) or `closed` (nothing, the manifests' hosts too; there is no open mode); the record is `UserPaths.mediaHosts`, next to the credentials; a refused host is counted (`noteRefused`, 30 kept) and the Plugins dialog's "Picture hosts" (`client/src/media-hosts.tsx`) offers Allow on it. Routes `GET|PUT /v1/apps/:id/media-hosts`, `POST .../allow`, `DELETE .../refused`, shell only (`media-hosts` is a management subtree in `appBridgeAllows` and in `app-bridge-host.js`). The frame's connection rule and `host.net` still read manifests only.
- `host.script.request(key, {code, input, seed})`: small script on its own sandbox, 16 per pass. [script]
- `host.fs`: `read`, `readMany` (a list of paths in, a list of texts out in one call; null for a missing path or a folder; at most 5000 paths and 32 MB, #432), `readBase64`, `write`, `writeBase64` (bytes, plain base64 only: anything else is refused, not trimmed; #729), `list`, `stat`, `remove` inside the app's `data/` dir; escapes and dangling symlinks are refused. [fs; app-bundled plugins only] Within one call the guest remembers what `read` and `readMany` gave (#741, `src/plugins/fs-cache.mjs` `FS_CACHE_CODE`, put in front of every hook by `harnessCode`): a file read through several helpers crosses into the host once. `write` keeps the written text, `writeBase64` and `remove` forget the path (a remove also what is under it; letter case is ignored when forgetting), a failed read is remembered as the same error, nothing past 64 MB; `list`, `stat`, `readBase64` always ask. A new call starts empty. Measured: 150 reads of one file 14 ms against 162 ms for 150 files.
- `host.peer`: `apps`, `read`, `list`, `stat` on other apps' data the user allowed, limited to manifest-declared paths; read only. `read(app, path, { offset, maxBytes })` returns one piece `{ text, next, size, mtimeMs, done }` of a file too big to read whole. [peer]
- `host.zip`: `build` needs no permission; `list` and `entries` read an uploaded zip. [zip, for those two]
- `host.siblingTools`, `host.insertCeilings`: present only with `?siblingtools=1` or `?insertceilings=<chat>`.
- Notify: no such call; an `onTick` return value becomes a `plugin_event`. [schedule]

## Hooks a plugin can export
| Export | When it is called | Time limit |
|---|---|---|
| `handleRoute(ctx, host)` | An app request that reaches the plugin [routes] | 10 s execution, 20 s wall, per pass; 3 passes, up to 12. Any plugin may ask for 10 to 30 s with `limits.executionMs`, for every method of its routes and for its hooks (`routeExecutionMs` in llm-pace.ts; until 1.16.9 only for origin `local`, which an installed app never is: #391, #422) |
| `handleTool` with `TOOLS` | The agent calls a plugin tool [tools] | 10 s / 20 s per pass; 3 passes |
| `onTick(ctx, host)` | Every `schedule.intervalMs`, floor 5 s [schedule] | 10 s / 20 s |
| `uiPanel(ctx, host)` | A read of an app's `__panels` route | 10 s / 20 s |
| `appTools(host)` | A model call sets `wantsTools` [tools] | 10 s / 20 s |
| `llmRequest(ctx, host)` | Before a route-driven model call; `hooks` declared, `llm` granted | 10 s / 20 s; patch fields only |
| `insertCeiling(ctx, host)` | A sibling route called with `?insertceilings` [hooks] | 10 s / 20 s |
| `onAppUpdate({from, to}, host)` | Once after an app update | 5 min, 512 MB |

`PLUGIN_HOOKS` in `src/plugins/runtime.ts` lists the names the engine calls on its own. `TOOLS` is read with no hook run.

## Limits
- `CALL_TIMEOUT_MS` = 20 s: wall clock of a call with no own limit, boot included. `src/plugins/sandbox.ts`
- `CALL_OVERHEAD_MS` = 10 s: added to an execution limit to make the wall clock. `src/plugins/sandbox.ts`
- `executionTimeoutMs` = 10 s and `memoryLimitBytes` = 64 MB by default. `src/plugins/sandbox-worker.mjs`
- A route's answer has no cap of its own (#727). It is in the guest twice, as the value and as JSON, inside the 64 MB with all the call holds. Measured over the engine's own route, the last size that passed, in characters of JSON: base64 or Latin text 44 million, Cyrillic 22 million, rows of small objects 24 million, a list of one-digit numbers 12 million; the same on 1.26.0 for base64 and Cyrillic. A base64 answer from `host.net` (`netResults`) passed at 30 million, more than its 20 MB maximum makes. The app-authoring skill promises 10 million whatever they are made of. Past the memory the route is a 500 with `out of memory` and the note from `memoryNote`; a GET is tried once more on a fresh worker first. The way to the page adds no cap (`client/public/app-bridge-host.js` limits only the request).
- `POOL_SIZE`: 2 to 4 workers by default; `MOLFAR_VERTEP_SANDBOX_WORKERS` up to 8. `src/plugins/sandbox.ts`
- `IDLE_RETIRE_MS` = 5 min, `SETTLE_LIMIT_MS` = 10 s, `HEAP_RETIRE_BYTES` = 192 MB. `src/plugins/sandbox.ts`
- Zip restore route: `zipLimits` 120 s and 512 MB; 200 MB payload; 60000 entries; 256 MB total (`MAX_TOTAL`). `src/plugins/runtime.ts`, `src/plugins/sandbox-worker.mjs`
- `host.zip.entries()` returns a text file (json, jsonl, txt and the like) as a string up to 16 MB; any other entry up to 16 MB as `{ __b64__, base64, size }`; a larger one as `{ __binary__, size }`. `src/plugins/sandbox-worker.mjs`
- A route body that carries `zipBase64` is cut down by `bodyWithoutZip` before every plugin gets it: the archive reaches only a plugin with the `zip` permission, through `host.zip`. Without it each route plugin of the app copied the whole string into its guest, and a 70 MB library timed out (20 s) in the first plugin, before the importer ran. `src/plugins/runtime.ts`
- Net: `NET_DEFAULT_TIMEOUT_MS` 15 s, `NET_MAX_TIMEOUT_MS` 60 s, `NET_DEFAULT_MAX_BYTES` 5 MB, `NET_HARD_MAX_BYTES` 20 MB. `src/plugins/runtime.ts`
- `MIN_INTERVAL_MS` = 5 s for timers; `MAX_TOOL_PASSES` = 3. `src/plugins/runtime.ts`
- Manifest `limits`: `PASSES_DEFAULT` 3, `PASSES_MAX` 12, `CONCURRENCY_MAX` 4; `DEFAULT_PACE` 250 ms gap, 3 retries. `src/plugins/llm-pace.ts`
- `PLUGIN_IMAGE_MAX` = 4, `PLUGIN_IMAGE_CHARS` = 8 MB. `src/plugins/runtime.ts`
- `SCRIPT_LIMITS`: 8000 code chars, 64 KB in, 32 KB out, 1.5 s on the clock for one script (an interrupt, so time the device gave no CPU counts), 3.5 s wall before the worker is ended, 4 s per pass (#471: they were 0.5, 2.5 and 2 s; the stock Repetition guard needs 0.2 to 0.5 s alone). `src/plugins/script-box.ts`
- Store 1 MB, `fs.write` and `fs.writeBase64` (counted in bytes) 16 MB (4 MB before 1.24.0, #631), peer read `MAX_READ` 2 MB per call (a bigger file is read in pieces). `src/plugins/sandbox-worker.mjs`
- `UPGRADE_LIMITS`: 5 min, 512 MB; `SCHEDULE_SYNC_MS` = 10 s. `src/server/app.ts`

## Timing (#422)
The execution limit is a wall clock from the start of the script, so it counts more than the plugin's own work. The worker measures each call (`activeCalls` in `src/plugins/sandbox-worker.mjs`): its run time, the CPU of the whole engine process meanwhile (`process.cpuUsage`, all threads), the stretches of 250 ms or more with no step of the script (`PAUSE_MS`, between calls of its own interrupt handler, which keeps the library's deadline), and how many other calls ran in the same worker. The host adds the wait for the data-folder gate and the wait for the worker (`queueMs`, starting a worker included: a cold worker took 6.7 s on a loaded laptop). `noteLimits` writes `[sandbox] slow call` (5 s or more in all, `SLOW_CALL_MS`) or `[sandbox] out of time` to the log, and appends to a time-limit error a note the user sees in the toast: run time, engine CPU, time the script stood still, and the likely cause (`timingCause`: little CPU, another call in the worker, or the plugin's own work). Waiting for the gate or a worker is not inside the limit; time on a shared worker and time with no CPU are.

## Flow
1. The app page calls `/v1/apps/<app>/...`. The `app.all` handler in `src/server/app.ts` reads the body (8 MB cap) and calls `dispatchAppRoute`.
2. `dispatchAppRoute` takes the enabled plugins from `discoverAppPlugins` and calls `runPluginRoute` on each, in the order of their folder names, until one answers. A plugin whose manifest names its paths (`"routes": ["/chat"]`, whole segments) is skipped for every other path before the sandbox is touched; one without the list, or with an entry that is not a path, is asked about everything. The agent's `app_request` adds `from: "agent"` (and `confirmed: true` after the user's yes) to the request; a page's request never carries them, whatever its body or query say (#632).
3. `runPluginRoute` checks `routes`. Each pass calls `sandbox.eval` with hook `__route`; `harnessCode` imports `plugin.js` and calls `handleRoute(ctx, host)`.
4. Model call: the plugin calls `host.llm.request("draft", ...)` and returns `__llmPending` with a `stash`. `runPassRequests` runs the call in the engine; keys never enter the sandbox. The next pass reads `host.llm.results.draft`, and the route returns `{status, json | text, contentType?, headers?}`. `routeHeaders` (`src/plugins/route-headers.ts`, #728) lets through `content-disposition`, `cache-control` (never `public` or `s-maxage`; `private` is added) and `last-modified`; anything else is left out and named in the plugin log, because the answer comes from the engine's own origin.
5. Writes with a status below 400 are committed by `queueRouteCommit`. With no answer, the app returns 404 from `noRouteReason`, which also names the plugins skipped because of `routes`.
6. Crash: an exception in plugin code comes back as `ok: false`. The worker stays, and the route returns 500 naming the plugin, method, path and error.
7. Timeout: the `call` timer resolves with "sandbox call timed out". `POISONED` matches, and `evalAttempt` condemns and disposes the worker. Calls queued behind it come back as bystanders and run again elsewhere only for GET and HEAD routes. The timed-out call itself is not retried.

Reload: `discoverPlugins` checks file mtimes on each app request and re-reads only what changed. Source travels with each call and the worker caches no module, so the next call runs new code. Timers start at boot and re-sync at most every 10 s on signed-in requests; `invalidatePluginCache` stops timers whose `plugin.js` is gone.

## If you change X, also touch Y
- `CALL_OVERHEAD_MS` or `CALL_TIMEOUT_MS`: every plugin call's wall clock; see "Plugin sandbox clocks" in `.fork/COUPLINGS.md`.
- `POISONED` or the retry rule in `evalAttempt`: `test/plugins.test.ts` timeout and memory cases.
- A host capability or key: the harness in `src/plugins/sandbox-worker.mjs`, `runPassRequests`, `passWants`, and the header of `src/plugins/runtime.ts`.
- A permission name: `PluginPermission`, `hasCapAny`'s alias map, `declaredPermissions` and `grantsFor` in `src/server/app.ts`, and the approve route's default set.
- `PLUGIN_HOOKS`: the `source.includes` pre-checks in `collectSiblingLlmHooks` and `collectInsertCeilings`.
- `LLM_PATCH_FIELDS`: what an `llmRequest` hook may change.
- `writeFileAtomic`: also used by `src/plugins/store.ts`, `src/users.ts` and `src/sessions.ts` (#440); `test/atomic-write.test.ts`.

## Traps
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

## Tests that guard it
- `test/plugins.test.ts`: discovery, timeouts and memory isolation, two-phase llm and net, limits, sibling tools, `insertCeiling`, `llmRequest` hooks, grants, timers.
- `test/plugin-host-gaps.test.ts`, `test/network-hosts.test.ts`: route headers, byte writes, host entries.
- `test/plugin-answer-size.test.ts`: 10 million characters of five kinds arrive whole; past the memory, a JSON error and a working next request.
- `test/plugin-route-paths.test.ts`: which plugins are run for a path, and the 404 text.
- `test/app-store.test.ts`: an official plugin that lost its grant gets it back; edited code, a wider manifest and a community app wait for Allow.
- `test/malicious-plugin.test.ts`: a hostile plugin with all permissions.
- `test/atomic-write.test.ts`, `test/llm-pace.test.ts`, `test/plugin-images.test.ts`, `test/script-box.test.ts`.

## Not verified
- How the QuickJS runner applies `executionTimeout` and `memoryLimit`: the library behind `getRun` was not read. What a call can hold was measured (#727, "Limits").
- No test checks `CALL_TIMEOUT_MS` or `CALL_OVERHEAD_MS` directly.
- Whether bundled app plugins set `origin`, and whether any code reads the `fs:` permission form.
- Whether a later out-of-band commit records files a failed route left behind.
