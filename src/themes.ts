// Shell colour themes the user (or the agent) adds in the workspace:
// `themes/<id>.json`. The shell lists them next to its built-in Vertep, Dark
// and Light. Values end up as CSS custom properties, so only plain hex
// colours pass: nothing a theme file says can break out of a declaration.
import fs from "node:fs";
import path from "node:path";

/** Token names a theme may set; each maps to the shell's `--c-<kebab>`. */
export const THEME_COLOR_KEYS = [
  "deep", "base", "panel", "panelRaised", "contrast",
  "ink", "inkMuted", "inkFaint", "inkInverse",
  "accent", "cta", "line", "lineFocus",
  "danger", "success", "warning",
  "icon", "iconMuted",
] as const;
export type ThemeColorKey = (typeof THEME_COLOR_KEYS)[number];

export interface ShellTheme {
  id: string;
  name: string;
  /** Built-in scheme the theme starts from; keys it leaves out keep that scheme's values. */
  scheme: "dark" | "light";
  colors: Partial<Record<ThemeColorKey, string>>;
}

const ID = /^[a-z0-9][a-z0-9-]{0,39}$/;
const HEX = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
/** Built-in ids a file may not shadow. */
const RESERVED = new Set(["vertep", "dark", "light"]);
const MAX_THEMES = 50;
const MAX_BYTES = 16_384;

/** Parse one theme file's JSON; returns the theme or why it was refused. */
export function parseShellTheme(id: string, raw: unknown): ShellTheme | string {
  if (!ID.test(id)) return "file name must be lowercase letters, digits and dashes";
  if (RESERVED.has(id)) return `"${id}" is a built-in theme`;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return "not a JSON object";
  const o = raw as Record<string, unknown>;
  const name = typeof o.name === "string" ? o.name.trim().slice(0, 40) : "";
  if (!name) return "name is missing";
  const scheme = o.scheme === "light" ? "light" : o.scheme === "dark" || o.scheme === undefined ? "dark" : null;
  if (!scheme) return 'scheme must be "dark" or "light"';
  if (!o.colors || typeof o.colors !== "object" || Array.isArray(o.colors)) return "colors must be an object";
  const colors: ShellTheme["colors"] = {};
  for (const [key, value] of Object.entries(o.colors as Record<string, unknown>)) {
    if (!(THEME_COLOR_KEYS as readonly string[]).includes(key)) return `unknown color "${key}"`;
    if (typeof value !== "string" || !HEX.test(value)) return `color "${key}" must be a hex value like #1a2b3c`;
    colors[key as ThemeColorKey] = value.toLowerCase();
  }
  return { id, name, scheme, colors };
}

/** Every theme file in `dir`, sorted by id, with the files that were refused. */
export function listShellThemes(dir: string): { themes: ShellTheme[]; invalid: { file: string; reason: string }[] } {
  const themes: ShellTheme[] = [];
  const invalid: { file: string; reason: string }[] = [];
  let names: string[] = [];
  try {
    names = fs.readdirSync(dir).filter((n) => n.endsWith(".json")).sort();
  } catch {
    return { themes, invalid };
  }
  for (const file of names.slice(0, MAX_THEMES)) {
    const full = path.join(dir, file);
    let parsed: unknown;
    try {
      const st = fs.lstatSync(full);
      if (!st.isFile()) throw new Error("not a regular file");
      if (st.size > MAX_BYTES) throw new Error("file is too large");
      parsed = JSON.parse(fs.readFileSync(full, "utf8"));
    } catch (e) {
      invalid.push({ file, reason: e instanceof SyntaxError ? "not valid JSON" : (e as Error).message });
      continue;
    }
    const theme = parseShellTheme(file.slice(0, -5), parsed);
    if (typeof theme === "string") invalid.push({ file, reason: theme });
    else themes.push(theme);
  }
  return { themes, invalid };
}

// ---------- a theme file changed by Assistant (file.edit) ----------
// Assistant sees one file, not the format, and a theme file with one wrong key is refused whole by
// GET /v1/themes, which the person only finds out by the colours not changing. So the request
// carries the format (`themeHint`) and the proposal is checked like the engine will read it
// (`themeFileProblem`) before it is shown for Apply (#662).

const THEME_FILE = /^themes\/([^/]+)\.json$/;
/** True for a workspace-relative path that is a shell theme file. */
export const isThemeFile = (rel: string): boolean => THEME_FILE.test(rel);

/** Text and its background must keep at least this contrast, or the proposal is sent back (4.5 is the aim, the hint says so). */
const MIN_CONTRAST = 3;
/** Colours a theme sets that text sits on: [text, behind it]. A pair is checked only when the file sets both. */
const READABLE_PAIRS: readonly (readonly [ThemeColorKey, ThemeColorKey])[] = [
  ["ink", "deep"], ["ink", "base"], ["ink", "panel"], ["inkInverse", "accent"], ["inkInverse", "cta"],
];

