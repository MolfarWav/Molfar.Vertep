// Word matching for the guide (Quick answer's fallback, the guide audit, the guide
// catalog): lower case, apostrophes folded, Ukrainian and Russian word endings cut
// (the pipeline of the built-in skill cyrillic-text-matching). Deterministic, no model.

const APOS = /['’ʼ‘`´ʹ′]/g;
export const STOP_WORDS = new Set(
  (
    "the and for you your how what can does with that this are was where which when why who from into about there have has not but all any use get set its one " +
    "please tell explain show molfar vertep " +
    "і й та а але або що це як так не ні ж же би б бо в у на до з із зі за від для по про при під над між через щоб коли де там тут вже ще теж також " +
    "лише тільки дуже його її їх їй йому він вона воно вони ми ви я ти мене тебе себе мені мій моя моє мої твій твоя свій своя цей ця ці той те був була було " +
    "були є буде бути може треба чи чому привіт можеш можешь будь ласка поясни розкажи скажи підкажи " +
    "и во что он она оно они с со как то все так его ее но да к вы бы только мне вот от меня еще нет о из ему когда даже ну ли если уже или ни быть был " +
    "него вас ведь потом себя ничего ей тут где есть надо ней мы тебя чем сам без чего раз тоже под кто этот того потому этого какой здесь этом тем чтобы сейчас"
  ).split(" "),
);
const SUFFIX = /(ами|ями|ові|еві|ого|ому|ими|ему|ій|ої|ою|ею|ях|ах|ів|ям|ам|ом|ем|им|их|ий|ый|ая|яя|ое|ее|ую|юю|ов|ев|ей|ы|и|і|а|я|у|ю|о|е|ь|й)$/;

/** Lower case, NFC, no stress marks, one apostrophe, ё as е. */
export function norm(s: string): string {
  return s.normalize("NFD").replace(/́/g, "").normalize("NFC").toLowerCase().replace(APOS, "'").replace(/ё/g, "е");
}

export function tokens(s: string): string[] {
  return norm(s)
    .split(/[^\p{L}\p{N}']+/u)
    .map((t) => t.replace(/^'+|'+$/g, ""))
    .filter(Boolean);
}

export function stem(t: string): string {
  if (t.length <= 3) return t;
  const s = t.replace(SUFFIX, "");
  return s.length >= 3 ? s : t;
}

/** Two tokens are the same word: short ones exactly, longer ones by stem ("агента" is "агенти"). */
export function sameWord(a: string, b: string): boolean {
  if (a.length <= 3 || b.length <= 3) return a === b;
  const x = stem(a);
  const y = stem(b);
  if (x === y) return true;
  const [s, l] = x.length <= y.length ? [x, y] : [y, x];
  return s.length >= 4 && l.startsWith(s) && l.length - s.length <= 2;
}

/** Words worth matching: 3 characters or more, no stop words. */
export function queryWords(text: string): string[] {
  return [...new Set(tokens(text).filter((w) => w.length >= 3 && !STOP_WORDS.has(w)))];
}

export const has = (toks: string[], word: string): boolean => toks.some((t) => sameWord(t, word));
