/**
 * Ties an ask card to the step that waits on it (redesign A4).
 *
 * Tools call `opts.ask` deep inside their own code (a protected file, accept-mode shell, memory_propose ...),
 * and none of them know the tool call id. Each tool's execute runs inside a scope that carries its call id;
 * the wrapped ask reads it, so the card says which step it belongs to and whether it is an approval
 * (Allow / Skip of something the agent is about to do) or a question (ask_user). The page draws an
 * approval inside that step of the reply; a question, or an approval with no step, stays above the composer.
 */
import { AsyncLocalStorage } from "node:async_hooks";
import type { AgentTool } from "@earendil-works/pi-agent-core";
import type { AskRequest } from "./tools.js";

interface Step {
  toolCallId: string;
  tool: string;
}

const current = new AsyncLocalStorage<Step>();

/** Run `fn` as part of one tool call (beforeToolCall's checks use it too). */
export function inStep<T>(toolCallId: string, tool: string, fn: () => T): T {
  return current.run({ toolCallId, tool }, fn);
}

/** Every tool's execute runs inside its call's scope. Other fields stay as they are. */
export function scopeTools(tools: AgentTool[]): AgentTool[] {
  return tools.map((t) => {
    if ((t as { __stepScoped?: boolean }).__stepScoped) return t;
    const execute = t.execute.bind(t) as (...args: unknown[]) => ReturnType<AgentTool["execute"]>;
    const scoped = {
      ...t,
      __stepScoped: true,
      execute: (toolCallId: string, ...rest: unknown[]) => inStep(toolCallId, t.name, () => execute(toolCallId, ...rest)),
    };
    return scoped as unknown as AgentTool;
  });
}

/** The ask that tools get: fills `kind` and the waiting step's call id. */
export function stepAsk(ask: (q: AskRequest) => Promise<string>): (q: AskRequest) => Promise<string> {
  return (q) => {
    const step = current.getStore();
    const kind = q.kind ?? (step?.tool === "ask_user" || !step ? "question" : "approval");
    return ask({ ...q, kind, ...(step && !q.toolCallId ? { toolCallId: step.toolCallId } : {}) });
  };
}
