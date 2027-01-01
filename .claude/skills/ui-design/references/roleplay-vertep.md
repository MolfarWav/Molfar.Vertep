# Roleplay-Vertep: how its interface is built

Verified at: molfar.vertep-roleplay aa75a418 (main, Roleplay 4.229.0). Paths are in the Roleplay repository. The long form of the
tokens and of older decisions is `docs/UI-CATALOG.md` there, the split into floors is `docs/STAGE-BACKSTAGE.md`; when they and this
page disagree, the later date wins. What each file does: `.fork/handbook/roleplay-ui-shell.md`.

## Voice

The workshop of a puppet theatre (a vertep), for someone who tunes a lot and plays every day. Owner, 2026-12-24: **as many
possibilities as can be reached in few clicks; popups; windows that move and resize; coloured buttons with icons; captions that say
what a thing changes; no walls of text.** Dense but sorted: many functions on one screen are fine when each block has its colour,
icon and name. It is judged like a website, not like an admin panel. Mood comes from the titles' face (Kurale), the ornament
dividers and the dark Vertep theme; the working parts stay plain.

Test for a new screen: can the owner reach it in one or two presses, tell the blocks apart with half-closed eyes, and read what each
button does without pressing it?

## Frame

- **Three floors.** Playbill: choosing what to play (Home, Chats, Characters, Groups, Personas, Marketplace). Stage: the chat and what
  a reader of the story sees. Backstage: what makes the story (presets, lorebooks, settings, agents). A new feature: does a reader see
  it? Stage. Does it change how the story is made? Backstage. Both: split it. `tier` in `sections.ts`.
- **The left menu is the owner's**: a few groups, each opens a popup with its sections, one hue per item, square rows, ornament
  dividers. Do not redesign, regroup or "fill" it. A new section joins an existing group.
- **Desktop: a section opens as a window** over the page: it moves, resizes, docks and can fill the screen, and several stay open. The
  windows show their titles when they overlap. Inside a window use container queries (`@container`), not `sm:`/`lg:`: half a screen is
  about 600 px while the browser says 1400.
- **Phone: a section is a full screen** with a Back button; the bar below has four places, the fourth opens All sections in the same
  groups and colours as the left menu. In a chat the header keeps the name and one Menu.
- **A group of settings is a coloured tile that opens a popup** (`WorldTask`): icon, name, one line of what is set now. The Dashboard
  settings, World and Presets are built this way. This is the default for "a screen with too much on it", before tabs and before folds.
- **An editor** (card, persona, lorebook): header with the picture, name, main action and an Actions button; tabs with icon and hue;
  content; save bar at the bottom. The persona's banner with tabs is the owner's own design and stays.

## Colour

| Job | Treatment |
|---|---|
| Acts: the main button, ticks, sliders, progress, links | `cta` (cyan in Vertep, green in Daylight) |
| Chosen: an open tab, a picked chip or tile | tonal: `border-cta bg-cta/15` with `text-foreground`; an editor's tab may use its own hue, a group's things the violet `group` |
| Brand: the rail, ornaments, "you are here" | `primary` (red in Vertep), **never** a button, tab, tick or link |
| Deletes, failed, got worse | `destructive`, with an icon or a word |
| Favourite, default | an amber star, `text-amber-500`, filled |
| Look at this | amber: `text-amber-700 dark:text-amber-300` on a soft fill (there is no `text-warning` class) |
| Not saved | an amber edge on the field, the word "changed", an amber dot on the tab. Other reasons for a dot are violet |
| Kind of content | `TONES`: sky scene and schedule, emerald records and memory, violet story and people, pink plot, teal place, amber thing |

Themes: Vertep (dark, default), Daylight (light), Void, Charcoal, Ash, Neon Tokyo Night. Look at every change in Vertep and Daylight; a new
colour or a text on a coloured fill also in the others.

**Button ladder** (`button.tsx`): `default` (filled; `size="lg"` is 44 px, one per screen), `onImage` (white, over a picture),
`tonal`, `outline`, `ghost`; `destructive` for deletion, last in its row. Save changes is bigger still: 52 px high and at least 256 px
wide, on a phone 56 px and full width.

## Type and space

