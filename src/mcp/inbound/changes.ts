/**
 * Changes an external client asks for (#626). A client can only leave a request: one text field of one card.
 * It is written after the owner presses Apply in the shell, through Roleplay's own card operations (#623), so
 * the card's rules and the undo are the app's. The review behind every rule here: `.fork/handbook/engine-mcp-inbound.md`.
 *
 * Requests live in memory only: a restart drops them, and no file, sync or backup ever holds one.
 */
import { randomBytes } from "node:crypto";
import type { InboundClient } from "./grants.js";
import { answerOf, args, get, id, isBag, Refused, text, type Bag, type InboundRead } from "./operations.js";

const MINUTE = 60_000;
export const CHANGE_LIMITS = {
  waitingPerClient: 3,
  askedPerHour: 12,
  expiresInMinutes: 30,
  maxTextLength: 10_000,
} as const;
/** How long a decided request is remembered: for its client, and to refuse the same text again. */
const KEEP_MS = 60 * MINUTE;
/** Roleplay keeps an undo record for an hour; ours ends a little earlier. */
const UNDO_MS = 55 * MINUTE;
/** What `card_fields` shows of a value. A client that saw a longer one saw only its start. */
const SHOWN = 1500;

export type ChangeState = "waiting" | "applying" | "applied" | "undone" | "refused" | "expired" | "stale";
/** Why a request ended without a write; the shell has the words. */
export type ChangeReason = "card-changed" | "access-ended" | "app-refused" | "not-kept";

export interface ChangeRequest {
  id: string;
  username: string;
  clientId: string;
  clientName: string;
  characterId: string;
  characterName: string;
  field: string;
  /** A profile subject: `main` or `cast:<n>`. */
  subject?: string;
  subjectName?: string;
  before: string;
  after: string;
  /** The card's revision the old value was read at. */
  base: string;
  /** Texts Roleplay writes anew because of this change (a Profile writes the description). */
  alsoRewrites: string[];
  state: ChangeState;
  reason?: ChangeReason;
  /** The app's own words for a refusal. */
  detail?: string;
  createdAt: number;
  expiresAt: number;
  decidedAt?: number;
  undoId?: string;
}

/** What the shell shows. The undo record's id stays here. */
export type ChangeView = Omit<ChangeRequest, "username" | "base" | "undoId"> & { undoUntil?: number };

/** The two routes a decision writes through, and the preview that checks a request. */
export type InboundWrite = (route: "/card-ops/preview" | "/card-ops/apply" | "/card-ops/undo", body: Bag) => Promise<{ status: number; payload: unknown } | null>;
export interface CardApp {
  read: InboundRead;
  write: InboundWrite;
}

/** A name from a card or a profile, shown on the request: one short line with nothing invisible in it. */
const shortName = (value: unknown): string =>
  (typeof value === "string" ? value : "").replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\p{Default_Ignorable_Code_Point}]+/gu, " ").trim().slice(0, 96);

// control characters but tab and newline, and the invisible copies of ASCII ("tags")
// biome-ignore lint/suspicious/noControlCharactersInRegex: refusing them is the point
const NEVER = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F]|[\u{E0000}-\u{E007F}]/u;

/** A new text as it will be written: line ends as the app stores them. Refuses what no card text needs. */
function newText(value: unknown, what: string): string {
  const raw = text(value, what, CHANGE_LIMITS.maxTextLength);
  if (raw === undefined) throw new Refused(`${what} is missing`);
  const clean = raw.replace(/\r\n?/g, "\n");
  if (NEVER.test(clean)) throw new Refused(`${what} holds control or invisible tag characters`);
  if (/\p{Surrogate}/u.test(clean)) throw new Refused(`${what} holds a broken character`);
  return clean;
}

