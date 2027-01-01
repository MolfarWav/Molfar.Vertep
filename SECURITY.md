# Security

Molfar Vertep runs code written by an AI agent and by other people (shared apps,
plugins, character cards), so its sandbox, network allowlist and account
boundaries matter. Reports about any of them are welcome.

## How Molfar Vertep is protected

- **API keys never leave the server.** They live in a credentials folder
  outside the workspace, are write-only over the API, and are never sent to
  apps, plugins or the agent, nor to the browser unless you ask for it. The
  server adds a key to a provider call itself, and only for the address the
  key was saved for. The one exception is yours to make: "Let me see my saved
  keys" in Settings is off by default, takes your password to turn on, and
  then shows one saved key at a time to a browser where you are signed in.
  Turn it off when you are done: while it is on, whoever sits at such a
  browser can copy your keys, and over plain http they cross the network
  unencrypted.
- **App pages are sandboxed.** Each app runs in a cookieless, opaque-origin
  frame whose content security policy allows no network connections. It
  reaches the engine only through a bridge with a short allowlist (its own
  plugins, generation, its own assets), and the server enforces the same
  allowlist again.
- **Plugins are sandboxed.** Server-side plugin code runs in QuickJS
  (WebAssembly) on a worker thread with no fetch, file system or processes.
  Each capability is a permission the user approves; file access is limited
  to the app's data folder, and network access to the hosts the plugin's
  manifest lists, re-checked on every redirect.
- **Updates ask before they take more.** A community app's update stops for
  review when it adds a plugin permission, a network host or packages.
  Package install scripts never run, and apps build in a browser sandbox.
- **The agent's shell runs in the browser**, in WebAssembly, not on the
  host. Server settings changes and new accounts need the user's approval.
- **A text model on this computer is a closed process.** It is a pinned,
  checksummed download, started only on the loopback address, with a secret
  made for each start that never appears in its arguments or a log, without
  its web page, tools or downloads, and without the engine's keys in its
  environment. Apps cannot reach it or its settings, and its text goes to
  no other model when it fails.

`test/malicious-plugin.test.ts` and `test/security.test.ts` try to break each
of these on every push.

## Reporting a vulnerability

Please report privately through
[GitHub's security advisories](https://github.com/MolfarWav/Molfar.Vertep/security/advisories/new),
not in a public issue. Include the version (`molfar-vertep --version`), how you run
it (download, Android, Docker, source) and the steps to reproduce.

## Supported versions

Fixes go into `staging` first and ship in the next stable release. Only the
latest stable release is supported.
