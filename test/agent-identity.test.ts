/**
 * pi 1.4 made an agent loop attribute its requests to pi: on OpenRouter it adds HTTP-Referer
 * https://pi.dev and X-OpenRouter-Title "pi". The engine never sent attribution, and its requests
 * should not show up as pi's. AGENT_IDENTITY turns it off. The control case shows the headers do
 * reach the wire without it, so a pi release that moves attribution elsewhere fails this test
 * instead of passing quietly.
 */
import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { Agent } from "@earendil-works/pi-agent-core";
import type { ClientIdentity } from "@earendil-works/pi-ai";
import { streamSimple } from "@earendil-works/pi-ai/api/openai-completions";
import { AGENT_IDENTITY } from "../src/agent/agent.js";
import { buildProvider } from "../src/providers/custom.js";

let server: http.Server;
let base = "";
const seen: http.IncomingHttpHeaders[] = [];
beforeAll(async () => {
  server = http.createServer((req, res) => {
    seen.push(req.headers);
    req.resume();
    req.on("end", () => {
      res.writeHead(200, { "content-type": "text/event-stream" });
      res.write(`data: ${JSON.stringify({ choices: [{ index: 0, delta: { role: "assistant", content: "ok" }, finish_reason: "stop" }] })}\n\n`);
      res.end("data: [DONE]\n\n");
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", () => r()));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/v1`;
});
afterAll(() => server.close());

/** One agent turn against the local server, posing as OpenRouter (pi matches the provider id). */
const headersOf = async (identity: ClientIdentity | undefined) => {
  const provider = buildProvider("c_or", { name: "OR", api: "openai-completions", baseUrl: base, models: [{ id: "m" }] }, { keyless: true, readCredential: () => undefined });
  const model = { ...provider.getModels()[0]!, provider: "openrouter" };
  seen.length = 0;
  const agent = new Agent({
    ...(identity ? { identity } : {}),
    initialState: { model, systemPrompt: "Be brief.", tools: [], messages: [] },
    getApiKey: () => "test-key",
    streamFn: (m, c, o) => streamSimple(m as never, c, o),
  });
  await agent.prompt("hi");
  expect(seen.length).toBe(1);
  return seen[0]!;
};

describe("agent request identity", () => {
  it("pi's default identity attributes an OpenRouter request to pi (the control)", async () => {
    const h = await headersOf(undefined);
    expect(h["x-openrouter-title"]).toBe("pi");
    expect(h["http-referer"]).toBe("https://pi.dev");
  });

  it("the engine's identity sends no attribution", async () => {
    const h = await headersOf(AGENT_IDENTITY);
    expect(h["x-openrouter-title"]).toBeUndefined();
    expect(h["http-referer"]).toBeUndefined();
    expect(h["x-openrouter-categories"]).toBeUndefined();
  });
});
