# Apps: the shell bridge, read access between apps, app notifications
Verified at: the `standing` and shell-access lines (#783) at branch claude/keys-and-app-links; the `over` ops at branch claude/over-window; the frame seed line (#755) at branch claude/issues-749-755; open-app `view` at branch claude/open-app-view; molfar.vertep 9b8c1fc (the storage line in Traps); the rewriter line in Traps at branch claude/engine-batch-460; the peer read pieces at ef211ae; the peer pictures lines (`assets`) at branch claude/peer-assets-grant; the rest at: molfar.vertep 8310b23 (bridge limit line read at 0d2e559, the build route line at 2c6d4d0); the build lines (#523, #524) at branch claude/build-cache-and-feedback; the missed-events line (#535) at branch claude/build-catchup-535; the frame start line at branch claude/builder-warm-error

## What it does
An app runs in a sandboxed frame and calls the shell through `window.molfarShell` (also `chrysalisShell`). The shell's host script accepts a frame message only when its nonce matches the frame's record. Engine requests from a frame are relayed by the shell and checked twice, in the browser and on the server. An app may read declared files of another app only after the user allows it. Shell actions and notifications are for trusted (official) apps only.

## Owners
- `client/public/app-bridge.js` `molfarShell`: frame-side API (`openApp(id, view?)`, `apps`, `openHome`, `openSettings`, `locale`, `notify`, `askMolfar`).
- `client/public/app-bridge-host.js` `shellRequest`: validates shell ops; returns null for every op unless the frame is trusted or the user opened the links to it (`serve`'s `shell`, asked on every action, so the switch needs no reload).
- `client/public/app-bridge-host.js` `overRequest`: what an app's view over other windows may ask of that window ([engine-desktop.md](engine-desktop.md)). `can-over`, `open-over` and `over` are the ops any app may use, official or not: the manifest declares the view and a click opens it.
- `client/public/app-bridge-host.js` `handleShell`: forwards a valid op to `CH.onShellRequest` and replies.
- `client/public/app-bridge-host.js` `allowedRequest`: browser copy of the engine-request allowlist.
- `client/public/app-bridge-host.js` `MANAGEMENT_HEADS`: management routes no frame may call (browser copy).
- `client/src/App.tsx` `onShellRequest`: the handler set inside the `App` component; only `notify` and `locale` skip the on-screen check.
- `client/src/app-notices.tsx` `useAppNotices`: per-app counts and toasts; decides what a notify shows.
- `client/src/notice-rules.ts` `appNoticeMode`: picks `none`, `popup` or `system`.
- `src/server/app.ts` `appBridgeAllows`: the engine's copy of the allowlist, the second lock on relayed `/v1/*` requests.
- `src/server/app.ts` `buildApp`: the relay middleware, the `/v1/apps/:id/reads` routes and `peersFor`.
- `src/server/app.ts` `officialApp`: sets the trusted flag from the install record.
- `src/server/app.ts` `appStanding` (#783): `official`, `restored` (a backup or our sync), `unrecorded` (the manifest names an official repository, no install record here: a folder another program synced), `community`. The middle two are checked by `verifyRestored`.
- `src/apps/shell-access.ts` `setShellAccess`: the user's "Links to Settings and Molfar" switch for an app that is not official (#783), in `credentials/<user>/app-shell.json`.
- `client/public/app-bridge-host.js` `shellRequest`: that switch opens its ops only; `eventAllowed` there still looks at `trusted`.
- `src/server/app.ts` `appBridgeAllows`: looks at `trusted` too, never at that switch.
- `client/src/shell-access.tsx` `ShellAccessSwitch`: the switch on the app's page on Home, shown when the app is not official.
- `src/apps/reads.ts` `parseReads`: cleans a manifest's `reads`.
- `src/apps/reads.ts` `setGrant`: records one allow or deny.
- `src/apps/reads.ts` `readState`: a decision counts only while it covers every path the manifest now asks for.
- `src/apps/reads.ts` `peerMounts`: lists the peers a plugin may read, with their folder and patterns.
- `src/apps/reads.ts` `assetPeers`: the peers whose pictures an app may open by id (a granted read with `assets: true`).
- `src/assets/store.ts` `assetVisibleTo`: takes those peers as its third argument; only `GET /v1/assets/:id` passes them.
- `src/apps/reads.ts` `patternMatches`: matches a relative path against a declared pattern.
- `src/apps/manager.ts` `validateAppManifest`: calls `parseReads` when it reads a manifest.
- `src/plugins/sandbox-worker.mjs` `peerSvc`: the plugin's `host.peer` (read, list, stat), with its own matcher.
- `src/paths.ts` `userPaths`: sets `appReads`.

## Reads and writes
- Shell ops from a frame, each sent as `{ type: "shell", op }`:
  - `apps`, `open-app`, `open-home`, `open-settings`, `ask-molfar`: trusted, and the app must be on screen. `open-app` needs an `appId` that passes `SHELL_APP_ID` and is in the launcher list; an optional `view` must pass `VIEW_NAME` (the rule for `settingsView` names) or the whole request is refused, and the shell then calls `MolfarBridgeHost.openView` so the opened app hears it through `onView` (held up to a minute while its frame boots). `ask-molfar` only puts a draft in the composer, at most one per 2 seconds.
  - `open-settings`: a tab from an allowed list, or a `<provider>/<model>` ref, not both.
  - `locale`: trusted, no on-screen check.
  - `notify`: trusted, no on-screen check. `count` is an integer from 0 to 999, `title` at most 80 characters, `text` at most 200. Control characters become spaces. `picture` is a PNG, JPEG or WebP data URL of at most 200,000 characters, never an address: a message must not make the shell load anything.
- Engine routes in `buildApp`:
  - `GET /v1/apps/:id/reads`: each declared read with its state.
  - `PUT /v1/apps/:id/reads/:peer` with `{ granted: boolean }`: writes the decision and clears the plugin cache. 404 if the manifest does not ask for that peer.
  - Both return 403 when the request came through the bridge (`bridgeApp` is set).
  - `GET /v1/assets/:id` from an app frame also serves a picture whose recorded owner (`apps` in the asset record) is a peer of `assetPeers`. `GET /v1/assets` (the list) never shows them, and the peer's unowned pictures stay hidden.
  - `DELETE /v1/apps/:id` calls `forgetGrants` and `forgetPeer`. `POST /v1/apps/:id/rename` calls `moveGrants`.
- File: `credentials/<user>/app-reads.json`, written only by the functions in `src/apps/reads.ts`. It sits outside the workspace, so an app cannot write its own grant.
- `assets: true` on a `reads` entry asks for the peer's pictures too; an entry may ask for pictures only (no paths, then `peerMounts` skips it). The grant record keeps `assets: true` when the question named them, and `readState` reads a decision without it as "ask", so a grant from before the manifest asked for pictures is asked again. A revoke (decided denied) closes files and pictures together.
- Limits: 4 peer apps and 10 patterns per app, at most 6 segments per pattern. A whole read refuses a file over 2 MB; `read(app, path, { offset, maxBytes })` reads a file of any size in pieces of at most 2 MB (`readPiece`): each piece ends after its last line break (with none, before a character the window would split) and returns `{ text, next, size, mtimeMs, done }`, so the caller passes `next` back and sees the file change between pieces by `mtimeMs`. There is no write method.

## Flow
1. App calls `openApp`:
   1. `molfarShell.openApp` in `client/public/app-bridge.js` posts `{ type: "shell", op: "open-app", appId[, view] }` to the parent.
   2. The message listener in `client/public/app-bridge-host.js` drops the message unless its nonce matches, then calls `handleShell`.
   3. `shellRequest` returns the op only for a trusted frame with a valid `appId`.
   4. `onShellRequest` in `client/src/App.tsx` refuses unless the app's tab is visible and on screen, then calls `openApp`.
   5. The frame gets `shell-result` or `shell-error`.
2. App reads a peer's file:
   1. `validateAppManifest` in `src/apps/manager.ts` runs `parseReads` on the manifest's `reads`.
   2. The shell lists them with `GET /v1/apps/:id/reads` and answers with `PUT /v1/apps/:id/reads/:peer`. `setGrant` writes `app-reads.json`.
   3. A plugin run calls `peersFor` in `buildApp`, which calls `peerMounts`. Only granted peers with a `manifest.json` are mounted, rooted at `apps/<peer>/data`.
   4. `peerSvc` in `src/plugins/sandbox-worker.mjs` checks the path is clean, matches a declared pattern, has no symlink on the way, and is at most 2 MB; with `{ offset, maxBytes }` it reads one piece of at most 2 MB instead.
3. App sends a notification:
   1. `molfarShell.notify` sends the op. A frame that is not trusted gets "not allowed for this app".
   2. `shellRequest` checks and cleans the fields.
   3. `onShellRequest` in `client/src/App.tsx` calls `notify` from `useAppNotices`, with no on-screen check.
   4. `useAppNotices` clears the count if the user switched the app's notices off. Otherwise it sets the count, applies a minimum gap to the text, and asks `appNoticeMode` for `none`, `popup` or `system`.
   5. A popup becomes a toast; `system` calls `showAppSystemNotice`. The frame gets `{ shown }`.

## If you change X, also touch Y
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

## Traps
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

## Tests that guard it
- `test/security.test.ts`: compares `appBridgeAllows` with `allowedRequest`, and covers the shell op cases, `notify` sanitising and untrusted refusals.
- `test/malicious-plugin.test.ts`: runs `allowedRequest` against blocked paths, including `/reads` and `/reads/<peer>`.
- `test/app-reads.test.ts`: the reads model, the grant file, `peerMounts`, and `host.peer` through `sandbox.eval`, which runs the real worker.
- `test/app-reads-routes.test.ts`: the reads routes, and the plugin following a grant, a revoke and a removed app.
- `test/app-bridge-assets.test.ts`: the frame's rewriter over a fake document (SVG `<image>` href, `xlink:href`, `<img src>`, what is left alone).
- `test/notice-rules.test.ts` and `test/notice-rules-apps.test.ts`: `appNoticeMode`.

## Not verified
- Whether the `peer` permission check exists in the plugin permission code. The comment in `src/apps/reads.ts` says so; I did not trace it.
- Whether `test/app-reads.test.ts` checks the worker's matcher against `patternMatches` case by case.
- The frame's `call` helper in `client/public/app-bridge.js`, so I did not confirm how it attaches the nonce.
- The definitions of `SHELL_APP_ID`, `SHELL_SETTINGS_TABS`, the minimum-gap constant, and `appNoticeEnabled` in `client/src/notice.ts`.
- `isOfficialSource`, which `officialApp` calls.
- Whether `peersFor` sits inside `buildApp`; inferred from line ranges.
