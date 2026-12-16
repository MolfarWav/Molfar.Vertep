# Access for external apps: the inbound MCP server

Verified at: engine branch claude/mcp-inbound-626, roleplay branch claude/mcp-inbound-626 (#626)

## What it does
- Another AI app on the same computer (Claude Desktop, Claude Code, any MCP client) reads character cards and, if allowed, lorebooks.
- Read only, off until the admin turns it on, one grant per client with an expiry, revocable at once.
- The other direction (tool servers the engine calls, `src/mcp/registry.ts`) is separate and untouched.

## Owners
- `src/mcp/inbound/grants.ts` `createClient`, `checkGrant`, `removeClient`: the grants, their token hashes and grant files.
- `src/mcp/inbound/operations.ts` `runInbound`: the five operations, argument checks, the trimming of every answer.
- `src/mcp/inbound/bridge.ts` `runBridge`: `molfar-vertep mcp <grant file>`, the stdio server a client starts.
- `src/server/app.ts` `fromThisMachine`, `inboundState`: `POST /v1/inbound/mcp` and the Settings routes `/v1/inbound-mcp`.
- `src/index.ts` `main`: runs the bridge before any config is loaded.
- `client/src/mcp-inbound.tsx` `InboundAccess`: the block under Settings > MCP servers (admins only).

## Reads and writes
- Writes `credentials/<user>/inbound-mcp.json` (switch, clients, token hashes, last use) and one grant file per client
  in `credentials/<user>/inbound-mcp/` (token, data folder). Both sit outside the workspace, sync and backups.
- Reads through the Roleplay app's GET routes only: `/characters/summaries`, `/card-ops/catalogue`, `/card-ops/outline`,
  `/card-ops/fields`, `/card-ops/lore`.

## When a model is called
Never here. The external client's own model reads the answers, on its owner's bill.

## Flow
1. The client starts the bridge with the path of its grant file. The bridge finds the engine by `engine.lock`.
2. Each tool call reads the grant file and posts it to `POST /v1/inbound/mcp` (no session; the grant is the authority).
3. The engine takes only a direct request from this machine, checks the grant and that the account is an enabled admin.
4. `runInbound` maps the operation to one fixed route, trims the answer, caps it at 32,000 characters.
5. The grant is checked again before the answer leaves, so a removal during a read holds it back.

## What never leaves
- Chats and chat world books, memory and habits, card pictures and sprite names, API keys, file paths.
- Names of chats, personas and groups that use a shared book.

## Example answers (synthetic)
`list_cards` with `{"query":"mir"}`:

    {"total":1,"offset":0,"cards":[{"id":"mira","name":"Mira","tags":["sea"]}]}

`card_fields` with `{"characterId":"mira","fields":["core.description"]}`:

    {"characterId":"mira","revision":"…","fields":[{"field":"core.description","missing":false,"value":"A harbour pilot."}]}

## If you change X, also touch Y
- A new operation: `operations.ts`, the tool list in `bridge.ts`, the guide page `external-apps`, this page, `test/mcp-inbound.test.ts`.
- A route of Roleplay's card operations or `characters/summaries`: `operations.ts` reads their shape.
- Any write operation needs its own review first (#626): preview and approval inside Vertep, never a consent from the client.

## Traps
- The bridge's stdout is the protocol: nothing on its path may print (`log.info` writes to stdout).
- The grant file path is in the client's config. Renaming the account moves the file: add the client again.
- A Roleplay before 4.197.1 has no `/card-ops/catalogue`: `capabilities` then names no fields.

## Tests that guard it
- `test/mcp-inbound.test.ts`: scopes, accounts, expiry, removal, this-machine only, no token in logs, and a real stdio client.
- `test/security.test.ts`, `test/malicious-plugin.test.ts`: the Settings routes are shell only.

## Not verified
- Claude Desktop and Claude Code themselves (tried with the MCP SDK's client against a real Roleplay).
- macOS, Linux and a downloaded build's command line.
