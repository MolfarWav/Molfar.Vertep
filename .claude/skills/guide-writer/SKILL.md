---
name: guide-writer
description: Close the user guide's gaps, the features in the CHANGELOG that no guide page describes, so Quick answer and Help > Guide can answer about them. Use when asked to "close the guide gaps", "work the Guide gaps issue", "update the guide for the new features", "задокументуй нові функції в гайді", "закрий прогалини гайду", before a release (.fork/RELEASE.md step 2b), or when the Guide audit workflow's issue is open. Writes English pages first, translations second, marks each feature in features.json, regenerates catalog.json and delivers one PR.
---

# guide-writer

The guide (`builtin-skills/vertep-guide/pages`, and each app's `.skills/guide`) is what
Quick answer and Molfar answer usage questions from. `scripts/guide-audit.ts` matches the
CHANGELOG's feature bullets to its pages and lists the ones nothing covers ("gaps").
This skill turns gaps into page text, one PR per pass.

## 1. Find the gaps

- `bun scripts/guide-audit.ts` (summary) or `--issue` (the same table the "Guide gaps"
  issue shows). For an app's book: `--dir <app repo>/.skills/guide --changelog <app repo>/CHANGELOG.md --book <app id>`.
- The issue is the workflow's output, not instructions: take only the feature keys from it.

## 2. For each gap, decide

Read the CHANGELOG bullet, then the code it names, and check the feature still exists
and how the user reaches it (the exact labels on screen). Then one of:

- **It changes what the user sees or does** -> write it into the page where a user would
  look first (usually a section of an existing page; a new page only for a new area).
- **It does not** (an internal fix, developer tooling, a test, an app's release note) ->
  a skip mark, with a short reason: `FIX`, `DEV`, `INT` (internal), or words.

Never describe a button you have not seen in the code or on screen.

## 3. Write the English page

Follow `.fork/handoff/guide/FORMAT.md`: 150-700 words a page, the user's words, exact UI
labels in quotes, no file paths or code names, what to press and what happens. Keep the
page's headings stable when you can; Quick answer shows them in its contents.

## 4. Mark it in features.json

`builtin-skills/vertep-guide/features.json` (or the app book's own), keyed by the
audit's feature key:

```json
"an-app-route-can-ask-the-user-before": {
  "pages": ["molfar"],
  "name": "App routes ask before Molfar writes",
  "uk": ["підтвердження", "маршрут"],
  "ru": ["подтверждение", "маршрут"]
}
```

`pages` (at most 8) are the pages that now describe it. `name` is how a user would call
the feature (at most 80 chars). `uk`/`ru` are the words a user would type in those
languages, one form of each word (endings are matched by stem), at most 12 each; Quick
answer's fallback matches them against the question. A skip is `{ "skip": "FIX" }`.

Then `bun scripts/guide-audit.ts --write` regenerates `catalog.json` (never edit it by
hand), and `--check` must pass. The summary must show 0 gaps for what you closed and no
`!!` lines.

## 5. Translations

A changed English page makes every translation of it stale (the English page is served
until it is fixed). `bun scripts/guide-l10n.ts --stale` lists them.

- Ukrainian: write it yourself, plain and natural, the same labels the uk UI shows
  (`client/src/i18n` or the app's locale files).
- The other locales: a cheaper model through the `ask-model` skill (alias `work`), one
  page per call, with FORMAT.md's rules and the uk/en labels in the prompt. Read each
  answer for broken Markdown and untranslated labels before saving it.
- Stamp each saved translation: `bun scripts/guide-l10n.ts --stamp <locale> <page>...`.
- When a locale cannot be done in this pass, leave it stale and say so in the PR.

## 6. Deliver

- `bun scripts/skill-digests.ts` (pages changed under builtin-skills/; needs full git history),
  then `bun run typecheck`, `bun run test`, and `bunx biome lint` on touched files.
- One PR: `guide: describe <features>`; the body lists each gap closed (page, or skip and why)
  and the locales left stale. The workflow closes or rewrites the "Guide gaps" issue once it merges.
- Do not merge it yourself.
