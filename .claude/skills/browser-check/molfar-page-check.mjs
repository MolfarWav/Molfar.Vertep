// The Molfar page end to end in a real browser (issue #627): every state a run can be in, on a
// desktop and a 390 px phone, dark and light, against the mock model. Assertions and an exit code.
//   .claude/skills/browser-check/start.sh $W && cd $W && bun molfar-page-check.mjs
//   ONLY=desktop-dark,phone-light   some of the four combinations (default: all)
//   SHOTS=<folder> PREFIX=before-   where the pictures go and how their names start (default $W/molfar-page)
// Every claim about a write is checked on disk, and the order of parallel tools on the page's own socket.
import fs from "node:fs"
import path from "node:path"
import { close, DATA, ENGINE_URL, MODEL_REF, mockLog, open, turns, WORK } from "./pw.mjs"

const COMBOS = [
  { id: "desktop-dark", width: 1280, height: 800, theme: "dark" },
  { id: "phone-light", width: 390, height: 844, theme: "light" },
  { id: "desktop-light", width: 1280, height: 800, theme: "light" },
  { id: "phone-dark", width: 390, height: 844, theme: "dark" },
]
const only = (process.env.ONLY ?? "").split(",").filter(Boolean)
const SHOTS = process.env.SHOTS ?? `${WORK}/molfar-page`
const PREFIX = process.env.PREFIX ?? ""
fs.mkdirSync(SHOTS, { recursive: true })

const results = []
const themeNotes = new Set()
let combo = ""
function check(name, ok, detail = "") {
  results.push({ combo, name, ok: !!ok, detail: String(detail) })
  console.log(`${ok ? "ok  " : "FAIL"} ${combo} ${name}${!ok && detail !== "" ? `: ${detail}` : ""}`)
}
/** A step that throws is a failed check, and the next step still runs. */
async function step(name, fn) {
  try {
    await fn()
  } catch (e) {
    check(name, false, String(e?.message ?? e).split("\n").slice(0, 3).join(" "))
  }
}

// ---------- the workspace ----------
const at = (rel) => path.join(DATA, rel)
const read = (rel) => (fs.existsSync(at(rel)) ? fs.readFileSync(at(rel), "utf8") : null)
function put(rel, text) {
  fs.mkdirSync(path.dirname(at(rel)), { recursive: true })
  fs.writeFileSync(at(rel), text)
}
const APP = "apps/demo"
const PLAN = "notes/plan.md"
function seed() {
  put(`${APP}/manifest.json`, JSON.stringify({ name: "Demo", version: "1", kind: "web", origin: "local" }))
  put(`${APP}/index.html`, "<!doctype html><title>Demo</title><h1>Demo</h1>\n")
  put(`${APP}/src/main.js`, "export const colour = 'red'\n")
  put(`${APP}/data/list.json`, '{"items":["one","two"]}\n')
  put(PLAN, "# Plan\n\n- buy milk\n- call the bank\n")
}
/** A chat saved before run modes, spend and turns existed: only the oldest fields. */
const OLD_CHAT = "2026-01-02-oldchat"
function seedOldChat() {
  const lines = [
    { type: "start", at: 1767312000000, user: "An old question" },
    { type: "run", at: 1767312000000, user: "An old question", assistant: "An old answer.", tools: [{ name: "read_file", ok: true, summary: "12 lines", args: { path: PLAN } }] },
  ]
  put(`agent/sessions/${OLD_CHAT}.jsonl`, `${lines.map((l) => JSON.stringify(l)).join("\n")}\n`)
}

// ---------- the page ----------
const settle = (page, ms = 350) => page.waitForTimeout(ms)
const stopButton = (page) => page.getByRole("button", { name: "Stop generating" })
const box = (page) => page.getByRole("textbox", { name: "Message input" })
async function start(page, text) {
  await box(page).fill(text)
  await box(page).press("Enter")
}
async function done(page, timeout = 30000) {
  await page.waitForTimeout(400)
  await page.waitForFunction(() => !document.querySelector('[aria-label="Stop generating"]'), null, { timeout })
  await settle(page)
}
async function ask(page, text, script) {
  if (script) await turns(script)
  await start(page, text)
  await done(page)
}
const last = (page) => page.locator('[data-role="assistant"]').last()
async function newChat(page) {
  await page.evaluate(() => localStorage.setItem("agent-ui-session", ""))
  await page.goto(`${ENGINE_URL}/agent/`)
  await box(page).waitFor()
  await settle(page, 500)
}
async function pickMode(page, label) {
  await page.getByTestId("run-mode").click()
  await page.getByRole("option", { name: new RegExp(`^${label}`) }).click()
  await settle(page, 250)
}
async function snap(page, state) {
  await settle(page, 300)
  const c = COMBOS.find((x) => x.id === combo)
  await page.screenshot({ path: `${SHOTS}/${PREFIX}${state}-${c.width}-${c.theme}.png` })
  const over = await page.evaluate(() => {
    const view = document.querySelector('[data-slot="aui_thread-viewport"]')
    return { page: document.documentElement.scrollWidth - innerWidth, thread: view ? view.scrollWidth - view.clientWidth : 0 }
  })
  check(`${state}: no message shows as one of two versions`, (await page.locator(".aui-branch-picker-state").count()) === 0)
  const clash = await barClash(page)
  check(`${state}: nothing in the run bar overlaps`, !clash.length, clash.join("; "))
  check(`${state}: no sideways scroll`, over.page <= 0 && over.thread <= 0, JSON.stringify(over))
  const { poor, theme } = await lowContrast(page)
  check(`${state}: text contrast`, !poor.length, poor.join("; "))
  for (const t of theme) themeNotes.add(`${c.theme}: ${t}`)
}