/** The fields a client may ask about: the app's own list without names, lists and everything that is not a text. */
export function writableFields(catalogue: Bag): string[] {
  const list = (group: string) => (Array.isArray(catalogue[group]) ? catalogue[group] : []).filter((f): f is string => typeof f === "string");
  return [
    // a name ties souls, relations and sprites to the card; tags, greetings and `lists` are lists. A list this does not
    // know by name is refused when its value is read, or by the app's preview.
    ...list("core").filter((f) => !["name", "tags", "alternate_greetings"].includes(f)).map((f) => `core.${f}`),
    ...list("profile").filter((f) => !/^(lists\.|identity\.(first|family)$)/.test(f)).map((f) => `profile.${f}`),
  ];
}

/** The stored text behind a field the app showed cut short. What it finds has to match what was shown. */
function wholeText(card: Bag, field: string, subject: string): unknown {
  const [group, key = "", leaf] = field.split(".");
  if (group === "core") return card[key];
  const root = isBag(card.extensions) && isBag(card.extensions.molfar_profile) ? card.extensions.molfar_profile : {};
  const member = /^cast:(\d+)$/.exec(subject);
  const profile = member ? (Array.isArray(root.cast) ? root.cast[Number(member[1]) - 1] : undefined) : root;
  const section = isBag(profile) ? profile[key] : undefined;
  return isBag(section) ? section[leaf ?? "text"] : undefined;
}

/** A field's exact stored text and the card's revision at that moment. */
async function exactText(read: InboundRead, characterId: string, field: string, subject: string | undefined): Promise<{ value: string; revision: string }> {
  const got = await get(read, "/card-ops/fields", { characterId, fields: field, ...(subject ? { subject } : {}) });
  const row = Array.isArray(got.fields) ? got.fields[0] : undefined;
  if (!isBag(row) || row.field !== field || typeof got.revision !== "string") throw new Refused("The Roleplay app gave no data.", 502);
  if (row.value === null || row.value === undefined) return { value: "", revision: got.revision };
  if (typeof row.value !== "string") throw new Refused(`${field} is not a text. Only text fields can be changed.`, 422);
  if (row.truncated !== true) return { value: row.value, revision: got.revision };
  const whole = wholeText(await get(read, `/characters/${characterId}`, {}), field, subject ?? "main");
  const shown = row.value.replace(/…$/, "");
  if (typeof whole !== "string" || whole.length !== row.length || !whole.startsWith(shown)) throw new Refused("The card changed while it was read. Read it again.", 409);
  return { value: whole, revision: got.revision };
}

const sameSubject = (a: unknown, b: string | undefined): boolean => (a ?? "main") === (b ?? "main");

/** Asks the app what the change would do, without making it. It has to be this one field with this one text. */
async function preview(write: InboundWrite, r: Pick<ChangeRequest, "characterId" | "field" | "subject" | "base" | "after">): Promise<{ previewId: string; alsoRewrites: string[] }> {
  const change = { field: r.field, ...(r.subject ? { subject: r.subject } : {}), value: r.after, mode: "set" };
  const got = answerOf(await write("/card-ops/preview", { v: 1, target: { kind: "card", id: r.characterId }, base: r.base, changes: [change] }));
  const diff = Array.isArray(got.diff) ? got.diff : [];
  const one = diff[0];
  if (typeof got.previewId !== "string" || diff.length !== 1 || !isBag(one) || one.field !== r.field || !sameSubject(one.subject, r.subject) || one.after !== r.after) {
    throw new Refused("The Roleplay app would change something else than asked.", 502);
  }
  return { previewId: got.previewId, alsoRewrites: (Array.isArray(got.alsoRewrites) ? got.alsoRewrites : []).map(shortName) };
}

export class ChangeDesk {
  private readonly requests = new Map<string, ChangeRequest>();
  /** When each client asked, for the hourly limit. */
  private readonly asked = new Map<string, number[]>();

  /** `allowed`: the client's permission to ask still stands and its account may grant one. Read anew at each step. */
  constructor(private readonly allowed: (username: string, clientId: string) => boolean) {}

