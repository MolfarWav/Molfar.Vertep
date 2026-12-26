# Social City: how its interface is built

Verified at: molfar.vertep-social 2e3091c (main, Social 0.25.1) and its PR 75 (the last deletions ask through `Ask`). Paths are in the Social repository. The long form of the owner's
decisions is `docs/CITY-UI-DECISIONS.md` there; when it and this page disagree, the later date wins. What each file does:
`.skills/handbook/pages/shell-ui.md` there.

## Voice

A town you live in, not a panel you run. The Vertep theme, the map with its lit windows and Kurale in the titles make the place; the
player comes to see who is out, who wrote and what happened. Owner, 2026-12-19: **the phone is a visual novel first: pictures before
words, soft round shapes, thin glowing outlines.** Roleplay is the workshop for someone who tunes; Social is the town for someone who
plays. So the same function gets fewer controls in sight here, a picture or a face first, and plain words a player would use.

Test for a new screen: does it show a person or a place before a form? Does its first line say what is happening, not how it works?
Could someone who has never heard of a model use it?

## Frame

- **Desktop: the City is the stage and never goes away.** The rail on the left (City, Phone, Journal, Profiles, the flat; Replies and More below),
  every other place is a window over the map: it moves, resizes, snaps to a half, fills the screen and goes to the dock. A place
  asked for by the user comes to the front; "City" tucks the windows away.
- **The Phone** is one item of the rail: a drawn phone whose apps (Messenger, Forum, Crossings, Sites and shortcuts) open their own
  windows.
- **Where a new place goes:** people talk there, or it is a site or a service: an app in the Phone (`PHONE_APPS`). The player walks there and
  something happens: a place on the map, opened by its quarter. It is a book or a setting of the world, like Lore: under More. The rail itself
  and the phone's five tabs do not grow; a place that fits none of these three homes is a question for the owner.
- **Phone (under 768 px): each place is a page** with five tabs below (City, Phone, Journal, Profiles, More). What lies on top keeps one
  entry of the browser's history through `useBackLayer`, so Back closes it and never the app. A new full-screen layer registers itself. The rail's
  Replies are the bell in the top bar; Your profile, Lore and Settings are tiles of More.
- **Buttons of a place stand in its title bar** on a desktop (`WinActions`), the main one filled. On a phone they are in the page.
- **`Window` is for a place, `Dialog` for everything inside one** (a form, a card, a choice). A dialog is a small window with the colour of its place in the title strip (`hue`). A dialog over a dialog has only its
  close button. Before opening a third one, put the content into the second as a step.
- **A character is a stage** (`ProfileScene`): the figure in the middle, blocks around it as medallions with a one-line state; a
  medallion opens its block as a card. Inside a block sections stand under headings (`SectionPage`). A new control goes into a section.
- **Settings are tiles in four groups** (`SETTINGS_GROUPS`: talk, life, write, app), in the same order on a phone, where a tile unfolds
  in its place. Erasing stands last. A long block is coloured parts (`Part`) that fold.
- **A scene is a scene**: the place behind, who speaks in front, the user's own words in the big box. It is not a chat with a picture.

## Colour

| Job | Treatment |
|---|---|
| Acts: the main button, links, switches, sliders, ticks, the focus ring | `--cta` (cyan in Vertep, blue in Dark and Light) with `--ctaink` on it |
| Picked: a tab, chip, card, row, segment | `border-color: P; background: color-mix(in srgb, P 18%, transparent); color: var(--ink)`, where P is `var(--tn, var(--cta))` or the block's own hue |
| Brand, "new", unread | `--accent` (red in Vertep); **never** a button, a picked thing or a switch |
| Loss, failure | `--bad`, with a word |
| Went well; look at this | `--ok`; `--warn` |
| A place of the app | its `--hue-*` token: messenger, forum, profiles, city, crossings, phone, sites; on the icon, the window's title strip, a tile |
| A block of settings or of a profile | `data-tone` on it gives `--tn` (line, fill) and `--tt` (text); the tone of a settings block is in `LOOK` |
| A person | their own hue: `themColor(hue)` for a name, `Avatar` for a letter; a tag gets its hue from its text (`chipHue`) |
| A tie between people | `--rel-romance`, `--rel-family`, with another line style each |

Three themes: Vertep, Dark and Light. A text on a coloured fill is looked at in all three; `--tt` has its own values in Light.

**Buttons** (`base.css`): `.btn.cta` filled, one per surface; `.btn` the rest; `.btn.danger` (red letters, no fill) only **opens** the question before a loss;
`.btn.ask-yes` (filled red) is the one that **does** it; `.ib` is an icon alone and needs an `aria-label`. An action is always a button; a plain text link (`.linkbtn`) only
moves through pages (breadcrumbs, topic titles).

## Type and space

- Text `--fs-1` to `--fs-7`: 12, 13, 14, 16, 20, 24, 28. 14 is the text of the app, 13 its rows and fields, 12 a caption. Titles are Kurale 20 to 24,
  the rest Inter. A figure of 40 px and up (a clock, a big letter) is art and free.