/** Visible text under WCAG AA: 4.5:1, or 3:1 for large text. Colours are composited over what is behind them.
 *  Text in the theme's own muted ink on a tinted surface is the theme's choice, not the page's: down to 3.9:1 it is
 *  listed at the end and does not fail. */
async function lowContrast(page) {
  return page.evaluate(() => {
    const ctx = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true })
    const rgba = (s) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = s; ctx.fillRect(0, 0, 1, 1); const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data; return [r, g, b, a / 255] }
    const over = (top, under) => top.slice(0, 3).map((v, i) => v * top[3] + under[i] * (1 - top[3]))
    const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
    const behind = (el) => {
      const layers = []
      for (let e = el; e; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); if (c[3] > 0) layers.push(c); if (c[3] > 0.99) break }
      let base = [255, 255, 255]
      for (const c of layers.reverse()) base = over(c, base)
      return base
    }
    const probe = document.body.appendChild(Object.assign(document.createElement("i"), { className: "text-muted-foreground" }))
    const muted = rgba(getComputedStyle(probe).color).join()
    probe.remove()
    const out = new Map()
    for (const el of document.querySelectorAll("body *")) {
      if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue
      const cs = getComputedStyle(el)
      const r = el.getBoundingClientRect()
      if (cs.visibility === "hidden" || r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > innerHeight) continue
      if (el.closest("[disabled],[aria-disabled=true],[aria-hidden=true],.sr-only,.shimmer,[class*=animate-pulse]")) continue
      let opacity = 1
      for (let e = el; e; e = e.parentElement) opacity *= Number(getComputedStyle(e).opacity)
      if (opacity < 0.05) continue
      const bg = behind(el)
      const ink = rgba(cs.color)
      const fg = over([ink[0], ink[1], ink[2], ink[3] * opacity], bg)
      const [l1, l2] = [lum(fg), lum(bg)]
      const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
      const size = Number.parseFloat(cs.fontSize)
      const need = size >= 24 || (size >= 18.66 && Number(cs.fontWeight) >= 700) ? 3 : 4.5
      if (ratio < need) {
        const key = `${ratio.toFixed(2)} ${size}px "${el.textContent.trim().replace(/\s+/g, " ").slice(0, 34)}"`
        out.set(key, ratio >= 3.9 && ink.join() === muted && opacity > 0.99)
      }
    }
    const pick = (v) => [...out].filter((e) => e[1] === v).map((e) => e[0]).slice(0, 8)
    return { poor: pick(false), theme: pick(true) }
  })
}

/** Pieces of the run bar that lie on each other, and a model name squeezed to nothing. */
const barClash = (page) =>
  page.evaluate(() => {
    const bar = document.querySelector('[data-testid="run-bar"]')
    // the pickers' hidden inputs have no text and take no room, and neither does what a narrow screen hides
    const kids = [...bar.children].filter((e) => e.textContent.trim() && e.getClientRects().length).map((e) => ({ t: e.textContent.trim().slice(0, 30), r: e.getBoundingClientRect(), inner: Math.max(...[...e.querySelectorAll("span")].map((x) => x.getBoundingClientRect().right), 0) }))
    const out = kids.slice(1).filter((k, i) => Math.max(kids[i].r.right, kids[i].inner) > k.r.left + 1).map((k) => `"${k.t}" lies on its neighbour`)
    const name = [...bar.querySelectorAll(".truncate")].find((e) => e.textContent.trim() && e.getBoundingClientRect().width < 20)
    return name ? [...out, `"${name.textContent.trim()}" is squeezed out`] : out
  })

/** Controls a screen reader cannot name: a button or field with no text, label or title. */
const unnamed = (page) =>
  page.evaluate(() => {
    const name = (e) => e.getAttribute("aria-label") || (e.getAttribute("aria-labelledby") && document.getElementById(e.getAttribute("aria-labelledby"))?.textContent) || e.textContent.trim() || e.title || e.labels?.[0]?.textContent || e.placeholder || e.querySelector("img[alt]:not([alt=''])")?.alt
    return [...document.querySelectorAll("button,a[href],input,textarea,select,[role=button],[role=combobox]")]
      .filter((e) => e.getClientRects().length && e.type !== "hidden" && !e.closest("[aria-hidden=true]") && !(name(e) ?? "").trim())
      .map((e) => e.outerHTML.slice(0, 140))
  })

