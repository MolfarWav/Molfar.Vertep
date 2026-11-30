Where: Roleplay, World > Worlds (saved worlds) vs World > Chats.

A saved world shows 3 sub-tabs (Details, World book, Places) and hides the world book behind a spoiler gate. A chat's World tab has 6 (Overview, Places, World book, Start, Backgrounds, Runs). A saved world has no DM settings, no events deck, no cast deck, no opening, no rebuild, and fronts (factions with clocks) cannot be edited anywhere, in a chat or a world.

Plan: `.fork/handoff/world-builder/PLAN.md`.

Phases
1. Server: one target resolver (`{ chatId } | { worldId }`) for settings, deck, cast, opening.
2. Builder screen: the chat's tabs over a world (Overview, World book, Places, Start, Backgrounds, Details), no spoiler gate.
3. Fronts editor and deck cards editor, chat and builder.
4. World book records get lorebook abilities (owner picked): secondary keys with logic, scene filter, stays on once mentioned (latch, sticky), priority, folders, a "what fires for this text and scene" test box. Left for later: by-meaning, chance, position and depth.

Decided 2026-11-30 by the owner: same tabs over a world (no second UI), fronts editor for both, gate removed for the builder, the list above.