  /** Lets time and withdrawn permissions act, before anything is read or decided. */
  private sweep(): void {
    const now = Date.now();
    for (const r of this.requests.values()) {
      if (r.state === "waiting" && now >= r.expiresAt) this.end(r, "expired");
      else if (r.state === "waiting" && !this.allowed(r.username, r.clientId)) this.end(r, "refused", "access-ended");
      if (r.decidedAt !== undefined && now - r.decidedAt > KEEP_MS) this.requests.delete(r.id);
    }
    for (const [key, times] of this.asked) if (times.every((t) => now - t > KEEP_MS)) this.asked.delete(key);
  }

  private end(r: ChangeRequest, state: ChangeState, reason?: ChangeReason, detail?: string): void {
    r.state = state;
    r.decidedAt = Date.now();
    if (reason) r.reason = reason;
    if (detail) r.detail = detail.slice(0, 300);
  }

  private own(username: string, requestId: string): ChangeRequest {
    this.sweep();
    const r = this.requests.get(requestId);
    if (!r || r.username !== username) throw new Refused("no such request", 404);
    return r;
  }

  private checkRoom(username: string, client: InboundClient, like: Pick<ChangeRequest, "characterId" | "field" | "subject">): void {
    this.sweep();
    const mine = [...this.requests.values()].filter((r) => r.username === username && r.clientId === client.id && (r.state === "waiting" || r.state === "applying"));
    if (mine.some((r) => r.characterId === like.characterId && r.field === like.field && sameSubject(r.subject, like.subject))) {
      throw new Refused("A change of this field waits for the owner already.", 409);
    }
    if (mine.length >= CHANGE_LIMITS.waitingPerClient) throw new Refused(`${CHANGE_LIMITS.waitingPerClient} changes wait for the owner already. Wait until they decide.`, 429);
    const recent = (this.asked.get(`${username}/${client.id}`) ?? []).filter((t) => Date.now() - t < KEEP_MS);
    if (recent.length >= CHANGE_LIMITS.askedPerHour) throw new Refused(`No more than ${CHANGE_LIMITS.askedPerHour} changes may be asked for in an hour.`, 429);
  }

  /** `request_card_change`: checks everything now, so the owner never sees a request that could not be applied. */
  async ask(username: string, client: InboundClient, raw: unknown, app: CardApp): Promise<Bag> {
    const a = args(raw, ["characterId", "field", "subject", "revision", "text", "replaces"]);
    const characterId = id(a.characterId, "characterId");
    const field = text(a.field, "field", 80) ?? "";
    const subject = text(a.subject, "subject", 20);
    const revision = text(a.revision, "revision", 100);
    if (!revision) throw new Refused("revision is missing: pass the one card_fields answered with");
    const passage = a.replaces === undefined ? undefined : newText(a.replaces, "replaces");
    const given = newText(a.text, "text");
    const catalogue = await get(app.read, "/card-ops/catalogue", {});
    if (!writableFields(isBag(catalogue.fields) ? catalogue.fields : {}).includes(field)) throw new Refused("This field cannot be changed from outside. capabilities names the ones that can.", 422);
    if (subject !== undefined && (!field.startsWith("profile.") || !/^(main|cast:[1-9]\d{0,3})$/.test(subject))) throw new Refused("subject is main or cast:<n>, for profile fields only");
    this.checkRoom(username, client, { characterId, field, ...(subject ? { subject } : {}) });

    const outline = await get(app.read, "/card-ops/outline", { characterId });
    const now = await exactText(app.read, characterId, field, subject);
    if (now.revision !== revision) throw new Refused("The card changed since you read it. Read the field again.", 409);
    let after = given.trim();
    if (passage !== undefined) {
      if (!passage || now.value.split(passage).length !== 2) throw new Refused("replaces has to stand in the field exactly once.", 422);
      // a function: "$&" in a text means itself
      after = now.value.replace(passage, () => given).trim();
    } else if (now.value.length > SHOWN) {
      throw new Refused(`This text is ${now.value.length} characters long and card_fields shows the first ${SHOWN}. Name the passage to change in replaces.`, 422);
    }
    if (!after) throw new Refused("A text cannot be emptied from outside.", 422);
    if (after === now.value) throw new Refused("Nothing would change.", 422);
    const draft = { characterId, field, ...(subject ? { subject } : {}), base: now.revision, after };
    const { alsoRewrites } = await preview(app.write, draft);

    // the reads took time: the limits again, with nothing between this check and the entry
    this.checkRoom(username, client, draft);
    if (!this.allowed(username, client.id)) throw new Refused("This client may not ask to change cards.", 403);
    if ([...this.requests.values()].some((r) => r.username === username && r.clientId === client.id && r.state === "refused" && r.characterId === characterId && r.field === field && sameSubject(r.subject, subject) && r.after === after)) {
      throw new Refused("The owner refused this change already. Do not ask for it again.", 403);
    }
    const subjects = isBag(outline.profile) && Array.isArray(outline.profile.subjects) ? outline.profile.subjects : [];
    const subjectName = subject && subject !== "main" ? shortName(subjects.filter(isBag).find((s) => s.id === subject)?.name) : "";
    const at = Date.now();
    const request: ChangeRequest = {
      id: randomBytes(12).toString("hex"),
      username,
      clientId: client.id,
      clientName: client.name,
      characterName: shortName(outline.name) || characterId,
      ...draft,
      ...(subjectName ? { subjectName } : {}),
      before: now.value,
      alsoRewrites,
      state: "waiting",
      createdAt: at,
      expiresAt: at + CHANGE_LIMITS.expiresInMinutes * MINUTE,
    };
    this.requests.set(request.id, request);
    const key = `${username}/${client.id}`;
    this.asked.set(key, [...(this.asked.get(key) ?? []).filter((t) => at - t < KEEP_MS), at]);
    return { ...this.statusOf(request), message: "Nothing has changed yet. It waits for the owner in Molfar Vertep, who sees the old and the new text and decides. Ask change_status later; do not wait for it in a loop." };
  }

