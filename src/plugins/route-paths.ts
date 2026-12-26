// Which requests of its app a plugin answers. The dispatcher asks the plugins of an app one after another until
// one answers, and each question evaluates that plugin's whole source in a fresh sandbox context (30 to 70 ms).
// An app with 20 plugins spent most of a request on plugins that only said "not mine". A manifest may therefore
// name its paths, `"routes": ["/profiles", "/settings"]`, and the plugin is not run for any other.

/** One entry: a path from its first slash, whole segments, no wildcard, no query. */
const PATH = /^\/[^\s?#*]*$/;

/** The paths a manifest names, without a trailing slash; null when it names none. A list with an entry that is not
 *  a path counts as no list: the plugin is then asked about every request, as before the field existed, and a typo
 *  cannot hide a route that works. */
export function routePaths(raw: unknown): string[] | null {
  if (!Array.isArray(raw) || !raw.length) return null;
  const out: string[] = [];
  for (const entry of raw) {
    if (typeof entry !== "string" || !PATH.test(entry)) return null;
    out.push(entry.replace(/\/+$/, ""));
  }
  return out;
}

/** Is the plugin asked about this path? "/chat" covers "/chat" and "/chat/x", not "/chats"; "/" covers all. */
export function wantsRoute(raw: unknown, path: string): boolean {
  const own = routePaths(raw);
  return !own || own.some((p) => path === p || path.startsWith(`${p}/`));
}