/** Press Tab from the top of the page: what takes focus, in order, and whether the focus shows. */
async function tabWalk(page, max = 60) {
  // a border that fades in would read as unchanged in the same tick
  const still = await page.addStyleTag({ content: "*{transition:none!important}" })
  await page.evaluate(() => { document.activeElement?.blur?.(); document.body.tabIndex = -1; document.body.focus(); document.body.removeAttribute("tabindex") })
  const seen = []
  for (let i = 0; i < max; i++) {
    await page.keyboard.press("Tab")
    await page.waitForTimeout(190)
    const f = await page.evaluate(() => {
      const e = document.activeElement
      if (!e || e === document.body) return null
      const look = (el) => { const c = getComputedStyle(el); return [c.outlineStyle !== "none" && Number.parseFloat(c.outlineWidth) > 0 ? `${c.outlineWidth} ${c.outlineColor}` : "", c.boxShadow, c.borderColor, c.backgroundColor].join("|") }
      const shell = e.closest('[data-slot="aui_composer-shell"]')
      const target = e.tagName === "TEXTAREA" && shell ? shell : e
      const focused = look(target)
      e.blur()
      const off = look(target)
      e.focus({ focusVisible: true })
      const r = e.getBoundingClientRect()
      window.__tabIds ??= new WeakMap()
      const again = window.__tabIds.has(e)
      window.__tabIds.set(e, true)
      return { again, name: (e.getAttribute("aria-label") || e.textContent.trim() || e.title || e.tagName).replace(/\s+/g, " ").slice(0, 60), shown: focused !== off, onScreen: r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth }
    })
    if (!f || f.again) break
    seen.push(f)
  }
  await page.evaluate(() => { window.__tabIds = undefined })
  await still.evaluate((e) => e.remove())
  return seen
}

/** What the last reply shows, for comparing the live view with the reloaded one. */
const projection = (page) =>
  page.evaluate(() => {
    const m = [...document.querySelectorAll('[data-role="assistant"]')].at(-1)
    const t = (e) => e?.textContent.replace(/\s+/g, " ").trim()
    return {
      messages: [...document.querySelectorAll("[data-role]")].map((x) => x.getAttribute("data-role")).join(","),
      ledger: [...m.querySelectorAll('[data-slot="chain-of-thought"] > div:first-child > button, [data-slot="looked-around"] > button, [data-slot="tool-fallback-trigger"]')].map(t),
      branches: document.querySelectorAll(".aui-branch-picker-state").length,
    }
  })

async function api(page, method, url, body) {
  return page.evaluate(async ([method, url, body]) => {
    const r = await fetch(url, { method, headers: { "content-type": "application/json" }, ...(body ? { body: JSON.stringify(body) } : {}) })
    return { status: r.status, body: await r.json().catch(() => null) }
  }, [method, url, body])
}

