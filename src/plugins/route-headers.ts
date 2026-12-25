/**
 * The headers a plugin route may put on its answer (#728). A route answers from the engine's own origin, so this is a
 * short list of what helps the browser with the file and cannot change who may read it or what it may run: no cookies,
 * no content-security-policy, no cross-origin headers, no redirect. The type goes in `contentType`.
 */
import { contentDisposition } from "../server/disposition.js";

const VALUE_MAX = 1000;
/** What a header value may carry as it is; control characters would end the header. */
const PLAIN = /^[\x20-\x7e]*$/;

/** A plugin writes the file name as it is; the header needs it encoded (see disposition.ts). */
function disposition(value: string): string | null {
  const kind = /^\s*(attachment|inline)\s*(?:;|$)/i.exec(value)?.[1]?.toLowerCase() as "attachment" | "inline" | undefined;
  if (!kind) return null;
  // already encoded by the plugin
  if (PLAIN.test(value) && /;\s*filename\*\s*=/i.test(value)) return value.trim();
  const m = /;\s*filename\s*=\s*(?:"((?:[^"\\]|\\.)*)"|([^;]*))/i.exec(value);
  const name = (m?.[1]?.replace(/\\(.)/g, "$1") ?? m?.[2] ?? "").trim();
  return name ? contentDisposition(kind, name) : kind;
}

/** Every answer is one user's, so nothing between the engine and the browser may keep it for others. */
function cacheControl(value: string): string | null {
  if (!PLAIN.test(value) || /\b(public|s-maxage)\b/i.test(value)) return null;
  return /\b(private|no-store)\b/i.test(value) ? value.trim() : `private, ${value.trim()}`;
}

const ALLOWED: Record<string, (value: string) => string | null> = {
  "content-disposition": disposition,
  "cache-control": cacheControl,
  "last-modified": (v) => (PLAIN.test(v) && !Number.isNaN(Date.parse(v)) ? v.trim() : null),
};

/** The headers to send, and the names that were left out (for the plugin's log). */
export function routeHeaders(raw: unknown): { headers: Record<string, string>; refused: string[] } {
  const headers: Record<string, string> = {};
  const refused: string[] = [];
  if (raw === undefined || raw === null) return { headers, refused };
  if (typeof raw !== "object" || Array.isArray(raw)) return { headers, refused: ["(headers is not an object of name: text)"] };
  for (const [key, value] of Object.entries(raw)) {
    const name = key.trim().toLowerCase();
    const clean = Object.hasOwn(ALLOWED, name) ? ALLOWED[name] : undefined;
    const out = clean && typeof value === "string" && value.trim() && value.length <= VALUE_MAX ? clean(value) : null;
    if (out === null) refused.push(name.slice(0, 60).replace(/[^\x21-\x7e]/g, "?"));
    else headers[name] = out;
  }
  return { headers, refused };
}
