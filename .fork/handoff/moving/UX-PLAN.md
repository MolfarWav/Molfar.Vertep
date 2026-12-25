# Moving chats and playing on a phone: the UI plan (2026-12-25)

The owner's point: a person who was not told how will not find it. Today a first start never asks whether there are chats somewhere else, Sync and Backup sit in two settings tabs, and the phone is a switch in the Server tab.

Measured first (two throwaway engines, an invented profile of 700 MB): Backup refuses it (over 512 MB), Sync through a folder carries all 658 files unchanged in 31 s + 16 s and asks nothing on a fresh copy. So Sync is the way we recommend, Backup is a file to keep.

## 1. One dialog that asks what the person wants
"Phone and other devices", `client/src/moving.tsx`, on the shell's `Dialog`. Not a new way to move: it picks one of the existing ones and opens it.
- Row 1, "On my phone, while this computer is on": nothing to move, the same chats. Button: opens Settings, Server (QR code).
- Row 2, "On my phone, without the computer": the Android app, then Sync. An iPhone only has row 1.
- Row 3, "Move to another computer or another copy": Sync, four steps.
- Row 4, "Bring my chats here": the same from the other end; first when opened from the welcome screen.
One row is open at a time; closed it shows its one-line answer.

Where it opens from:
- Account menu, under "Sync devices" (daily push and pull stay one click away).
- The welcome screen of an empty copy: "I already have chats on another device".
- Settings, Sync (not connected yet) and Backup (always; and in the message when a profile is too large).

Left out: a wizard that runs the sync itself (two devices are needed; the Sync tab already shows progress and choices).

## 2. The desktop app opens the chats that are already on this computer
A copy started with `Molfar-Vertep.bat` keeps its data in its own folder.
- First start, no account yet, and the launcher's folder has accounts: a question with that folder, "Open these chats" (default) or "Start empty". Nothing is copied.
- Menu of the icon: "Folder with my chats…" shows the folder, lets the person choose another or go back to the usual one.
- States: the folder is gone (says so, asks; never makes an empty copy in its place), no Molfar Vertep in the chosen folder (says so), the engine does not start there (the error offers the usual folder), the launcher is running there (its engine is used, as today).

## 3. Guide
A page "Move your chats, play on a phone" that starts from the same questions; the pages about devices, the desktop app and first steps point to it.
