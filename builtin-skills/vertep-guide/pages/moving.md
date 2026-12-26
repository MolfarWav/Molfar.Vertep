# Move your chats and play on a phone

Which way to choose when you want your chats on a phone, on another computer or in another copy of Molfar Vertep. The same questions are in the account menu, "Phone and other devices".

## Which way do I need?

- **Play on a phone, the computer stays on:** Open the computer's Molfar Vertep on the phone. Nothing is moved.
- **Play on an Android phone without the computer:** Install the Android app, then use Sync.
- **Move to another computer:** Use Sync.
- **Go from `Molfar-Vertep.bat` to the desktop app:** The desktop app moves your chats into itself.
- **Keep a copy in case something breaks:** Export a backup file.

## On a phone, while the computer is on

1. On the computer, open Settings, "Server" and switch on "Allow other devices on my network". A QR code appears.
2. Point the phone's camera at the code. Both must be on the same Wi-Fi.
3. Sign in with the same name and password.

These are the same chats, so what you write on the phone is on the computer at once. This also works on an iPhone. When the computer sleeps or Molfar Vertep is stopped, the phone cannot reach it.

## On an Android phone, without the computer

1. On the phone, install the Android app: the `.apk` file on the releases page on GitHub. Create an account in it.
2. On the computer, open "Sync devices" in the account menu, sign in with Google and press "Push".
3. On the phone, open "Sync devices", sign in with the same Google account and press "Pull".

From then on press "Push" where you stop and "Pull" where you go on. There is no app for iPhone.

## To another computer, or another copy on this one

1. In the old copy, open "Sync devices" and sign in with Google. Without Google, choose a folder that both copies can open: a USB stick or a shared folder.
2. To take your API keys too, switch them on under "What travels" and set a passphrase. Otherwise you enter the keys again.
3. Press "Push" and wait until it is done.
4. In the new copy, create an account and open "I already have chats somewhere else" on the welcome screen. Connect the same Google account or folder and press "Pull".

Do step 4 before you install apps in the new copy: then it asks you nothing. If it asks which version to keep, choose "Take the synced one". The old copy keeps everything. After the move each copy has its own new chats until you sync again.

## From Molfar-Vertep.bat to the desktop app

On its first start the desktop app finds the copy you start with `Molfar-Vertep.bat` and offers to move its chats. Stop that copy first, then choose "Move my chats". Your account, chats, characters, apps, settings and keys move into the app. They go to the folder you chose when you installed the app. With many chats this can take several minutes, longest when the folder is on another disk. The window shows how far it is.

The app checks every file and opens the chats in the new place. Only then it clears the old one. If that was on another disk, the old copy goes to the Recycle Bin as a folder named "Molfar Vertep old chats". Empty the bin once you see that everything is there. If something goes wrong on the way, your chats stay where they were.

After the move `Molfar-Vertep.bat` opens these same chats. An older version of it shows an empty Molfar Vertep until it updates.

If you chose "Start empty", or your copy is somewhere else, right-click the icon by the clock and choose "Move chats here from another copy…". Chats that the app already has are not mixed with the new ones: they are put aside in a separate folder, and the app shows where. The same menu item takes them back.

## A backup file

Settings, "Backup", "Export profile" makes one file. It holds a profile of up to 512 MB. A larger one, usually because of many pictures, does not fit: use Sync.

See also [[devices]], [[desktop-app]].
