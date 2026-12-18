/** What the user calls the built-in agent, and its portrait (#662). The engine keeps them in the
 *  workspace (`identity/`); this module holds the page's copy so every label can say the chosen
 *  name at once, and so a reload paints it before the first request returns.
 *
 *  `nameIn(text)` turns the word "Molfar" into the chosen name. It leaves the product's own name
 *  alone ("Molfar Vertep", "Molfar.Vertep", "MolfarWav") and does nothing while the default name
 *  stands. The shell's `tr()` runs it on every translated string. This is the agent page's copy of
 *  client/src/agent-identity.ts (the two are built apart); it follows the shell through the `storage`
 *  event and the engine's `agent_identity_changed` message. Keep the two in step.
 *
 *  Storage key `molfar-agent-identity`: {"name": string | null, "av": number | null}, where `av` is
 *  the portrait's version (null: none). */
import { useSyncExternalStore } from "react"

const prefs = {
  get(key: string): string | null {
    try {
      return localStorage.getItem(key)
    } catch {
      return null
    }
  },
  set(key: string, value: string): void {
    try {
      localStorage.setItem(key, value)
    } catch {
      // blocked site data: this page keeps its copy in memory
    }
  },
}

export const IDENTITY_KEY = "molfar-agent-identity"
export const DEFAULT_AGENT_NAME = "Molfar"

export interface AgentIdentity {
  /** The chosen name, or null while the default stands. */
  name: string | null
  /** The portrait's version, or null when there is none. */
  av: number | null
}

function read(): AgentIdentity {
  try {
    const o = JSON.parse(prefs.get(IDENTITY_KEY) ?? "null") as { name?: unknown; av?: unknown } | null
    const name = typeof o?.name === "string" && o.name.trim() ? o.name.trim().slice(0, 24) : null
    const av = typeof o?.av === "number" && Number.isFinite(o.av) ? o.av : null
    return { name, av }
  } catch {
    return { name: null, av: null }
  }
}

let state: AgentIdentity = read()
const listeners = new Set<() => void>()
const emit = () => {
  for (const fn of listeners) fn()
}

const same = (a: AgentIdentity, b: AgentIdentity) => a.name === b.name && a.av === b.av

export function setAgentIdentity(next: AgentIdentity): void {
  if (same(state, next)) return
  state = next
  prefs.set(IDENTITY_KEY, JSON.stringify(next))
  emit()
}

/** The name every label shows. */
export const agentName = (): string => state.name ?? DEFAULT_AGENT_NAME
export const getAgentIdentity = (): AgentIdentity => state

/** The portrait's address, or null to show the engine's own picture. */
export const agentAvatarUrl = (id: AgentIdentity = state): string | null => (id.av === null ? null : `/v1/settings/agent-avatar?v=${id.av}`)

const subscribe = (fn: () => void): (() => void) => {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
export const subscribeAgentIdentity = subscribe
/** Re-render a component when the name or the portrait changes. */
export const useAgentIdentity = (): AgentIdentity => useSyncExternalStore(subscribe, getAgentIdentity, getAgentIdentity)

/** "Molfar" is the word to swap; "Molfar Vertep", "Molfar.Vertep", "Molfar-Vertep" and names that
 *  continue it (MolfarWav, MolfarBridge) are the product and stay. The Cyrillic stem takes any ending. */
const LATIN = /\bMolfar\b(?!\s+Vertep|[.-]Vertep)/g
const CYRILLIC = /Мольфар(?:ові|ом|ів|ам|ами|ах|а|у|і|е)?(?![а-яіїєґ])(?!\s+Vertep)/gi

/** The text with the agent's chosen name in place of "Molfar" (the text itself while the default stands). */
export function nameIn(text: string, name: string | null = state.name): string {
  if (!name || name === DEFAULT_AGENT_NAME) return text
  return text.replace(LATIN, () => name).replace(CYRILLIC, () => name)
}

/** Read the engine's copy and keep ours in step. Offline or signed out: what the page has stays. */
export async function refreshAgentIdentity(): Promise<void> {
  try {
    const res = await fetch("/v1/settings/agent-identity", { credentials: "same-origin" })
    if (!res.ok) return
    const j = (await res.json()) as { name?: unknown; hasAvatar?: unknown; avatarVersion?: unknown }
    setAgentIdentity({
      name: typeof j.name === "string" && j.name.trim() ? j.name.trim() : null,
      av: j.hasAvatar === true && typeof j.avatarVersion === "number" ? j.avatarVersion : null,
    })
  } catch {
    // offline: keep the stored copy
  }
}

// another page of the same browser changed it (the agent page, another tab): follow.
// (Typed through globalThis: the guide's tests load this module in a build without the DOM types.)
const win = globalThis as unknown as { addEventListener?: (type: "storage", fn: (e: { key: string | null }) => void) => void }
win.addEventListener?.("storage", (e) => {
  if (e.key !== IDENTITY_KEY) return
  state = read()
  emit()
})
