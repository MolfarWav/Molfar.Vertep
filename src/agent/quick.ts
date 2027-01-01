// Quick mode (issue #621): the guide's reference desk. Two model calls at most: the
// first gets the guide's table of contents and picks the pages that answer the
// question; the second answers from those pages, read whole. Neither call carries
// the chat's history, tool results, tool schemas, memory, skills or the workspace.
// It does not use a UserAgent at all, so nothing an Agent run left in its cached
// context can leak in. The run is saved like any other, marked runMode "quick",
// so a later Agent run in the same chat sees the question and the answer.
//
// When the pick fails (an error, no page id in the reply) the pages come from a
// word match done in code, with Ukrainian and Russian word endings folded
// (the pipeline of the built-in skill cyrillic-text-matching).

import fs from "node:fs";
import path from "node:path";
import { listGuideBooks, readGuideCatalog, readGuidePage } from "../guide-pages.js";
import type { GenerateRequest, GenerateResult, UserModelService } from "../models.js";
import type { UserPaths } from "../paths.js";
import type { InstanceConfig } from "../config.js";
import { type AgentRunResult, pickAgentModel, type SessionRunRecord, type SessionStartRecord, sessionFile } from "./agent.js";
import { projectLayout, readSettings } from "./projects.js";
import { has, queryWords, tokens } from "./word-match.js";
import { agentNameOf, DEFAULT_AGENT_NAME, nameNote } from "../agent-identity.js";

export { queryWords };

/** A guide section picked for a question. */
export interface GuideExcerpt {
  book: string;
  page: string;
  heading: string;
  text: string;
}

/** A guide page as a quick answer reads it: in the page's language when a current translation exists. */
export interface GuidePageText {
  book: string;
  bookTitle: string;
  page: string;
  title: string;
  headings: string[];
  markdown: string;
  /** Names of the features this page describes (the book's catalog.json), newest first. */
  features: string[];
  /** The search words of those features, English, Ukrainian and Russian. */
  terms: string[];
}

/** Starting limits (#628: tunable). */
export const QUICK_LIMITS = {
  /** Word match: characters of guide text in one request, all sections together. */
  excerptChars: 6000,
  /** Word match: sections at most. */
  excerpts: 4,
  /** Word match: one section is cut here. */
  sectionChars: 2500,
  /** Pages read per book at most. */
  pagesPerBook: 60,
  /** The table of contents the pick call gets; past this, pages lose their headings, then their features. */
  contentsChars: 9000,
  /** The features named on one line of the contents. */
  featuresChars: 600,
  /** Pages the answer reads at most. */
  pages: 3,
  /** One page is cut here. */
  pageChars: 8000,
  /** All pages of one answer together. */
  pagesChars: 16000,
  /** A model on this computer reads and writes slowly and has a short context: fewer pages, the contents without headings,
   *  and a limit on what it writes, since a small model may repeat itself without end. */
  small: { pages: 2, pageChars: 5000, pagesChars: 7000, contentsChars: 5000, pickTokens: 120, answerTokens: 900 },
};

/** The line the model starts with when the request needs the full agent. */
export const NEEDS_AGENT = "NEEDS_AGENT:";

// ---------- the guide ----------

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

/** Every installed book's pages (the engine's and each app's), in `lang` where a current
 *  translation exists, else English. */
