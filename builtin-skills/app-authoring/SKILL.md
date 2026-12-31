---
name: app-authoring
description: Use before you build or change an app, a plugin, a manifest or an app's UI (src/, index.html, package.json). The plugin contract, the host API, the UI build rules and the checks. Triggers: "зроби застосунок", "новий плагін", "зміни інтерфейс", "додай кнопку", "build an app", "write a plugin".
---

# Building apps and plugins in Molfar Vertep

The engine contract for app and plugin code. Read the app's own `AGENTS.md` and
`data/README.md` first when they exist: they name its files, field shapes and
gotchas.

## Where a change goes
1. `apps/<id>/data/`: content, settings, entities. No rebuild; open clients
   pick it up in about a second; never conflicts with an app update.
2. `apps/<id>/plugins/<your-id>/`: backend behavior. Prefer a NEW plugin folder
   of your own over editing one that shipped with the app.
3. `apps/<id>/src/`: the UI. Protected: the user allows it in a card. Rebuilds in
   the user's browser; call `app_check` afterwards.

## App layout
- `manifest.json` `{ name, version, kind, origin }`
- `package.json`, `index.html`, `src/`: the UI, built in the user's browser on save; the open tab hot-updates.
- `plugins/<id>/`: `manifest.json` `{ permissions, routes?, schedule?, priority?, networkHosts? }` + `plugin.js`.
- `data/`: the app's files (git-tracked). `_name.json` files are AI-only templates: copy one to a real name with the same field shape.
- `node_modules/`, `dist/`: derived, outside git. `dist/.molfar-build.json` holds the last build's errors.
- New app: `app_create` (UI scaffolded), `app_deps`, then plugins, `src/` and seed data. `app_create` is what registers the app (its `manifest.json`): a folder made by hand, or a page run with node or a dev server, never shows in the app switcher and nothing serves it. Tell the user to pick the app in the app switcher (or New Tab), not to open a localhost address.

## Plugin contract
`plugin.js` is an ES module. Never CommonJS (`exports.foo`).

```js
export function handleRoute(req, host) { /* ... */ }
```

Exports the engine calls:
- `handleRoute(req, host)` → `{ status, json | text }` for routes under
  `/v1/apps/<activeApp>/<path>` (permission `routes`). `req = { method, path, query, body }`.
  Every bundled plugin gets the same app-scoped path (the plugin id is NOT in the
  URL) and the first plugin that responds wins: prefix your routes (`chats/…`).
  Name the prefixes in the manifest too, `"routes": ["/chats"]` (engine 1.31.0 and later; an older one ignores it):
  the engine then runs the plugin only for `/chats` and `/chats/…`. Without the list it is run for every request of
  the app, and an app with many plugins is slow. A new prefix goes into the list too, or its requests are a 404.
  When the built-in agent calls a route (`app_request`), `req.from` is `"agent"`; a page's request never has it.
  A write that should wait for the user's yes answers `{ status: 428, json: { confirm: { question, detail?, yes?, no? } } }`
  to such a call: the engine shows that card and, on yes only, sends the same request again with `req.confirmed: true`
  (engine 1.24.0 and later; an older one passes the 428 back to the agent as it is).
- `TOOLS` + `handleTool(name, args, host)` → `{ text, isError? }` for model tools (permission `tools`).
- `uiPanel(ctx, host)` → a declarative settings panel for this plugin.
- `onTick(ctx, host)`: two arguments, ctx first. Fires on the manifest's
  `schedule: { intervalMs }` (permission `schedule`).
- `appTools(host)` → `{ tools }`: model tools for sibling generations that request them (permission `tools`).
- `llmRequest(ctx, host)` → a patch over a sibling plugin's model request
  (`ctx.request` is a JSON snapshot; permissions `hooks` + `llm`). Manifest
  `priority`: lower runs first, higher wins conflicts. The engine labels what a hook
  adds with the plugin's name in the prompt inspector; return
  `promptSources: { parts: [{ kind, label, text }] }` beside the patch for finer labels.
- `insertCeiling({ chatId, plugin, windowTokens? }, host)` → `{ ceilings: [{ id, tokens }] }`: the most prompt
  tokens this plugin may add to the chat's next request (permission `hooks`). A sibling's route called with
  `?insertceilings=<chatId>` (optional `&window=<tokens>`) reads every sibling's answer as `host.insertCeilings`
  (`[{ plugin, id, tokens }]`, bad rows dropped) to reserve room before it trims history. Absent without the flag.

Prompt inspector labels: a `genReq` may carry `promptSources: { v: 1, parts: [{ kind, label,
detail?, text }], omitted: [{ kind, label, reason, tokens? }], vars: [{ name, value }] }`, where each
`text` is exactly as it appears in the request (the engine finds it there). Host-only: it never
reaches the model, hooks never see it, older engines ignore it. Kinds: card, persona, preset,
lorebook, example, databank, note, history, group, memory, dashboard, utility, prefill, plugin, other.