- `text-caption` 12, `text-body` 14, `text-heading` 16, `text-title` 20 (Kurale), `text-display` 28. No new `text-[Npx]`.
- Gaps 4, 8, 12, 16, 24. Rows of a block are divided by a hairline, blocks by 24.
- Controls `rounded-lg`, containers `rounded-xl` with a 1 px border and no shadow, chips round. No coloured bar on the left edge.
- Numbers that change: `tabular-nums`. Long names truncate, with the whole name in `title`.

## Pieces: take these first

| Need | Take |
|---|---|
| A group of settings behind a tile | `WorldTask` (`components/world/world-task.tsx`) |
| A titled block | `Section`, `SettingsBlock` (tinted title, summary when folded) |
| One setting | `SettingRow`, `SwitchRow`; numbers `NumControl`, `NumTile`; two to four choices `Segmented` |
| A switch drawn as a chip; a filter chip with a list | `ToggleChip`; `PickerChip` |
| Expert options | `Fold` (never inside a `Fold`) |
| A menu of actions on a thing | an Actions button with `ActionTile`s: coloured icon, name, a line of what it does, Delete last |
| Saving long writing | `useRecordDraft` and `SaveBar`: Save changes, Show changes with Put back per field, Discard with Bring them back |
| A question before a loss | `useConfirm` |
| A longer explanation | `InfoTip` by the label; `PlaceHelp` / `SectionHelp`, the "?" by a title |
| "Say it in your own words": a wish, one model call, a review, Apply | `HelperDialog` (`components/molfar/helper-dialog.tsx`) with `createHelperRun`; on the branch of #630 until it is merged |
| Nothing here yet | `Empty` |
| Blocks the player may arrange | `LayoutGrid`, `TabBlocks` |
| A list and its editor | `MasterDetail` (one pane when its own box is narrow) |
| A long list; a strip that scrolls sideways | `Pager`; `ScrollStrip` |
| A message | `toast.success` / `error` / `warning` from `sonner`, with an action when there is one |
| Icons | `@phosphor-icons/react`, no other set |

## Recipes

- **Where saving waits** (a `SaveBar`): the card, the persona, a lorebook, the Dashboard settings, custom CSS. A new control there joins
  the draft and shows up in Show changes by its name. Everywhere else a control saves at once.
- **A setting of the app**: a row in the group it belongs to, one-line hint, a default that works. Looks go to the
  Appearance page, where a sample of a chat shows the change at once and each block has its own Defaults.
- **A setting of one chat, card or group**: in that thing's own panel, never in the app's settings.
- **A new function in the chat**: into one of the header's menus (Story, Set up, Generation, Usage) with an icon and a line, on a phone
  into the same block of Menu. The header itself does not grow.
- **Service lines under a reply** fold into one line with a short word and a count; the text of the story stays first.
- **A gallery** (characters, personas, Marketplace, chats): picture first, name, two lines, chips; the main press opens or plays, the
  rest is behind the kebab; filters are chips above, not a column.
- **Things with a place** (the wardrobe) are shown on a figure with slots, not as fifteen empty fields. One free text line fills them.
- **A model call** is a `tonal` button beside the thing it changes. It says before the press what it does and how many calls it takes, so it
  needs no question; the result is a proposal the user accepts, edits or
  dismisses.
- **A text on the screen**: `t('area.name')` with the key in `en` and `uk` of `src/lib/i18n.ts`; outside a component `t as tNow`;
  plurals `{n|one|few|many}`; "2 days ago" from `useRelativeTime`; language names from `languageName`; texts of the app's plugins
  from `pluginText`. Names of the profile's fields stay English for the model and are shown through `fieldName`.
- **A name on a button changes**: also `src/lib/help-articles.json`, `src/lib/guide-tips.ts` and `.skills/guide/`, en and uk.
  Ukrainian help must name the Ukrainian button.

## Decided by the owner

