// Which desktop program this page runs in. It names itself in the browser's own line ("MolfarVertep/1.32.3 … Electron/45…").
// No DOM here, so tests can reach it.

/** The first program that can make a transparent window for an app's view over other windows. */
export const OVER_SINCE = "1.34.0"

/** Null in a browser. A program started from a checkout says 0.1.0. */
export function desktopVersion(userAgent: string): string | null {
  return / Electron\//.test(userAgent) ? (/ MolfarVertep\/(\d+\.\d+\.\d+)/.exec(userAgent)?.[1] ?? null) : null
}

/** An installed program from before such windows. One that does not name its version, or runs from a checkout, is let try. */
export function desktopTooOld(userAgent: string): boolean {
  const v = desktopVersion(userAgent)?.split(".").map(Number)
  if (!v || v[0] === 0) return false
  const [major = 0, minor = 0] = OVER_SINCE.split(".").map(Number)
  return v[0]! < major || (v[0] === major && v[1]! < minor)
}
