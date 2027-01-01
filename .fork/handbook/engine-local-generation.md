# Engine: text models on this computer
Verified at: molfar.vertep 17d43b25 (written with branch claude/local-generation-625, #625)

## What it does
- A click in Settings > Connections and models downloads llama.cpp's server and a pinned text model. The model is then one more model of the engine, `this-computer/<id>`, free and local.
- The device chooses tasks for it: Quick answer, Assistant, background tasks of apps.
- There is no fallback. A missing model or a dead process is an error; the text goes nowhere else.

## Owners
- `src/gen-local/catalog.ts` `GEN_MODELS`, `GEN_PROGRAMS`: release or commit, size, sha256, licence, tier, the publisher's claims. `estimateRam` and `fitOf`: our memory arithmetic. `catalogProblems`: the check a test runs.
- `src/gen-local/archive.ts` `unpackProgram`, `readTar`: zip and tar.gz; keeps the server, the libraries beside it and the licences; refuses the whole archive for one path or link that leaves it.
- `src/gen-local/index.ts` `LocalGeneration`, `sharedLocalGeneration`: files, versions, the one download job, the queue, loading, idle unload, the test.
- `src/gen-local/server-process.ts` `startServer`, `serverArgs`, `serverEnv`, `keepLoopbackDirect`, `explainExit`, `endLeftover`: one child process.
- `src/gen-local/provider.ts` `localGenerationProvider`, `THIS_COMPUTER`, `isThisComputer`: the pi provider that takes a turn, calls the server and gives the turn back.
- `src/gen-local/roles.ts` `readGenRoles`, `writeGenRoles`: the tasks of this device.
- `src/gen-local/fixtures.ts` `GEN_FIXTURES`, `checkAnswer`: fixed questions, answers checked in code.
- `src/models.ts` `useLocalGeneration`, `localFor`, `backgroundModel`: where the model service uses all this.
- `client/src/local-models.tsx` `LocalModels`: the screen. `client-agent/src/RunLocation.tsx` `RunLocationChip`: names the model when a mode runs on it.
- `scripts/gen-local-bench.ts` `rows`: the opt-in hardware report. Nothing runs it.

## Data
- `<data>/gen-local/`, the machine's: `program/<version>/`, `models/<id>/<version>/`, each with `installed.json` written after the checksum; `state.json` (the version in use and the one before), `settings.json` (`gpu`, `context`), `tests.json` (this computer's measurements), `server.json` (the pid, only for cleanup).
- `credentials/<user>/gen-local.json` (`UserPaths.genLocal`): the roles. Like `embeddings.json`, in neither a sync nor a backup.

## Flow
1. `download` lists what is missing or older than the catalog, checks the free space, then fetches, hashes and unpacks. One job for everybody; a second is refused.
2. First install: in use at once. A replacement starts beside the old version and has to answer one structured question first (`activate`); a failure leaves `state.json` alone.
3. A call reaches the provider through `UserModelService.generate` or `streamFn`. `acquire` waits for the turn, loads the model when needed and returns the address and the secret.
4. `startServer`: a free loopback port, a new 32-byte secret in `LLAMA_API_KEY`, `/health` until ready, then `/props` must answer 401 to a wrong key and 200 to ours.
5. The request goes through the ordinary OpenAI-compatible client. An abort drops the connection, and the server stops writing.
6. After `idleMs` (10 minutes) with nobody waiting the process ends. An engine exit kills it; a server left by a killed engine is ended at the next start, if its file is ours.

## Structured answers
- `schema` goes out as `response_format: json_schema`, which the server turns into a grammar. The forced-tool way of `generateModel` is not used here: by its source, the server takes `tool_choice` only as a word and would fall back to "auto" for an object.
- Thinking is off unless the request asks: `chat_template_kwargs.enable_thinking`, as `templateThinking` of a custom connection.

## Which model a task gets
- `quick`, `assistant`: `localFor` in the `/v1/agent` route, before the model picked in the chat. `runQuick` gets `small`, so the request is shorter (`QUICK_LIMITS.small`).
- `background`: a call from an app that names no model and whose key is not "reply".
- The engine-wide default (`settings.json`) cannot be such a model: that file is synced (`PUT /v1/settings` answers 400).

## Routes
`/v1/generation/local` and below (status, download, cancel, test, unload, rollback, settings, roles, delete). Shell only. Not under `/v1/models/`, because apps may GET everything there.

## If you change X, also touch Y
- The catalog: new revision, size and sha256 together, from the publisher's API. A new program release: read its server options against `serverArgs`.
- An argument: `serverArgs` and its test. Never add one that opens tools, a proxy, a page or downloads.
- A new role: `GEN_ROLES`, the place that asks `localFor`, `ROLES` in the screen, the guide page local-models.
- A new route: the lists in test/security.test.ts and test/malicious-plugin.test.ts.

## Traps
- With HTTP_PROXY set and no exception, Bun's `fetch` sends even 127.0.0.1 to the proxy, so the text and the secret would leave the computer. `keepLoopbackDirect` adds the exception to the engine's environment.
- llama-server reads `LLAMA_ARG_*`: a variable of the user could switch on tools or another address. `serverEnv` removes them all.
- `--n-gpu-layers 0` alone may still hand single operations to a graphics card (the server has a separate switch for that); "Processor only" also passes `--device none`.
- The server keeps up to 8 GB of old prompts by default; `--cache-ram 0` turns that off.
- The model object's `baseUrl` is a placeholder on port 0. Code that calls `model.baseUrl` itself reaches nothing; `generateResolved` skips `abortLocalGeneration` for it.
- After three deaths in ten minutes the model is not started again until Test, Unload or a changed setting.

## Tests that guard it
- test/gen-local.test.ts with test/fixtures/llama-stub.ts (a stub server; nothing is downloaded).

## Not verified
- None of the catalog's files was downloaded or run: no answer quality, speed or memory is known, and `measured` is null. The estimates are arithmetic; for all models but the smallest the memory per token is a guess on the high side.
- The process was driven with llama.cpp built from source on Linux (older than the pinned release) and a tiny random model. The release archives, Windows, macOS, a graphics card and partial offload were not run.
- The peak memory on a Mac is what the process holds at that moment, not its peak.