  private statusOf(r: ChangeRequest): Bag {
    const notes: Record<ChangeState, string> = {
      waiting: "The owner has not decided yet.",
      applying: "The owner has not decided yet.",
      applied: "The owner approved it and the card was changed.",
      undone: "The owner approved it, then put the old text back.",
      refused: r.reason === "access-ended" ? "The owner ended this client's permission to ask." : "The owner refused it.",
      expired: "The owner did not decide in time. Nothing was changed.",
      stale: "The card changed after the request, or the app refused it. It was not applied. Read the field again before asking anew.",
    };
    return {
      requestId: r.id,
      state: r.state === "applying" ? "waiting" : r.state,
      characterId: r.characterId,
      field: r.field,
      ...(r.subject ? { subject: r.subject } : {}),
      note: notes[r.state],
      ...(r.state === "waiting" || r.state === "applying" ? { expiresAt: new Date(r.expiresAt).toISOString() } : {}),
    };
  }

  /** `change_status`: a client hears about its own requests only. */
  status(username: string, client: InboundClient, raw: unknown): Bag {
    const a = args(raw, ["requestId"]);
    const wanted = text(a.requestId, "requestId", 40);
    this.sweep();
    const r = wanted ? this.requests.get(wanted) : undefined;
    if (!r || r.username !== username || r.clientId !== client.id) throw new Refused("No such request of this client. Molfar Vertep forgets a request an hour after it was decided, and when it restarts.", 404);
    return this.statusOf(r);
  }

  /** The owner's list: what waits first, then what was decided in the last hour. */
  list(username: string): ChangeView[] {
    this.sweep();
    return [...this.requests.values()]
      .filter((r) => r.username === username)
      // the one that waited longest first, then the newest decision
      .sort((x, y) => Number(y.state === "waiting") - Number(x.state === "waiting") || (x.state === "waiting" ? x.createdAt - y.createdAt : (y.decidedAt ?? 0) - (x.decidedAt ?? 0)))
      .map((r) => this.view(r));
  }

  private view(r: ChangeRequest): ChangeView {
    const { username: _u, base: _b, undoId, ...shown } = r;
    const undoUntil = (r.decidedAt ?? 0) + UNDO_MS;
    return { ...shown, ...(r.state === "applied" && undoId && Date.now() < undoUntil ? { undoUntil } : {}) };
  }

