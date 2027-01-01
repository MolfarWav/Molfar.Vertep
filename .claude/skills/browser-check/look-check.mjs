// "Change with Molfar" in the real Roleplay app (issue #630), on a FRESH throwaway engine with the fake model:
//   start.sh $W ; install-roleplay.sh $W <Roleplay checkout> ; cp look-check.mjs $W ; cd $W && bun look-check.mjs
// It proves: a preview writes nothing and Escape takes it away with the unsent message, the scroll and the window under it
// intact; each place stores only its own; two chats stay apart; a reload keeps what was applied; hidden blocks come back;
// a model's proposal, question, malformed and late answers; what is really sent; the keyboard; 390 px, light, Ukrainian.
// Exit code 1 on a failure; screenshots look-*.png in $W.
import fs from "node:fs"
import path from "node:path"
import { openRp, startChat, sendAndWait, shot, close, mockLog } from "./roleplay.mjs"
import { turns, DATA } from "./pw.mjs"

const RP = path.join(DATA, "apps/roleplay/data")
const SECRET = "SENTINELX"
let fails = 0
const ok = (cond, what, more = "") => { console.log((cond ? "ok   " : "FAIL ") + what + (cond || !more ? "" : ` [${more}]`)); if (!cond) fails++ }
const errors = []
const watch = (page) => page.on("console", (m) => { if (m.type() === "error" && !/webrtc|Content-Security-Policy|Failed to load resource/.test(m.text())) errors.push(m.text().slice(0, 200)) })
const json = (f) => JSON.parse(fs.readFileSync(path.join(RP, f), "utf8"))
const meta = (id) => json(`chats/${id}.meta.json`)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
/** waits until `fn` is true (a file is written a moment later) */
const until = async (fn, ms = 6000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await fn()) return true } catch { /* not yet */ } await sleep(150) } return false }
const quiet = [{ match: "You are the scene sensor", text: "{}" }, { match: "You are the world keeper", text: "{}" }]
const story = { text: '*The rain taps the sill.* "You came back," she says, and the lamp leans toward the door.\n\nA long quiet follows. Somewhere below, the mill wheel turns.' }

// ── a chat with a Dashboard, and a second one beside it ──
await turns([...quiet, story])
let { page, app } = await openRp({ width: 1440, height: 900 })
await startChat(page, app)
await sendAndWait(page, app, `I set the lantern down. "${SECRET} is late," I say.`)
await page.close()
const A = fs.readdirSync(path.join(RP, "chats")).find((f) => f.endsWith(".meta.json")).slice(0, -10)
const B = A.slice(0, -3) + "bbb"
const lines = fs.readFileSync(path.join(RP, "chats", A + ".jsonl"), "utf8")
fs.writeFileSync(path.join(RP, "chats", B + ".jsonl"), lines)
fs.writeFileSync(path.join(RP, "chats", B + ".meta.json"), JSON.stringify({ ...meta(A), id: B, title: `Second ${SECRET}`, css: `.x{content:"${SECRET}"}` }))
const last = lines.split("\n").filter(Boolean).map((l) => JSON.parse(l)).reverse().find((m) => m.role === "char")
fs.mkdirSync(path.join(RP, "dashboard/state"), { recursive: true })
for (const id of [A, B]) fs.writeFileSync(path.join(RP, "dashboard/state", id + ".json"), JSON.stringify({ snapshots: { [`${last.id}#${last.swipe ?? 0}`]: {
  present: ["Dzvinka"], order: ["Dzvinka"], events: [], place: "the mill", clock: { time: "21:40", day: 3, band: "evening" }, at: Date.now(), turn: 2,
  chars: { Dzvinka: { cls: "ally", class: "ally", stats: { trust: 22, comfort: 14, attraction: 3, respect: 30, affection: 9 }, pulse: { excitement: 10, arousal: 0 }, pulseBase: { excitement: 0, arousal: 0 }, hostility: null, constellation: "strangers", prevConstellation: null, rated: true, compact: false, mood: "wary", outfit: "linen shirt" } },
  threads: [{ id: "t1", text: `Find the miller's key ${SECRET}`, status: "open", kind: "main" }, { id: "t2", text: "Bring the lantern back", status: "open", kind: "side" }] } } }))