- Corners `--r-0` to `--r-3`: 4, 8, 12, 20, and `--r-full`. Controls 8, cards 12, big soft cards on a phone 20, chips full.
- Buttons are 40 px high on a desktop. **On a phone a target is 44 px**, more than the 40 of the shared rule C22. When the thing must look
  small, grow its press area (`::before`, or the whole card through `::after`), not its look.
- Chats and posts are rows with a face and a name, not bubbles; on a phone soft boxes in the speaker's colour.
- Inter draws the Cyrillic capital "З" like "3": never start a label with a lone "З".

## Pieces: take these first

| Need | Take |
|---|---|
| A window over the map; its buttons | `Window` (`src/shell/window.tsx`); `WinActions` (`src/shell/in-window.tsx`) |
| A dialog, a sheet on a phone (`sheet`) | `Dialog` (`src/screens/profiles/dialog.tsx`) |
| A question before a loss | `Ask` (`src/components/Ask.tsx`), its opener has `data-ask` |
| Leaving a window with typed text | `useLeaveAsk` |
| One setting; a switch with a number a day | `Row` with `hint` and `info`; `DailyRow` |
| Its control | `Switch`, `Segmented` (two to four choices), `Stepper`, `Slider`, `Pick`, `TimeRange` |
| A coloured part of a long block | `Part`: a title, "2 of 4 on", rows; it starts folded when all is off |
| A section of a profile | `SectionPage`, `SectionHead`, an icon from `Gl` |
| Chips and a chip that adds | `Chip`, `AddChip` |
| The rest of the actions of a thing | `ActionMenu` behind "..." |
| A face; its status | `Avatar` with `useBrokenPictures`; `Flower` (petals, centre mark and always the word) |
| An amount of money | `useCoins` ("1 coin", "5 coins") |
| A picture in a text box; emoji | `src/pictures/`; `src/emoji/` |
| Icons | drawn in the app, line 1.8: `TabIcon`, `RailIcon`, `Gl`, `BlockIcon`; no icon library |

`Row`, `Switch` and the rest of `settings/controls.tsx` are made for Settings; a profile has its own `Seg`, `Slider`, `Switch` in
`profiles/ui.tsx`. Take the set of the place you are in, and do not start a third one.

## Recipes

- **Where saving waits:** a character's profile (Cancel, Save and "not saved" at the bottom), Your profile, the forms in dialogs (a place, a
  lore entry, a preset). Settings save at once. A window with a text box closes through `useLeaveAsk`.
