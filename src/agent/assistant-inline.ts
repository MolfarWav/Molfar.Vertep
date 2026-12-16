// Base64 data kept inside a text file (a card's portrait as a data URL) is nothing a model can
// read or edit, and it made a short card count as too large for Assistant (#652). The model gets
// a short mark in its place, edits and the diff work on that text, and the data goes back into
// the file when the change is written.

/** A data URL long enough to be worth folding; a short one (an icon) stays as it is. */
const DATA_URL = /data:([\w.+-]+\/[\w.+-]+)?(?:;[\w-]+=[\w.-]+)*;base64,[A-Za-z0-9+/]{1000,}={0,2}/g;

const MARK_START = "[inline data ";

export interface InlineData {
  mark: string;
  data: string;
}

export function foldInline(raw: string): { text: string; inline: InlineData[] } {
  const inline: InlineData[] = [];
  const text = raw.replace(DATA_URL, (data: string, mime: string | undefined) => {
    const mark = `data:${mime ?? ""};base64,${MARK_START}${inline.length + 1}: kept as it is]`;
    inline.push({ mark, data });
    return mark;
  });
  return { text, inline };
}

/** The data put back where its marks are. A mark the change removed drops its data with it. */
export function unfoldInline(text: string, inline: readonly InlineData[]): string {
  return inline.reduce((t, i) => t.split(i.mark).join(i.data), text);
}

/** Why a changed text cannot be unfolded: a mark was rewritten, so its data would be lost and
 *  the mark itself written into the file. Null when every mark left is whole. */
export function brokenInline(before: string, after: string, inline: readonly InlineData[]): string | null {
  const strays = (s: string) => inline.reduce((t, i) => t.split(i.mark).join(""), s).split(MARK_START).length - 1;
  if (strays(after) <= strays(before)) return null;
  return `a mark like "${inline[0]?.mark ?? MARK_START}" stands for data kept in the file: copy it exactly, or remove it whole`;
}