const set = json("settings.json")
fs.writeFileSync(path.join(RP, "settings.json"), JSON.stringify({ ...set, ui: { ...set.ui, customCss: `/* ${SECRET} */` } }, null, 2))

async function go(opts = {}) {
  const r = await openRp({ width: 1440, height: 900, ...opts })
  watch(r.page)
  return r
}
const root = (app) => app.locator("[data-chat-id]").first()
const cssVar = (app, name, where = "[data-chat-id]") => app.evaluate(([n, w]) => getComputedStyle(document.querySelector(w)).getPropertyValue(n).trim(), [name, where])
const openId = (app) => root(app).getAttribute("data-chat-id")
const helper = (app) => app.getByTestId("look-helper")
const q = (app, id) => app.getByTestId(id)
const openHelper = async (app) => {
  await app.getByRole("button", { name: /^(Chat tools|Інструменти чату)$/ }).first().click()
  await q(app, "chat-look-open").click()
  await helper(app).waitFor({ timeout: 8000 })
  await sleep(350)
}
const look = (id) => meta(id).look ?? null

;({ page, app } = await go())
const input = () => app.getByLabel("Message input")
if (!(await input().isVisible().catch(() => false))) await app.getByRole("button", { name: /Continue/ }).first().click({ timeout: 8000 })
await input().waitFor({ timeout: 20000 })
const first = await openId(app)
const second = first === A ? B : A
await app.getByTestId("dash-strip").waitFor({ timeout: 15000 })
await sleep(1500)

// ── preview, Escape ──
await input().fill("an unsent line")
await app.evaluate(() => { const l = document.querySelector("[data-chat-log]"); l.scrollTop = 120 })
await sleep(300)
const scrollAt = () => app.evaluate(() => document.querySelector("[data-chat-log]").scrollTop)
const scroll0 = await scrollAt()
const quotes0 = await cssVar(app, "--tap-quotes")
await openHelper(app)
await shot(page, "look-01-open")
ok(/This chat/.test(await helper(app).innerText()) && (await helper(app).getByRole("radio", { checked: true }).innerText()) === "This chat", "opens on This chat, and says what that means")
ok(await helper(app).evaluate((el) => el.contains(document.activeElement)), "the keyboard is in the window")
await q(app, "look-quick-warmer").click()
await sleep(400)
ok((await cssVar(app, "--tap-quotes")) === "#e0b36a", "Warmer dialogue shows in the chat at once")
ok((await cssVar(app, "--tap-quotes", "html")) === quotes0, "the rest of the app keeps its colour")
await shot(page, "look-02-preview")
await q(app, "look-before").click(); await sleep(200)
ok((await cssVar(app, "--tap-quotes")) === quotes0, "Show as it was takes the preview off for a look")
await q(app, "look-before").click(); await sleep(800)
ok(look(first) === null, "the preview wrote nothing to the chat's file")
await page.keyboard.press("Escape"); await sleep(500)
ok(!(await helper(app).isVisible()) && (await cssVar(app, "--tap-quotes")) === quotes0, "Escape closes it and the colour is back")
ok((await input().inputValue()) === "an unsent line" && Math.abs((await scrollAt()) - scroll0) < 3, "the unsent message and the scroll are where they were", `${scroll0} ${await scrollAt()}`)
ok(await app.evaluate(() => document.activeElement?.hasAttribute("data-look-return") ?? false), "the keyboard is back on the chat's menu button", await app.evaluate(() => document.activeElement?.outerHTML.slice(0, 120)))

