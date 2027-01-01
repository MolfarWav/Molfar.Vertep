/**
 * Stands in for llama-server in test/gen-local.test.ts. Writes what it was started with beside itself (seen.jsonl).
 * The model file's first word says how it behaves: GOOD, FREE (ignores the schema), NOMEM (dies while loading), HANG (never
 * ready), OPEN (takes any key). Words in the question: CRASH dies after a few words, SLOW writes until it is dropped.
 */
import fs from "node:fs";
import path from "node:path";

const argv = process.argv.slice(2);
const arg = (k: string) => argv[argv.indexOf(k) + 1] ?? "";
const key = process.env.LLAMA_API_KEY ?? "";
const seen = path.join(import.meta.dir, "seen.jsonl");
const note = (v: unknown) => fs.appendFileSync(seen, `${JSON.stringify(v)}\n`);
const kind = fs.readFileSync(arg("--model"), "utf8").split(/\s/)[0];
note({ argv, key, pid: process.pid, env: Object.keys(process.env) });
if (kind === "NOMEM") { console.error("ggml: failed to allocate buffer of size 9999"); process.exit(1); }

const valueOf = (s: { type?: string; enum?: unknown[] }): unknown => s.enum?.[0] ?? (s.type === "integer" ? 34 : "x");
const began = Date.now();
Bun.serve({
  port: Number(arg("--port")), hostname: arg("--host"), idleTimeout: 0,
  async fetch(req) {
    const url = new URL(req.url).pathname;
    if (url === "/health") return new Response("", { status: kind === "HANG" || Date.now() - began < 30 ? 503 : 200 });
    if (kind !== "OPEN" && req.headers.get("authorization") !== `Bearer ${key}`) return new Response("", { status: 401 });
    if (url === "/props") return Response.json({});
    const body = (await req.json()) as { messages: { content: string }[]; response_format?: { json_schema: { schema: { properties: Record<string, { type?: string; enum?: unknown[] }> } } }; stream: boolean };
    note({ body });
    const last = JSON.stringify(body.messages.at(-1));
    if (last.length > 20_000) return Response.json({ error: { code: 400, message: "request (9999 tokens) exceeds the available context size (8192 tokens), try increasing it" } }, { status: 400 });
    const props = body.response_format?.json_schema.schema.properties;
    const text = props && kind !== "FREE" ? JSON.stringify(Object.fromEntries(Object.entries(props).map(([k, s]) => [k, valueOf(s)]))) : "one two three";
    const words = last.includes("SLOW") ? Array.from({ length: 2000 }, (_, i) => `w${i} `) : text.match(/.{1,6}/g) ?? [];
    const enc = new TextEncoder();
    const send = (v: unknown) => enc.encode(`data: ${JSON.stringify(v)}\n\n`);
    let stopped = false;
    return new Response(new ReadableStream({
      async start(c) {
        try {
          for (const [i, w] of words.entries()) {
            if (stopped) return;
            c.enqueue(send({ choices: [{ index: 0, delta: { content: w } }] }));
            if (last.includes("CRASH") && i === 1) { await Bun.sleep(30); console.error("the last words"); process.exit(3); }
            if (last.includes("SLOW")) await Bun.sleep(10);
          }
          c.enqueue(send({ choices: [{ index: 0, delta: {}, finish_reason: "stop" }], usage: { prompt_tokens: 7, completion_tokens: 5, total_tokens: 12 }, timings: { predicted_per_second: 20 } }));
          c.enqueue(enc.encode("data: [DONE]\n\n"));
          c.close();
        } catch { /* dropped */ }
      },
      cancel() { stopped = true; note({ dropped: true }); },
    }), { headers: { "content-type": "text/event-stream" } });
  },
});
