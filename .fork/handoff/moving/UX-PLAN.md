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

## 2. The desktop app moves in the chats that are already on this computer
Changed on 2026-12-26 by the owner: working with the launcher's folder in place ("chats there, the app here") is confusing. The chats move into the app and leave the old place.
- First start, no chats yet, and the launcher's folder has an account: "Move your chats into this app?" with the folder and what will happen; "Move my chats" (default) or "Start empty".
- Where the chats go is the person's choice (the owner, 2026-12-26: not C: when they live on D:). The Windows installer has one question, the folder; it holds the program, the chats and everything the app writes, and its page says so. The question about moving names both places, from and to.
- Progress (the owner, 2026-12-26: nothing showed how fast it goes): a bar, per cent, size and files done of all, speed and time left while files are copied; a moving bar, what is going on and the time so far where there is no number. A held folder: "Try again" and "Cancel", the question is not asked anew.
- Menu of the icon: "Move chats here from another copy…": pick a folder, the same question, the same move.
- States: the other copy is running (asks to stop it), progress in per cent, not enough room (both numbers), a file written meanwhile, a folder held open, a cut in the middle (goes on at the next start), a newer data format ("Put the chats back"), the app has chats already (put aside, the place is shown), done (what happened to the old copy).
- The launcher afterwards opens the same chats, so the old shortcut is no dead end.

## 3. Guide
A page "Move your chats, play on a phone" that starts from the same questions; the pages about devices, the desktop app and first steps point to it.