// ── apply to this chat, by keyboard only ──
await openHelper(app)
await q(app, "look-quick-quests").focus(); await page.keyboard.press("Enter"); await sleep(400)
ok(!(await app.getByTestId("dash-strip").getByText("Find the miller's key").isVisible()), "the quest strip is out of sight in the preview")
await q(app, "look-apply").focus(); await page.keyboard.press("Enter")
ok(await until(() => look(first)?.hidden?.[0] === "strip-quests"), "Apply writes the chat's own look", JSON.stringify(look(first)))
ok(look(second) === null && !JSON.stringify(json("settings.json")).includes("strip-quests"), "the other chat and the app's settings are not touched")
ok(json(`dashboard/state/${first}.json`) && JSON.stringify(json(`dashboard/state/${first}.json`)).includes("miller's key"), "the quest itself is still in the Dashboard's data")
await shot(page, "look-03-kept")
await page.keyboard.press("Escape"); await sleep(400)
ok(await q(app, "hidden-row").isVisible(), "the strip says what is hidden and offers it back")

// ── two chats ──
const title = app.getByRole("button", { name: /of 2/ }).first()
const swap = async () => {
  // the "1 of 2" chip beside the title lists the character's chats
  await title.click(); await sleep(400)
  const want = (await openId(app)) === first ? second : first
  await app.getByText(meta(want).title, { exact: true }).last().click(); await sleep(1800)
  return openId(app)
}
ok((await swap()) === second, "the other chat is open")
await app.getByTestId("dash-strip").waitFor({ timeout: 15000 })
ok(await app.getByTestId("dash-strip").getByText("Find the miller's key").isVisible(), "the other chat shows its quests")
ok((await swap()) === first, "back to the first chat")
await app.getByTestId("dash-strip").waitFor({ timeout: 15000 })
ok(!(await app.getByTestId("dash-strip").getByText("Find the miller's key").isVisible()), "the first chat still hides them")

// ── a model ──
const PROPOSAL = { kind: "proposal", proposal: { version: 1, scope: "chat", changes: [{ op: "setColor", token: "quotes", value: "#E8A87C" }, { op: "setSize", size: "lineSpacing", value: 200 }] }, cannot: "The icons cannot be changed." }
await turns([
  { match: SECRET, text: "LEAK" }, ...quiet,
  { match: "Request: warm and airy", text: "```json\n" + JSON.stringify(PROPOSAL) + "\n```" },
  { match: "Request: break it", text: '{"kind":"proposal","proposal":{"version":1,"scope":"chat","css":"*{display:none}","changes":[{"op":"hide","block":"map"}]}}' },
  { match: "Request: grey on black", text: JSON.stringify({ kind: "proposal", proposal: { version: 1, scope: "chat", changes: [{ op: "setColor", token: "mainText", value: "#333333" }] } }) },
  { match: "Request: too late", delayMs: 2500, text: JSON.stringify(PROPOSAL) },
  { match: "Request: a theme please", text: JSON.stringify({ kind: "scope", scope: "newTheme" }) },
  { match: "Request: tidy up (", text: JSON.stringify({ kind: "proposal", proposal: { version: 1, scope: "chat", changes: [{ op: "hide", block: "strip-clock" }] } }) },
  { match: "Request: tidy up", text: JSON.stringify({ kind: "question", question: "What should go?", choices: ["The clock", "The people"] }) },
  story,
])
const ask = async (words) => { await helper(app).getByRole("textbox").first().fill(words); await helper(app).getByRole("button", { name: /^(Suggest a change|Запропонувати зміну)$/ }).click() }
await openHelper(app)
ok(/mock-model/.test(await q(app, "look-model").innerText()) && /your own machine/.test(await q(app, "look-model").innerText()), "the window names the model and where it runs", await q(app, "look-model").innerText())
await mockLog({ reset: true })
await ask("warm and airy")
await q(app, "look-review").waitFor({ timeout: 20000 }); await sleep(300)
let log = await mockLog()
ok(log.length === 1 && log[0].match === "Request: warm and airy", "one call, and nothing of the chat, its quests, the titles or the CSS is in it", JSON.stringify(log))
ok((await cssVar(app, "--tap-quotes")) === "#e8a87c" && (await cssVar(app, "--prose-line-height")) === "2" && /icons cannot/.test(await helper(app).innerText()), "the proposal is previewed, and what cannot be done is said")
await shot(page, "look-04-model")
await q(app, "look-apply").click()
ok(await until(() => look(first)?.colors?.quotes === "#e8a87c"), "applied")
await q(app, "look-undo").click()
ok(await until(() => !look(first)?.colors && look(first)?.hidden?.length === 1), "Undo takes back that change and leaves the hidden quests hidden", JSON.stringify(look(first)))

