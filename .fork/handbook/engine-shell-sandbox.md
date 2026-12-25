# The agent's shell: a wasm sandbox in the browser tab, and its file sync

Verified at: branch claude/shell-file-safety (#723).

## What it does
- The `bash` tool runs in the user's browser (wasmsh: a shell, 88 utilities, python3), never on the host. No open shell page, no shell: the script loads on `/`, not on `/agent/` alone.
- The engine is the only one that touches the disk. Before a command the workspace is copied in, after it the changes are written back.

## Owners
- `src/sandbox/workspace.ts` `workspaceFs`: the disk side (`tree`, `read`, `write`, `delete`, `rmdir`), path rules, limits. `listWorkspaceFiles`: what is loaded and what is left out. `mountNotice`: the sentence about it.
- `src/sandbox/browser.ts` `BrowserSandbox`: which tab is live, run requests, results, `setNotice`.
- `src/sandbox/browser/host.ts`: runs in the shell page. `execute`: pull, run, push, one command.
- `src/sandbox/browser/sync.ts` `Workspace`: `pull`, `mountAll`, `push`. No side effects on load, so tests drive it.
- `src/sandbox/browser/manifest.ts` `MANIFEST_PY`, `parseManifest`: the list of the sandbox's files. `src/sandbox/browser/existing.ts` `existingPaths`: the same question asked of the file system directly.
- `src/sandbox/browser/frame.ts`: the sealed frame that owns the wasmsh session. `boots` counts its restarts.
- `src/sandbox/browser/prelude.ts` `SHELL_PRELUDE`: the `cd`, `date` and `git` functions.
- `src/agent/tools.ts` `buildUserTools`: the `bash` tool's text and result.

## Limits
- 64 MB in all (`agent.shellDiskMb`, 16 to 1024), 8 MB a file, both ways. Past the total, `repos/` goes first, then pictures, sound and archives, then the rest by path.
- The 64 MB that `df` shows is a fixed text of wasmsh; its file system took 130 MB. The cost is time and tab memory: on a laptop the first command took 13 s for 64 MB and 27 s for 128 MB.
- Never loaded: `.git`, `node_modules`, `dist`, `agent`, `assets-store`, `store`, `.staging`.
- 500 files in one request; more is refused, not cut.

## When a file is deleted on disk
All three must hold, else `push` throws, nothing is deleted, the sandbox restarts and the note goes into stderr:
1. The list after the command is complete (`end` equals the number of files, exit code 0).
2. It comes from the same boot as the list before the command.
3. `existingPaths` does not find the file either.

Before #723 an empty list counted as "everything was deleted". One command that replaced `print` in python3 (one interpreter for the whole chat) removed `.gitignore`, `AGENTS.md` and `models-shown.json`; only the refusal at the protected `persona.md` stopped the rest.

## If you change X, also touch Y
- The frame's messages: `Request` in `frame.ts` and `FrameReply` in `host.ts`.
- A limit: the comment in the `config.yaml` template (`src/config.ts`), this page.
- A name in `MOUNT_SKIP_DIRS`: the `bash` description.

## Traps
- A file the sandbox was never given is not overwritten: `isNew` in a write, `refused` in the answer. The shell's own copy is then removed.
- `git` in the shell is answered by the engine from the real disk, so inside one command it does not see that command's changes yet.
- wasmsh's own `date` says 2026-01-01 and ignores `-d`; the prelude's function asks python3. `ls -l`, `stat` and `find -newer` still show no real times. A script run as a file, or `xargs`, does not get the functions.
- wasmsh does not take a function back with `unset -f`, and splits `"$@"` in a `for` list on spaces.
- Changing `apps/*/src` from the shell asks the user first (`areasInCommand`): a browser check that names such a path waits on a card.

## Tests that guard it
- `test/sandbox-sync.test.ts`: the sync on a real folder and a real wasmsh session.
- `test/sandbox-shell.test.ts`: the prelude. `test/sandbox-browser.test.ts`: tab registry, path rules.

## Not verified
- A phone's time and memory for a full 64 MB.
- `src/sandbox/network.ts` (the shell's internet) was not read for this page.
