"use client";

import { useEffect, useRef, useState, type FC, type PropsWithChildren } from "react";
import { Brain, CaretDown, CircleNotch, HandPalm, MagnifyingGlass, WarningCircle, Wrench } from "@phosphor-icons/react";
import { useAuiState } from "@assistant-ui/react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { MarkdownText } from "@/components/assistant-ui/elements/markdown-text";
import { visibleParts } from "@/runs";
import { toolLabel } from "@/tool-labels";
import { useAgent, type LedgerView } from "@/store";
import { panel } from "@/guide/events";
import { useApprovalIn } from "@/StepApproval";
import { cn } from "@/lib/utils";

const ANIMATION_DURATION = 200;

const formatSeconds = (ms: number) => {
  const s = ms / 1000;
  if (s < 1) return "<1s";
  if (s < 60) return `${Math.round(s)}s`;
  return `${Math.floor(s / 60)}m ${Math.round(s % 60)}s`;
};

/** Measured thinking time of the reasoning parts at these indices, from the
 *  engine's per-phase timings; null while no phase has reported one. */
function useThinkingMs(indices: readonly number[]): number | null {
  const messageId = useAuiState((s) => s.message.id);
  return useAgent((s) => {
    const msg = s.msgs.find((m) => m.id === messageId);
    if (!msg) return null;
    const parts = visibleParts(msg);
    let total = 0;
    let measured = false;
    for (const i of indices) {
      const p = parts[i];
      if (p?.kind === "think" && p.ms !== undefined) {
        total += p.ms;
        measured = true;
      }
    }
    return measured ? total : null;
  });
}

/**
 * A run of reasoning and tool calls between two pieces of the answer: the
 * reply's step ledger, in the order it happened. It shows open, with reads and
 * searches folded into one "Looked around" line and reasoning folded to one
 * line, so the steps that changed something stay in view without pushing the
 * answer off a phone screen. The summary line names the step the model is on
 * and any failed step. "Steps / Master view" at its top switches every chat
 * between plain words and the raw tool log; the last pick sticks.
 */
export const ChainOfThought: FC<
  PropsWithChildren<{ indices: readonly number[]; running: boolean }>
