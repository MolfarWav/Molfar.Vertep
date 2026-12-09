// After rpg-handoff-check.mjs on the same engine (Molfar.Vertep#508): the same chat on a 390 px phone in the light themes, the result card,
// the Fight row in the phone Menu, the Fight window fitting, the RPG app on a phone, then the gate: with the RPG app removed the Fight button is gone.
//   cd $W && cp <this file> . && bun rpg-phone-check.mjs
import fs from "node:fs"
import path from "node:path"
import { openRp, setAppTheme, skipTours, shot, close } from "./roleplay.mjs"
import { DATA } from "./pw.mjs"

const RP = path.join(DATA, "apps/roleplay/data")
let fails = 0
const ok = (cond, what) => { console.log((cond ? "ok   " : "FAIL ") + what); if (!cond) fails++ }
const errors = []
const watch = (page) => page.on("console", (m) => { if (m.type() === "error" && !/webrtc|Content-Security-Policy/.test(m.text())) errors.push(m.text().slice(0, 160)) })
const encId = fs.readdirSync(path.join(RP, "rpg-outbox")).find((f) => f.endsWith(".json")).replace(/\.json$/, "")
const rpFrame = (page) => page.frames().find((f) => f.url().includes("/app/molfar/roleplay/") && !f.isDetached())
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
const frameSideways = (f) => f.evaluate(() => document.documentElement.scrollWidth - innerWidth).catch(() => -1)

// 1. phone, light
let { page, app } = await openRp({ width: 390, height: 844, theme: "light" })
watch(page)
await setAppTheme(page, app, "Daylight")
// the way back from the RPG app: the shell hands Roleplay the encounter id, Roleplay opens the chat and the card
await page.evaluate((id) => window.MolfarBridgeHost.openView("roleplay", id), encId)
app = rpFrame(page)
await app.getByText("Fight result").first().waitFor({ timeout: 20000 })
await app.locator('[role="dialog"]').getByText(/Dzvinka/).first().waitFor({ timeout: 20000 }).catch(() => {})
ok(true, "the shell hand-over opened the chat and the result card on a phone")
await shot(page, "rpg-p1-card-light-390")
ok((await frameSideways(app)) <= 0 && (await sideways(page)) <= 0, "the card does not scroll sideways at 390 px")
const cardText = await app.locator('[role="dialog"]').innerText()
ok(/Dzvinka/.test(cardText), "the card names the people")
await page.keyboard.press("Escape")
await page.waitForTimeout(600)

// on a phone the header button is hidden: the Fight row sits in the chat's Menu
ok(!(await app.locator('[data-guide="chat.fight"]').isVisible()), "the desktop Fight button is not shown at 390 px")
const menu = () => app.getByRole("button", { name: /^Menu$/ }).first()
await menu().click()
await skipTours(page, app)
const row = app.locator('[data-guide="chat.fight.phone"]')
await row.waitFor({ timeout: 10000 })
await app.locator('[data-guide="chat.fight.phone"]', { hasText: "waiting" }).waitFor({ timeout: 10000 }).catch(() => {})
await page.waitForTimeout(600)
ok(/A fight result is waiting/.test(await row.innerText()), "the Menu has the Fight row, saying a result waits: " + (await row.innerText()).replace(/\s+/g, " "))
await shot(page, "rpg-p2-menu-light-390")
await row.click()
await app.getByText("Fight result").first().waitFor({ timeout: 10000 })
await app.getByRole("button", { name: /Mark as dealt with/ }).click()
await page.waitForTimeout(1200)
await menu().click()
await skipTours(page, app)
await row.waitFor({ timeout: 10000 })
ok(/^Fight/.test((await row.innerText()).trim()) && !/waiting/.test(await row.innerText()), "after Mark as dealt with the row says Fight")
await row.click()
await app.getByText("Start a fight").waitFor({ timeout: 10000 })
await page.waitForTimeout(1500)
await app.getByRole("button", { name: /Propose from the scene/ }).click()
await app.locator('input[placeholder="e.g. Goblin scout"]').first().waitFor({ timeout: 30000 }).catch(() => {})
await page.waitForTimeout(800)
const fit = await app.evaluate(() => {
  const d = document.querySelector('[role="dialog"]')
  if (!d) return "no dialog"
  const box = d.getBoundingClientRect()
  const out = [...d.querySelectorAll("select, input, button")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > box.right + 1 || r.left < box.left - 1) })
  return out.length ? out.map((e) => e.tagName + ":" + (e.getAttribute("aria-label") || e.value || "").slice(0, 20)).join(", ") : ""
})
ok(fit === "", "every field of the Fight window fits inside it at 390 px" + (fit ? ": " + fit : ""))
await shot(page, "rpg-p3-window-light-390")
ok((await frameSideways(app)) <= 0, "the Fight window does not scroll sideways at 390 px")
await page.keyboard.press("Escape")
await page.waitForTimeout(500)

// the RPG app on the phone, in the shell's light theme
await app.evaluate(() => window.chrysalisShell.openApp("rpg"))
let rpg
for (let i = 0; i < 60 && !rpg; i++) { await page.waitForTimeout(1500); rpg = page.frames().find((f) => f.url().includes("/app/molfar/rpg/") && !f.isDetached()) }
ok(!!rpg, "the RPG app opens on the phone")
if (rpg) {
  await page.waitForTimeout(2500)
  await skipTours(page)
  await shot(page, "rpg-p4-rpg-light-390")
  ok((await frameSideways(rpg)) <= 0, "the RPG app does not scroll sideways at 390 px")
}

// 2. the gate: remove the RPG app, open the chat again on a desktop: no Fight button
const del = await page.evaluate(async () => (await fetch("/v1/apps/rpg", { method: "DELETE" })).status)
ok(del === 200, "the RPG app is removed: " + del)
await close()
;({ page, app } = await openRp({ width: 1280 }))
watch(page)
await page.evaluate((id) => window.MolfarBridgeHost.openView("roleplay", id), encId)
app = rpFrame(page)
await app.getByLabel("Message input").waitFor({ timeout: 20000 })
await page.waitForTimeout(2500)
await page.keyboard.press("Escape")
await page.waitForTimeout(800)
ok((await app.locator('[data-guide="chat.fight"]').count()) === 0, "without the RPG app the chat has no Fight button")
await shot(page, "rpg-p5-no-rpg-dark-1280")

console.log("console errors: " + (errors.length ? "\n" + errors.join("\n") : "none"))
console.log(fails ? `${fails} FAILED` : "all checks passed")
await close()
process.exit(fails ? 1 : 0)
