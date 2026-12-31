/** What the local speech model needs to know about a text: its language, and pieces short enough for one call. Pure. */

/** The language of a text by its script; null for the Latin one, which does not tell. "ru" stands for any Cyrillic. */
export function scriptOf(text: string): "ru" | "ja" | "ko" | "zh" | null {
  const count = (re: RegExp) => text.match(re)?.length ?? 0;
  const latin = count(/\p{Script=Latin}/gu);
  const kana = count(/[\u3040-\u30ff]/g);
  const han = count(/\p{Script=Han}/gu);
  const found = ([["ru", count(/\p{Script=Cyrillic}/gu)], ["ja", kana ? kana + han : 0], ["ko", count(/\p{Script=Hangul}/gu)], ["zh", kana ? 0 : han * 2]] as const)
    .reduce((a, b) => (b[1] > a[1] ? b : a));
  return found[1] > latin ? found[0] : null;
}

const LIMIT = 1500;
const DENSE_LIMIT = 400;

/** The text in pieces one call takes (2,000 characters, or 600 without a space), cut at sentences where it can be. */
export function partsOf(text: string): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return [];
  const limit = /\p{Script=Han}/u.test(clean) ? DENSE_LIMIT : LIMIT;
  const out: string[] = [];
  let rest = clean;
  while (rest.length > limit) {
    const head = rest.slice(0, limit);
    const stop = Math.max(...[...head.matchAll(/[.!?…。！？]["'”’»)]*\s?/g)].map((m) => m.index + m[0].length), 0);
    const at = stop > limit / 4 ? stop : head.lastIndexOf(" ") > 0 ? head.lastIndexOf(" ") + 1 : limit;
    out.push(rest.slice(0, at).trim());
    rest = rest.slice(at);
  }
  if (rest.trim()) out.push(rest.trim());
  return out;
}
