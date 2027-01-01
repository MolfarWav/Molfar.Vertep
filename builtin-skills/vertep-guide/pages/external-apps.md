# Access for external apps

Another AI app on your computer, such as Claude Desktop or Claude Code, can read your character cards from Molfar Vertep. Use it when you want to discuss or check a card there without copying texts by hand. It is off until you turn it on. It reads, and if you allow it, it may ask you for a change; it changes nothing by itself.

## Turn it on

1. Open Settings and choose **MCP servers**. Only the administrator sees the block **Access for external apps**.
2. Tick **Allow external apps to read**.
3. Press **Add app**, give it a name, choose how long the access lasts (1, 7, 30 or 90 days) and whether it may read lorebooks too. Then press **Add app** again.
4. Under **Setup**, copy the text for your app. For Claude Desktop, add it to its config file and restart Claude Desktop. For Claude Code, run the command in a terminal.

Molfar Vertep has to be running while the other app reads. It runs on the same computer; a phone or another computer cannot use this.

## What the app can read

- The list of your cards: names and tags.
- The fields of a card, a few at a time.
- Entries of the lorebooks, if you allowed them.

It never gets chats, a chat's own world book, memory, habits, API keys or your files.

## Let it ask for a change

Under the app's name is a separate switch, **May ask to change cards**. It is off for every app until you tick it. The app may then ask to change one text field of one card at a time, for example the scenario. The name, tags, greetings, lorebooks, habits, the Soul and pictures stay out of reach.

1. When an app asks, the button **Changes to review** appears in the top bar. The same list opens from Settings, **MCP servers**.
2. Read the change: removed words are struck through, new words are underlined. Characters you would not see are shown as codes, such as U+200B. Read it even when you asked for it yourself: an app can be misled by a text it has read.
3. Press **Apply this change**, **Refuse**, or **Refuse and stop this app asking**.

- A request waits 30 minutes and an app may have 3 waiting. Closing Molfar Vertep drops them.
- If the card changed after the app asked, nothing is written and the app has to ask anew.
- **Undo** puts the old text back for almost an hour after you applied it.

## Stop it

- **Remove access** next to the app's name stops it at once. To give access again, add the app anew.
- Unticking **Allow external apps to read** pauses every app and keeps the list.
- Access also ends on its date.

The row shows when the app last read something.

## Cost

Molfar Vertep charges nothing and calls no model for this. But what the other app reads goes to its own model provider, which may charge you or count it against your plan.

> The other direction, tools that Molfar Vertep itself calls, is the list above this block. See [[settings]].
