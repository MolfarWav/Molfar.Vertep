/**
 * The hosts a plugin manifest lists in `networkHosts`: the one place that says what an entry means, for the
 * plugin's own requests, for the image and file routes and for the app frame's network rule (#730).
 *
 * An entry is an exact host name ("api.example.com", an address) or "*." and a name, which covers its
 * subdomains only. A bare "*" is no entry: the list is what the user reads before allowing a plugin the network.
 */

/** An entry the way a URL spells its host (lower case, an international name encoded); null when it can never match. */
export function cleanHost(entry: unknown): string | null {
  if (typeof entry !== "string") return null;
  const wild = entry.startsWith("*.");
  const name = wild ? entry.slice(2) : entry;
  if (!name || /[\s*/\\?#@"'<>]/.test(name)) return null;
  // a colon belongs to an IPv6 address in brackets; anywhere else it is a port or a scheme
  if (name.includes(":") && !/^\[[0-9a-f:.]+\]$/i.test(name)) return null;
  try {
    const { hostname } = new URL(`https://${name}`);
    return hostname ? (wild ? `*.${hostname}` : hostname) : null;
  } catch {
    return null;
  }
}

/** The usable entries of a manifest's list, whatever the manifest holds there. */
export const cleanHosts = (list: unknown): string[] =>
  Array.isArray(list) ? [...new Set(list.map(cleanHost).filter((h): h is string => h !== null))] : [];

/** Whether a URL's host name is on the list. */
export const hostAllowed = (list: unknown, hostname: string): boolean =>
  cleanHosts(list).some((a) => hostname === a || (a.startsWith("*.") && hostname.endsWith(a.slice(1))));

/** Why a host was refused: the rule, and the entries that look right and never match. */
export function hostRefusal(list: unknown, hostname: string): string {
  const dead = Array.isArray(list) ? list.filter((e) => cleanHost(e) === null).slice(0, 5) : [];
  return (
    `host not in this plugin's networkHosts allowlist: ${hostname}. ` +
    `An entry is an exact host name, or "*.example.com" for the subdomains of example.com (not example.com itself)` +
    (dead.length ? `; these entries match nothing: ${dead.map((e) => JSON.stringify(e)).join(", ")}` : "")
  );
}
