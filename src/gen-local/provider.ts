/**
 * The models on this computer as a provider of the model service: `this-computer/<id>`. It is made in code for this
 * device, so it is no connection: nothing of it is stored, exported or synced, and its address and key exist only
 * while the model is loaded. The request goes through the same OpenAI-compatible client as any other.
 */
import { createAssistantMessageEventStream, createProvider, lazyStream, type Api, type AssistantMessage, type Model, type Provider } from "@earendil-works/pi-ai";
import { stream as streamOai, streamSimple as streamSimpleOai } from "@earendil-works/pi-ai/api/openai-completions";
import type { GenModelDef } from "./catalog.js";
import type { LocalGeneration } from "./index.js";

/** Reserved: a connection or a providers.json entry cannot take it (providers/custom.ts). */
export const THIS_COMPUTER = "this-computer";
export const isThisComputer = (ref: string | null | undefined): boolean => typeof ref === "string" && ref.startsWith(`${THIS_COMPUTER}/`);

/** Loopback, and a port nothing listens on: should it ever be called as it is, the call goes nowhere. */
const PLACEHOLDER = "http://127.0.0.1:0/v1";
/** An answer with no limit of its own stops here: a small model can repeat itself without end. */
const MAX_ANSWER = 4096;

function toModel(m: GenModelDef & { context: number }): Model<Api> {
  const model: Model<"openai-completions"> = {
    id: m.id, name: m.title, api: "openai-completions", provider: THIS_COMPUTER, baseUrl: PLACEHOLDER,
    reasoning: m.thinking, input: ["text"], cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
    contextWindow: m.context, maxTokens: Math.min(MAX_ANSWER, Math.floor(m.context / 2)),
    compat: {
      maxTokensField: "max_tokens", supportsStore: false, supportsDeveloperRole: false,
      // a stream that ends without its last word is a process that died, not an answer
      supportsFinishReason: true,
      ...(m.thinking ? { thinkingFormat: "chat-template" as const, chatTemplateKwargs: { enable_thinking: { $var: "thinking.enabled" as const } } } : {}),
    },
  };
  return model as Model<Api>;
}

type StreamFn = (model: Model<Api>, context: unknown, options?: Record<string, unknown> & { signal?: AbortSignal; onPayload?: (p: unknown, m: Model<Api>) => unknown }) => AsyncIterable<{ type: string; error?: AssistantMessage; message?: AssistantMessage }>;

/** What the server says when the text is longer than the context, in words that lead to the setting. */
export function plainServerError(message: string, context: number): string {
  return /exceed(s|ed)? the available context|context size has been exceeded|exceed_context_size/i.test(message)
    ? `The text is longer than this model's context (${context} tokens). Choose a longer context in Settings > Connections and models, or another model.`
    : /does not match the expected/i.test(message) ? "The model's answer was not in the asked form. Try again, or pick a larger model."
    : message;
}

function onThisComputer(gen: LocalGeneration, base: StreamFn): StreamFn {
  return (model, context, options) =>
    lazyStream(model, async () => {
      const lease = await gen.acquire(model.id, options?.signal);
      const out = createAssistantMessageEventStream();
      const inner = base({ ...model, baseUrl: lease.baseUrl }, context, {
        ...options,
        apiKey: lease.secret,
        // one try: a second would write the answer twice. The first word of a long text takes minutes on a slow processor
        maxRetries: 0,
        timeoutMs: 60 * 60_000,
        onPayload: async (payload: unknown, m: Model<Api>) => {
          const next = ((await options?.onPayload?.(payload, m)) ?? payload) as Record<string, unknown>;
          return { ...next, max_tokens: next.max_tokens ?? model.maxTokens };
        },
      });
      void (async () => {
        try {
          for await (const ev of inner) {
            if (ev.type === "error" && ev.error && !options?.signal?.aborted) {
              ev.error.errorMessage = (await lease.failure()) ?? plainServerError(ev.error.errorMessage ?? "", gen.settings().context);
            }
            if (ev.type === "done" && ev.message) gen.count({ input: ev.message.usage.input + ev.message.usage.cacheRead, output: ev.message.usage.output });
            // the turn is given on before the last event: whoever reads it may ask again at once
            if (ev.type === "done" || ev.type === "error") lease.release();
            out.push(ev as never);
          }
        } finally {
          lease.release();
          out.end();
        }
      })();
      return out;
    }, undefined, options?.signal) as never;
}

export function localGenerationProvider(gen: LocalGeneration): Provider {
  const provider = createProvider({
    id: THIS_COMPUTER,
    name: "This computer",
    baseUrl: PLACEHOLDER,
    // no key is stored or asked for; the real one is made when the model starts
    auth: { apiKey: { name: "This computer", resolve: async () => ({ auth: { apiKey: "none" }, source: "this computer" }) } },
    models: [],
    api: { stream: onThisComputer(gen, streamOai as never) as never, streamSimple: onThisComputer(gen, streamSimpleOai as never) as never },
  });
  const models = () => gen.installed().map(toModel);
  return { ...provider, getModels: models as Provider["getModels"], getAllModels: models as NonNullable<Provider["getAllModels"]> };
}
