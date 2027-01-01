# Engine: speech
Verified at: molfar.vertep 31444c3b (written with branch claude/local-speech)

## What it does
- `POST /v1/audio/speech` turns a text into sound for any app. Three sources: Edge voices (online, no key), the user's OpenAI-compatible endpoints, and NeuTTS Mini 1 on this computer.

## Owners
- `src/speech.ts` `edgeSpeakFmt`, `endpointSpeak`: the online sources; endpoints live in `speech.json`, keys in `auth.json` (`speechEndpointAuthId` names the entry for `src/key-view.ts`).
- `src/speech-local/catalog.ts` `SPEECH_MODEL`, `SPEECH_PROGRAMS`: files, sizes, sha256, one program per system.
- `src/speech-local/index.ts` `LocalSpeech`, `sharedLocalSpeech`: download, voices, speaking.
- `src/speech-local/worker-source.ts` `SPEECH_CHILD_SOURCE`: the process that calls the library through `bun:ffi`.
- `src/speech-local/text.ts` `scriptOf`, `partsOf`; `src/speech-local/wav.ts` `readWav`, `wavOf`: pure helpers.
- `src/local-download.ts` `fetchFile`, `src/local-process.ts` `modelProcess`: shared with the local embeddings.
- `client/src/local-speech.tsx` `LocalSpeech`, `client/src/recording.ts` `recordingToWav`: the screen.

## Data
- `<data>/speech-local/program` and `model`: the machine's, shared by all users.
- `voices/<id>.mtv` and `<id>.json` (name, language, transcript) in the user's workspace (`UserPaths.voices`): a backup and a sync carry them.

## Flow
1. The download takes the program from PyPI (the official wheel; only the library, its data, voices and licences are unpacked) and the model from our own release.
2. The first call starts the process and loads the model; after `idleMs` it is let go.
3. `speak` reads the script of the text, refuses what the model does not speak, cuts the text into parts, and returns a WAV with word times.

## If you change X, also touch Y
- A new version of the library: `SPEECH_PROGRAMS`, and compare neutts.h with the struct offsets and signatures in the worker.
- A new shell-only route under `/v1/audio/local`: the lists in test/security.test.ts and test/malicious-plugin.test.ts.

## Traps
- The library's usage counts are off twice: `telemetry` 0 in the options and `NEUTTS_TELEMETRY=0` in the environment. Keep both.
- `bun:ffi` cannot take a struct by value, so the worker writes the options by hand.
- NeuTTS is under its own licence with a revenue limit, not AGPL. It stays a separate download and a separate process.
- A processor without AVX2 cannot load the library; the call fails with the process's last words.

## Tests that guard it
- test/speech-local.test.ts (a fake library), test/speech.test.ts (Edge).

## Not verified
- Linux and macOS programs were not run. Android has none (`INSTALL_KIND` "android" is unsupported).
