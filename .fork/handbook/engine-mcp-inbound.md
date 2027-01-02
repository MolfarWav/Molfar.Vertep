# Access for external apps: the inbound MCP server

Verified at: engine branch claude/mcp-writes-626, roleplay main 1a4b9e79 (#626)

## What it does
- Another AI app on the same computer (Claude Desktop, Claude Code, any MCP client) reads character cards and, if allowed, lorebooks.
- Off until the admin turns it on, one grant per client with an expiry, revocable at once.
- It reads. With a switch of its own a client may also ask to change one text field of one card; the owner decides in the shell.
- The other direction (tool servers the engine calls, `src/mcp/registry.ts`) is separate and untouched.

## Owners
- `src/mcp/inbound/grants.ts` `createClient`, `checkGrant`, `removeClient`, `setMayAsk`, `mayAskNow`: the grants, their token hashes and grant files.
- `src/mcp/inbound/operations.ts` `runInbound`: the operations, argument checks, the trimming of every answer.
- `src/mcp/inbound/changes.ts` `ChangeDesk`, `writableFields`, `exactText`: the requests, their limits, the commit and the undo.
- `src/mcp/inbound/bridge.ts` `runBridge`: `molfar-vertep mcp <grant file>`, the stdio server a client starts.
- `src/server/app.ts` `fromThisMachine`, `fromOwnShell`, `inboundState`: `POST /v1/inbound/mcp` and the shell's routes `/v1/inbound-mcp`
  (`/changes` lists, `/changes/<id>/apply|refuse|refuse-and-stop|undo` decides).
- `src/index.ts` `main`: runs the bridge before any config is loaded.
- `client/src/mcp-inbound.tsx` `InboundAccess`: the block under Settings > MCP servers (admins only).
- `client/src/inbound-changes.tsx` `InboundChangesButton`, `InboundChangesDialog`, `TextDiffView`: the button in the bar, the review.
- `client/src/text-diff.ts` `diffText`, `showHidden`, `foldSame`: the word diff and the characters nobody sees.

## Reads and writes
- Writes `credentials/<user>/inbound-mcp.json` (switch, clients, token hashes, last use) and one grant file per client
  in `credentials/<user>/inbound-mcp/` (token, data folder). Both sit outside the workspace, sync and backups.
- Requests are in memory only. A restart drops them, the undo too.
- Reads through the Roleplay app's GET routes: `/characters/summaries`, `/card-ops/catalogue`, `/card-ops/outline`,
  `/card-ops/fields`, `/card-ops/lore`, and `/characters/<id>` for a text that `fields` cut short.
- Writes a card only through `/card-ops/preview`, `/card-ops/apply`, `/card-ops/undo`, after the owner's yes.

## When a model is called
Never here. The external client's own model reads the answers, on its owner's bill.

## Flow
1. The client starts the bridge with the path of its grant file. The bridge finds the engine by `engine.lock`.
2. Each tool call reads the grant file and posts it to `POST /v1/inbound/mcp` (no session; the grant is the authority).
3. The engine takes only a direct request from this machine, checks the grant and that the account is an enabled admin.
4. `runInbound` maps the operation to one fixed route, trims the answer, caps it at 32,000 characters.
5. The grant is checked again before the answer leaves, so a removal during a read holds it back.

A change:
1. `request_card_change` checks the field, the revision, the limits, and lets Roleplay preview it, then answers `waiting` at once.
2. The shell looks every 15 s while some client may ask (else only when the page comes back) and shows the button.
3. Apply: same value and revision as asked, a fresh preview compared with the request, the grant once more, apply, read back.
4. `change_status` tells that client: waiting, applied, undone, refused, expired or stale.

## What never leaves
- Chats and chat world books, memory and habits, card pictures and sprite names, API keys, file paths.
- Names of chats, personas and groups that use a shared book.

## Writes: the review
Done before any write code (#626). A client may only ASK to change one text field of one card. The write is made by the
engine after the owner presses Apply in Vertep's own page. Each line: what can go wrong, then the rule in code.
- **Who can ask.** A client with a live grant and its own switch "May ask to change cards" (`changes`, off for new and old
  clients). `mayAskNow` reads it from disk at every step, twice at the commit.
- **Prompt injection in the client.** A card or web page can tell its model to rewrite a card. We assume it happens: no
  argument approves anything, unknown arguments are refused, and no reason or comment is accepted, so the owner reads the
  diff and no sales pitch. The client's name on the request is the one the owner typed.
- **Wider reach.** Only `core.*` and `profile.*` texts from `/card-ops/catalogue`. Never the name (souls and relations are
  tied to it), lists, lorebooks, habits, Soul, variants, pictures. A text cannot be cleared. 10,000 characters per request.
- **A client that read only the start.** `card_fields` cuts a value at 1,500 characters. Replacing a longer field whole is
  refused: the client names the exact passage (`replaces`), which has to stand there once.
- **Stale card.** The request keeps the exact old value and the card's revision. The client passes the revision it read.
  At the commit both are read again; any difference ends the request as `stale` and nothing is written.
- **Replay and double press.** A request id is random and spent by the first decision, whatever comes of it. The state
  moves before the first `await`, so two presses cannot both write. A restart drops all requests.
- **A tampered preview.** Roleplay keeps previews in the workspace, where the agent and the app can write. So the preview
  that is applied is made at the commit from the engine's own copy, its diff is compared with the request, its id leaves the
  function nowhere, and the written value is read back. What does not match is undone.
- **A second client, a second account.** A client sees the state of its own requests only, never a text. Another account's
  request is "not found". Lists and decisions are keyed by the signed-in account.
- **Approval from a page that is not ours.** Shell-only routes (an app frame is refused by the bridge and by the engine).
  Deciding also needs the session cookie, an `Origin` equal to the `Host`, and no cross-site fetch mark. An API token does
  not count: a script is not the owner looking at the diff.
- **Approval fatigue.** 3 waiting requests per client, 12 an hour, 30 minutes to live, one per field. A refused text cannot
  be asked again for an hour. "Refuse and stop this app asking" turns the switch off. There is no "apply all" and no
  "always allow".
- **A big or misleading diff.** Apply stands below the whole diff, not beside it. Unchanged text is folded with its length,
  changed text never. When most of the text is new, both texts are shown whole. Texts that Roleplay rewrites too are named.
- **Hidden characters.** Control characters, broken surrogates and the invisible "tag" letters are refused. Direction marks,
  zero-width and other invisible characters are real in some languages: they are shown as their code, with a count.
  Look-alike letters of other alphabets are not marked.
- **Grant gone in between.** Removed, expired, switched off, account demoted or disabled: the request ends as refused.
- **Secrets and texts in logs.** The log has the account, client name, card id, field and request id. No text, no token.
- **After the yes.** Undo for 55 minutes (Roleplay keeps the record an hour), refused when the text changed again. What came back is read and compared.
- **Out of reach of this.** A client that also has a shell or file access on this computer can edit the data folder
  without asking anyone. The switch protects against what comes through this door only.

## Example answers (synthetic)
`list_cards` with `{"query":"mir"}`:

    {"total":1,"offset":0,"cards":[{"id":"mira","name":"Mira","tags":["sea"]}]}

`card_fields` with `{"characterId":"mira","fields":["core.description"]}`:

    {"characterId":"mira","revision":"…","fields":[{"field":"core.description","missing":false,"value":"A harbour pilot."}]}

## If you change X, also touch Y
- A new operation: `operations.ts`, the tool list and its annotations in `bridge.ts`, the guide page `external-apps`, this page, `test/mcp-inbound.test.ts`.
- A route of Roleplay's card operations or `characters/summaries`: `operations.ts` and `changes.ts` read their shape. `wholeText` also knows where a Profile text is stored.
- A wider write (another field kind, a book, more than one field) needs the review below done again first: preview and approval inside Vertep, never a consent from the client.
- A new decision route: the lists in `test/security.test.ts` and `test/malicious-plugin.test.ts`, and `fromOwnShell` in front of it.

## Traps
- The bridge's stdout is the protocol: nothing on its path may print (`log.info` writes to stdout).
- The grant file path is in the client's config. Renaming the account moves the file: add the client again.
- A Profile field that holds a list is named in `mayAskToChange` when `writableFields` does not know it as one; asking is then refused.
- A Roleplay before 4.197.1 has no `/card-ops/catalogue`: `capabilities` then names no fields, and no change can be asked for.

## Tests that guard it
- `test/mcp-inbound.test.ts`: scopes, accounts, expiry, removal, this-machine only, no token in logs, and a real stdio client.
- `test/mcp-inbound-changes.test.ts`: every rule of the review, two accounts, two clients, and the stdio client.
- `test/text-diff.test.ts`: the diff holds both texts exactly, hidden characters are named.
- `test/security.test.ts`, `test/malicious-plugin.test.ts`: the Settings and decision routes are shell only.

## Checked by hand
- Claude Code 2.1.358: `mcp add`, `mcp list`, `mcp get` with its own config folder. It starts the bridge and shows "Connected"; after
  Remove access it shows "tools fetch failed" with our sentence. No model session was run.
- The MCP SDK's client against Roleplay 4.235.0: every operation, a change applied, undone, stale and refused.

## Not verified
- A model using the tools: a session in Claude Code, and Claude Desktop at all.
- macOS, Windows and a downloaded build's command line.