  refuse(username: string, requestId: string): ChangeView {
    const r = this.own(username, requestId);
    if (r.state !== "waiting") throw new Refused("This request was decided already.", 409);
    this.end(r, "refused");
    return this.view(r);
  }

  /** The owner's yes. Spends the request whatever happens, and writes only what the owner was shown. */
  async apply(username: string, requestId: string, app: CardApp): Promise<ChangeView> {
    const r = this.own(username, requestId);
    if (r.state !== "waiting") throw new Refused("This request was decided already.", 409);
    r.state = "applying";
    try {
      const now = await exactText(app.read, r.characterId, r.field, r.subject);
      if (now.revision !== r.base || now.value !== r.before) return this.fail(r, "card-changed");
      // a preview of its own: the one of the request lay in the workspace for minutes
      const { previewId, alsoRewrites } = await preview(app.write, r);
      if (alsoRewrites.join() !== r.alsoRewrites.join()) return this.fail(r, "card-changed");
      if (!this.allowed(username, r.clientId)) {
        this.end(r, "refused", "access-ended");
        return this.view(r);
      }
      const seen = () => exactText(app.read, r.characterId, r.field, r.subject).then((x) => x.value, () => null);
      let done: Bag;
      try {
        done = answerOf(await app.write("/card-ops/apply", { v: 1, previewId }));
      } catch (e) {
        // the write may have landed although the answer did not
        if ((await seen()) !== r.after) throw e;
        this.end(r, "applied");
        return this.view(r);
      }
      const undoId = typeof done.undoId === "string" ? done.undoId : undefined;
      if ((await seen()) !== r.after) {
        if (undoId) await app.write("/card-ops/undo", { v: 1, undoId }).catch(() => null);
        return this.fail(r, "not-kept");
      }
      this.end(r, "applied");
      if (undoId) r.undoId = undoId;
      // our own write moved the card on: what else waits for it was asked about a card that differs only by this
      for (const other of this.requests.values()) {
        if (typeof done.revision === "string" && other.state === "waiting" && other.username === username && other.characterId === r.characterId && other.base === r.base) other.base = done.revision;
      }
      return this.view(r);
    } catch (e) {
      if (!(e instanceof Refused)) {
        this.fail(r, "app-refused");
        throw e;
      }
      return this.fail(r, e.status === 409 || e.status === 404 ? "card-changed" : "app-refused", e.message);
    }
  }

  private fail(r: ChangeRequest, reason: ChangeReason, detail?: string): ChangeView {
    this.end(r, "stale", reason, detail);
    return this.view(r);
  }

  /** Puts the old text back; the app refuses when that text was changed again. */
  async undo(username: string, requestId: string, app: CardApp): Promise<ChangeView> {
    const r = this.own(username, requestId);
    const undoId = r.undoId;
    if (r.state !== "applied" || !undoId || Date.now() >= (r.decidedAt ?? 0) + UNDO_MS) throw new Refused("This change cannot be undone any more.", 409);
    // spent before the first await; given back when nothing was written
    delete r.undoId;
    try {
      answerOf(await app.write("/card-ops/undo", { v: 1, undoId }));
    } catch (e) {
      if (!(e instanceof Refused) || e.status !== 409) r.undoId = undoId;
      throw e;
    }
    // the undo record lay in the workspace too: say so when something else came back
    const now = await exactText(app.read, r.characterId, r.field, r.subject).catch(() => null);
    if (now?.value !== r.before) throw new Refused("The old text did not come back as it was. Check the card.", 502);
    r.state = "undone";
    return this.view(r);
  }

  /** "Refuse and stop this app asking": its other waiting requests go too. The switch itself is the caller's. */
  refuseAll(username: string, clientId: string): void {
    this.sweep();
    for (const r of this.requests.values()) if (r.username === username && r.clientId === clientId && r.state === "waiting") this.end(r, "refused");
  }
}
