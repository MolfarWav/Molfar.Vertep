/**
 * `molfar-vertep mcp <grant file>`: the stdio MCP server an external client starts (#626).
 *
 * It opens no port and reads no workspace. It finds the running engine through the data folder's lock file
 * and asks it; the engine checks the grant on every call. Stdout carries protocol messages only.
 */
import fs from "node:fs";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { ENGINE_VERSION } from "../../install.js";
import { runningEngine } from "../../lock.js";
import type { GrantFile } from "./grants.js";
import type { InboundOperation } from "./operations.js";

const cardId = { type: "string", description: "A card id from list_cards." };

const TOOLS: { name: InboundOperation; description: string; inputSchema: Record<string, unknown> }[] = [
  {
    name: "capabilities",
    description: "What this connection may read, until when, and the field ids card_fields accepts.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "list_cards",
    description: "Character cards in Molfar Vertep: id, name, tags.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Part of a name or a tag." },
        limit: { type: "integer", minimum: 1, maximum: 100 },
        offset: { type: "integer", minimum: 0 },
      },
      additionalProperties: false,
    },
  },
  {
    name: "card_outline",
    description: "The shape of one card without its texts: which fields hold text and how long, profile subjects, variants, linked lorebooks.",
    inputSchema: { type: "object", properties: { characterId: cardId }, required: ["characterId"], additionalProperties: false },
  },
  {
    name: "card_fields",
    description: "Read up to 8 named fields of one card, for example core.description or profile.identity.age. capabilities lists the ids.",
    inputSchema: {
      type: "object",
      properties: {
        characterId: cardId,
        fields: { type: "array", items: { type: "string" }, minItems: 1, maxItems: 8 },
        subject: { type: "string", description: "A profile subject or variant id from card_outline, or a soul's name." },
        from: { type: "string", description: "For relations.pair." },
        to: { type: "string", description: "For relations.pair." },
      },
      required: ["characterId", "fields"],
      additionalProperties: false,
    },
  },
  {
    name: "lore_entries",
    description: "Find entries in a lorebook by words (query), or read whole entries by number (uids). Book ids come from card_outline.",
    inputSchema: {
      type: "object",
      properties: {
        bookId: { type: "string" },
        query: { type: "string" },
        uids: { type: "array", items: { type: "integer" }, minItems: 1, maxItems: 8 },
        limit: { type: "integer", minimum: 1, maximum: 20 },
      },
      required: ["bookId"],
      additionalProperties: false,
    },
  },
];

function readGrant(file: string): GrantFile {
  let raw: Partial<GrantFile>;
  try {
    raw = JSON.parse(fs.readFileSync(file, "utf8")) as Partial<GrantFile>;
  } catch {
    throw new Error("This client's access was removed in Molfar Vertep, or the path is wrong.");
  }
  if (raw.v !== 1 || !raw.dataDir || !raw.user || !raw.client || !raw.token) throw new Error("Not a Molfar Vertep access file.");
  return raw as GrantFile;
}

/** One checked call to the running engine. The grant file is read each time, so removal is felt at once. */
async function ask(file: string, op: InboundOperation, args: unknown): Promise<unknown> {
  const grant = readGrant(file);
  const live = await runningEngine(grant.dataDir);
  if (!live) throw new Error("Molfar Vertep is not running. Start it, then try again.");
  const res = await fetch(`${live.url}/v1/inbound/mcp`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ user: grant.user, client: grant.client, token: grant.token, op, args }),
    signal: AbortSignal.timeout(45_000),
    // a LAN engine serves its own certificate, and this is this computer
    ...({ tls: { rejectUnauthorized: false } } as Record<string, unknown>),
  });
  const body = (await res.json().catch(() => null)) as { result?: unknown; error?: string } | null;
  if (!res.ok || !body) throw new Error(body?.error ?? `Molfar Vertep answered ${res.status}.`);
  return body.result;
}

export async function runBridge(file: string): Promise<void> {
  const server = new Server({ name: "molfar-vertep", version: ENGINE_VERSION }, { capabilities: { tools: {} } });

  server.setRequestHandler(ListToolsRequestSchema, async () => {
    const allowed = ((await ask(file, "capabilities", {})) as { operations: string[] }).operations;
    return {
      tools: TOOLS.filter((t) => allowed.includes(t.name)).map((t) => ({
        ...t,
        inputSchema: t.inputSchema as { type: "object" },
        annotations: { readOnlyHint: true, openWorldHint: false },
      })),
    };
  });

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    try {
      const tool = TOOLS.find((t) => t.name === request.params.name);
      if (!tool) throw new Error("unknown operation");
      const result = await ask(file, tool.name, request.params.arguments ?? {});
      return { content: [{ type: "text" as const, text: JSON.stringify(result) }] };
    } catch (e) {
      return { content: [{ type: "text" as const, text: (e as Error).message }], isError: true };
    }
  });

  const transport = new StdioServerTransport();
  const closed = new Promise<void>((resolve) => {
    server.onclose = () => resolve();
    // the SDK's transport does not notice a client that only closes the pipe
    process.stdin.once("end", resolve);
    process.stdin.once("close", resolve);
  });
  await server.connect(transport);
  await closed;
}
