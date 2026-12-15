// Quick mode (issue #621): one answer, one model call. The request carries this
// message, a short instruction and a few guide sections picked here in code; never
// the chat's history, tool results, tool schemas, memory, skills or the workspace.
// It does not use a UserAgent at all, so nothing an Agent run left in its cached
// context can leak in. The run is saved like any other, marked runMode "quick",
// so a later Agent run in the same chat sees the question and the answer.

import fs from "node:fs";
import path from "node:path";
import { listGuideBooks, readGuidePage } from "../guide-pages.js";
import type { GenerateRequest, GenerateResult, UserModelService } from "../models.js";
import type { UserPaths } from "../paths.js";
import type { InstanceConfig } from "../config.js";
import { type AgentRunResult, pickAgentModel, type SessionRunRecord, type SessionStartRecord, sessionFile } from "./agent.js";
import { projectLayout, readSettings } from "./projects.js";

/** A guide section picked for a question. */
export interface GuideExcerpt {
  book: string;
  page: string;
  heading: string;
  text: string;
}

/** Starting limits (#628: tunable). */
export const QUICK_LIMITS = {
  /** Characters of guide text in one request, all sections together. */
  excerptChars: 6000,
  /** Sections at most. */
  excerpts: 4,
  /** One section is cut here. */
  sectionChars: 2500,
  /** Pages read per book at most. */
  pagesPerBook: 60,
};

/** The line the model starts with when the request needs the full agent. */
export const NEEDS_AGENT = "NEEDS_AGENT:";

const STOP_WORDS = new Set([
  "the", "and", "for", "you", "your", "how", "what", "can", "does", "with", "that", "this", "are", "was", "where", "which", "when", "why",
  "who", "from", "into", "about", "there", "have", "has", "not", "but", "all", "any", "use", "get", "set", "its", "one", "molfar", "vertep",
  "як", "що", "де", "чи", "це", "для", "або", "при", "мені", "мене", "його", "мій", "моя", "моє", "мої", "так", "там", "тут", "коли", "чому",
]);

/** Words worth matching: letters or digits, 3 characters or more, lower case, no stop words. */
export function queryWords(text: string): string[] {
  const words = text.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? [];
  return [...new Set(words.filter((w) => !STOP_WORDS.has(w)))];
}

/** A page split at its `##` headings; the part before the first one goes under the page title. */
function sections(markdown: string, title: string): { heading: string; text: string }[] {
  const out: { heading: string; text: string }[] = [];
  let heading = title;
  let lines: string[] = [];
  const flush = () => {
    const text = lines.join("\n").trim();
    if (text) out.push({ heading, text });
  };
  for (const line of markdown.replace(/\r\n/g, "\n").split("\n")) {
    const m = /^##+\s+(.+)$/.exec(line);
    if (m) {
      flush();
      heading = (m[1] ?? "").trim();
      lines = [];
    } else if (!/^#\s/.test(line)) {
      lines.push(line);
    }
  }
  flush();
  return out;
}

