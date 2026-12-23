/**
 * What a pull asks the user about, and what it settles by itself (#609).
 *
 * Three rules on top of the three-way plan:
 * - A file an official app writes for its own bookkeeping (a counter, a stamp,
 *   a list it builds again) is never a question: the newer side wins.
 * - A Roleplay chat is one thing. Its World, Dashboard and memory files live in
 *   other folders, and half of them from each device would not fit together,
 *   so one choice covers all of them.
 *
 * An app's code is one thing too (#682): app-code.ts says when it is split and
 * which side wins without a question.
 *
 * The lists name the official apps only: another app's file of the same name may
 * hold something the user wrote, and stays a question.
 */
import { type CodeSides, splitCode } from "./app-code.js";
import { type ConflictGroup, type Plan, areaOf, groupConflicts } from "./manifest.js";

export type Choice = "mine" | "theirs";

/** Bookkeeping that belongs to no chat, by app id, as paths under its `data/`. */
const SERVICE: Record<string, RegExp> = {
  roleplay: /^(litopys\/(embed-auto|worker|wake)\.json|litopys\/embed-want\/[^/]+|letters\/day\.json|meanwhile\/feed\.json)$/,
  social: /^(city\/now\.json|forum\/(log|events|life-used)\.json|firstlog\.json|journal\/(state|seen)\.json|life\/people-meta\.json|rp-news\/feed\.json)$/,
};

const ID = "([A-Za-z0-9_-]{1,200})";

/** A chat's content: a collision on any of these asks about the whole chat. */
const CHAT_CONTENT = [
  new RegExp(`^chats/${ID}(\\.|\\.parts/)[^/]+$`),
  new RegExp(`^lorebooks/world-${ID}\\.json$`),
  new RegExp(`^(?:world/state|dashboard/(?:state|notes|voices|agent|rebase)|registry|litopys/chats|meanwhile/state|direction/state|lore-known)/${ID}\\.json$`),
  new RegExp(`^agents/state/${ID}/[^/]+$`),
];

/** What the app keeps about a chat for itself (rollback snapshots, traces, run
 *  logs, indexes): it goes where its chat goes and is never the question. */
const CHAT_UPKEEP = [
  new RegExp(`^(?:world/(?:snaps|dice)|litopys/(?:insert|trace-ring|fired|prompt-cut|far|recall)|databank-trace|fired-log|dashboard/(?:notice|nudge|fast)|agents/(?:runs|inserts))/${ID}(?:\\.[a-z]+)?\\.json$`),
];

const CHATS_APP = "roleplay";

function dataPath(key: string): { app: string; rel: string } | null {
  const m = /^w\/apps\/([^/]+)\/data\/(.+)$/.exec(key);
  return m ? { app: m[1]!, rel: m[2]! } : null;
}

/** The chat a file belongs to, as the id of its group; null for the rest. */
export function chatOf(key: string): { chat: string; upkeep: boolean } | null {
  const d = dataPath(key);
  if (!d || d.app !== CHATS_APP) return null;
  for (const [list, upkeep] of [[CHAT_CONTENT, false], [CHAT_UPKEEP, true]] as const) {
    for (const re of list) {
      const id = re.exec(d.rel)?.[1];
      if (id) return { chat: `w/apps/${d.app}/data/chats/${id}`, upkeep };
    }
  }
  return null;
}

export function isService(key: string): boolean {
  const d = dataPath(key);
  return !!d && Object.hasOwn(SERVICE, d.app) && SERVICE[d.app]!.test(d.rel);
}

export interface Sorted {
  /** changed there only and tied to no choice: every pull applies them */
  down: string[];
  /** the questions, one per thing; a chat's group holds every file of the chat
   *  that differs, not only the ones that collide */
  groups: ConflictGroup[];
  /** collisions settled without a question, with the side that wins */
  settled: Record<string, Choice>;
  /** apps whose code changed on both sides and needs no question: the side
   *  whose code stays, whole */
  code: { app: string; side: Choice; files: string[] }[];
}

/** `newer` says which side of a colliding file was written later, `sides` what
 *  the two devices hold of each app in `splitCode(plan)`. */
export function sortPlan(plan: Plan, newer: (key: string) => Choice, sides: Record<string, CodeSides> = {}): Sorted {
  const up = new Set(plan.up);
  const down = new Set(plan.down);
  const collides = new Set(plan.conflicts);
  const settled: Record<string, Choice> = {};
  const chats = new Map<string, { key: string; upkeep: boolean }[]>();
  const rest: string[] = [];
  const asked: ConflictGroup[] = [];
  const code: Sorted["code"] = [];
  const ofCode = new Set<string>();
  for (const [app, files] of splitCode(plan)) {
    for (const f of files) {
      ofCode.add(f);
      down.delete(f);
    }
    const s = Object.hasOwn(sides, app) ? sides[app]! : { mine: null, theirs: null };
    if (s.choice) code.push({ app, side: s.choice, files });
    else {
      const id = `w/apps/${app}/code`;
      asked.push({ id, app, label: "code", ...areaOf(id), files, versions: { mine: s.mine, theirs: s.theirs } });
    }
  }
  for (const key of [...plan.up, ...plan.down, ...plan.conflicts].sort()) {
    if (ofCode.has(key)) continue;
    const c = chatOf(key);
    if (c) {
      const list = chats.get(c.chat) ?? [];
      list.push({ key, upkeep: c.upkeep });
      chats.set(c.chat, list);
    } else if (collides.has(key)) {
      if (isService(key)) settled[key] = newer(key);
      else rest.push(key);
    }
  }

  for (const [id, files] of chats) {
    const content = files.filter((f) => !f.upkeep);
    if (content.some((f) => collides.has(f.key))) {
      const parts = [...new Set(content.map((f) => areaOf(f.key).kind))].filter((k) => k !== "chats");
      asked.push({
        id, app: CHATS_APP, label: `chats/${id.slice(id.lastIndexOf("/") + 1)}`, ...areaOf(id),
        files: files.map((f) => f.key), ...(parts.length ? { parts } : {}),
      });
      for (const f of files) down.delete(f.key);
      continue;
    }
    // only the upkeep collides: it goes where the chat itself went
    const here = content.some((f) => up.has(f.key));
    const there = content.some((f) => down.has(f.key));
    for (const f of files) if (collides.has(f.key)) settled[f.key] = here === there ? newer(f.key) : there ? "theirs" : "mine";
  }

  const groups = [...asked, ...groupConflicts(rest)].sort((a, b) => (a.id < b.id ? -1 : 1));
  return { down: [...down], groups, settled, code };
}
