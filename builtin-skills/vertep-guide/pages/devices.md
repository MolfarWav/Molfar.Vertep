# Devices, sync and backups

How to use Molfar Vertep on a phone, carry your stories between devices, install it like an app and move to a new computer. Not sure which of these you need? Start with [[moving]].

## Opening it from a phone

In Settings, Server, "Allow other devices on my network" lets a phone or another computer on the same network open Molfar Vertep. A QR code shows the address; scan it with the phone's camera. Every account still needs its password. Phones only allow the microphone and installing as an app over HTTPS, so for those you switch on "Use HTTPS" in the same section. These sections are visible to the administrator.

## Install it as an app

"Install app" in the account menu puts Molfar Vertep on your home screen or in your computer's app list. It then opens in its own window, without the browser's bar, but the browser still runs underneath. On a computer there is also a program that needs no browser: [[desktop-app]]. On an iPhone it shows where Safari keeps it: Share, then Add to Home Screen. A phone that opens your computer at an http address needs https first, and the dialog explains how. An open app also has "Fullscreen", which opens it in its own browser tab that you can install.

## Sync

"Sync devices" in the account menu, or Settings, Sync. Sign in with Google once on each device. When you stop playing, press "Push"; on the other device press "Pull" and go on. After the first time only what changed travels. Which embeddings model a device uses (Settings, Memory) is not synced: each device keeps its own choice.

- You choose what travels: apps and their data, Molfar's chats and projects, pictures, sound and video, and API keys with MCP settings. Keys travel only if you switch them on, locked with a passphrase you type on each device.
- If the same thing changed on both devices, you choose which version to keep. The list is sorted by app (Roleplay, Social, Molfar and the engine's own settings), and under each into closed folders: Chats, Presets, Lorebooks, World and so on. "Mine" or "Synced" on a folder answers everything in it; open a folder to answer one by one. "Keep mine" and "Take the synced one" at the top answer everything at once. The version you do not keep is saved for 30 days.
- A Roleplay chat is one choice. Its World, Dashboard and memory go with it, and the line under the chat says which of them the choice covers. So you never end up with the messages from one device and the World from the other.
- An app's code always stays whole. If you updated an app to different versions on two devices, the newer version is kept without a question. If its code was edited by hand on one of them, there is one question under "App code", and it names both versions. Update Molfar Vertep on every device for this: when the other device pushed from an older engine, you get the question too, so take the newer version.
- Files that Roleplay and Social write for themselves (counters, timers, lists they build again) are not asked about. The newer version wins, and the list says how many were settled that way.
- There is also a "Folder" option for a synced folder (Syncthing, Google Drive for desktop) or a USB stick.

## Backup

Settings, Backup exports your whole profile: apps with their data, Molfar's memory and chats. Press "Export profile". Add a password to include your API keys, encrypted; without one the backup has no keys and you enter them again. Import first shows what is inside. When you press "Replace my profile", your current profile is saved before it is replaced.

One backup file holds a profile of up to 512 MB. For a larger one, and to move back and forth often, use Sync.

## One app only

An app's details on the start page have "Export app", which makes a backup file of just that app. "Import app" brings such a file in. See [[apps]].

See also [[settings]].
