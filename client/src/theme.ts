/** Shell colour themes. Built-ins (Vertep, Dark, Light) are CSS blocks in
 *  tokens.css selected by `data-color-scheme` on <html>. A custom theme (a
 *  `themes/<id>.json` file from the workspace, listed by GET /v1/themes) picks
 *  the dark or light block as its base and overrides single tokens inline.
 *
 *  Three keys in the browser's storage carry the choice, so a reload paints
 *  right away (this module applies them when it is imported) and the agent
 *  page, a same-origin iframe, can follow:
 *    molfar-theme         the theme id
 *    molfar-theme-vars    custom themes only: the colours, as JSON
 *    molfar-theme-scheme  custom themes only: "dark" | "light" */
import { prefs } from "./prefs"

export const THEME_KEY = "molfar-theme"
export const THEME_VARS_KEY = "molfar-theme-vars"
export const THEME_SCHEME_KEY = "molfar-theme-scheme"

export const BUILTIN_THEMES = ["vertep", "dark", "light"] as const
export type BuiltinTheme = (typeof BUILTIN_THEMES)[number]
export const DEFAULT_THEME: BuiltinTheme = "vertep"

/** base + accent of each built-in, mirrored from tokens.css (a block that is not applied cannot be
 *  read back), for the little colour circle beside a theme's name. */
const BUILTIN_SWATCH: Record<BuiltinTheme, { base: string; accent: string }> = {
  vertep: { base: "#0b0c11", accent: "#e2213a" },
  dark: { base: "#121214", accent: "#7aa2f7" },
  light: { base: "#ffffff", accent: "#2f5fbf" },
}

/** The two colours a theme is told apart by: its page colour and its accent. */
export function themeSwatch(id: string, themes: ShellTheme[]): { base: string; accent: string } {
  if (isBuiltinTheme(id)) return BUILTIN_SWATCH[id]
  const t = themes.find((x) => x.id === id)
  const fallback = BUILTIN_SWATCH[t?.scheme === "light" ? "light" : "dark"]
  return { base: t?.colors.base ?? fallback.base, accent: t?.colors.accent ?? fallback.accent }
}

export const isBuiltinTheme = (id: string): id is BuiltinTheme => (BUILTIN_THEMES as readonly string[]).includes(id)

/** The colour keys a theme file may set (the server validates the same list). */
export const THEME_COLOR_KEYS = [
  "deep", "base", "panel", "panelRaised", "contrast",
  "ink", "inkMuted", "inkFaint", "inkInverse",
  "accent", "cta", "line", "lineFocus",
  "danger", "success", "warning",
  "icon", "iconMuted",
] as const
export type ThemeColors = Partial<Record<(typeof THEME_COLOR_KEYS)[number], string>>

export interface ShellTheme {
  id: string
  name: string
  scheme: "dark" | "light"
  colors: ThemeColors
}

const HEX = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i
const cssVar = (key: string) => `--c-${key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`

/** The colours the shell shows right now, read back from the page (a built-in theme is a CSS block, so
 *  its values cannot be had from anywhere else): the start of "New theme from this one". */
export function shownColors(): ThemeColors {
  const style = getComputedStyle(document.documentElement)
  const out: ThemeColors = {}
  for (const key of THEME_COLOR_KEYS) {
    const value = style.getPropertyValue(cssVar(key)).trim()
    if (HEX.test(value)) out[key] = value
  }
  return out
}

export function storedThemeId(): string {
  return prefs.get(THEME_KEY) || DEFAULT_THEME
}

function clearInlineColors(): void {
  const style = document.documentElement.style
  for (const key of THEME_COLOR_KEYS) style.removeProperty(cssVar(key))
}

function setInlineColors(colors: ThemeColors): void {
  const style = document.documentElement.style
  for (const key of THEME_COLOR_KEYS) {
    const value = colors[key]
    if (typeof value === "string" && HEX.test(value)) style.setProperty(cssVar(key), value)
  }
}

/** Switch the shell to a theme and remember it. `custom` is that theme's
 *  definition when `id` is not a built-in. */
export function applyTheme(id: string, custom?: ShellTheme): void {
  const root = document.documentElement
  clearInlineColors()
  if (custom && !isBuiltinTheme(id)) {
    root.setAttribute("data-color-scheme", custom.scheme)
    setInlineColors(custom.colors)
    // vars and scheme first, the id last: the agent page re-reads on each
    prefs.set(THEME_VARS_KEY, JSON.stringify(custom.colors))
    prefs.set(THEME_SCHEME_KEY, custom.scheme)
  } else {
    root.setAttribute("data-color-scheme", isBuiltinTheme(id) ? id : DEFAULT_THEME)
    prefs.remove(THEME_VARS_KEY)
    prefs.remove(THEME_SCHEME_KEY)
  }
  prefs.set(THEME_KEY, id)
  syncThemeColor()
}

/** Paint the stored choice without touching storage: a custom theme comes
 *  back from its stored colours, so nothing flashes while the list loads. */
export function applyStoredTheme(): void {
  const root = document.documentElement
  const id = storedThemeId()
  clearInlineColors()
  if (isBuiltinTheme(id)) {
    root.setAttribute("data-color-scheme", id)
    syncThemeColor()
    return
  }
  root.setAttribute("data-color-scheme", prefs.get(THEME_SCHEME_KEY) === "light" ? "light" : "dark")
  try {
    const colors = JSON.parse(prefs.get(THEME_VARS_KEY) ?? "{}") as ThemeColors
    if (colors && typeof colors === "object") setInlineColors(colors)
  } catch {
    // unreadable colours: the dark/light base stands until the list loads
  }
  syncThemeColor()
}

/** Phones paint the status bar (and an installed app its title bar) in the
 *  page's theme-color: keep it on the header's colour of the current theme.
 *  Every theme change ends here, so the app frames hear of it here too (an
 *  app that follows the shell's colours repaints; see app-bridge.js). */
function syncThemeColor(): void {
  const meta = document.querySelector('meta[name="theme-color"]')
  const panel = getComputedStyle(document.documentElement).getPropertyValue("--c-panel").trim()
  if (meta && panel) meta.setAttribute("content", panel)
  try {
    window.MolfarBridgeHost?.pushTheme?.()
  } catch {
    // no bridge host (a test page): nothing to tell
  }
}

applyStoredTheme()