- **Before a loss:** `Ask` in the place of the button, on a phone too: no dialog, no sheet. It names what goes and what stays ("Delete the whole topic
  with all its posts?"), the red button is the verb, the other is "Keep". So the button that opens it stands in sight. Only when it is a line of a
  "..." menu, which closes on a press, a `Dialog` asks, with the same two buttons (`DeleteDialog`). Social has no Undo: this is what C12 comes
  to here.
- **A setting:** a `Row` in the part it belongs to: a name, one short line, the rest in `info`. What costs money says so in replies:
  "Costs as much as one reply", "Costs nothing". That is the short line when the setting has a price, and what it does goes into the name. Never "model call", "request", "token" or "prompt"; those live only in the preset editor.
- **A new block of settings:** its name in `LOOK` with a tone, its icon, its group in `SETTINGS_GROUPS`, its summary in `fold-summary.ts`.
- **Something that cannot be done now** stays in its place, dimmed, with the reason in visible text ("Opens at 9:00", "Not enough coins"), once
  for the whole group. A tooltip is not enough: a phone has none.
- **An empty place** shows a figure or one sentence about what comes here, and the button that starts it. Never a bare stage.
- **A list of things with weight** (topics, people): one lead item big, the others as rows. Seven equal cards say nothing.
- **A legend is the filter:** one row of chips says what a line or a colour means and hides it on a press.
- **Something new for a character's life** is told as a line in the story of the day or a card in the place, not as a switch in the player's way; its
  switch waits in Settings > Life.
- **A text:** `t("screen.name")` with the key in `en` and `uk` of the screen's `strings.ts`, `useT` for the hook; the twelve others are
  `src/i18n/locales/<lang>.json` (`bun scripts/i18n.ts check`, `merge`). Plurals by `pluralForm`, dates by `Intl.DateTimeFormat(currentLang())`.
- **Ukrainian says "ти"**, without a gendered form ("Ти ще не писав" is wrong for half of the players). "Ви" is only for two people together.
  A character is spoken of neutrally ("персонаж", "they"). A plain word before a term.
- **CSS** of a screen is scoped under `.s-<name>`, a dialog carries its scope class; phone rules under `.is-phone` or `.pscreen`. A window can
  be narrow while the browser is wide: use a container query there.
- **A name on a button changes:** the guide pages in `.skills/guide/` that quote it change with it, in every language.
- **Look at it** in the design preview (`bun run preview:build`, then `scripts/shot.cjs`): `?screen=city&theme=light&lang=uk`; a handbook page
  lists the parameters of its screen. A new state gets a parameter, so the next check can open it.

## Decided by the owner

| Date | Decision |
|---|---|
| 2026-12-18 | The rail and the stage: the City under everything, places as windows. The Phone holds the talking places |
| 2026-12-18 | Profiles are a roster that opens the editor on the same page; the editor is a stage with medallions, not a form |
| 2026-12-19 | On a phone pictures come before words; More is picture tiles with a name |
| 2026-12-19 | In a scene the user's own words come first; a suggested reply only fills the box |
| 2026-12-20 | A scene is a small roleplay session with an end, not a chat view |
| 2026-12-26 | The map has a quiet bar, its tools are under "Edit the map", and the first visit gets one hint (variant A) |
| 2026-12-26 | A profile without a portrait: a figure with "Add a portrait" and "Draw one" (A) |
| 2026-12-26 | The forum's front page: one lead topic and rows (B). The boards stand once, in the tree |
| 2026-12-26 | The relationship map: the legend is the filter, the panel shows the strongest ties first (B) |
| 2026-12-26 | Settings: the same tiles in four groups (A); a block is coloured parts with short rows (A) |

Four things were chosen while the audit was carried out and only released with the owner's word (2026-12-26), so a correction from the owner is
welcome: the question before a loss stands in place; cost is told in replies; 13 px is a step of the scale; a window over a window has only a
close button.

## Do not

- Put a new item on the rail, or a talking place outside the Phone.
- Turn the profile's stage into a form, a scene into a chat, or chats into bubbles.
- Use the brand red (`--accent`) for a button, a switch or a picked chip: it is the brand and "new". The red of a loss is another token, `--bad`.
- Write a second "are you sure?", a dialog for a yes or no beside a button in sight, or a third window.
- Repeat one list twice on a screen (a tree and chips of the same boards).
- Say "model call", "request", "token" or "prompt" to a player, or show an id.
- Hide a reason in a tooltip, or drop typed text without asking.
- Bring back the strip of quarter cards on a desktop or "Keep it for later" in a scene: both were turned down.

## Tests that hold it

`test/look.test.ts` (sizes and corners from the scale, picked is never red, one `Ask`, no loud button that deletes, "ти", cost in replies), `test/i18n-locales.test.ts` (no
broken translation), `test/back-layers.test.ts` (Back on a phone), `test/popup-window.test.ts` (how a dialog moves), `test/phone-apps.test.ts`
(the Phone and the tabs), `test/theme.test.ts`, `test/handbook.test.ts`. In a browser: Vertep, Dark and Light at 1280 and 390 px, in Ukrainian and German.

Not held by a test yet, so look for it: two filled buttons on one surface, targets under 44 px on a phone, English written straight
into a component, a hex colour in a screen's CSS (some are left from before the scale).

## Owners

- `src/styles/tokens.css`: colours of the three themes, sizes, corners.
- `src/styles/base.css`: `.btn`, `.ib`, `.ask`.
- `src/components/Ask.tsx` `Ask`: the question before a loss.
- `src/components/Avatar.tsx` `Avatar` `themColor`: a face and a person's colour.
- `src/components/Flower.tsx` `Flower`: the status.
- `src/shell/window.tsx` `Window` `WindowDock`: windows of places.
- `src/shell/in-window.tsx` `WinActions`: buttons in the title bar.
- `src/shell/rail.tsx`, `src/shell/icons.tsx` `TabIcon` `RailIcon`: the rail.
- `src/shell/phone-apps.ts` `PHONE_APPS` `PHONE_BAR`: the Phone and the phone's tabs.
- `src/lib/back-layers.ts` `useBackLayer`: Back on a phone.
- `src/lib/broken-pictures.ts` `useBrokenPictures`: a letter for a face that did not load.
- `src/lib/use-coins.ts` `useCoins`: money.
- `src/screens/profiles/dialog.tsx` `Dialog`: every dialog.
- `src/screens/profiles/leave-ask.tsx` `useLeaveAsk`: typed text.
- `src/screens/profiles/menu.tsx` `ActionMenu`: the "..." menu.
- `src/screens/profiles/scene.tsx` `ProfileScene`: the stage of a character.
- `src/screens/profiles/sections.tsx` `SectionPage` `SectionHead`: sections of a profile.
- `src/screens/profiles/ui.tsx` `Seg` `Chip` `AddChip` `chipHue`: controls of a profile.
- `src/screens/profiles/glyphs.tsx` `Gl`: its icons.
- `src/screens/settings/controls.tsx` `Row` `DailyRow` `Part` `Switch` `Segmented` `Stepper`: settings.
- `src/screens/settings/tone.tsx` `LOOK` `TONE_HUE` `BlockIcon`: the look of a settings block.
- `src/screens/settings/groups.ts` `SETTINGS_GROUPS`: the four groups.
- `src/i18n/index.ts` `useT` `translate` `currentLang`: every text.