> = ({ indices, running, children }) => {
  const [open, setOpen] = useState(true);
  const master = useAgent((s) => s.ledgerView === "master");
  const toolCount = useAuiState((s) =>
    indices.reduce((n, i) => n + (s.message.parts[i]?.type === "tool-call" ? 1 : 0), 0),
  );
  // the step the model is on, in plain words: the newest tool, or its thinking
  const current = useAuiState((s) => {
    if (!running) return "";
    const last = s.message.parts[indices[indices.length - 1] ?? -1];
    return last?.type === "tool-call" ? toolLabel(last.toolName) : last?.type === "reasoning" ? "Thinking" : "";
  });
  // a failed step stays named on the summary line, so it is seen without reading the list
  const failed = useAuiState((s) => {
    let last = "";
    let count = 0;
    for (const i of indices) {
      const p = s.message.parts[i];
      if (p?.type === "tool-call" && p.isError) {
        last = toolLabel(p.toolName);
        count += 1;
      }
    }
    return count ? `${last} failed${count > 1 ? ` (+${count - 1} more)` : ""}` : "";
  });
  const thinkingMs = useThinkingMs(indices);
  // a step in this list waits for an approval: the list opens and says so (A4)
  const waiting = useApprovalIn(indices);
  useEffect(() => {
    if (waiting) setOpen(true);
  }, [waiting]);

  const summary = [
    running ? "" : thinkingMs !== null ? `Thought for ${formatSeconds(thinkingMs)}` : toolCount ? "" : "Thought",
    !running && toolCount ? `${toolCount} ${toolCount === 1 ? "step" : "steps"}` : "",
    waiting ? "Waiting for you" : running ? current || "Working" : "",
    failed,
  ]
    .filter(Boolean)
    .join(" · ");
  const Icon = waiting ? HandPalm : running ? CircleNotch : failed ? WarningCircle : toolCount ? Wrench : Brain;

  return (
    <Collapsible
      data-slot="chain-of-thought"
      data-ledger-view={master ? "master" : "steps"}
      open={open}
      onOpenChange={setOpen}
      className="group/cot my-1 w-full"
      style={{ "--animation-duration": `${ANIMATION_DURATION}ms` } as React.CSSProperties}
    >
      <div className="flex min-w-0 items-center gap-2">
        <CollapsibleTrigger
          className="group/trigger text-muted-foreground hover:text-foreground flex min-w-0 items-center gap-2 py-1.5 text-sm transition-colors"
        >
          <Icon
            aria-hidden
            className={cn(
              "size-4 shrink-0",
              waiting ? "text-amber-600 dark:text-amber-400" : running && "animate-spin [animation-duration:0.8s]",
              !running && failed && "text-destructive",
            )}
          />
          <span className={cn("truncate leading-none", waiting ? "text-amber-700 dark:text-amber-300" : running && "shimmer motion-reduce:animate-none")}>
            {summary}
          </span>
          <CaretDown
            aria-hidden
            className={cn(
              "size-4 shrink-0 -rotate-90 transition-transform duration-(--animation-duration) motion-reduce:transition-none",
              "group-data-panel-open/trigger:rotate-0",
            )}
          />
        </CollapsibleTrigger>
        {open && toolCount ? <LedgerViewToggle /> : null}
      </div>
      <CollapsibleContent
        className={cn(
          "overflow-hidden",
          "data-open:animate-collapsible-down data-closed:animate-collapsible-up data-closed:fill-mode-forwards",
          "[--tw-duration:var(--animation-duration)] motion-reduce:animate-none",
        )}
      >
        <div className="border-border/70 ms-2 flex flex-col gap-1 border-s ps-4 pt-0.5 pb-2">
          {children}
          {master ? (
            <button
              type="button"
              data-testid="ledger-inspector"
              onClick={() => panel("inspector", true)}
              className="text-muted-foreground hover:text-foreground self-start py-1 text-xs underline-offset-2 hover:underline"
            >
              Prompt in Inspector →
            </button>
          ) : null}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
};

/** "Steps / Master view": how every reply's ledger shows. One pick for all chats, kept for the next visit. */
const LedgerViewToggle: FC = () => {
  const view = useAgent((s) => s.ledgerView);
  const setView = useAgent((s) => s.setLedgerView);
  const item = (v: LedgerView, label: string) => (
    <button
      type="button"
      aria-pressed={view === v}
      onClick={() => setView(v)}
      className={cn(
        "rounded px-1.5 py-0.5 transition-colors",
        view === v ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground",
      )}
    >
      {label}
    </button>
  );
  return (
    <div
      role="group"
      aria-label="How the steps show"
      data-guide="agent.ledger-view"
      data-testid="ledger-view"
      className="ms-auto flex shrink-0 items-center gap-0.5 text-xs"
    >
      {item("steps", "Steps")}
      {item("master", "Master view")}
    </div>
  );
};

/**
 * Consecutive reads and searches as one step. In Steps view they fold into
 * "Looked around · N reads", which opens to the list; in Master view every
 * call shows as its own log line.
 */
export const LookedAround: FC<PropsWithChildren<{ indices: readonly number[]; running: boolean }>> = ({
  indices,
  running,
  children,
}) => {
  const master = useAgent((s) => s.ledgerView === "master");
  const [open, setOpen] = useState(false);
  // a repeated read can wait for "Go on" (the loop guard): open the fold to the card
  const waiting = useApprovalIn(indices);
  useEffect(() => {
    if (waiting) setOpen(true);
  }, [waiting]);
  const failed = useAuiState((s) =>
    indices.reduce((n, i) => {
      const p = s.message.parts[i];
      return n + (p?.type === "tool-call" && p.isError ? 1 : 0);
    }, 0),
  );
  const current = useAuiState((s) => {
    if (!running) return "";
    const last = s.message.parts[indices[indices.length - 1] ?? -1];
    return last?.type === "tool-call" ? toolLabel(last.toolName) : "";
  });
  if (master) return <>{children}</>;
  const count = indices.length;
  const line = [
    running ? current || "Looking around" : "Looked around",
    `${count} ${count === 1 ? "read" : "reads"}`,
    failed ? `${failed} failed` : "",
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <Collapsible data-slot="looked-around" open={open} onOpenChange={setOpen} className="w-full">
      <CollapsibleTrigger className="group/look text-muted-foreground hover:text-foreground flex max-w-full items-center gap-2 py-1 text-sm transition-colors">
        {running ? (
          <CircleNotch aria-hidden className="size-3.5 shrink-0 animate-spin [animation-duration:0.6s]" />
        ) : (
          <MagnifyingGlass aria-hidden className={cn("size-3.5 shrink-0", failed && "text-destructive")} />
        )}
        <span className={cn("truncate text-xs leading-none font-medium", running && "shimmer motion-reduce:animate-none")}>
          {line}
        </span>
        <CaretDown aria-hidden className="size-3.5 shrink-0 -rotate-90 transition-transform group-data-panel-open/look:rotate-0" />
      </CollapsibleTrigger>
      <CollapsibleContent className="overflow-hidden">
        <div className="flex flex-col ps-5">{children}</div>
      </CollapsibleContent>
    </Collapsible>
  );
};

/**
 * One reasoning phase inside the step list. The text shows in full up to a
 * bounded height and scrolls past it; while the phase streams, that box keeps
 * its newest line in view unless the reader scrolls up inside it.
 */
const ReasoningBody: FC<{ running: boolean }> = ({ running }) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!running) return;
    const scrollEl = scrollRef.current;
    const contentEl = contentRef.current;
    if (!scrollEl || !contentEl) return;

    let pinned = true;
    let lastTop = scrollEl.scrollTop;
    let lastHeight = scrollEl.scrollHeight;
    const atBottom = () => scrollEl.scrollHeight - scrollEl.scrollTop - scrollEl.clientHeight <= 1;
    const pin = () => {
      if (pinned) scrollEl.scrollTop = scrollEl.scrollHeight;
    };
    // a pin's own scroll event can land after new text grew the box; only an
    // upward move at an unchanged height is the reader scrolling
    const onScroll = () => {
      if (atBottom()) pinned = true;
      else if (scrollEl.scrollTop < lastTop && scrollEl.scrollHeight === lastHeight) pinned = false;
      lastTop = scrollEl.scrollTop;
      lastHeight = scrollEl.scrollHeight;
    };
    pin();
    scrollEl.addEventListener("scroll", onScroll);
    const observer = new ResizeObserver(pin);
    observer.observe(contentEl);
    return () => {
      scrollEl.removeEventListener("scroll", onScroll);
      observer.disconnect();
    };
  }, [running]);

  return (
    <div className="flex gap-2 py-1">
      <Brain aria-hidden className="text-muted-foreground mt-0.5 size-3.5 shrink-0" />
      <div
        ref={scrollRef}
        tabIndex={0}
        role="region"
        aria-label="Reasoning"
        aria-busy={running}
        className="text-muted-foreground max-h-72 min-w-0 flex-1 overflow-y-auto overscroll-contain text-sm leading-relaxed"
      >
        <div ref={contentRef}>
          <MarkdownText />
        </div>
      </div>
    </div>
  );
};

/**
 * A reasoning phase in the ledger. While it streams, and in Master view, the
 * text shows; a finished phase in Steps view folds to one "Reasoning" line
 * that opens to the text, so a long think does not bury the steps around it.
 */
export const ReasoningStep: FC<{ running: boolean }> = ({ running }) => {
  const master = useAgent((s) => s.ledgerView === "master");
  const [open, setOpen] = useState(false);
  if (running || master) return <ReasoningBody running={running} />;
  return (
    <Collapsible data-slot="reasoning-step" open={open} onOpenChange={setOpen} className="w-full">
      <CollapsibleTrigger className="group/think text-muted-foreground hover:text-foreground flex items-center gap-2 py-1 text-sm transition-colors">
        <Brain aria-hidden className="size-3.5 shrink-0" />
        <span className="text-xs leading-none font-medium">Reasoning</span>
        <CaretDown aria-hidden className="size-3.5 shrink-0 -rotate-90 transition-transform group-data-panel-open/think:rotate-0" />
      </CollapsibleTrigger>
      <CollapsibleContent className="overflow-hidden">
        <ReasoningBody running={false} />
      </CollapsibleContent>
    </Collapsible>
  );
};