Model and network calls are two-phase and stateless: on pass A call
`host.llm.request(key, genReq)` and return `{ __llmPending: true }`, writing
NOTHING; on the next pass read `host.llm.results[key]` and commit. `host.net`
works the same way. Details and templates: skill `two-phase-llm`.

## Host API
- `host.fs`: read, write (16 MB a file; 4 MB before engine 1.24.0), readBase64, writeBase64 (bytes of a picture or a zip as plain base64, no `data:` prefix, 16 MB; engines up to 1.29.0 have no `writeBase64`, so check `typeof host.fs.writeBase64 === "function"`), list, stat (`{ size, mtimeMs, dir }` or null, size 0 for a folder on every system; a list of paths answers a list in one call), readMany (a list of paths answers a list of texts in one call, null for a path that is missing or a folder; at most 5,000 paths and 32 MB: use it to read many small files, 161 reads one call each cost about 0.5 s, one `readMany` 35 ms; an engine older than 1.21.0 has no `readMany`, so check `typeof host.fs.readMany === "function"` and read one by one otherwise), remove. Scoped to the app's `data/` for bundled plugins. `data/.cache/` is local to the device (no git, backup or sync): put files there that the app can rebuild, such as an index checked against `stat`.
- `host.store`: get, put, delete, keys (persists).
- `host.zip.build([{ name, text }])`: a zip of those texts as base64, built natively (use it for exports: a zip built in plugin JS runs out the route time limit at a few MB); no permission. `host.zip.entries()` reads an uploaded zip (permission `zip`).
- `host.llm.request` / `host.llm.results`; `host.net` (permission `network`): method, headers, body, form, json, binary, timeout, maxBytes, redirects; results carry status, headers, json/text/base64. The manifest's `networkHosts` lists the hosts it may reach; without it every request is refused. An entry is an exact host name (`api.example.com`) or `*.example.com` for the subdomains only (list `example.com` too if you need it). `*`, a full URL or a port match nothing.
- `host.log`.

Permissions: `routes`, `tools`, `llm`, `store`, `fs`, `zip`, `schedule`, `hooks`, `network`.
Imported plugins need grants; origin `local` is trusted. Plugins and manifests
hot-reload by mtime: nothing to call.

## Limits of a route
- **Answer: up to 10 million characters of JSON always fit.** There is no cap on the answer itself. It has to fit, together with everything else the call holds, in the plugin's 64 MB of memory, and it is there twice: as your value and as JSON. So plain text such as base64 goes through to about 44 million characters, text in Cyrillic and other non-Latin letters to about 22 million, long lists of numbers to about 12 million. Past that the page gets status 500 with `{ error }` that says `out of memory` and names the 64 MB, and `plugin_log` has the same line.
- Bigger than that goes in pieces, one request each: the route takes `?offset=`, answers `{ part, next, size }` and the page asks again until `next` is null. Keep the source in files of a few MB, because `host.fs.read` and `readBase64` load a whole file into the same 64 MB.
- A route answers `json` or `text`, never raw bytes: a picture travels as base64 (a third bigger than its file).
- Time: one pass may run 10 seconds. `"limits": { "executionMs": 30000 }` in the plugin's manifest raises it, 30000 at most. Waiting for `host.net` and `host.llm` is not counted.
- Request body: 8 MB, 220 MB for paths under `/import/`; more is a 413.

## UI rules (React + tailwind)
- `package.json` holds real deps. Add one: edit it, then `app_deps`. Remove: `app_deps { remove: ["name"] }`. Both run engine-side; the sandbox has no node or npm.
- Tailwind v4 is built in; `src/app.css` starts with `@import "tailwindcss"`. Theme colors are CSS vars in `:root` + `@theme` (`bg-base`, `text-ink`, `text-accent`…).
- The build runs in the user's browser: `index.html` module scripts are the entries. TS/TSX/JSX, CSS and CSS modules, JSON, assets as URLs, `?raw ?url ?inline ?worker`, `import.meta.glob`, `import.meta.env` (`.env` `VITE_*`), tsconfig paths and the `@` → `src` alias, `public/` copied as is.
- Config files are NOT run: no bundler plugins, no Vue or Svelte SFCs.
- State: `useState` or `@preact/signals-react`. Fast refresh keeps component state, not module state.

## Following the shell's colours
- An app that wants to wear the shell's theme (Vertep, Dark, Light or a custom one) reads `window.molfarShell.theme()`: `{ id, scheme: "dark" | "light", vars }` (`vars` is the custom theme's hex colours, else null), or null before the handshake. `<html>` also carries `data-shell-scheme` and `data-shell-theme`, and a change fires `window` event `molfar:shell-theme` (`detail` is the same object). Data only; nothing else is reachable through it. Roleplay keeps a theme of its own and ignores it.

