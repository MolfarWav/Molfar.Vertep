# Access for external apps

Another AI app on your computer, such as Claude Desktop or Claude Code, can read your character cards from Molfar Vertep. Use it when you want to discuss or check a card there without copying texts by hand. It is off until you turn it on, and it only reads.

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

It cannot change anything. It never gets chats, a chat's own world book, memory, habits, API keys or your files.

## Stop it

- **Remove access** next to the app's name stops it at once. To give access again, add the app anew.
- Unticking **Allow external apps to read** pauses every app and keeps the list.
- Access also ends on its date.

The row shows when the app last read something.

## Cost

Molfar Vertep charges nothing and calls no model for this. But what the other app reads goes to its own model provider, which may charge you or count it against your plan.

> The other direction, tools that Molfar Vertep itself calls, is the list above this block. See [[settings]].