const before = JSON.stringify(look(first))
await ask("break it")
await q(app, "look-failed").waitFor({ timeout: 20000 })
ok(JSON.stringify(look(first)) === before && (await helper(app).getByRole("button", { name: "Try again" }).isVisible()) && !(await q(app, "look-apply").isVisible()), "a malformed answer is refused whole, can be asked again, and changes nothing")
await shot(page, "look-05-malformed")

await ask("grey on black")
await q(app, "look-fix").waitFor({ timeout: 20000 })
await shot(page, "look-06-weak")
await q(app, "look-fix").click(); await sleep(300)
ok(!(await q(app, "look-fix").isVisible()) && (await q(app, "look-apply").isVisible()), "text that is hard to read is said so, and one press makes it readable")

await mockLog({ reset: true })
await ask("Remove this.")
await q(app, "look-question").waitFor({ timeout: 5000 })
ok((await mockLog()).length === 0 && (await q(app, "look-question").getByRole("button").count()) > 3, "a bare \"remove this\" gets a question with the blocks, and no model is called")
await shot(page, "look-07-question")
await ask("tidy up")
await q(app, "look-question").getByRole("button", { name: "The clock" }).click({ timeout: 20000 })
await q(app, "look-review").waitFor({ timeout: 20000 })
ok(/Scene|Time|hidden/.test(await q(app, "look-review").innerText()), "the model's own question is answered by a press")

await ask("too late"); await sleep(400)
await page.keyboard.press("Escape"); await sleep(3200)
ok(!(await helper(app).isVisible()) && (await cssVar(app, "--tap-quotes")) === quotes0 && JSON.stringify(look(first)) === before, "an answer that comes after the window closed changes nothing")
await openHelper(app)
await ask("a theme please")
await helper(app).getByRole("button", { name: "Switch and ask again" }).waitFor({ timeout: 20000 })
ok(true, "a wish for another place is pointed there")
await page.keyboard.press("Escape"); await sleep(300)

// ── the layout of this device, from Customize ──
await app.getByTestId("dash-strip-arrange").click(); await sleep(300)
await app.getByTestId("dash-strip").getByTestId("look-open").click()
await helper(app).waitFor()
ok((await helper(app).getByRole("radio", { checked: true }).innerText()) === "Device layout", "from Customize it opens on the device's layout")
await q(app, "look-quick-block").click()
await q(app, "look-question").getByRole("button", { name: /present/i }).click(); await sleep(300)
await shot(page, "look-08-layout")
const stored = () => app.evaluate(() => localStorage.getItem("vertep.layout.v2.scene.strip.v3"))
ok(!/hidden/.test((await stored()) ?? ""), "the preview did not touch the browser's storage")
await q(app, "look-apply").click(); await sleep(400)
ok(/"hidden":\["people"\]/.test((await stored()) ?? ""), "Apply keeps it in this browser", await stored())
ok(JSON.stringify(look(first)) === before, "and not in the chat")
await page.keyboard.press("Escape"); await sleep(300)
await app.getByTestId("dash-strip-arrange").click(); await sleep(300)