/** A whole-word-start match: "model" finds "models", not "remodel". */
function hits(haystack: string, word: string): boolean {
  return new RegExp(`(^|[^\\p{L}\\p{N}])${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "u").test(haystack);
}

/**
 * The guide sections that share the most words with the question, read in code.
 * Every installed book (the engine's and each app's), in English and in `lang`
 * when a current translation exists. Bounded by QUICK_LIMITS.
 */
export function guideExcerpts(root: string, question: string, lang = "en"): GuideExcerpt[] {
  const words = queryWords(question);
  if (!words.length) return [];
  const langs = lang && lang !== "en" ? ["en", lang] : ["en"];
  const scored: (GuideExcerpt & { score: number })[] = [];
  const seen = new Set<string>();
  for (const book of listGuideBooks(root, "en")) {
    for (const info of book.pages.slice(0, QUICK_LIMITS.pagesPerBook)) {
      for (const l of langs) {
        const page = readGuidePage(root, book.id, info.id, l);
        // a missing or stale translation is served as English: read it once
        if (!page || seen.has(`${book.id}/${info.id}/${page.lang}`)) continue;
        seen.add(`${book.id}/${info.id}/${page.lang}`);
        for (const s of sections(page.markdown, page.title)) {
          const head = `${page.title} ${s.heading}`.toLowerCase();
          const body = s.text.toLowerCase();
          let score = 0;
          for (const w of words) score += (hits(head, w) ? 2 : 0) + (hits(body, w) ? 1 : 0);
          if (score > 0) scored.push({ book: book.id, page: info.id, heading: s.heading, text: s.text, score });
        }
      }
    }
  }
  scored.sort((a, b) => b.score - a.score || a.text.length - b.text.length);
  const out: GuideExcerpt[] = [];
  let used = 0;
  for (const s of scored) {
    if (out.length >= QUICK_LIMITS.excerpts) break;
    const room = QUICK_LIMITS.excerptChars - used;
    if (room < 200) break;
    const text = s.text.length > Math.min(room, QUICK_LIMITS.sectionChars) ? `${s.text.slice(0, Math.min(room, QUICK_LIMITS.sectionChars))}…` : s.text;
    out.push({ book: s.book, page: s.page, heading: s.heading, text });
    used += text.length;
  }
  return out;
}

/** The model a quick answer uses: the same pick as an Agent run in this chat (request,
 *  project default, user default, instance default, the first shown), as "provider/id". */
export async function quickModel(svc: UserModelService, username: string, paths: UserPaths, cfg: InstanceConfig, project: string | null, requested?: string): Promise<string> {
  let projectModel: string | undefined;
  if (project) {
    try {
      projectModel = readSettings(paths.root, projectLayout(paths.root, project)).model ?? undefined;
    } catch {
      // the project is gone: a plain chat now
    }
  }
  const m = await pickAgentModel(svc, username, paths, cfg, requested, projectModel);
  return `${m.provider}/${m.id}`;
}

/** The instruction of a quick answer. Short on purpose: it is the whole prompt. */
export const QUICK_SYSTEM = [
  "You are Molfar, the built-in assistant of Molfar Vertep, an app for AI chats, roleplay and small apps.",
  "This is a quick answer: one reply, no tools. You cannot read, search or change the user's files, apps, chats or settings, and you see no earlier messages.",
  "Answer from the guide sections below when they cover the question, otherwise from general knowledge, and say when you are not sure.",
  `If the request needs the workspace (reading or changing files, apps, cards, settings) or several steps, reply with one line that starts with "${NEEDS_AGENT}" followed by one sentence saying what Agent mode would do.`,
  "Reply in the language of the user's message. Keep it short.",
].join("\n");

/** The request a quick answer sends: built from the message and the excerpts only. */
export function quickRequest(message: string, excerpts: GuideExcerpt[], opts: { model?: string; reasoning?: GenerateRequest["reasoning"]; sessionId: string }): GenerateRequest {
  const guide = excerpts.length
    ? `\n\n# Guide sections\n${excerpts.map((e) => `<section book="${e.book}" page="${e.page}" heading="${e.heading.replace(/"/g, "'")}">\n${e.text}\n</section>`).join("\n")}`
    : "\n\n(No guide section matched this question.)";
  return {
    systemPrompt: QUICK_SYSTEM + guide,
    messages: [{ role: "user", content: message }],
    ...(opts.model ? { model: opts.model } : {}),
    ...(opts.reasoning ? { reasoning: opts.reasoning } : {}),
    // its own cache key: a quick answer must not reuse the agent's cached prefix
    sessionId: `${opts.sessionId}-quick`,
    source: "agent-quick",
  };
}

export interface QuickResult extends AgentRunResult {
  runMode: "quick";
  /** The model said the request needs Agent mode; finalText says why. The message can be sent again as an Agent run. */
  needsAgent?: boolean;
  /** Guide pages the answer was given, as "book/page". */
  guidePages?: string[];
}

/** A quick answer in progress, as the route's run table holds it (Stop aborts the call). */
export interface QuickRun {
  inflight: string | null;
  stop(): void;
}

export interface QuickRunInput {
  generate: (req: GenerateRequest, onDelta?: (delta: string) => void) => Promise<GenerateResult>;
  paths: UserPaths;
  sessionId: string;
  /** For a new session only: an existing one keeps its own. */
  project?: string | null;
  message: string;
  model?: string;
  reasoning?: GenerateRequest["reasoning"];
  lang?: string;
  images?: { data: string; mimeType: string }[];
  imageUrls?: string[];
  signal?: AbortSignal;
  onDelta?: (delta: string) => void;
}

/** One quick answer: pick guide sections, make one model call, save the run. */
export async function runQuick(input: QuickRunInput): Promise<QuickResult> {
  const file = sessionFile(input.paths, input.sessionId);
  if (!fs.existsSync(file)) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const start: SessionStartRecord = { type: "start", at: Date.now(), user: input.message, ...(input.project ? { project: input.project } : {}) };
    fs.writeFileSync(file, `${JSON.stringify(start)}\n`, "utf8");
  }
  const excerpts = guideExcerpts(input.paths.root, input.message, input.lang);
  const req = quickRequest(input.message, excerpts, {
    sessionId: input.sessionId,
    ...(input.model ? { model: input.model } : {}),
    ...(input.reasoning ? { reasoning: input.reasoning } : {}),
  });
  if (input.images?.length) req.images = input.images;
  if (input.signal) req.signal = input.signal;
  let res: GenerateResult | null = null;
  let error: string | undefined;
  try {
    res = await input.generate(req, input.onDelta);
    if (res.error) error = res.error;
  } catch (e) {
    error = (e as Error).message;
  }
  const stopped = input.signal?.aborted === true;
  const raw = (res?.text ?? "").trim();
  const needsAgent = raw.startsWith(NEEDS_AGENT);
  const finalText = needsAgent ? raw.slice(NEEDS_AGENT.length).trim() : raw;
  const u = res?.usage;
  const usage = u ? { input: u.input, output: u.output, cacheRead: u.cacheRead } : undefined;
  const spend = u
    ? { input: u.input, output: u.output, cacheRead: u.cacheRead, cacheWrite: u.cacheWrite, cost: u.priced ? u.costTotal : null, calls: 1, toolCalls: 0 }
    : undefined;
  const guidePages = [...new Set(excerpts.map((e) => `${e.book}/${e.page}`))];
  // a failed call with no text leaves no run behind: the chat shows the error, history stays clean
  if (finalText) {
    const rec: SessionRunRecord = {
      type: "run",
      at: Date.now(),
      user: input.message,
      assistant: finalText,
      ...(input.imageUrls?.length ? { images: input.imageUrls } : {}),
      tools: [],
      turns: [{ text: finalText, tools: [] }],
      ...(res?.reasoning ? { thinking: res.reasoning } : {}),
      ...(usage ? { usage } : {}),
      ...(spend ? { spend } : {}),
      runMode: "quick",
      ...(needsAgent ? { needsAgent: true as const } : {}),
      ...(stopped ? { stopped: true as const } : {}),
    };
    fs.appendFileSync(file, `${JSON.stringify(rec)}\n`, "utf8");
  }
  return {
    runMode: "quick",
    finalText,
    transcript: [],
    turns: [{ ...(finalText ? { text: finalText } : {}), tools: [] }],
    toolTrace: [],
    ...(res?.reasoning ? { thinking: res.reasoning } : {}),
    ...(usage ? { usage } : {}),
    ...(spend ? { spend } : {}),
    ...(stopped ? { stopped: true } : {}),
    ...(error && !stopped ? { error } : {}),
    ...(needsAgent ? { needsAgent: true } : {}),
    ...(guidePages.length ? { guidePages } : {}),
  };
}
