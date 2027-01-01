// What changed between two texts, for a person to read before saying yes (#626). Word by word, in any alphabet, with
// characters nobody can see shown as their code. No DOM here, so tests can reach it.
import { diffArrays } from "diff"

export interface Piece {
  kind: "same" | "added" | "removed"
  text: string
}

export interface TextDiff {
  pieces: Piece[]
  /** characters */
  added: number
  removed: number
  /** most of the old text is gone: the two texts read better one after the other */
  rewritten: boolean
}

// an emoji with its parts is one token, so are a word, a number and a run of spaces; everything else stands alone
const TOKEN = /\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier}|\u200D\p{Extended_Pictographic})*|\p{L}[\p{L}\p{M}\p{N}]*|\p{N}+|\n|[^\S\n]+|./gsu
const tokens = (text: string): string[] => text.match(TOKEN) ?? []

/** A space or a comma between two changed words belongs to the change: "a b" to "c d" is one change, not two. */
const isGlue = (text: string): boolean => text.length <= 3 && !/[\p{L}\p{N}\n]/u.test(text)

export function diffText(before: string, after: string): TextDiff {
  // a pair of very long and very different texts could take minutes: then they are simply shown whole
  const parts = diffArrays(tokens(before), tokens(after), { timeout: 400 })
  const raw: Piece[] = parts
    ? parts.map((p) => ({ kind: p.added ? "added" : p.removed ? "removed" : "same", text: p.value.join("") }))
    : [{ kind: "removed", text: before }, { kind: "added", text: after }]
  const pieces: Piece[] = []
  let gone = ""
  let come = ""
  const flush = () => {
    if (gone) pieces.push({ kind: "removed", text: gone })
    if (come) pieces.push({ kind: "added", text: come })
    gone = ""
    come = ""
  }
  raw.forEach((p, i) => {
    if (!p.text) return
    if (p.kind === "removed") gone += p.text
    else if (p.kind === "added") come += p.text
    else if (i > 0 && i < raw.length - 1 && gone && come && isGlue(p.text)) {
      gone += p.text
      come += p.text
    } else {
      flush()
      pieces.push(p)
    }
  })
  flush()
  const size = (kind: Piece["kind"]) => pieces.reduce((n, p) => n + (p.kind === kind ? p.text.length : 0), 0)
  const same = size("same")
  return { pieces, added: size("added"), removed: size("removed"), rewritten: before.length > 30 && same < before.length * 0.3 }
}

// controls, direction marks, zero-width characters, fillers and private letters; line ends and tabs are not hidden
const HIDDEN = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\p{Co}\p{Default_Ignorable_Code_Point}\u2800]/u
const ODD_SPACE = /(?! )\p{Zs}/u
const EMOJI_END = /(?:\p{Emoji}|\uFE0F)$/u
const EMOJI_START = /^\p{Extended_Pictographic}/u

export type Shown = string | { code: string }

const codeOf = (ch: string): string => `U+${ch.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")}`

/** The text in parts, each hidden character as its code. Inside an emoji the joiners are left alone: they show as the
 *  emoji. `strict` also names the unusual spaces, for changed text, where "a space for a space" has to be seen. */
export function showHidden(text: string, strict = false): Shown[] {
  const out: Shown[] = []
  let plain = ""
  let at = 0
  for (const ch of text) {
    const rest = text.slice(at + ch.length, at + ch.length + 2)
    const inEmoji = (ch === "\uFE0F" && EMOJI_END.test(plain)) || (ch === "\u200D" && EMOJI_END.test(plain) && EMOJI_START.test(rest))
    at += ch.length
    if (ch !== "\n" && ch !== "\t" && !inEmoji && (HIDDEN.test(ch) || (strict && ODD_SPACE.test(ch)))) {
      if (plain) out.push(plain)
      plain = ""
      out.push({ code: codeOf(ch) })
    } else plain += ch
  }
  if (plain) out.push(plain)
  return out
}

export const hiddenCount = (text: string): number => showHidden(text).filter((x) => typeof x !== "string").length

/** An unchanged stretch with its middle folded away, cut between words. Short ones stay whole. */
export function foldSame(text: string, keep = 90): { head: string; hidden: string; tail: string } | null {
  if (text.length < keep * 2 + 80) return null
  const cutHead = text.slice(0, keep).replace(/\S*$/, "") || text.slice(0, keep)
  const cutTail = text.slice(-keep).replace(/^\S*/, "") || text.slice(-keep)
  return { head: cutHead, hidden: text.slice(cutHead.length, text.length - cutTail.length), tail: cutTail }
}