export function guidePages(root: string, lang = "en"): GuidePageText[] {
  const out: GuidePageText[] = [];
  for (const book of listGuideBooks(root, lang)) {
    const catalog = readGuideCatalog(root, book.id);
    for (const info of book.pages.slice(0, QUICK_LIMITS.pagesPerBook)) {
      const page = readGuidePage(root, book.id, info.id, lang);
      if (!page) continue;
      const headings = [...page.markdown.replace(/\r\n/g, "\n").matchAll(/^##\s+(.+)$/gm)].map((m) => (m[1] ?? "").trim()).filter(Boolean);
      const mine = catalog.filter((f) => f.pages.includes(info.id));
      out.push({
        book: book.id,
        bookTitle: book.title,
        page: info.id,
        title: page.title,
        headings,
        markdown: page.markdown,
        // newest first; an older entry whose name a newer one starts with adds nothing
        features: mine.map((f) => f.name).filter((n, i, a) => !a.slice(0, i).some((m) => m.startsWith(n))),
        terms: [...new Set(mine.flatMap((f) => f.terms))],
      });
    }
  }
  return out;
}

/** The table of contents: one line per page, "book/page: Title — heading · heading | features: a; b".
 *  Too long for QUICK_LIMITS.contentsChars: the headings go first, then the features. */
export function guideContents(pages: GuidePageText[], withHeadings = true, withFeatures = true, limit: number = QUICK_LIMITS.contentsChars): string {
  const lines: string[] = [];
  let book = "";
  for (const p of pages) {
    if (p.book !== book) {
      book = p.book;
      lines.push(`## ${p.bookTitle}`);
    }
    const heads = withHeadings && p.headings.length ? ` — ${p.headings.join(" · ")}` : "";
    let feats = withFeatures && p.features?.length ? ` | features: ${p.features.join("; ")}` : "";
    if (feats.length > QUICK_LIMITS.featuresChars) feats = `${feats.slice(0, QUICK_LIMITS.featuresChars - 1).replace(/;[^;]*$/, "")}; …`;
    lines.push(`- ${p.book}/${p.page}: ${p.title}${heads.length > 240 ? `${heads.slice(0, 239)}…` : heads}${feats}`);
  }
  const text = lines.join("\n");
  if (text.length <= limit) return text;
  if (withHeadings) return guideContents(pages, false, withFeatures, limit);
  if (withFeatures) return guideContents(pages, false, false, limit);
  return text.slice(0, limit);
}

/**
 * The guide sections that share the most words with the question, read in code.
 * Every installed book, in English and in `lang` when a current translation exists.
 * Bounded by QUICK_LIMITS. The fallback when the pick call gives no page.
 */
export function guideExcerpts(root: string, question: string, lang = "en"): GuideExcerpt[] {
  const words = queryWords(question);
  if (!words.length) return [];
  const langs = lang && lang !== "en" ? ["en", lang] : ["en"];
  const scored: (GuideExcerpt & { score: number })[] = [];
  const seen = new Set<string>();
  for (const book of listGuideBooks(root, "en")) {
    const catalog = readGuideCatalog(root, book.id);
    for (const info of book.pages.slice(0, QUICK_LIMITS.pagesPerBook)) {
      // a question word that names a feature of this page (its catalog search words, any language)
      const terms = tokens(catalog.filter((f) => f.pages.includes(info.id)).flatMap((f) => f.terms).join(" "));
      const bonus = terms.length ? words.filter((w) => has(terms, w)).length * 2 : 0;
      for (const l of langs) {
        const page = readGuidePage(root, book.id, info.id, l);
        // a missing or stale translation is served as English: read it once
        if (!page || seen.has(`${book.id}/${info.id}/${page.lang}`)) continue;
        seen.add(`${book.id}/${info.id}/${page.lang}`);
        for (const s of sections(page.markdown, page.title)) {
          const head = tokens(`${page.title} ${s.heading}`);
          const body = tokens(s.text);
          let score = bonus;
          for (const w of words) score += (has(head, w) ? 2 : 0) + (has(body, w) ? 1 : 0);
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

// ---------- the two calls ----------

/** The instruction of the pick call. */
export const PICK_SYSTEM = [
  "You pick pages of the Molfar Vertep guide for a question. Molfar Vertep is an app for AI chats, roleplay and small apps; each book is the engine's or one installed app's guide.",
  `Reply with the ids of the pages that answer the question, most useful first, one per line, at most ${QUICK_LIMITS.pages}, exactly as written in the contents (book/page). Nothing else.`,
  "Match by meaning: the question may use other words or another language than the contents.",
  "Reply NONE when no page is about the question.",
].join("\n");

/** The instruction of the answer call. Short on purpose: it is the whole prompt besides the pages. */
export const QUICK_SYSTEM = [
  "You are Molfar, the built-in assistant of Molfar Vertep, an app for AI chats, roleplay and small apps. This is Quick answer: you are the app's reference desk.",
  "You answer questions about how Molfar Vertep and its installed apps work, from the guide pages below. One reply, no tools: you cannot read or change the user's files, apps, chats or settings, and you see no earlier messages.",
  "Explaining how to do something is your job: give the steps from the guide, naming screens and buttons as the guide does.",
  `Only when the user asks you to do or check something in their own workspace (change a card, read a chat, fix an app, look at their settings) reply with one line that starts with "${NEEDS_AGENT}" followed by one sentence saying what Agent mode would do. Never for a question the guide answers.`,
  "When the pages do not cover the question, say so in one sentence and name the closest pages from the contents (book and page title), which the user can open in Help > Guide. Never invent screens, buttons, settings or features.",
  "Asked what you can do here: you answer questions about the app from its guide; Agent mode does the work in the workspace.",
  "A question that is not about the app: answer briefly.",
  "Reply in the language of the user's message. Keep it short; steps as a short list.",
].join("\n");

interface CallOpts {
  model?: string;
  reasoning?: GenerateRequest["reasoning"];
  sessionId: string;
}

const callBase = (opts: CallOpts) => ({
  ...(opts.model ? { model: opts.model } : {}),
  // its own cache key: a quick answer must not reuse the agent's cached prefix
  sessionId: `${opts.sessionId}-quick`,
  source: "agent-quick",
});

/** The first call: the question and the table of contents, nothing else. */
export function pickRequest(message: string, contents: string, opts: CallOpts): GenerateRequest {
  return {
    systemPrompt: `${PICK_SYSTEM}\n\n# Contents\n${contents}`,
    messages: [{ role: "user", content: message }],
    // a lookup: no thinking needed (a model that cannot switch it off gets its lowest level)
    reasoning: "off",
    ...callBase(opts),
  };
}

/** The page ids in the pick call's reply that name real pages, in order, at most QUICK_LIMITS.pages. */
export function parsePick(text: string, pages: GuidePageText[]): string[] {
  const known = new Set(pages.map((p) => `${p.book}/${p.page}`));
  const out: string[] = [];
  for (const m of text.toLowerCase().matchAll(/[a-z0-9][a-z0-9_-]*\/[a-z0-9][a-z0-9-]*/g)) {
    if (known.has(m[0]) && !out.includes(m[0])) out.push(m[0]);
    if (out.length >= QUICK_LIMITS.pages) break;
  }
  return out;
}

/** The second call: the message, the instruction, the picked pages read whole and the titles of the rest. */
export function quickRequest(message: string, pages: GuidePageText[], contents: string, opts: CallOpts, agentName: string = DEFAULT_AGENT_NAME, limits: { pageChars: number; pagesChars: number } = QUICK_LIMITS): GenerateRequest {
  const parts: string[] = [];
  let used = 0;
  for (const p of pages) {
    const room = Math.min(limits.pageChars, limits.pagesChars - used);
    if (room < 500) break;
    const text = p.markdown.length > room ? `${p.markdown.slice(0, room)}…` : p.markdown;
    parts.push(`<page book="${p.book}" page="${p.page}" title="${p.title.replace(/"/g, "'")}">\n${text}\n</page>`);
    used += text.length;
  }
  const guide = parts.length ? `\n\n# Guide pages\n${parts.join("\n")}` : "\n\n(No guide page was found for this question.)";
  const toc = contents ? `\n\n# Guide contents\n${contents}` : "";
  return {
    systemPrompt: QUICK_SYSTEM.replace("You are Molfar,", `You are ${agentName},`) + nameNote(agentName) + guide + toc,
    messages: [{ role: "user", content: message }],
    ...(opts.reasoning ? { reasoning: opts.reasoning } : {}),
    ...callBase(opts),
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
  /** The model runs on this computer: a shorter request (QUICK_LIMITS.small). */
  small?: boolean;
  signal?: AbortSignal;
  onDelta?: (delta: string) => void;
}

type Usage = NonNullable<GenerateResult["usage"]>;

/** One quick answer: pick guide pages, answer from them, save the run. */
export async function runQuick(input: QuickRunInput): Promise<QuickResult> {
  const file = sessionFile(input.paths, input.sessionId);
  if (!fs.existsSync(file)) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const start: SessionStartRecord = { type: "start", at: Date.now(), user: input.message, ...(input.project ? { project: input.project } : {}) };
    fs.writeFileSync(file, `${JSON.stringify(start)}\n`, "utf8");
  }
  const opts: CallOpts = { sessionId: input.sessionId, ...(input.model ? { model: input.model } : {}), ...(input.reasoning ? { reasoning: input.reasoning } : {}) };
  const usages: Usage[] = [];
  let calls = 0;

  // 1. pick pages from the contents (no images: the titles are text)
  const all = guidePages(input.paths.root, input.lang);
  const contents = input.small ? guideContents(all, false, true, QUICK_LIMITS.small.contentsChars) : guideContents(all);
  let picked: string[] = [];
  if (all.length) {
    const req = pickRequest(input.message, contents, opts);
    if (input.small) req.presetParams = { max_tokens: QUICK_LIMITS.small.pickTokens };
    if (input.signal) req.signal = input.signal;
    calls++;
    try {
      const res = await input.generate(req);
      if (res.usage) usages.push(res.usage);
      if (!res.error) picked = parsePick(res.text ?? "", all);
    } catch {
      // the word match below stands in
    }
  }
  // 2. no page from the pick: the pages of the best word matches
  if (!picked.length && !input.signal?.aborted) {
    for (const e of guideExcerpts(input.paths.root, input.message, input.lang)) {
      const id = `${e.book}/${e.page}`;
      if (!picked.includes(id)) picked.push(id);
      if (picked.length >= 2) break;
    }
  }
  if (input.small) picked = picked.slice(0, QUICK_LIMITS.small.pages);
  const pages = picked.map((id) => all.find((p) => `${p.book}/${p.page}` === id)).filter((p): p is GuidePageText => !!p);

  // 3. the answer, from the pages read whole
  let res: GenerateResult | null = null;
  let error: string | undefined;
  if (!input.signal?.aborted) {
    const req = quickRequest(input.message, pages, all.length ? guideContents(all, false, !input.small, input.small ? QUICK_LIMITS.small.contentsChars : undefined) : "", opts, agentNameOf(input.paths.root), input.small ? QUICK_LIMITS.small : undefined);
    if (input.small) req.presetParams = { max_tokens: QUICK_LIMITS.small.answerTokens };
    if (input.images?.length) req.images = input.images;
    if (input.signal) req.signal = input.signal;
    calls++;
    try {
      res = await input.generate(req, input.onDelta);
      if (res.usage) usages.push(res.usage);
      if (res.error) error = res.error;
    } catch (e) {
      error = (e as Error).message;
    }
  }
  const stopped = input.signal?.aborted === true;
  const raw = (res?.text ?? "").trim();
  const needsAgent = raw.startsWith(NEEDS_AGENT);
  const finalText = needsAgent ? raw.slice(NEEDS_AGENT.length).trim() : raw;
  const sum = (k: "input" | "output" | "cacheRead" | "cacheWrite") => usages.reduce((n, u) => n + (u[k] ?? 0), 0);
  const priced = usages.length > 0 && usages.every((u) => u.priced);
  const usage = usages.length ? { input: sum("input"), output: sum("output"), cacheRead: sum("cacheRead") } : undefined;
  const spend = usages.length
    ? { input: sum("input"), output: sum("output"), cacheRead: sum("cacheRead"), cacheWrite: sum("cacheWrite"), cost: priced ? usages.reduce((n, u) => n + (u.costTotal ?? 0), 0) : null, calls, toolCalls: 0 }
    : undefined;
  const guidePagesUsed = pages.map((p) => `${p.book}/${p.page}`);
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
    ...(guidePagesUsed.length ? { guidePages: guidePagesUsed } : {}),
  };
}
