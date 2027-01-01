# Change with Molfar: the look of a chat, a layout, a theme

Verified at: roleplay da3bdc3d (branch `claude/look-helper-630`, not in `main` yet)

## What it does
- A small window takes a wish in words ("warmer dialogue", "put this block away") or a ready example, shows the result on the screen at once, and keeps it only on a press.
- Three places to keep it: this chat, this part of the app on this device, or a new colour theme. Only the places that can store something from where the window was opened are offered.
- A proposal is a short list of typed changes out of one table. Never CSS, a selector, an address, a script or a storage key; one wrong item rejects it whole.

## Owners
- `src/lib/look/pack.js` `LK_TOKENS`, `LK_SIZES`, `LK_FONTS`, `LK_BASES`, `LK_CHAT_BLOCKS`, `LK_VIEWS`, `LK_OPS`: the table of what may change, and where. `lkCaps`: what can be changed here now, with the values in force. `lkValidate`: the one validator. `LK_SYSTEM`, `lkMessage`, `lkCleanReply`: what a model is asked and how its answer is read. Plain JS, no imports.
- `scripts/sync-look.ts` pastes the pack into the plugin. `src/lib/look/ops.ts`, `src/lib/look/validate.ts`: types and typed doors to it.
- `src/lib/look/apply.ts` `diffOf`, `applyDiff`, `undoDiff`: a look as flat values, so a change and its undo touch only the values that are still as they were left; `chatAfter`, `layoutAfter`, `themeAfter`, `newThemeOf`.
- `src/lib/look/palette.ts` `paletteVars`, `colorsInForce`, `chatColorVars`: theme colours to CSS variables, for the renderer and the preview alike.
- `src/lib/look/contrast.ts` `contrastOf`, `fixContrast`: text against the backgrounds it stands on, and the nearest readable colour.
- `src/lib/look/capabilities.ts` `scopesOf`, `capsOf`; `src/lib/look/examples.ts` `examplesFor`, `isBareHide`; `src/lib/look/review.ts` `reviewOf`, `readable`: what is offered, the ready examples, before and after.
- `src/lib/look/preview.ts` `useLookPreview` (in memory), `useChatLook`, `useHiddenHere`, and `useLookPlaces`: which layouts and chat blocks are on the screen now.
- `src/lib/look/commit.ts` `keepChat`, `keepLayout`, `keepTheme`, `takeBack`, `keepReset`, `restoreHidden`: the only writers.
- `src/lib/look/api.ts` `proposeLook`, `fetchLookModel`. `src/lib/molfar/helper-run.ts` `createHelperRun`, `useHelperRun`: one call at a time, a time limit, late answers dropped.
- `src/components/molfar/helper-dialog.tsx` `HelperDialog`: the window, without anything about looks, for other helpers of this kind. `src/components/molfar/look-helper.tsx`: this helper. `src/components/molfar/look-button.tsx`, `src/components/molfar/hidden-row.tsx`: the way in and the way back.
- `plugins/look/plugin.js` `lookModel`, `readReply`, `proposeRoute`: `GET /look/model`, `POST /look/propose`.
- `plugins/engine/plugin.js` `cleanLookMeta`: the chat's stored look.

## Reads and writes
- This chat: `look` in `chats/<id>.meta.json` (`docs/DATA-FORMATS.md`, "Chat look"). A branch copies it; a continued chat does not; a backup carries it with the rest of the meta.
- Device layout: an optional `hidden` list, the order and the folds in the browser's `vertep.layout.v2.<screen>`. Not under `data/`.
- New theme: an entry of `themes` in `library.json`, then `ui.activeThemeId`. When the theme sets the dialogue or narration colour, the user's own `quoteColor` or `italicsColor` is switched off and named in the list; Undo puts it back.
- A preview writes nothing.

## When a model is called
Only on "Suggest a change", one call a press. The model for background tasks when one is set, else the app's default; with neither the engine takes the first it offers. Ready examples, "Hide a block…", "Make it readable", a bare "remove this", Undo, Reset and Restore hidden call nothing.

## Flow
1. The window opens over the place it was called from. `capsOf` lists what can be changed there with the values in force.
2. A request goes to the plugin as `{ task, request, caps }`. The plugin trusts the task id alone: it builds `caps` again from its own table, adds its own instruction and calls.
3. The reply is one of four: a proposal, a question with choices, "this is kept in another place", or "cannot be done". Anything else is a format error and nothing of it is used.
4. `reviewOf` validates against what can be changed now, works out before and after and the contrast; `useLookPreview` paints it.
5. Apply lays the accepted differences over what is stored at that moment. A value changed by hand meanwhile is left alone and counted.
6. Cancel, Escape and closing clear the preview; the keyboard goes back to the button that opened the window.

## What reaches the prompt
The request (400 characters at most) and the list: names of colours, sizes, fonts and blocks with their present values. No message, card, name, title, user-made theme's name or CSS. Nothing of it is part of a story request.

## If you change X, also touch Y
- The pack: run `bun scripts/sync-look.ts`.
- A block added to a `LayoutGrid`: a row in `LK_VIEWS`. A block that can be hidden in one chat: `LK_CHAT_BLOCKS`, `cleanLookMeta`, a `look.block.*` text, and the component asks `useHiddenHere`.
- A theme, a font or a slider's range: `LK_BASES`, `LK_FONTS`, `LK_SIZES`.
- How a theme becomes variables: only `paletteVars`.
- The names of buttons: the guide page `look`, the help article `kb.look-helper`.

## Traps
- A grid that is previewing must not store what it shows: `layout-grid.tsx` returns early from its own change handler.
- Hiding must not stop what works behind the block. The map's route tracker and the sensor stay mounted; only the drawing depends on the flag.
- Variables set on the chat's root are inline, so they win over a `:root` rule in Chat CSS.
- A chat has text colours only. A page colour of its own would fight the dark or light class of the whole app.
- Sizes and fonts are not part of a theme, so "larger text" for every chat is not something a new theme can keep: the sliders in Appearance do that.
- The window does not dim the page. A component that closes on an outside press closes under it unless it stands on the dialog stack.

## Tests that guard it
- Roleplay `test/rp-look.test.ts` (validator, tables against the real grids, fonts and themes, diff and undo, contrast, examples), `test/rp-look-plugin.test.ts` (the copy, one call, what is sent, malformed answers), `test/rp-look-keep.test.ts` (chat isolation, each place writes its own storage, failed saves, late answers).
- `look-check.mjs` in the browser check: the whole flow with a stand-in model, desktop and 390 px, both languages.

## Not verified
- The quality of proposals with a real model.
- A real phone, and browsers other than the one the check uses.
- Restoring a backup with a chat's `look` in it was read in the code, not run.