function luminance(hex: string): number | null {
  if (!HEX.test(hex)) return null;
  let h = hex.replace("#", "");
  if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join("");
  if (h.length !== 6 && h.length !== 8) return null;
  const lin = (i: number): number => {
    const v = Number.parseInt(h.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(0) + 0.7152 * lin(2) + 0.0722 * lin(4);
}

/** WCAG contrast ratio of two hex colours (alpha ignored), or null when one is not a colour. */
export function contrastRatio(a: string, b: string): number | null {
  const la = luminance(a);
  const lb = luminance(b);
  if (la === null || lb === null) return null;
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Why the engine would not take `text` as the theme file `rel`, or null: not a theme file, or fine. */
export function themeFileProblem(rel: string, text: string): string | null {
  const m = THEME_FILE.exec(rel);
  if (!m) return null;
  if (Buffer.byteLength(text, "utf8") > MAX_BYTES) return `the theme file is over ${MAX_BYTES} bytes`;
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return "the theme file is not valid JSON";
  }
  const t = parseShellTheme(m[1] as string, raw);
  if (typeof t === "string") return `the engine would refuse this theme file: ${t}`;
  for (const [fg, bg] of READABLE_PAIRS) {
    const a = t.colors[fg];
    const b = t.colors[bg];
    if (!a || !b) continue;
    const r = contrastRatio(a, b);
    if (r !== null && r < MIN_CONTRAST) return `"${fg}" ${a} on "${bg}" ${b} has a contrast of ${r.toFixed(1)}:1; text needs at least ${MIN_CONTRAST}:1 (aim for 4.5:1)`;
  }
  return null;
}

/** What Assistant needs to know when one of its files is a theme, or null when none is. */
export function themeHint(rels: readonly string[]): string | null {
  const files = rels.filter(isThemeFile);
  if (!files.length) return null;
  return [
    `${files.join(", ")}: a colour theme of the app's own interface.`,
    `JSON: {"name": "...", "scheme": "dark" | "light", "colors": {...}}. Colours go only under "colors", as hex (#rgb, #rrggbb or #rrggbbaa), nothing else.`,
    `The keys, and only these: ${THEME_COLOR_KEYS.join(", ")}.`,
    "deep is the page behind everything, base and panel are surfaces, panelRaised is menus and dialogs, ink / inkMuted / inkFaint are text, inkInverse is text on accent and cta, accent is the active tab, links and focus, cta is the main button, line / lineFocus are borders, icon / iconMuted are icons.",
    `A colour the file does not list keeps the value of its scheme, so add a key to change it. Keep "name" and "scheme" unless asked. Text needs a contrast of at least 4.5:1 against what it sits on (ink on deep and panel, inkInverse on accent and cta). Never rename the file or add other keys.`,
  ].join("\n");
}

/** The file name (id) a theme called `name` gets: lowercase letters, digits and dashes, free in `taken`. */
export function themeIdFor(name: string, taken: ReadonlySet<string>): string {
  const base = (name.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30).replace(/-+$/, "")) || "my-theme";
  const free = (id: string) => !taken.has(id) && !RESERVED.has(id);
  if (free(base)) return base;
  for (let n = 2; n < 1000; n++) {
    const id = `${base.slice(0, 36)}-${n}`;
    if (free(id)) return id;
  }
  return `${base.slice(0, 26)}-${Date.now()}`;
}

/** Write a new theme file from the colours the shell shows now (the "New theme from this one" button).
 *  Returns the theme, or why it was refused. Never replaces a file. */
export function createShellTheme(dir: string, input: { name: unknown; scheme: unknown; colors: unknown }): ShellTheme | string {
  const name = typeof input.name === "string" ? input.name.trim().slice(0, 40) : "";
  if (!name) return "name is missing";
  let names: string[] = [];
  try {
    names = fs.readdirSync(dir).filter((n) => n.endsWith(".json"));
  } catch {
    /* no folder yet */
  }
  if (names.length >= MAX_THEMES) return `at most ${MAX_THEMES} themes`;
  const id = themeIdFor(name, new Set(names.map((n) => n.slice(0, -5))));
  const theme = parseShellTheme(id, { name, scheme: input.scheme, colors: input.colors });
  if (typeof theme === "string") return theme;
  const text = JSON.stringify({ name: theme.name, scheme: theme.scheme, colors: theme.colors }, null, 2) + "\n";
  if (Buffer.byteLength(text, "utf8") > MAX_BYTES) return "the theme is too large";
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${id}.json`), text, { encoding: "utf8", flag: "wx" });
  return theme;
}