// ── nested: inside the full Dashboard ──
await app.getByRole("button", { name: "Open dashboard" }).click(); await sleep(900)
await app.locator('[data-layout-toolbar="dashboard.full.v3"] button').last().click(); await sleep(400)
await app.locator('[data-layout-toolbar="dashboard.full.v3"]').getByTestId("look-open").click()
await helper(app).waitFor(); await sleep(300)
await q(app, "look-quick-block").click(); await sleep(200)
await q(app, "look-question").getByRole("button").first().click(); await sleep(400)
await shot(page, "look-09-nested")
ok(await helper(app).getByRole("textbox").first().isEditable(), "the window over another popup takes the keyboard")
await page.keyboard.press("Escape"); await sleep(500)
ok(!(await helper(app).isVisible()) && (await app.locator('[data-layout-grid="dashboard.full.v3"]').isVisible()), "Escape closes only the top window: the Dashboard stays open")
await app.locator('[data-layout-toolbar="dashboard.full.v3"] button').last().click(); await sleep(200)
await page.keyboard.press("Escape"); await sleep(500)

// ── a new theme, from the settings ──
const themes0 = JSON.stringify(json("library.json").themes ?? [])
const openLook = async () => {
  await app.getByRole("button", { name: /^(Home|Головна)$/ }).first().click(); await sleep(700)
  await app.getByRole("button", { name: /Roleplay settings|Налаштування Roleplay/ }).first().click(); await sleep(900)
  if (!(await q(app, "look-open-settings").isVisible().catch(() => false))) await app.getByRole("button", { name: /^(Appearance|Вигляд)$/ }).first().click()
  await q(app, "look-open-settings").waitFor({ timeout: 8000 })
}
await openLook()
await q(app, "look-open-settings").click(); await helper(app).waitFor(); await sleep(300)
const bg = () => cssVar(app, "--background", "html")
const bg0 = await bg()
await q(app, "look-quick-forest").click(); await sleep(500)
ok((await bg()) === "#0c120e", "Dark forest shows on the whole app")
await shot(page, "look-10-theme")
await helper(app).getByRole("button", { name: "Cancel" }).click(); await sleep(500)
ok((await bg()) === bg0 && JSON.stringify(json("library.json").themes ?? []) === themes0, "Cancel puts the theme back and no theme was written")
ok(await q(app, "look-open-settings").isVisible() && await app.evaluate(() => document.activeElement?.getAttribute("data-testid") === "look-open-settings"), "the settings window is still there, with the keyboard on its button")
await q(app, "look-open-settings").click(); await helper(app).waitFor()
await q(app, "look-quick-forest").click(); await sleep(300)
await q(app, "look-apply").click()
ok(await until(() => json("library.json").themes.some((t) => t.name === "Dark forest" && !t.builtin)), "saved as a theme of its own")
ok(json("library.json").themes.find((t) => t.id === "theme_vertep").colors.chatBg === "#07080b", "the Vertep preset is as it was")
ok(await until(() => json("settings.json").ui.activeThemeId === json("library.json").themes.find((t) => t.name === "Dark forest").id), "and it is in use")
await sleep(600)
await page.close()

