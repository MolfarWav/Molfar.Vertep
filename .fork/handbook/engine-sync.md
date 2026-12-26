# Sync between a user's devices

Verified at: molfar.vertep 51770d5, released as 1.22.1 (what is not asked, one choice per chat); the identity line at branch claude/agent-identity-662 (#662); an app's code as one thing at branch claude/sync-app-code (#682)

## What it does
- Compares a user's workspace files by SHA-256 hash against one shared store: a Google Drive folder or a local folder.
- Works like git with three lists: local files, the base (state at this device's last push or pull), and the remote head.
- Push uploads what changed here; pull applies what changed there. Files changed on both sides wait for a choice, except app bookkeeping, which is settled by itself (#609).
- Runs only when asked (check, push, pull). No timer in `src/sync/` or the sync routes was found.
- Key files (`auth.json`, `mcp.json`) travel only sealed with a passphrase, and only when the keys switch is on.

## Owners
- `src/sync/manifest.ts` `plan`: sorts each path into up, down, conflicts or agreed.
- `src/sync/manifest.ts` `inScope`: applies the agent, media and secrets switches.
- `src/sync/manifest.ts` `syncPathOk`: checks each path of a remote manifest; one bad path refuses the pull.
- `src/sync/settle.ts` `sortPlan`: turns the plan into what is asked, what is settled without a question and what is just applied.
- `src/sync/settle.ts` `SERVICE`, `isService`: bookkeeping files of the official apps (`roleplay`, `social`); `CHAT_CONTENT`, `CHAT_UPKEEP`, `chatOf`: which files belong to a Roleplay chat.
- `src/sync/app-code.ts` `splitCode`, `codeSides`, `codeIntact`: an app's code as one thing (#682): which apps changed on both sides, their two versions, and whether the copy here equals its install baseline.
- `src/sync/engine.ts` `newerSide`: the file's mtime here against the `pushedAt` of the sync.
- `src/sync/manifest.ts` `groupConflicts`: merges a chat's files (`x.jsonl`, `x.meta.json`, and every file in `x.parts/`, where Roleplay keeps a long chat's older messages, #537) into one choice.
- `src/sync/engine.ts` `check`: computes what a push and a pull would do, with no writes.
- `src/sync/engine.ts` `push`: uploads blobs, then the manifest, then `head.json` last.
- `src/sync/engine.ts` `pull`: stages downloads, checks hashes, then writes; throws `ConflictError` before any write.
- `src/sync/engine.ts` `decodeBlob`: reads the tag byte, gunzips, checks size and hash.
- `src/sync/local.ts` `scanLocal`: walks the workspace and private files, reusing cached hashes.
- `src/sync/local.ts` `applyFile`: writes through a temp file and rename, or deletes; refuses links.
- `src/sync/local.ts` `conflictsDir`: makes the conflict backup folder and removes folders older than 30 days.
- `src/sync/store.ts` `SyncStore`: the store interface; `FolderStore` implements it for a folder.
- `src/sync/drive.ts` `DriveStore`: the same layout on Google Drive; `DriveAuth` refreshes the token in memory.
- `src/sync/drive.ts` `SignIns`: one-time sign-in states, valid 10 minutes; `findOrCreateFolder` finds the Drive folder.
- `src/sync/state.ts` `readState`, `writeState`: this device's `sync.json`, written with mode 0600.
- `src/sync/service.ts` `SyncJobs`: one job per account; `storeFor` builds the store from the target.
- `src/profile-backup.ts` `skippedInWorkspace`: the exclusion list sync shares with the profile backup.
- `src/profile-backup.ts` `PLAIN_PRIVATE`, `SECRET_FILES`, `sealSecrets`: private files, key files, passphrase sealing.
- `src/paths.ts` `APP_CACHE`, `isDiscardDir`: the app cache and discard folder patterns.
- `src/server/app.ts` `syncCtx`, `setSyncTarget`, `agentBusy`: helpers the sync routes use.
- `src/sync/manifest.ts` `areaOf`, `DATA_KINDS`: the section (`app:<id>`, `molfar`, `engine`) and folder of a conflict group.
- `src/sync/engine.ts` `titled`, `linkedName`: the app's name, and the thing's name from its own JSON or from the chat, group, profile or card its id points to.
- `client/src/sync-settings.tsx` `SyncTab`: the settings tab. Without a target it links to "Phone and other devices" (`client/src/moving.tsx`), which says when to use Sync.
- `client/src/sync-conflicts.tsx` `ConflictPanel`: the choice list, sections with closed folders; the folder words live here.

## What is synced and what is not
Synced (`w/` is a workspace file, `p/` a private file):
- Every workspace file, app code and app data included. Chats and `projects/` only when the agent switch is on; pictures, sound and video only when the media switch is on.
- `p/connections.json`, `p/speech.json`, `p/images.json`, `p/sandbox.json` (the four names in `PLAIN_PRIVATE`).
- `secrets.enc`: `auth.json` and `mcp.json` sealed together, only with the keys switch on.

Not synced:
- `.git` at any depth (`workspacePathOk` rejects any `.git` segment).
- `node_modules`, `*.discard-*` folders, `repos/`, `.staging` folders, `apps/<id>/dist`, `assets-store/.trash`.
- `apps/<id>/data/.cache/` (`APP_CACHE`). Symlinks are skipped.
- Credentials, `sync.json`, `sync-cache.json`, the refresh token and the passphrase: all outside the workspace.
- `credentials/<user>/embeddings.json`: which embeddings source this device uses (#431). Not in `PLAIN_PRIVATE`, so neither a sync nor a profile backup carries it; the old keys in the workspace `settings.json` are moved out of it by the first read after the update (`src/embed-settings.ts`).

## One sync pass, step by step
1. Scan: `scanLocal` lists the workspace and the four private files, reusing hashes when size and mtime match `sync-cache.json`.
2. Read the remote: `readHead`, then that rev's manifest. `checkManifest` checks every key and hash.
3. Plan: `plan` compares local, base and remote. Keys out of scope are ignored.
4. Push guard: 409 when the head rev differs from the base rev ("pull first"), or while the agent runs.
5. Push upload: only changed files the store lacks, four at a time. A blob is gzipped only when that saves more than 10%.
6. Push commit: write `manifest-<rev>`, read the head again, then write `head.json`. If the head moved, the new manifest is deleted and the push fails.
7. Push finish: base and `last` are updated; `collectGarbage` keeps the current and previous manifests and their blobs.
8. Pull guard: 404 when nothing was pushed. A group without a choice raises `ConflictError` (409). Keys are opened first, so a wrong passphrase stops the pull.
9. Pull stage: downloads go to `.sync-staging/<user>` and every hash is checked. Versions replaced by a "theirs" choice are copied to the conflict folder.
10. Pull apply: files are applied in sorted order; keys last, with `auth.json` first copied to `auth.json.before-sync`. Then base and `last` are set.
11. After the pull (route): agents are evicted, model services, plugin stores and plugin cache dropped, MCP rebuilt if keys came, and `git.commitAll` writes "sync: pulled from <device>".

## Conflicts and deletions
- A conflict is a path changed on both sides to different content. Pull needs `mine` or `theirs` per group, or one `all` choice.
- A Roleplay chat is one group (id `w/apps/roleplay/data/chats/<id>`) when any of its content files collides. The group holds every file of the chat that differs, also one changed on one side only: the chosen side takes all of them. `parts` names the folders besides the chat that the choice covers.
- An app's code (`codeAppOf`: the manifest, everything outside `outsideCode`, the shipped `.skills`; not `.memory`) is one thing (#682). Changed on one side only, it is applied as it is. Changed on both, even in different files, every code file that differs goes with one side. No question when both copies equal their install baselines, come from the same repository and have different versions: the newer version wins (`PullResult.code`, no backup copy). Otherwise one group `w/apps/<id>/code` with `versions`.
- The pusher says its copy is untouched with `apps[<id>].intact` in the sync manifest. It is checked again only when the push changes that app's code; an engine before #682 drops the flag, which leads to the question.
- Chat upkeep (World snapshots and dice, traces, run logs, recall index) never asks. Colliding alone, it follows the side that changed the chat's content; with no such side, the newer one.
- Bookkeeping (`SERVICE`) never asks: the newer side wins. `all` does not apply to it.
- `mine`: the local file stays and the base moves to the remote, so the next push sends it. The remote version is copied to `data/backups/sync-conflicts/<user>-<timestamp>/synced/`; a blob that fails its check is skipped.
- `theirs`: the local version is copied to `data/backups/sync-conflicts/<user>-<timestamp>/` first, then the remote version is applied (a file the remote lacks is deleted).
- `savedTo` in the result is null when nothing was asked, though settled copies are saved too.
- Backup folders older than 30 days are removed only when a pull creates a new folder.
- A file deleted here leaves the manifest, so the deletion travels. A file deleted there is removed by pull, with empty folders above it.
- Out-of-scope paths keep the remote's entry on push, so switching a switch off never deletes anything remote.
- Keys removed here are never deleted by pull or push.
- Push with `replace` makes the base the in-scope remote files, so the sync ends up holding exactly this device's in-scope files.

## Credentials and routes
- `credentials/<user>/sync.json` (mode 0600) holds device id and name, scope, target, the Google refresh token, the remembered passphrase, any own OAuth client, base and `last`, all as plain JSON.
- Key files are sealed with scrypt and AES-256-GCM (`sealSecrets`). The passphrase needs at least 8 characters.
- Routes in `src/server/app.ts`: `GET /v1/sync`, `PUT /v1/sync/settings`, `POST /v1/sync/drive/start`, `GET /v1/sync/drive/callback` (public, in `PUBLIC_PATHS`), `POST /v1/sync/drive/code`, `POST /v1/sync/folder` (admin only, folder outside the data folder), `DELETE /v1/sync/target` (forgets the target, deletes nothing in the store), `POST /v1/sync/check`, `POST /v1/sync/push`, `POST /v1/sync/pull`, `GET /v1/sync/job`.
- One job per account at a time; a second start gets 409.

## If you change X, also touch Y
- A synced path rule: `skippedInWorkspace` in `src/profile-backup.ts` (shared with the profile backup), then `workspacePathOk` and `inScope` in `src/sync/manifest.ts`.
- A private plain file: `PLAIN_PRIVATE` in `src/profile-backup.ts`; `scanLocal` and `syncPathOk` read that list.
- A key file: `SECRET_FILES` in `src/profile-backup.ts`, then `readSecretBundle` in `src/sync/local.ts`.
- A store: implement `SyncStore` in `src/sync/store.ts`, then `storeFor` in `src/sync/service.ts`.
- The manifest or blob format: bump `SYNC_FORMAT` in `src/sync/manifest.ts`; check `encodeBlob` and `decodeBlob` in `src/sync/engine.ts`.
- A new data folder in Roleplay or Social that is keyed by a chat id: add it to `CHAT_CONTENT` or `CHAT_UPKEEP` in `src/sync/settle.ts`, or the chat's choice leaves it behind. A new bookkeeping file nobody edits: add it to `SERVICE`.
- A new data folder in Roleplay or Social that can collide: add it to `DATA_KINDS`, or it lands in "Other"; a new folder kind also needs a name and a place in `KINDS` in `client/src/sync-conflicts.tsx`, in 14 locales.
- A route or setting: `src/server/app.ts`, `viewOf`, `client/src/sync-settings.tsx`, `test/sync-routes.test.ts`.
- What a pull changes for open apps: the pull callback in `src/server/app.ts`.

## Traps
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

## Tests that guard it
- `test/sync.test.ts`: the three-way plan, two-device push and pull, keep mine, what is not asked and one choice per chat (#609), an app's code whole (#682), replace, keys and scope, crafted manifests, bad blobs, the Drive store through a fake Drive, and the area summary.
- `test/sync-routes.test.ts`: push and pull through the routes with a conflict group, the admin folder rule and passphrase minimum, and the public Google callback.

## Not verified
- The design doc says `test/security.test.ts` and `test/malicious-plugin.test.ts` list the sync routes. I found no sync route name in them and did not check further.
- Where embedding vectors are stored, and whether that falls under the workspace.
- Whether MCP approvals are excluded from sync, as the design doc says.
- Whether any automatic sync trigger exists outside the sync module and routes.
- Whether app manifests declare derived data beyond `.cache/`.
- `.fork/COUPLINGS.md` has no "sync" line.