async function run(c) {
  combo = c.id
  const phone = c.width < 768
  seed()
  seedOldChat()
  const events = []
  let socketLag = 0
  const errors = []
  const page = await open({
    ...c,
    onPage: (p) => {
      p.on("pageerror", (e) => errors.push(e.message))
      p.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|HTTP Authentication failed|Content-Security-Policy|favicon/.test(m.text())) errors.push(m.text().slice(0, 200)) })
      // the page's socket goes through here: its events are noted, and can be made late
      return p.routeWebSocket(/\/v1\/ws/, (ws) => {
        const server = ws.connectToServer()
        server.onMessage((m) => {
          try { const j = JSON.parse(String(m)); if (j.type === "agent_event") events.push(j.payload.ev) } catch { /* not ours */ }
          if (socketLag) setTimeout(() => ws.send(m), socketLag)
          else ws.send(m)
        })
      })
    },
  })
  page.setDefaultTimeout(8000)
  // a price, so the spend and the budget bar have money to show. Cost checks: on shows the money (the mock is a
  // local address, where they are off by themselves); off skips the plan gate, so a write asks for its own yes
  await api(page, "PUT", "/v1/models/pricing", { ref: MODEL_REF, pricing: { input: 1, output: 2 } })
  const costChecks = async (v) => { await api(page, "PUT", "/v1/settings", { costChecks: v }); await settle(page, 300) }
  await api(page, "PUT", "/v1/settings", { costChecks: "on", guide: { showTours: false } })
  await newChat(page)

  // ---------- idle ----------
  await step("idle", async () => {
    const bar = page.getByTestId("run-bar")
    check("idle: the mode shows by the composer", /Agent|Assistant|Quick/.test(await bar.innerText()), await bar.innerText())
    check("idle: the model shows by the composer", /mock/i.test(await bar.innerText()), await bar.innerText())
    if (!phone) check("idle: where it runs shows by the composer", /On this machine/.test(await bar.innerText()), await bar.innerText())
    check("idle: every control has a name", !(await unnamed(page)).length, (await unnamed(page)).join(" "))
    await snap(page, "idle")
    await page.getByTestId("run-mode").click()
    await settle(page)
    const menu = await page.getByRole("listbox").innerText()
    check("mode menu: three modes, each with a short explanation", ["Quick answer", "Assistant", "Agent", "No tools", "files you pick", "changes and checks"].every((w) => menu.includes(w)), menu)
    await snap(page, "mode-menu")
    await page.keyboard.press("Escape")
    await settle(page)
    check("mode menu: Escape closes it and focus returns", (await page.getByRole("listbox").count()) === 0 && (await page.evaluate(() => document.activeElement?.getAttribute("data-testid"))) === "run-mode")
    if (phone) {
      await page.getByRole("button", { name: "Model, reasoning and permissions" }).click()
      await settle(page)
      check("model sheet: says where the model runs", /On this machine/.test(await page.getByTestId("run-location-line").innerText()))
      await snap(page, "model-sheet")
      await page.keyboard.press("Escape")
      await settle(page)
    }
  })

  await step("keyboard", async () => {
    const walk = await tabWalk(page)
    const names = walk.map((w) => w.name)
    const order = phone ? ["How Molfar runs", "Model, reasoning", "Message input"] : ["How Molfar runs", "Where the model runs", "Permissions", "Message input"]
    const idx = order.map((o) => names.findIndex((n) => n.startsWith(o)))
    check("keyboard: Tab goes mode, model, permissions, message, in that order", idx.every((v, i) => v >= 0 && (i === 0 || v > idx[i - 1])), names.join(" > "))
    const blind = walk.filter((w) => !w.shown || !w.onScreen)
    check("keyboard: the focus shows on every stop", !blind.length, blind.map((w) => w.name).join(" | "))
  })

  await step("unsent text", async () => {
    await box(page).fill("half a thought")
    await pickMode(page, "Quick answer")
    await pickMode(page, "Assistant")
    if (!phone) {
      await page.getByRole("combobox", { name: "Permissions for this chat" }).click()
      await page.getByRole("option", { name: /^Only plans/ }).click()
      await settle(page)
    }
    check("settings: unsent text stays when the mode and the permissions change", (await box(page).inputValue()) === "half a thought")
    await page.reload()
    await box(page).waitFor()
    await settle(page, 600)
    check("settings: unsent text and the mode are there after a reload", (await box(page).inputValue()) === "half a thought" && /Assistant/.test(await page.getByTestId("run-mode").innerText()))
    if (!phone) {
      await page.getByRole("combobox", { name: "Permissions for this chat" }).click()
      await page.getByRole("option", { name: /^Works on its own/ }).click()
    }
    await box(page).fill("")
  })

  // ---------- a quick answer ----------
  await step("quick", async () => {
    await newChat(page)
    await page.getByTestId("run-mode").click()
    const promised = await page.getByRole("option", { name: /^Quick answer/ }).innerText()
    await page.getByRole("option", { name: /^Quick answer/ }).click()
    await mockLog({ reset: true })
    await ask(page, "How do I undo what Molfar changed?", [{ text: '{"pages":["vertep-guide/molfar"]}' }, { text: "Press **Undo** under the reply." }])
    const calls = (await mockLog()).length
    check("quick: the reply says it is a quick answer", await last(page).getByTestId("run-quick").isVisible())
    check("quick: the menu promises the calls it makes", promised.includes(`${calls} call`), `${calls} made; the menu says ${promised.replace(/\n/g, " ")}`)
    check("quick: the spend line counts them", (await last(page).getByTestId("run-spend").innerText()).includes(`${calls} model calls`), await last(page).getByTestId("run-spend").innerText())
    await snap(page, "quick-done")
    await ask(page, "Rename my app", [{ text: '{"pages":[]}' }, { text: "NEEDS_AGENT: That changes your workspace." }])
    check("quick: what it cannot do offers Agent", await last(page).getByTestId("ask-as-agent").isVisible())
  })

  await step("quick steer", async () => {
    // a correction has nowhere to go in a quick answer: the words must not be lost
    await turns([{ text: '{"pages":["vertep-guide/molfar"]}', delayMs: 300 }, { text: "one two three four five six seven eight", wordMs: 350 }])
    await start(page, "How do I make a theme?")
    await stopButton(page).waitFor()
    await settle(page, 900)
    check("quick: the box does not offer to add to the answer", (await page.getByRole("button", { name: "Send to Molfar now" }).count()) === 0, await box(page).getAttribute("placeholder"))
    await start(page, "and in Ukrainian")
    await settle(page, 700)
    const inBox = await box(page).inputValue()
    const shownAsSent = await page.locator('[data-role="user"]').filter({ hasText: "and in Ukrainian" }).count()
    check("quick: words typed while it works are kept, not shown as sent and dropped", inBox === "and in Ukrainian" && shownAsSent === 0, `in the box: "${inBox}", bubbles: ${shownAsSent}`)
    await snap(page, "quick-running")
    await done(page)
    await box(page).fill("")
  })

  await step("quick failure", async () => {
    await turns([{ status: 400, error: "This key has no credit left" }])
    await ask(page, "Where is the backup?")
    await settle(page, 500)
    check("quick: a question that failed is not lost", (await page.locator('[data-role="user"]').filter({ hasText: "Where is the backup?" }).count()) + ((await box(page).inputValue()) === "Where is the backup?" ? 1 : 0) === 1, await box(page).inputValue())
    await box(page).fill("")
  })

  await step("fast second message", async () => {
    // the next message goes out before the page has read the finished run back from the engine
    await newChat(page)
    await turns([{ text: '{"pages":["vertep-guide/molfar"]}' }, { text: "First answer." }, { text: '{"pages":["vertep-guide/molfar"]}', delayMs: 1500 }, { text: "Second answer." }])
    const slow = async (route) => { if (route.request().method() === "GET") await page.waitForTimeout(900); await route.continue() }
    await page.route(/\/v1\/agent\/sessions\/[^/?]+$/, slow)
    await start(page, "First question")
    await stopButton(page).waitFor()
    await stopButton(page).waitFor({ state: "detached" })
    await start(page, "Second question")
    await settle(page, 1300)
    const asked = await page.locator('[data-role="user"]').allInnerTexts()
    check("fast: a message sent right after an answer stays on the page", asked.length === 2 && /Second question/.test(asked[1]), asked.join(" | "))
    await done(page)
    await settle(page, 1100)
    check("fast: both answers are there, on one branch", /First answer/.test(await page.locator("main").innerText()) && /Second answer/.test(await last(page).innerText()) && (await page.locator(".aui-branch-picker-state").count()) === 0)
    await page.unroute(/\/v1\/agent\/sessions\/[^/?]+$/, slow)
  })

  await step("late words", async () => {
    // the answer of the request overtakes the socket: its last words come after the reply is complete
    await newChat(page)
    socketLag = 700
    await ask(page, "Say it once", [{ text: '{"pages":["vertep-guide/molfar"]}' }, { text: "Only once." }])
    await settle(page, 1200)
    socketLag = 0
    const said = (await page.locator("main").innerText()).split("Only once.").length - 1
    check("late words: the reply shows once", said === 1 && (await page.locator('[data-role="assistant"]').count()) === 1, `${said} times`)
  })

  // ---------- an Assistant task ----------
  await step("assistant", async () => {
    await newChat(page)
    await pickMode(page, "Assistant")
    const change = { text: JSON.stringify({ summary: "Marked the milk as done.", file: PLAN, edits: [{ oldText: "- buy milk", newText: "- [x] buy milk" }] }) }
    const before = read(PLAN)
    await turns([change])
    await start(page, `@${PLAN} mark the milk as done`)
    await page.getByRole("button", { name: "Don't apply", exact: false }).first().waitFor({ timeout: 15000 })
    check("assistant: nothing is written before the yes", read(PLAN) === before)
    await snap(page, "assistant-approval")
    await page.getByRole("button", { name: /^Don't apply/ }).first().click()
    await done(page)
    check("assistant: no leaves the file as it was", read(PLAN) === before && /not applied/.test(await last(page).innerText()), await last(page).innerText())
    await turns([change])
    await start(page, `@${PLAN} mark the milk as done`)
    await page.getByRole("button", { name: /^Apply/ }).first().waitFor({ timeout: 15000 })
    await page.getByRole("button", { name: /^Apply/ }).first().click()
    await done(page)
    check("assistant: yes writes the change", read(PLAN)?.includes("- [x] buy milk"), read(PLAN))
    check("assistant: the reply says how it ended", /change applied/.test(await last(page).innerText()), await last(page).innerText())
    await snap(page, "assistant-done")
  })

  // ---------- an Agent run: lookups, steps, approvals ----------
  await step("parallel", async () => {
    await newChat(page)
    await pickMode(page, "Agent")
    events.length = 0
    // the build check waits for a browser that is not there, so the second lookup ends first
    await turns([
      { thinking: "I should look at the app and the plan.", tools: [{ tool: "app_check", args: { id: "demo", wait_ms: 1800 } }, { tool: "read_file", args: { path: PLAN } }], delayMs: 200 },
      { text: "The plan has two lines and the app was not built.", delayMs: 600 },
    ])
    await start(page, "Check the demo app and read the plan")
    await page.getByText(/2 reads/).waitFor({ timeout: 10000 })
    await settle(page, 500)
    const line = await last(page).locator('[data-slot="looked-around"] > button').innerText()
    check("parallel: the group names the lookup that still works", /^Checking the app · 2 reads/.test(line.trim()), line)
    await snap(page, "lookups-running")
    await done(page)
    const ends = events.filter((e) => e.type === "tool_end").map((e) => e.name)
    check("parallel: they ended in the reverse order", ends.join() === "read_file,app_check", ends.join())
    await last(page).locator('[data-slot="looked-around"] > button').click()
    await settle(page)
    const live = await projection(page)
    check("parallel: one group of two lookups, opened it lists both", live.ledger.some((l) => /Looked around · 2 reads/.test(l)) && live.ledger.length >= 4, live.ledger.join(" | "))
    await snap(page, "lookups-done")
    await page.reload()
    await last(page).waitFor()
    await settle(page, 700)
    await last(page).locator('[data-slot="looked-around"] > button').click()
    await settle(page)
    const loaded = await projection(page)
    check("parallel: after a reload the same steps, in the same order, on one branch", JSON.stringify(loaded) === JSON.stringify(live) && loaded.branches === 0, `${JSON.stringify(live)} vs ${JSON.stringify(loaded)}`)
    check("parallel: the spend line counts calls and tools", /2 model calls · 2 tool calls/.test(await last(page).innerText()), await last(page).getByTestId("run-spend").innerText())
    await last(page).getByTestId("run-spend").click()
    await settle(page, 400)
    const info = await page.getByTestId("run-spend-info").innerText()
    check("spend: the details tell the provider's counts from the estimate", /provider's own/.test(info) && /estimate/i.test(info) && /Cached input/.test(info), info)
    await snap(page, "spend-details")
    await page.keyboard.press("Escape")
  })

  const write = (colour) => ({ tool: "write_file", args: { path: `${APP}/src/main.js`, content: `export const colour = '${colour}'\n` } })
  await step("approval", async () => {
    await costChecks("off")
    const before = read(`${APP}/src/main.js`)
    await turns([{ tool: "read_file", args: { path: `${APP}/src/main.js` } }, write("blue"), { text: "Done what I could." }])
    await start(page, "Make the demo blue")
    const card = page.getByTestId("step-approval")
    await card.waitFor({ timeout: 15000 })
    await settle(page)
    check("approval: it shows in its step and the composer points to it", await page.getByTestId("ask-step-pointer").isVisible())
    check("approval: nothing is written before the yes", read(`${APP}/src/main.js`) === before)
    check("approval: every control has a name", !(await unnamed(page)).length, (await unnamed(page)).join(" "))
    await snap(page, "approval")
    await page.getByTestId("ask-step-pointer").getByRole("button").click()
    await settle(page, 500)
    check("approval: Show puts the keyboard on its first answer", (await page.evaluate(() => document.activeElement?.closest("[data-step-approval]") !== null && document.activeElement?.tagName)) === "BUTTON")
    await card.getByRole("button", { name: /Don't allow|Skip/ }).first().click()
    await done(page)
    check("approval: no leaves the file as it was", read(`${APP}/src/main.js`) === before, read(`${APP}/src/main.js`))
    check("approval: the refused step is named as failed", /failed/.test(await last(page).innerText()), await last(page).innerText())
    await snap(page, "approval-refused")

    await turns([write("blue"), { text: "The demo is blue." }])
    await start(page, "Make the demo blue, yes")
    await card.waitFor({ timeout: 15000 })
    await card.getByRole("button").first().click()
    await done(page)
    check("approval: yes writes the file", read(`${APP}/src/main.js`)?.includes("blue"), read(`${APP}/src/main.js`))
  })

  await step("report and undo", async () => {
    const report = last(page).getByTestId("run-report")
    check("report: says what changed", /Changed 1 file/.test(await report.innerText()), await report.innerText())
    await report.getByRole("button", { name: "What changed" }).click()
    await settle(page)
    check("report: lists the file", /main\.js/.test(await report.innerText()), await report.innerText())
    await snap(page, "report")
    await report.getByRole("button", { name: "Undo" }).click()
    await page.getByRole("button", { name: "Undo changes" }).waitFor()
    await snap(page, "undo-confirm")
    await page.keyboard.press("Escape")
    await settle(page)
    check("undo: Escape changes nothing", read(`${APP}/src/main.js`)?.includes("blue"))
    await report.getByRole("button", { name: "Undo" }).click()
    await page.getByRole("button", { name: "Undo changes" }).click()
    await page.waitForFunction(() => [...document.querySelectorAll('[data-testid="run-report"]')].at(-1)?.textContent.includes("Undone"), null, { timeout: 15000 })
    check("undo: the file is back", read(`${APP}/src/main.js`)?.includes("red"), read(`${APP}/src/main.js`))
    await snap(page, "undone")
  })

  await step("question", async () => {
    await turns([
      { tool: "ask_user", args: { question: "Which colour?", options: [{ label: "Red", description: "As it is" }, { label: "Green", description: "Fresh", recommended: true }] } },
      { text: "Green it is." },
    ])
    await start(page, "Pick a colour with me")
    await page.getByText("Which colour?").first().waitFor({ timeout: 15000 })
    await settle(page)
    check("question: every control has a name", !(await unnamed(page)).length, (await unnamed(page)).join(" "))
    await snap(page, "question")
    await page.getByRole("button", { name: /^Green/ }).click()
    await done(page)
    check("question: a click answers it", /Green it is/.test(await last(page).innerText()), await last(page).innerText())
  })

  await step("steer and stop", async () => {
    await turns([
      { tool: "app_check", args: { id: "demo", wait_ms: 2500 } },
      { text: "I read your correction. ", wordMs: 100 },
      { text: "done" },
    ])
    await start(page, "Check the demo slowly")
    await stopButton(page).waitFor()
    await page.getByText(/Checking the app/).first().waitFor({ timeout: 10000 })
    await start(page, "and keep it short")
    await settle(page, 400)
    check("steer: an unread correction says when it is read", /reads this after its current step/.test(await page.locator('[data-role="user"]').last().innerText()))
    check("steer: Send and Stop stand side by side", (await page.getByRole("button", { name: "Send to Molfar now" }).isVisible()) && (await stopButton(page).isVisible()))
    await snap(page, "steer")
    await done(page)
    check("steer: the run went on and the note is gone", !/reads this after/.test(await page.locator("main").innerText()) && /I read your correction/.test(await page.locator("main").innerText()))

    await turns([{ text: "This answer is long and comes slowly so there is time to stop it before the end of it", wordMs: 250 }])
    await start(page, "Write something long")
    await stopButton(page).waitFor()
    await settle(page, 1500)
    await snap(page, "running")
    await stopButton(page).click()
    await done(page)
    check("stop: the reply says it is cut short", await last(page).getByTestId("run-stopped").isVisible().catch(() => false), await last(page).innerText())
    await snap(page, "stopped")

    // stopped inside a step: the step must not look as if it still works
    await turns([{ tool: "app_check", args: { id: "demo", wait_ms: 6000 } }, { text: "never" }])
    await start(page, "Check it once more")
    await page.getByText(/Checking the app/).last().waitFor({ timeout: 10000 })
    await settle(page, 400)
    await stopButton(page).click()
    await done(page)
    check("stop: a cancelled step does not spin on", (await page.locator("main .animate-spin").count()) === 0)
    await snap(page, "stopped-in-step")
  })

  await step("failures", async () => {
    await turns([{ tool: "read_file", args: { path: "notes/gone.md" } }, { text: "That note does not exist." }])
    await start(page, "Read the missing note")
    await done(page)
    check("failed step: named on the folded line", /Reading a file failed/.test(await last(page).innerText()), await last(page).innerText())
    await snap(page, "step-failed")
    await turns([{ status: 400, error: "This key has no credit left" }])
    await start(page, "Say hello")
    await done(page)
    const toast = page.getByText(/no credit left/)
    check("provider error: the page says what the provider said", (await toast.count()) > 0, await page.locator("body").innerText().then((t) => t.slice(-300)))
    check("provider error: in plain words, not as JSON", !/[{}]/.test(await toast.first().innerText()), await toast.first().innerText())
    await snap(page, "provider-error")
    if (!phone) check("provider error: the context meter keeps what the chat holds", !/context 0 of/.test(await page.locator("header").innerText()), await page.locator("header").innerText())
    const failed = last(page).getByTestId("run-failed")
    check("provider error: the chat says why there is no answer", (await failed.count()) === 1 && /credit/.test(await failed.innerText()), await last(page).innerText())
    await page.reload()
    await last(page).waitFor()
    await settle(page, 600)
    check("provider error: still there after a reload", (await failed.count()) === 1)
    await turns([{ text: "Hello again." }])
    await last(page).getByTestId("try-again").click()
    await done(page)
    check("provider error: Try again asks the same once more, in its place", /Hello again/.test(await last(page).innerText()) && (await page.locator('[data-role="user"]').filter({ hasText: "Say hello" }).count()) === 1, await last(page).innerText())
    await turns([{ tool: "read_file", args: { path: PLAN } }, { status: 400, error: "This key has no credit left" }])
    await ask(page, "Read the plan, then fail")
    check("provider error: a run that took steps offers no blind retry", (await last(page).getByTestId("run-failed").count()) === 1 && (await last(page).getByTestId("try-again").count()) === 0)
    for (const b of await page.getByRole("button", { name: "Dismiss" }).all()) await b.click().catch(() => {})
  })

  await step("budget", async () => {
    await costChecks("on")
    await newChat(page)
    await turns([
      { tool: "run_budget", args: { steps: 3, plan: "Read the plan a few times" } },
      { tool: "app_check", args: { id: "demo", wait_ms: 1400 } },
      { tool: "app_check", args: { id: "demo", wait_ms: 1500 } },
      { tool: "app_check", args: { id: "demo", wait_ms: 1600 } },
      { tool: "app_check", args: { id: "demo", wait_ms: 1700 } },
      { text: "Done." },
    ])
    await start(page, "Do a priced job")
    const card = page.getByTestId("step-approval")
    await card.waitFor({ timeout: 15000 })
    await snap(page, "budget-estimate")
    check("budget: no bar before the yes", (await page.getByTestId("budget-bar").count()) === 0)
    await card.getByRole("button", { name: /^Go on/ }).click()
    const bar = page.getByTestId("budget-bar")
    await bar.waitFor({ timeout: 10000 })
    const seen = []
    for (let i = 0; i < 40 && (await stopButton(page).count()); i++) {
      const t = await bar.innerText({ timeout: 500 }).catch(() => "")
      const pct = Number(/(\d+)% of the estimate/.exec(t)?.[1] ?? Number.NaN)
      const loud = /(Close to|Over) the estimate/.test(t)
      if (t && seen.at(-1)?.pct !== pct) {
        seen.push({ pct, loud, t: t.replace(/\s+/g, " ") })
        if (pct > 80) await snap(page, `budget-${pct > 100 ? "over" : "near"}`)
      }
      await page.waitForTimeout(150)
    }
    await done(page)
    check("budget: the bar crosses the estimate in a real run", seen.some((x) => x.pct <= 100) && seen.some((x) => x.pct > 100), JSON.stringify(seen))
    check("budget: it offers Review and Stop", seen.every((x) => /Review/.test(x.t) && /Stop/.test(x.t)), JSON.stringify(seen))
    check("budget: it warns before the estimate runs out, not after", seen.filter((x) => x.pct >= 80).every((x) => x.loud) && seen.filter((x) => x.pct < 80).every((x) => !x.loud) && seen.some((x) => x.pct >= 80 && x.pct <= 100), JSON.stringify(seen))
  })

  await step("inspector", async () => {
    await page.getByTestId("header-more").click()
    await page.getByRole("menuitem", { name: "Prompt inspector" }).click()
    const dialog = page.getByRole("dialog")
    await dialog.waitFor()
    await settle(page, 600)
    const text = await dialog.innerText()
    check("inspector: it lists this chat's requests", /this chat/.test(text), text.slice(0, 300))
    await snap(page, "inspector")
    await dialog.getByRole("button").filter({ hasText: "this chat" }).first().click()
    await settle(page, 600)
    check("inspector: a request opens with its parts and counts", /system/i.test(await dialog.innerText()) && /in .* out/.test(await dialog.innerText()))
    await snap(page, "inspector-detail")
    await page.keyboard.press("Escape")
    await settle(page)
    check("inspector: Escape closes it", (await page.getByRole("dialog").count()) === 0)
    check("inspector: focus goes back to the page's controls", (await page.evaluate(() => document.activeElement?.getAttribute("data-testid"))) === "header-more", await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 120)))
  })

  await step("reload in the middle", async () => {
    await costChecks("off")
    await newChat(page)
    seed()
    await turns([{ tool: "read_file", args: { path: PLAN } }, write("green"), { text: "The demo is green." }])
    await mockLog({ reset: true })
    await start(page, "Make the demo green")
    await page.getByTestId("step-approval").waitFor({ timeout: 15000 })
    await page.reload()
    await box(page).waitFor()
    await page.getByText(/Allow|Don't allow/).first().waitFor({ timeout: 15000 })
    await settle(page, 600)
    check("resume: after a reload the chat still works and asks", await stopButton(page).isVisible())
    const users = () => page.locator('[data-role="user"]').count()
    check("resume: the message is there once", (await users()) === 1, await users())
    await snap(page, "resumed-approval")
    await page.getByRole("button", { name: /^Allow/ }).first().click()
    await done(page)
    await settle(page, 800)
    check("resume: the yes lands", read(`${APP}/src/main.js`)?.includes("green"), read(`${APP}/src/main.js`))
    check("resume: no model call was made twice", (await mockLog()).length === 3, (await mockLog()).length)
    const chat = await page.evaluate(() => localStorage.getItem("agent-ui-session"))
    const lines = read(`agent/sessions/${chat}.jsonl`).trim().split("\n").map((l) => JSON.parse(l))
    check("resume: one run with one write is on disk", lines.filter((l) => l.type === "run").length === 1 && JSON.stringify(lines).split('"name":"write_file"').length - 1 <= 2, lines.length)
    const first = await projection(page)
    check("resume: one question, one answer on the page", first.messages === "user,assistant" && first.branches === 0, JSON.stringify(first))
    await page.reload()
    await last(page).waitFor()
    await settle(page, 700)
    check("resume: a reload after the end shows the same", JSON.stringify(await projection(page)) === JSON.stringify(first), JSON.stringify(await projection(page)))
    await snap(page, "resumed-done")
  })

  await step("an old chat", async () => {
    await page.evaluate((id) => localStorage.setItem("agent-ui-session", id), OLD_CHAT)
    await page.reload()
    await page.getByText("An old answer.").waitFor({ timeout: 10000 })
    await settle(page, 500)
    check("old chat: no marks of a mode it never had", (await page.getByTestId("run-quick").count()) + (await page.getByTestId("run-assistant").count()) + (await page.getByTestId("run-spend").count()) === 0)
    await ask(page, "And now?", [{ text: "Now it goes on." }])
    check("old chat: it goes on", /Now it goes on/.test(await last(page).innerText()))
    await snap(page, "old-chat")
  })

  check("no page errors", !errors.length, [...new Set(errors)].slice(0, 4).join(" | "))
  await page.context().close()
}

for (const c of COMBOS) if (!only.length || only.includes(c.id)) await run(c)
await close()
const bad = results.filter((r) => !r.ok)
fs.writeFileSync(`${WORK}/molfar-page-check.json`, JSON.stringify(results, null, 2))
console.log(`\n${results.length - bad.length}/${results.length} passed; shots in ${SHOTS}`)
if (themeNotes.size) console.log(`  note: the theme's muted ink under 4.5:1 on a tint:\n    ${[...themeNotes].slice(0, 12).join("\n    ")}`)
for (const b of bad) console.log(`  FAIL ${b.combo} ${b.name}: ${b.detail.slice(0, 400)}`)
process.exit(bad.length ? 1 : 0)