// ── after a reload ──
;({ page, app } = await go())
ok((await bg()) === "#0c120e", "the theme is there after a reload")
if (!(await input().isVisible().catch(() => false))) await app.getByRole("button", { name: /Continue/ }).first().click({ timeout: 8000 })
await input().waitFor({ timeout: 20000 })
if ((await openId(app)) !== first) { await swap() }
await app.getByTestId("dash-strip").waitFor({ timeout: 15000 }); await sleep(800)
ok(!(await app.getByTestId("dash-strip").getByText("Find the miller's key").isVisible()), "the quests are still hidden in that chat after a reload")
await app.getByRole("button", { name: "Chat tools" }).first().click()
await q(app, "chat-look-restore").click()
ok(await until(() => look(first) === null), "Restore hidden in the menu brings them back", JSON.stringify(look(first)))
await openLook()
await q(app, "theme-delete").click()
ok(await until(() => !json("library.json").themes.some((t) => t.name === "Dark forest") && json("settings.json").ui.activeThemeId === "theme_vertep"), "a theme of one's own can be deleted")
await app.getByText("Daylight", { exact: true }).first().click()
ok(await until(() => json("settings.json").ui.activeThemeId === "theme_daylight"), "Daylight is on")
await sleep(600)
await q(app, "look-open-settings").click(); await helper(app).waitFor()
await q(app, "look-quick-warmer").click(); await sleep(400)
ok(/#8a4b12/.test(await helper(app).innerText()) && !(await q(app, "look-fix").isVisible()), "on a light theme the warm colour is a dark one that reads")
await shot(page, "look-11-light")
await page.keyboard.press("Escape"); await sleep(300)
await page.close()

// ── 390 px, light, Ukrainian ──
;({ page, app } = await openRp({ width: 390, height: 844, theme: "light" }))
watch(page)
// the helpers look for English labels, so the language changes once the app is open
const s2 = json("settings.json")
fs.writeFileSync(path.join(RP, "settings.json"), JSON.stringify({ ...s2, ui: { ...s2.ui, language: "uk", languageChosen: true } }, null, 2))
await sleep(2500)
{
  const field = app.getByLabel(/^(Message input|Поле повідомлення|Повідомлення)/).first()
  if (!(await field.isVisible().catch(() => false))) await app.getByRole("button", { name: /Продовжити|Continue/ }).first().click({ timeout: 8000 })
  await app.locator("[data-chat-log]").waitFor({ timeout: 20000 }); await sleep(1500)
  await app.locator("[data-look-return]:visible").click(); await sleep(500)
  await app.getByTestId("phone-look").click(); await sleep(400)
  await q(app, "chat-look-open").click(); await helper(app).waitFor(); await sleep(500)
  await shot(page, "look-12-phone")
  const box = await helper(app).boundingBox()
  ok(box.width >= 380 && box.height <= 844 * 0.57, "a sheet at the bottom, at most 56% of the height", JSON.stringify(box))
  const small = await helper(app).evaluate((el) => [...el.querySelectorAll("button")].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 39 && !b.querySelector("svg.size-3\\.5")).map((b) => b.textContent.trim() + " " + Math.round(b.getBoundingClientRect().height)))
  ok(small.filter((s) => !/^(Закрити|Close)/.test(s)).length === 0, "nothing to tap is lower than 40 px", small.join("; "))
  await q(app, "look-quick-dashboard").click(); await sleep(600)
  ok(await app.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "no sideways scroll")
  ok(await q(app, "look-review").evaluate((el) => { const r = el.getBoundingClientRect(); const f = el.closest('[data-testid="look-helper"]').getBoundingClientRect(); return r.top >= f.top - 1 && r.top < f.bottom - 90 }), "what changes is in sight without scrolling")
  await shot(page, "look-13-phone-preview")
  await q(app, "look-apply").click()
  ok(await until(() => [A, B].some((id) => look(id)?.hidden?.includes("dashboard"))), "applied on the phone")
  await page.keyboard.press("Escape"); await sleep(400)
  await app.locator("[data-look-return]:visible").click(); await sleep(500)
  await shot(page, "look-14-phone-menu")
  ok(/приховано: 1/.test(await app.getByTestId("phone-look").innerText()), "the phone's menu says that something is hidden", await app.getByTestId("phone-look").innerText())
  await app.getByTestId("phone-look").click(); await sleep(300)
  await q(app, "chat-look-restore").click()
  ok(await until(() => [A, B].every((id) => !look(id)?.hidden?.includes("dashboard"))), "and brings it back")
}
ok(errors.length === 0, "no errors in the console", errors.slice(0, 3).join(" | "))
await close()
console.log(fails ? `${fails} FAILED` : "all passed")
process.exit(fails ? 1 : 0)