| Date | Decision |
|---|---|
| 2026-10-30 | Every block and tab has its own colour; change counters show a number, red for worse; chips, not columns of text; variants first |
| 2026-10-31 | The important button stands out like "Buy"; weight is a ladder; the chat's look is kept, small changes only |
| 2026-10-31 | Every item of the side menu has its own hue; the app's settings open from the shell's Settings too |
| 2026-12-24 | The left menu and its popups stay as they are; the phone's sections were later grouped the same way |
| 2026-12-24 | Section windows: titles of windows below stay readable (variant C). Home of a new user: one path to the first chat (variant A) |
| 2026-12-24 | The wardrobe and "Outfit and things" are a figure with drawn garments (variant A) |
| 2026-12-24 | One way of saving with a list of changes (variant B), "but the Save button is far too small": hence 52 px |
| 2026-12-24 | No autosave of a card (MolfarWav/Molfar.Vertep#103); the persona's banner and tabs stay (#186) |
| 2026-12-25 | Help opens with five questions; "?" instead of tours; one Appearance page with a sample; colours mean one thing; 12 px floor |

## Do not

- Touch the left menu or its popups, or give the persona page the card's frame.
- Make red a button, or fill two buttons of one surface.
- Put a new row of icons into the chat's header, or a tour that starts by itself.
- Save long writing on every key press, or cover the save bar: the news card waits, toasts go to the top on a desktop and stand above the bar on a phone.
- Hide a function inside a tab with one link in it. An empty tab is a blind step.
- Show an id, a permission or JSON outside "Details".
- Offer autosave, a floating phone bar, story tools hidden behind the curtain or a redesign of the menu again: they were turned down.

## Tests that hold it

`test/ui-no-literals.test.ts` (no hard-written English on any screen), `test/rp-i18n.test.ts` (both languages),
`test/rp-plugin-text.test.ts` (built-in plugins), `test/type-scale.test.ts` (hand-written sizes only go down), `test/rp-themes.test.ts` (built-in themes)
and `test/rp-legible-fill.test.ts` (a light accent under text still reads), `test/ui-sheet-width.test.ts`, `test/rp-new-install.test.ts` (reset is a new install),
`test/ui-unique-keys.test.tsx`, `test/ui-colour-roles.test.ts` (`primary` only in the brand's places). In a browser: Vertep and Daylight at 1440 and 390 px, in Ukrainian; no raw key, nothing under 12 px,
nothing wider than its box.

Not held by a test yet, so look for it: two filled buttons on one surface, `sm:`/`lg:` inside a window, touch
targets under 40 px.

## Owners

- `src/components/ui/button.tsx` `buttonVariants`: the ladder.
- `src/components/ui/tone.ts` `TONES`: one hue per kind of content.
- `src/components/ui/section.tsx` `Section` `Chip`: titled blocks.
- `src/components/ui/setting-row.tsx` `SettingRow` `NumControl` `NumTile` `Segmented`: one setting.
- `src/components/ui/fold.tsx` `Fold`: expert options.
- `src/components/ui/toggle-chip.tsx` `ToggleChip`: a switch as a chip.
- `src/components/ui/picker-chip.tsx` `PickerChip`: a filter chip.
- `src/components/ui/action-tile.tsx` `ActionTile`: one action of a menu.
- `src/components/ui/confirm.tsx` `useConfirm`: the question before a loss.
- `src/components/ui/info-tip.tsx` `InfoTip`: the "i".
- `src/components/ui/empty.tsx` `Empty`: an empty list.
- `src/components/ui/layout-grid.tsx` `LayoutGrid`: blocks to arrange.
- `src/components/ui/tab-blocks.tsx` `TabBlocks`: the same inside a tab.
- `src/components/ui/pager.tsx` `Pager`: long lists.
- `src/components/ui/scroll-strip.tsx` `ScrollStrip`: sideways strips.
- `src/components/world/world-task.tsx` `WorldTask`: a tile and its popup.
- `src/components/settings/settings-block.tsx` `SettingsBlock` `SwitchRow`: tinted settings blocks.
- `src/components/character/save-bar.tsx` `SaveBar`: the save bar.
- `src/components/character/use-record-draft.ts` `useRecordDraft`: the draft behind it.
- `src/components/guide/place-help.tsx` `PlaceHelp` `SectionHelp`: the "?".
- `src/components/shell/sections.ts` `SECTIONS`: sections, floors, hues.
- `src/components/shell/desktop-windows.tsx` `DesktopWindows`: windows of sections.
- `src/components/shell/all-sections-sheet.tsx` `AllSectionsSheet` `hubTiles`: the phone's All sections.
- `src/components/shell/master-detail.tsx` `MasterDetail`: a list and its editor.
- `src/lib/i18n.ts` `DICTIONARIES` `relativeTime` `languageName`: every text.
- `src/lib/plugin-text.ts` `pluginText`: texts of the app's own plugins.
- `src/components/profile/profile-form.tsx` `fieldName`: the profile's names on the screen.
