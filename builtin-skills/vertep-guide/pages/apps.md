# Apps

How to find, add, update and remove apps. Apps are the things you actually use: Roleplay is the main one.

## The start page

A new tab (+) opens the start page, "Where to?". It lists Molfar and your installed apps. On a computer, click an app to see what is inside and press "Launch"; the details also have "Export app" and, for apps that have an update source, "Check for updates". On a phone a tap opens it at once and the (i) button shows details. The trash icon deletes an app after asking, and this removes its data permanently.

Every open app has its own tab. Tabs can be dragged into any order and come back after a refresh.

## While an app is open

The toolbar offers:

- "Split": Molfar on the left, the app live on the right.
- "Fullscreen": the app in its own browser tab, which you can install like an app.
- "Plugins": the app's plugins and their permissions; import more from git. A plugin whose permissions you have not approved yet does not run, and the app may say "waiting for its routes permission to be approved": the plugin shows "Waiting for your approval" with an "Allow" button ("Allow all" when several wait). The official apps' own plugins get their permissions back by themselves. Under it, "Picture hosts" lists the sites this app's pages may show pictures from, besides what its plugins list: type names separated by commas ("i.example.com", or "*.example.com" for its subdomains) and press Save. "No pictures from other sites in this app" closes the gate for every site, the plugins' too. "Pictures that did not load" lists the sites the engine refused lately, how often and when, with "Allow" beside each: one press adds the site and the picture loads next time. Each site you allow learns your address when one of its pictures loads, which is why nothing is open by default.
- "Rebuild": rebuilds the app right now. While a build runs, the button turns into "Building…" with a clock (for example 1:23) and cannot be pressed again; the app shows a thin line above it saying what is being built ("Bundling packages…" or "Building app code…") with the same clock. A first build can take a few minutes, longer on a phone: keep the page open.

On a phone these three sit in the account menu, and the Rebuild entry shows the same "Building…" clock.

After an app update the app builds again the next time you open it, but only the files that changed (and only the packages if they changed), so it is usually quick. Settings > Developer lists every app with its build: "Built and up to date", "Built earlier. It rebuilds when you open it", "Not built yet. It builds when you open it", "Build failed", or "Building…" with the clock while one runs.

## When an app wants to read another app

An app may ask to read files of another app, for example Social reading your Roleplay characters. The first time you open such an app, a question appears: "Allow <app> to read your <other app> data?", with what it is for and the exact files. "Allow" or "Don't allow" is an answer; "Decide later" asks again next time. Some apps also ask for the pictures the other app saved (the question then says so), for example Social showing your Roleplay character art; such an app opens a picture it knows, it cannot browse the other app's pictures. It is read only: the app cannot change or delete anything in the other app, and it sees only the files listed. You can change your answer any time: on the start page, open the app's details and look under "Access to other apps". If an update of the app asks for more files, or for the pictures too, you are asked again. Removing either app forgets the answer.

## Messages from apps

An official app, such as Social, can tell Molfar Vertep that something is waiting for you. A small number appears on the app's tab, and when something new arrives you see a short message: a popup in the bottom right corner while you are in Molfar Vertep looking at something else, or a system notification when the window is not in front (the browser asks for permission once; the switch for system notifications is in Settings). Nothing is shown while you are looking at the app itself. To turn this off for one app, open its details on the start page and clear "Notifications from this app"; the number goes away too. Clicking the popup opens the app.

Only official apps do this, and the ones you let yourself: see below.

## Links to Settings and Molfar

An official app can open Settings, your other apps or the start page, and put a draft in Molfar's message box, which only you can send. An app counts as official when this copy of Molfar Vertep installed it from the official repository. A copy that came another way (a backup, sync, a folder you copied) is compared with the official version by itself, in "Updates" or when you open the app's details. If its code is the same, it is official again. If it was changed, it stays unofficial, and updating does not help.

For such a copy, or for an app of your own, open its details on the start page and turn on "Links to Settings and Molfar". It is off by default, it covers only these links and "Messages from apps", and it stays on this device. The app gets no access to your keys and cannot change Molfar Vertep's settings. "Replace with official version" is the other way: the app's code becomes the official one, and your data stays.

## The Store

"Store" on the start page lists apps from Molfar Vertep (marked "Official App") and from the community. Press "Install": you first see what the app bundles and what it can reach, and nothing runs until you confirm. Install only what you trust, because apps run real code on your computer. "Refresh" asks for new apps, and a badge counts those added since you last looked.

## New and imported apps

- "New app": give it a name (an author is optional) and you get a starter that Molfar builds out with you.
- "Import app": from a git repository or from a backup file made by "Export app". It is inspected first, and nothing runs until you have read what it bundles and confirmed.

## Updates

The download icon in the top bar gets a dot when something is waiting. It lists every app and has "Check now". An app with no update source shows "No update source" and a short reason. One installed from a file (a zip) cannot be updated here: to get updates, install it from the Store; that copy is a separate app, so export the file one first if it holds data you want to keep (the trash icon deletes an app and its data). One made on this device (by Molfar, say) or copied in by hand has nothing to update from at all. Installing an app whose `engine` range names an app contract this engine does not have (a Molfar Vertep release number written there by mistake counts) is refused with a message saying so; the Updates dialog's engine row names installed apps that already do not fit. "Update all" appears when two or more apps wait, and never includes Molfar Vertep itself.

Your own edits are merged into an update, and your data is kept. Where your edits overlap with the new version, nothing changes yet: you choose "Keep mine", "Take update" or "Ask Molfar to merge". An update that installs new packages or asks for new permissions waits for your OK.

## Where app settings are

An app's own settings are inside the app. The shell's Settings holds what all apps share: models, speech, images, memory, MCP servers. See [[settings]].

## If an app fails

When an app's build fails, it keeps its last good version, and its error bar offers "Ask Molfar", which sends him the problem in a new chat. See [[help-and-bugs]].
