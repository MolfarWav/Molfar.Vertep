# Roleplay UI: shell, sections, navigation, themes, shared pieces, languages
Verified at: molfar.vertep-roleplay branch `claude/audit-issues-1` (4.230.0) for the merge of tags, read in code and by tests, no browser; molfar.vertep-roleplay aa75a418 (main, Roleplay 4.229.0) for the save bar and the All sections lines of Owners and "Add a section", read in code (#718); molfar.vertep-roleplay 43a447c8 (main, Roleplay 4.227.0), by tests, for `useT` returning a steady function; molfar.vertep-roleplay aa75a418 (main, Roleplay 4.229.0, #715) for languages, plugin texts and text sizes; molfar.vertep-roleplay 230f8b9 (main, Roleplay 4.225.0, #715) for the Appearance page, Help, the "?" of a section, the phone's All sections, the draft and save bar of every editor; molfar.vertep-roleplay 1927403 (main, Roleplay 4.222.0) for Home before the first chat; molfar.vertep-roleplay ab0f8fc (main, Roleplay 4.221.0) for the desktop windows; molfar.vertep-roleplay ca598a4 (4.219.0) for the chat header menus, the message menu, the Settings sections and search, the new chat picker; molfar.vertep-roleplay 86c5c459 (4.215.0, #703) for the Characters, card editor and Lorebooks tops (Owners); molfar.vertep-roleplay 82c34251 (branch claude/redesign-windows, 4.196.0; sections: What it does, Owners, Sections, chat panels, Shared UI, If you change X, Traps, Tests); the rest: molfar.vertep-roleplay branch claude/model-sources-509 (on 5c0e7d59) for the #509 lines; molfar.vertep-roleplay 0f759ef3 for the chat notices line (branch claude/growth-cue-450); molfar.vertep-roleplay 56bf594; the Settings switch `showPlaceMap` and the `placeMap.*` strings at molfar.vertep-roleplay c0e95cb (branch claude/map-454); the Backstage lines (#448: What it does, Owners, If you change X) at molfar.vertep-roleplay 1885bc5; the DM link lines (#183: Owners, Sections, If you change X, Traps, Tests) at molfar.vertep-roleplay branch claude/dm-rail-link-183 (on 1375e09); the carries lines (#495) at molfar.vertep-roleplay a3a2d043 (main, Roleplay 4.153.1); the `dice-toss.tsx` line (#501) at molfar.vertep-roleplay 234f1599 (Roleplay 4.154.0); i18n at molfar.vertep-roleplay 6883a41c (4.170.0); the phone drawer, Go to and Canvas title lines (#511) at molfar.vertep-roleplay branch claude/phone-511 (on 45e84d74); the one-pane narrow window (#650: Owners, Traps) at molfar.vertep-roleplay 43d412c6 (branch claude/lorebooks-narrow-window)

## What it does
- The shell (`src/components/shell/app-shell.tsx`) draws an icon rail (desktop) or tab bar (phone), one page (`view`), and open sections (`drawer` on top, `drawerParents` under it). On desktop each open section is a movable window; on a phone, over a chat, a full-screen dialog.
- Section ids: `src/components/shell/sections.ts`; `renderView` maps each to a view. Each section has a `tier` (`playbill` or `backstage`, #448); the Stage is the chat itself, so no section has it. The design is `docs/STAGE-BACKSTAGE.md` in the Roleplay repo.
- Navigation state is a Zustand store in `src/lib/store.ts`; no `useNav` or `use-nav` hook exists.

## Owners
- `src/components/shell/app-shell.tsx` `AppShell`: boot gate, layout rules.
- `src/components/shell/app-shell.tsx` `renderView`: ViewKey to view.
- `src/components/shell/app-shell.tsx` `SectionDrawer`: hands desktop to `DesktopWindows`; on a phone (only over a chat) a full-screen dialog per level, with a Back button for a linked section and the Back to chat bar on the first one, hidden while the keyboard is up (#511).
- `src/components/shell/desktop-windows.tsx` `DesktopWindows`, `Dock`: the windows, the dim layer and the dock of minimised ones. `WindowMenu` ("⋯") holds pin, minimise, reset and dim; the title shows the section's icon, a pin and a dot for unsaved changes of a card, a persona or a lorebook (`noteUnsaved` in `src/lib/leave-guard.ts`, one flag per window). Escape closes only the front window, once per key press.
- `src/components/character/use-record-draft.ts` `useRecordDraft`: the draft of an editor with Save changes (card: `use-card-draft.ts`, persona: `src/components/persona/use-persona-draft.ts`, lorebook: `src/components/lore/use-book-draft.ts`). A lorebook is laid flat first (`src/lib/book-draft.ts`: one field per entry, `entry:<id>`), so a change elsewhere to another entry is no conflict. Each gives a `DraftKind`: how to read, refresh and write the record, which tabs a change marks, what counts as leaving. `sides` are changes kept outside the record (soul edits, the card's models). `src/lib/draft-changes.ts` (pure) builds the list's rows, takes one back and cuts the excerpts; a row's name is `cd.f.<id>` in i18n, and `test/rp-draft-changes.test.ts` fails when a field has none.
- `src/components/character/save-bar.tsx` `SaveBar`: the bar under every editor: card, persona, lorebook (also in the entry's window), the Dashboard settings (`dash-settings.tsx`, its rows from `src/lib/form-changes.ts`), custom CSS (`useCssDraft` in `src/components/settings/custom-css-section.tsx`). While it stands (`noteSaveBar`), What's new waits and the notices move away from its corner. `src/components/character/changed.tsx` `Marked`, `ChangedWord`: the amber edge and the word on a changed field. An amber dot on a tab means "not saved" and nothing else.
- `src/lib/leave-guard.ts` `setLeaveGuard`: several editors can be open and dirty at once; each says with `moves` whether a state change leaves it (`movesAway` for a card, `movesFromPersona`, `movesFromBooks`), and they ask one after the other. The persona page's own Back is local state, so it asks through the draft's `leave`.
- `src/lib/section-path.ts` `openSection`, `raiseSection`: the stack of open sections; on desktop the path is the stacking order.
- `src/lib/popup-drag.ts` `attachPopupDrag`: popups move by their top strip and resize by their edges; a popup with `data-question` (a yes-or-no question) has no window buttons; `src/lib/window-layout.ts` `fitWindow`, `snapRect`, `ladderRect`: window geometry. An unmoved window's place comes from `ladderRect` by its order; it moves after the press that raised it ends (`window-tools.tsx`).
- `src/components/shell/desktop-panes.tsx` `DesktopPanes`: the divider and the side of a list pane (`master-detail.tsx`). When its own area is narrower than the phone breakpoint (a window snapped to half a screen) it shows one pane with a back row; both stay mounted.
- `src/components/shell/app-shell.tsx` `IconRail`, `RailHubs`, `HUBS`: Home, four hubs (a popup of tiles each: Play, Create, Story & lore, Game setup), then Inbox and Help.
- `src/components/shell/sections.ts` `SECTIONS`: sections, label keys, groups, hues.
- `src/components/shell/sections.ts` `PHONE_TABS`: the three phone tabs.
- `src/components/views/home-view.tsx` `HomeView`: the blocks in the user's order (`settings.homeLayout`, rules in `src/lib/home-layout.ts`). With no chat it draws `FirstHome` (`src/components/home/first-home.tsx`) instead: `isFirstHome` says when, `firstCharacter` (`src/lib/home-first.ts`) who is offered. `homeLayout.start` marks a new account's page: `seenLayout` adds the filled blocks without storing them, `AddBlocks` offers the rest, `settleHomeLayout` drops the mark when the user customizes.
- `src/components/shell/all-sections-sheet.tsx` `AllSectionsSheet`, `useAllSections`, `hubTiles`: the phone's one sheet of sections, opened by More in the tab bar and by All sections in the chat's Menu. It took the place of the Menu's own Go to tiles (#511) in 4.225.0. `hubTiles` leaves out what the tab bar already holds, except in a chat, where there is no tab bar.
- `src/components/shell/hubs.ts` `HUBS`, `hubItem`, `openHubItem`: the four groups and their tiles, one list for the desktop rail and the sheet, and what a press on a tile does.
- `src/components/shell/sections.ts` `itemActive`, `prepareItem`: which rail or sheet item is current, and the board or tab a link item (Agents, DM) opens; the rail and the phone sheet both use them.
- `src/lib/world-nav.ts` `useWorldTop`, `writeWorldTop`: the World section's Chats | Worlds | DM switch, shared with the hub tiles (session storage).
- `src/components/shell/section-page.tsx` `SectionPage`: page title row.
- `src/components/shell/master-detail.tsx` `MasterDetail`: two panes. `onCompact` tells a view that only one shows (Roleplay settings then puts search results in the list).
- `src/components/shell/mobile-tab-bar.tsx` `MobileTabBar`: phone tabs; More opens `all-sections-sheet.tsx`, the rail's four groups from `hubs.ts` as coloured tiles. The chat's phone menu ends with Home and the same sheet.
- `src/components/guide/place-help.tsx` `PlaceHelp`: the "?" in a section's title (what is here, show step by step, the whole Help). Only the first chat's tour starts by itself. Help's first page: `help-list.tsx` with the five cards of `src/lib/help-quick.ts`.
- `src/components/shell/rail-hues.ts` `RAIL_HUES`: icon tints.
- `src/components/shell/inbox.tsx` `InboxDrawer`: needs-you inbox.
- `src/lib/store.ts` `navigate`: section and chat navigation; `setView` picks page or drawer. On phones, drawers open only over a chat.
- `src/lib/store.ts` `DRAWER_VIEWS`: sections that may be drawers.
- `src/hooks/use-back-close.ts` `useBackClose`: phone back gesture.
- `src/components/theme-applier.tsx` `ThemeApplier`: palette, light/dark class, UI scale.
- `src/lib/i18n.ts` `DICTIONARIES`: the en and uk tables.
- `src/lib/shell-bridge.ts` `onShellView`: outer shell opens Settings.
- **The top of Characters** (#703): `src/components/views/characters-view.tsx`; the Filter popup and the chips of what is picked: `src/components/views/characters-filter.tsx` (`tagsToShow`: chosen when it opened, then the most used); the folder row: `src/components/views/characters-list-parts.tsx` `FolderStrip`. The delete dialog, shared with the card editor: `src/components/character/delete-card-dialog.tsx`.
- **Tags that differ only in letter case** (#712): `src/lib/tag-twins.ts` `tagTwins`, `mergedTags`, `mergedRecords` (pure), `src/components/tags/tag-twins.tsx` `TagTwinsBlock` at the top of the tag manager, for characters and personas; `src/lib/save-in-turn.ts` `saveInTurn` saves four cards at a time and stops at the first failure. Only `tags` is sent, so a card held as a summary is safe.
- **The top of the card editor** (#703): `src/components/views/character-editor.tsx`, everything but Chat in `src/components/character/card-actions.tsx`, drawn with `src/components/ui/action-tile.tsx` (also the "+" of the lorebook list). The seven tabs and their parts: `src/lib/editor-tabs.ts`; `more` still opens Advanced for old links. Order, pins and side tabs stay in localStorage `rp.character-editor-tabs`; names of the old tabs in it are ignored.

## Sections
| id | label key | group | opens |
|---|---|---|---|
| home | nav.home | 0 | `HomeView` |
| chats | nav.chats | 0 | `ChatsView` |
| characters | nav.characters | 1 | `CharactersView mode="characters"` |
| groups | nav.groups | 1 | `CharactersView mode="groups"` |
| marketplace | nav.marketplace | 1 | `MarketplaceView` |
| personas | nav.personas | 1 | `PersonasView` |
| lorebooks | nav.lorebooks | 2 | `LorebooksView` |
| litopys (Library) | nav.litopys | 2 | `LitopysView`, in `library/` |
| canvas | nav.canvas | 2 | `CanvasView`, in `canvas/` |
| canvas, id `agents` | nav.agents | 2 | `CanvasView`, board `agents` (a link) |
| world, id `worlds` | nav.worlds | 1 | `WorldView`, tab `worlds` |
| world, id `chat-worlds` | nav.chatWorlds | 2 | `WorldView`, tab `chats` |
| world, id `dm` | nav.gameMaster | 3 | `WorldView`, tab `dm` (a link, #183); its count is the DM Memory proposals waiting (`useMemoryOverview`) |
| models | nav.models | none | the model choice per task |
| presets | nav.presets | 3 | `PresetsView` |
| quickreplies (Shortcuts) | nav.quickreplies | 4 | `QuickRepliesView` |
| extensions (Tools) | nav.extensions | 4 | `ExtensionsView` |
| settings (Roleplay settings) | nav.settings | none | `SettingsView`; off the rail |

## The chat screen's panels
All in src/components/chat/; `chat-view.tsx` mounts the screen.
- `agent-block.tsx`: one agent write, as a line.
- `agent-grid.tsx`: agent grid widget.
- `agent-html.tsx`: agent html widget, sealed.
- `agent-issue.tsx`: one checker finding.
- `agent-notes-switch.tsx`: notes switch for all agents.
- `agent-notes.tsx`: agent notes under a reply.
- `agent-own-limits.tsx`: one agent's limits.
- `agent-panels.tsx`: where an agent panel sits.
- `agent-permissions.tsx`: one agent's permissions.
- `agents-panel.tsx`: data hook for a chat's agents.
- `archived-banner.tsx`: archived-chat band.
- `attachment-gallery.tsx`: attachment thumbnails.
- `avatar-menu.tsx`: portrait menu.
- `backstage-menu.tsx`: the rows of "Set up" (it was Backstage, then Editors) in the chat header and the phone menu block (`BackstageButton`, `BackstagePhoneBlock`, `useBackstageRows`); each row opens a section drawer on this chat's object.
- `carries-panel.tsx`: What this chat carries: one row and switch per part (habits, portrait, persona and world memory, recollections, backstory, Litopys, Dashboard, Said, World DM, note).
- `carries-growth.tsx`: the Growth blocks in this chat rows.
- `changes-button.tsx` `ChangesButton`: the button with a number under the newest reply and its popup of changes (`lib/dash-changes.ts` `sinceChanges`, `noticedThisTurn`). `dashboard/dash-live-line.tsx` shows a line only while updating, failed or stale, and keeps a pinned log at its end when a state lands.
- `chat-css-sheet.tsx`: per-chat CSS examples.
- `chat-details.tsx`: context ring, details button.
- `chat-filters.tsx`: persona and character selects.
- `chat-log-import-dialog.tsx`: import a text log.
- `chat-preview-text.tsx`: message text as shown.
- `chat-quick-bar.tsx`: header pill (preset/persona/model).
- `chat-tools.tsx`: story tools menu and `ChatToolTiles`.
- `composer-resize.tsx`: `useComposerCap`, `ComposerGrip`, the message box height limit (localStorage `rp.composer.max`).
- `menu-tile.tsx`: `MenuTile`, one coloured tile of the phone Menu; with `sections` it opens a `ColorMenu` popup.
- `chat-view.tsx`: the chat screen, `ChatView`.
- `composer-autocomplete.tsx`: macro autocomplete.
- `composer.tsx`: message input, `Composer`.
- `convert-to-group-dialog.tsx`: chat to group.
- `create-group-dialog.tsx`: create a group.
- `dice-note.tsx`: `RollMark`, the marks of a roll (dice: the action, heart: closeness, globe: the world), pressed for the reasons.
- `dice-pick.tsx`: the dice button by the message box, its row in the "+" menu on a phone and the chip above the field.
- `dice-toss.tsx`: `DiceToss`, the dice tumbling above the composer while a reply is written (#501); mounted in `chat-view.tsx` with `active={isStreaming}`, shown only where the chat shows its rolls (`diceShow`); `freshRolls` picks the rolls of the reply from the roll log (polled at 0.6, 1.6, 3.5 s after the stream starts).
- `direction-chips.tsx`: stage directions as chips.
- `effective-params.tsx`: temperature, output, reasoning.
- `expanded-editor.tsx`: full-height writing surface.
- `expression-panel.tsx`: expressions.
- `field-variant-picker.tsx`: fields with alternates.
- `fired-panel.tsx`: "What fired" panel.
- `fired-tabs.tsx`: its tabs.
- `gallery-dialog.tsx`: characters gallery.
- `group-member-bar.tsx`: group member bar.
- `header-tint.ts`: `headerTint`, header buttons.
- `help-dialog.tsx`: /help reference.
- `image-gen-dialog.tsx`: image generation.
- `leak-note.tsx`: secret-knowledge note.
- `manage-chats-dialog.tsx`: manage chats.
- `message-row.tsx`: one message, `MessageRow`.
- `new-chat-step.tsx`: step before a chat starts: the player's name while the persona is still "You" (`src/lib/new-chat.ts`), everything optional in one fold. "New chat" on Chats opens `src/components/chats/new-chat-picker.tsx`; its tiles are `character-picker.tsx`, shared with New group.
- `chat-header-title.tsx`: the title (opens rename), the "2 of 3" chip, the rename and delete dialogs. Header groups keep their old ids (`chat.story-tools` is Story, `chat.backstage` is Set up); pins of removed doubles move through `src/lib/header-pins.ts`. The model that will answer: `src/lib/reply-model.ts` `replyRef` (the chosen one, else the first offered; helpers have no such fallback).
- `message-menu.tsx`: the More menu of a message, a dropdown or a bottom sheet; the groups come from `src/lib/message-actions.ts`.
- `author-note.tsx`: the note window; the three steps over depth, role and frequency: `src/lib/author-note.ts`. `group-empty.tsx`: a group chat without messages.
- `opening-hint.tsx`: greeting hint, continued stories.
- `pending-reply.tsx`: reply before its first word.
- `pov-menu.tsx`: continue from one view.
- `preset-choices.tsx`: preset picks hook.
- `preset-note.tsx`: transcript line on preset change.
- `preset-panel.tsx`: chat's Preset panel.
- `prompt-peek-dialog.tsx`: assembled prompt preview.
- `prompt-sources.tsx`: sources in the peek.
- `qr-bar.tsx`: quick-reply chips.
- `regenerate-hint-dialog.tsx`: regenerate with a hint.
- `request-size.tsx`: request-size button.
- `scene-heading.tsx`: story time of a scene.
- `scene-mark-dialog.tsx`: sets messages apart as a scene.
- `story-nudge.tsx`: "Story, move" chip.
- `use-avatar-extra.ts`: side portrait space.
- `voice-colors-dialog.tsx`: per-character colours.
- `window-unknown-note.tsx`: unknown window note.
- `world-sheet.tsx`: World DM sheet.

Dashboard: `src/components/dashboard/dash-mount.tsx` (`DashStripMount`, `DashPhoneMount`). Both also answer the store counter `dashSettingsOpen` (`openDashSettings`, the Backstage menu's row) by opening the settings view directly.

Backstage (#448): `src/lib/backstage-targets.ts` (`backstageTargets`, pure, which rows a chat gets), `src/lib/backstage-tone.ts` (`BACKSTAGE_SURFACE`, a fill mixed from `--popover` and `--primary`, so themes follow), `src/components/shell/backstage-chip.tsx` (`BackstageChip`). `SectionDrawer` gives a drawer of a `backstage` section the surface and the chip; the Dashboard settings sheet does the same. Characters, Groups and Personas are `playbill`, so their drawers keep the Stage tone even when the curtain opens a card.

## Settings tabs and Library tabs
- Roleplay settings, `src/components/views/settings-view.tsx` with the sections, their groups and the search words in `src/lib/settings-index.ts` (`SETTINGS_SECTIONS`, `CONTROL_SECTIONS`, `searchSettings`): appearance, chat, streaming, studio-import, data, guide. Appearance is its own page, `src/components/settings/look-page.tsx` (`LookPage`): blocks with Defaults and Undo, a chat sample made of the chat's own classes, text colours and CSS folded. `settingsPlace` maps the old names (themes, prose, custom-css) to it. A new setting goes into that table with words in English and Ukrainian, or the search does not find it. Models are chosen only in `src/components/settings/models-hub.tsx`; the old section ids `card-tasks` and `helper-models` open it (`setSettingsSection`).
- Library, `src/components/library/litopys-view.tsx` (`ModeSwitch`): overview, ledger.
- Library Ledger, `src/components/library/ledger.tsx` (`TAB_IDS`): chapters, facts, turns, proposals, habits, activity, settings.
- Dashboard, `src/components/dashboard/dash-tabs.tsx` (`DashTabId`): person, here, quests, notes, history.

## Play-like vs settings-like
Judged by what each section opens. World is placed by its head.

| Play-like (what the reader sees) | Settings-like (how the story is made) |
|---|---|
| Home | Characters |
| Chats | Groups |
| Library, Overview tab | Marketplace |
| | Personas |
| | Lorebooks |
| | Library, Ledger tab |
| | Canvas and Agents |
| | World (head opens World settings) |
| | Presets |
| | Shortcuts |
| | Tools |
| | Roleplay settings |

## Themes and tokens
- Built-in presets (`src/lib/seed.ts`): Vertep (default), Void, Charcoal, Daylight.
- `ThemeApplier` writes palette variables on `<html>`, clearing them when no preset matches; `--cta` uses `legibleFill`.
- Background luminance sets `settings.themeMode` and the `dark`/`light` class.
- `src/globals.css` `:root` holds light tokens, `.dark` dark ones. `src/shadcn-theme.css` holds keyframes and variants, no colour tokens.

## Shared UI pieces and the state of docs/UI-CATALOG.md
Files in src/components/ui/:
- `alert-dialog.tsx`: confirm dialog.
- `avatar.tsx`: avatar.
- `badge.tsx`: Badge.
- `button.tsx`: Button.
- `card.tsx`: card, "rows" variant.
- `checkbox.tsx`: checkbox.
- `collapsible.tsx`: bare collapsible.
- `color-menu.tsx`: `ColorMenu`, a popup of actions grouped by colour (the chat's ⋮, + and phone Menu popups).
- `layout-grid.tsx`: `LayoutGrid`, `useLayoutMode`, `LayoutBar`: blocks dragged and resized with the mouse, snap or free (localStorage `vertep.layout.v2.<id>`); `src/lib/layout-history.ts` gives Step back, Undo changes and Default.
- `tab-blocks.tsx`: `TabBlocks`: an editor tab made of those blocks.
- `sortable-row.tsx`: `SortableRow`: header buttons dragged in a row, with dividers.
- `search-select.tsx`: `SearchSelect`.
- `window-tools.tsx`: `WindowTools`, the buttons of a window's title bar.
- `command.tsx`: command list.
- `confirm.tsx`: `useConfirm`.
- `dialog.tsx`: dialog.
- `dropdown-menu.tsx`: dropdown menu.
- `empty.tsx`: empty state.
- `error-boundary.tsx`: `ErrorBoundary`.
- `field.tsx`: form field.
- `fold.tsx`: `Fold`, settings block.
- `image-viewer.tsx`: image overlay.
- `info-tip.tsx`: (i) popover.
- `input-group.tsx`: input with addons.
- `input.tsx`: Input.
- `label.tsx`: Label.
- `marquee-text.tsx`: `MarqueeText`.
- `pager.tsx`: `Pager`.
- `popover.tsx`: popover.
- `scroll-area.tsx`: ScrollArea.
- `scroll-strip.tsx`: strip with fades.
- `section.tsx`: `Section`, `Chip`.
- `select.tsx`: select.
- `separator.tsx`: Separator.
- `setting-row.tsx`: `SettingRow`.
- `sheet.tsx`: Sheet, `sheetClasses`.
- `slider.tsx`: Slider.
- `sonner.tsx`: Toaster.
- The chat's coloured notices (#420, #450): `src/lib/proposal-toasts.tsx` `checkChatProposals` (chat open, 6 s after a reply, every minute) reads portrait blocks, habits and quest proposals and toasts each kind once (`proposal-core.ts`, seen list in `attention.ts`). It also calls `checkGrowthCues` (`src/lib/growth-cue.tsx`, pure part `growth-cue-core.ts`): a blue notice "The story may have changed X" with Update portrait (the hand button's call) when Litopys has a new turning point, a Dashboard relation class moved, or a pivotal event came (once in 8 replies). It asks no model itself. Its memory of what was told lives in localStorage `rp.growthcue.<chatId>` (this browser only); the first look at a chat only fills it. A group's cue goes to the member whose card name matches, a one-card chat to its card. A missed notice has no Inbox row.
- `switch.tsx`: Switch.
- `tabs.tsx`: Tabs.
- `textarea.tsx`: Textarea.
- `toggle-chip.tsx`: `ToggleChip`.
- `tone.ts`: `TONES`.
- `tooltip.tsx`: Tooltip.

docs/UI-CATALOG.md (lines 1 to 80 read): status "not built", building waits. Stale: `ui/fold.tsx`, `ui/section.tsx`, `ui/setting-row.tsx` and `ui/tone.ts` now exist. 
## Languages
- Where: `src/lib/i18n.ts`. No locales folder. `test/ui-no-literals.test.ts` walks every `src/**/*.tsx` and fails on hard-written English.
- How many: two, `Lang = 'en' | 'uk'`, 10,959 keys each.
- Adding a string: add the key to `en` and `uk` (`uk` is `Record<MsgKey, string>`, so typecheck catches a gap). Read with `useT()` in a component; a plain `t('key')` uses the module's current language, which `useT` sets from the app's setting on every render (before 4.170.0 it was never set and followed the browser, #340). The function it returns, and `useRelativeTime`'s, is the same one until the language changes, so it may stand in a hook's dependencies. It used to be new on every render: an effect that reported to its parent and depended on it looped and closed the Soul tab with "Maximum update depth exceeded" (4.210.0 to 4.226.0; `test/rp-soul-side.test.tsx`).
- Language choice: `resolveLanguage`; `store.ts` follows the shell locale until the user picks.

## If you change X, also touch Y
- Any look or layout: `.claude/skills/ui-design/references/roleplay-vertep.md` (engine repo) says how it is built and what the owner decided.
- Add a section: `SECTIONS` in `sections.ts`, `ViewKey` in `store.ts`, `renderView`, `RAIL_HUES`, `DRAWER_VIEWS` if a drawer, `HUBS` in `hubs.ts` with its `nav.hub.<id>` line, and both languages.
- Colours: `cta` acts (button, tick, slider, link), an open tab is tonal, `primary` is the brand only (`test/ui-colour-roles.test.ts` lists its places), `destructive` is deletion and errors (`docs/UI-CATALOG.md` 2.4). Text is 12 px or larger; `test/type-scale.test.ts` counts the hand-written sizes, and its number only goes down.
- Add a settings tab: `SECTIONS` or `navItems` in `settings-view.tsx`.
- Change a palette token: `globals.css` `:root` and `.dark`, and `ThemeApplier`'s key list.
- Add or move a section between tiers: `tier` in `sections.ts` (the drawer tone and chip follow it); add a row to the Backstage menu in `backstage-targets.ts` and `useBackstageRows`.
- Change Dashboard tabs: `DashTabId`, `TONE_TAB` (`dash-common.tsx`).
- Change Canvas boards: `CanvasBoardKey` (`src/lib/canvas-board.ts`) and the Agents item.
- Add a link item to a section's view (like Agents or DM): `board` or `worldTop` on the item, `itemActive` and `prepareItem` in `sections.ts`, `isLinkItem` (keeps it out of `sectionsFor`).

## Traps
- `useIsMobile` and `sm:`/`lg:` follow the browser's width, not a window's: half a screen is about 600 px. Inside a window use container queries or `MasterDetail`'s `onCompact` (#650).
- `settings` has group `'none'`; Home's Settings button and the Game setup hub open it.
- A window's DOM order is fixed (`[...path].sort()`): reordering it would remount what is inside.
- Layouts, panes, windows and the dock live in this browser only (`vertep.*` keys).
- Two arrays are named `SECTIONS`: `sections.ts` and `settings-view.tsx`.
- Agents and Canvas share the key `canvas`; titles come from `sectionItemOf(key, board)`, so the Agents board reads "Agents".
- In a phone drawer `SectionPage` adds no title: a view needs its own `PaneTitle` there (Canvas has one in `CanvasView`; Settings has none).
- DM and World share the key `world`; the drawer and page keep the title "World" on the DM tab (`sectionItemOf` has no tab argument). A rail click on World or DM switches the tab without the World view's unsaved-profile guard.
- `ViewKey` also holds `connections` (shows Home) and `chat`; neither is in `SECTIONS`.
- On desktop a persisted section view becomes a drawer over Home; `drawer` is not persisted.
- Provider names of speech and the like (`tts.*`) are translated on the screen; the stored value stays English.
- `ThemeApplier`'s doc comment sits above `PROSE_FONTS`, not the component.

- Chats are never deleted at start-up any more. A chat without a line of the player's is "not started" (`src/lib/chat-list.ts` `isNotStarted`); the engine plugin reports `hasUser: true` for a chat it cannot read, so that such a chat is not offered for deletion.
- `test/ui-no-literals.test.ts` checks every screen; a proper name that stays English goes into its `ALLOWED` set. Texts of the built-in plugins (manifest name, description, Tools panel) are shown through `src/lib/plugin-text.ts` `pluginText`, which finds the `pt.*` key by the English text; `test/rp-plugin-text.test.ts` fails when one has no key.

## Tests that guard it
`test/rp-i18n.test.ts`, `test/rp-dm-rail-link.test.ts`, `test/rp-shell-view.test.ts`, `test/rp-windows.test.ts`, `test/rp-layout-history.test.ts`, `test/ui-mobile-tab-bar.test.tsx`, `test/rp-themes.test.ts`, `test/rp-legible-fill.test.ts`, `test/rp-chat-header-tint.test.ts`, `test/ui-sheet-width.test.ts`, `test/ui-fold.test.tsx`, `test/ui-section.test.tsx`, `test/ui-setting-row.test.tsx`, `test/type-scale.test.ts`. No test imports `app-shell`, `use-back-close` or `inbox`.

## Not verified
- How the outer shell's theme reaches the app (`shell-bridge.ts` has no theme call).
- Whether `CanvasView` titles the Agents board itself.
- Most of `use-back-close.ts` and `inbox.tsx`; the 1024 px Dashboard switch (comments only); the rest of `docs/UI-CATALOG.md`.
- One-liners for files with no header comment were inferred from names.