## Telling the user something is waiting
- An official app (installed from MolfarWav's repositories) calls `window.molfarShell.notify({ count, title, text })`: `count` (0 to 999, 0 clears) is the number on the app's tab in the shell; `title` (80 characters) and `text` (200) are a short plain message, shown as a popup or a system notification depending on where the user is. `picture` puts a small picture beside it (a face, a cover): a PNG, JPEG or WebP data URL of at most 200,000 characters, so draw it small, 128 pixels square; an engine older than this drops it. Any of them, at least `count` or `text`. It resolves with `{ shown: "none" | "popup" | "system" }`; the user can switch it off per app, the shell shows at most one message per app every 5 seconds, and nothing is shown while the user looks at the app. Apps that are not official are refused. An engine without the channel has no `notify`: check before calling.

## Pointing the user to the shell
- An official app can send the user to a screen it cannot draw itself: `window.molfarShell.openHome()` switches the shell to Home (the launcher, where an app's details and its "Access to other apps" setting live), `openSettingsTab(tab)` to a Settings tab, `openApp(id)` to another installed app; `openApp(id, view)` also hands that app a short name (a letter first, then letters, digits and dashes, 32 at most) that it hears through `onView`, the way to say "open this piece of work" when two apps cooperate. Only the app on screen is heard. Use them for a link or a button with a plain label; an engine older than the call has no such function, so check before calling and keep a text hint as the fallback.

## A settings page of your own
- An app with a page for its whole-app settings names it in the manifest: `"settingsView": "settings"` (a lowercase word, at most 32 characters, letters, digits and dashes). The shell's Settings then lists the app under "App settings"; a click closes Settings, opens the app and hands it that name. The app listens with `window.molfarShell.onView((view) => ...)` and shows the page; a name that comes while the app is still booting is delivered when the listener is registered. The call returns a function that stops listening. Without `settingsView` the app is not listed. Settings of one chat or one card stay in their own panel.

## A small view over other windows
- For an app that should stay in sight while the user works elsewhere (a companion, a timer). Manifest: `"overWindow": true`. Only the desktop app can show it: ask `window.molfarShell.canOver()` (resolves true or false) before you show a button, and call `openOver()` right in its click handler. It resolves with `{ opened }`: false when the user's desktop program is too old for such a window and the shell has asked them to update it, so there is nothing for you to say. The tray menu has a switch for the view as well, so it may open before the app ever did: choose something sensible to show. An older engine has neither function.
- The same app code runs in that window. `window.molfarShell.isOver` tells it to draw the small view: transparent page background, nothing but the figure or panel. Do not set `color-scheme` on the root there, or the frame turns opaque.
- `molfarShell.over(req)` steers the window: `size: [w, h]` (the lower right corner stays), `shape: [[x, y, w, h], ...]` (what is seen and catches clicks, at most 96 rectangles; the rest lets clicks through), `drag: true` on pointer down and `drag: false` on release, `act: "open"` shows the app itself, `act: "close"` closes the view. Send the shape after every change of layout.
- Give it a way back and a way out: a button that opens the app and one that closes the view.

## What the user is doing on the computer
- Manifest: `"watcher": true`. The desktop app on Windows then offers "What <app> may see" in its tray menu, with everything off. You cannot switch it on; say where the switch is.
- What it sees is in your data, `.cache/watch.json`: `{ v, at, state, windows, media, now, sound, recent }`. `state`: on, away, hidden, paused, none, broken, off. `now` and `sound` are null or `{ kind, what, where }`. It is written at least once a minute: treat one older than 150 seconds as off. No file: never switched on.
- To pause it or clear `recent`, write `.cache/watch-control.json`: `{ paused, clear }`, `clear` a time in milliseconds.
- It is private. Send it to a model only after the user switched that on in your app.

## Usability
- The user's rule: a UI change is judged first by how easily people find, understand and use it, on a phone too. Load skill `ux-review` before you add a control and before you call it done.
- An app with an in-app guide (Roleplay: `src/lib/guide-tips.ts`; its AGENTS.md, "The in-app guide", says how): a feature the user decides with gets a tip in the same change, so the help list and What's new point it out. The tip says only what the code does; check it against your code before done.

## Checks
- After editing `src/` or `package.json`, call `app_check`: it waits for the build and returns ok or the errors. Never assume an edit built.
- A stale page or a broken hot-update chain: `app_rebuild`.
- `console.log` from an open app page: `app_console` reads it back (newest last). Nothing is captured while no page has the app open.
- A plugin route you wrote: call it once with `app_request { id, method, path, body }`. Its `host.log`/console lines and failures go to `plugin_log`, never to `app_console`. Route writes are real and committed like a page's.
- A prompt the app sends (a card, a preset): one `model_try` shows what a model answers. It is paid: the user confirms each call.
- Before a risky change: `checkpoint { action: "create", app, label }`. When `app_check` keeps failing, offer a restore with `ask_user`. A restore puts back code only; `data/` stays.
- Before you say "done": skill `finish-change`.
