// Playwright helpers for the Roleplay app inside a throwaway engine (start.sh, then install-roleplay.sh).
// Roleplay runs in an iframe of the shell, so every helper takes the shell `page` and the app `frame`:
//   import { openRp, startChat, installAgent, ... } from "./roleplay.mjs"
import { open, shot, close, mockLog } from "./pw.mjs"
export { shot, close, mockLog }

/** The shell's tours ("Your apps", "What's new") and the app's ("Your turn") sit over the page and block clicks. */
export async function skipTours(page, app) {
  await page.waitForTimeout(1200)
  for (let i = 0; i < 10; i++) {
    let skipped = false
    for (const where of app ? [page, app] : [page]) {
      const skip = where.getByRole("button", { name: /^Skip$/ }).first()
      if (await skip.isVisible().catch(() => false)) { await skip.click().catch(() => {}); await page.waitForTimeout(500); skipped = true }
    }
    if (skipped) continue
    const tip = page.getByText("WHAT'S NEW")
    if (await tip.isVisible().catch(() => false)) {
      await page.locator('[aria-label="Close"], [aria-label="close"]').last().click().catch(() => {})
      await page.waitForTimeout(400); continue
    }
    // an overlay with no Skip button (a last step): Escape closes it
    if ((await (app ?? page).locator("[data-guide-overlay]").count().catch(() => 0)) > 0) { await page.keyboard.press("Escape"); await page.waitForTimeout(400); continue }
    break
  }
}

/** The shell with Roleplay launched in its tab. The first open builds the app in the browser (about 40 s). */
export async function openRp(opts = {}) {
  const page = await open({ path: "/", ...opts })
  await page.waitForTimeout(2500)
  await skipTours(page)
  const find = () => page.frames().find((f) => f.url().includes("/app/molfar/roleplay/"))
  let frame = find()
  // a shell that already has Roleplay in its tab (a second open on the same engine) brings the frame up by itself
  for (let i = 0; i < 6 && !frame && (await page.getByText("Where to?").count()) === 0; i++) { await page.waitForTimeout(1000); frame = find() }
  if (!frame) {
    // a fresh shell: pick the app on the "Where to?" page and launch it
    // a tour can open late and cover the row: close it and try again
    for (let i = 0; i < 6; i++) {
      try { await page.getByText("Vertep", { exact: true }).first().click({ timeout: 6000 }); break } catch (e) { if (i === 5) throw e; await skipTours(page); await page.keyboard.press("Escape") }
    }
    await skipTours(page)
    // on a phone a tap on the row opens the app; there is no Launch button
    await page.getByRole("button", { name: /Launch/ }).click({ timeout: 4000 }).catch(() => {})
    // the first build runs in the browser; on a loaded machine it can pass the default 4 minutes (RP_BUILD_WAIT_S)
    const tries = Math.ceil(Number(process.env.RP_BUILD_WAIT_S ?? 240) / 2)
    for (let i = 0; i < tries && !frame; i++) { await page.waitForTimeout(2000); frame = find() }
  }
  if (!frame) throw new Error("the Roleplay frame never appeared (build failed? see engine.log)")
  await frame.getByRole("button", { name: /^Home$/ }).first().waitFor({ timeout: 90000 })
  await skipTours(page, frame)
  await page.waitForTimeout(500)
  return { page, app: frame }
}

/** Roleplay's own theme (it has one of its own, apart from the shell's): Settings, Themes, a theme by name. */
export async function setAppTheme(page, app, name = "Daylight") {
  await app.getByRole("button", { name: /Roleplay settings/ }).first().click()
  await app.getByText("Themes", { exact: true }).first().click()
  await app.getByText(name, { exact: true }).first().click()
  await page.waitForTimeout(500)
  await app.getByRole("button", { name: /^close$/i }).first().click().catch(() => page.keyboard.press("Escape"))
  await page.waitForTimeout(400)
}

/** Open the first character's chat (Start chat on Home), pick a model in the chat's switcher (the mock by default;
 *  start.sh with REAL_MODEL passes that id). */
export async function startChat(page, app, { model = "mock-model" } = {}) {
  await app.getByRole("button", { name: /^Home$/ }).first().click()
  await app.getByRole("button", { name: /Start chat/ }).first().click()
  await app.getByRole("button", { name: /^Start$/ }).click()
  await app.getByLabel("Message input").waitFor({ timeout: 30000 })
  await skipTours(page, app)
  await switchTab(page, app, "Model")
  await app.locator("[cmdk-item]", { hasText: model }).first().click()
  await page.waitForTimeout(500)
}

/** The chat's switcher (Preset, Persona, Model, Agents) open on one tab. On a desktop it is the pill in the chat header (tabs in a
 *  popover); on a phone there is no pill: the same rows sit inside the chat's Menu, each row unfolding its list (#407). */
export async function switchTab(page, app, tab) {
  const pill = app.getByRole("button", { name: /^(Switch context|Generation)/ }).first()
  if (await pill.isVisible().catch(() => false)) {
    await pill.click()
    const old = app.getByRole("tab", { name: new RegExp(`^${tab}`) })
    await page.waitForTimeout(500)
    if (await old.count()) await old.click()
    else await app.locator("[role=dialog]").getByRole("button", { name: new RegExp(`^${tab}`) }).first().click()
  } else {
    await app.getByRole("button", { name: /^Menu$/ }).first().click()
    await page.waitForTimeout(400)
    await app.getByRole("button", { name: new RegExp(`^${tab}`) }).first().click()
  }
  await page.waitForTimeout(500)
}

/** Agents tab: Install and manage agents (the sheet). */
export async function openAgentSheet(page, app) {
  await switchTab(page, app, "Agents")
  await app.getByText("Install and manage agents").click()
  await app.getByTestId("agent-install").waitFor({ timeout: 30000 })
}

/** Upload an agent file in the open sheet; waits until the card shows the id (the first call builds the plugin sandbox). */
export async function uploadAgent(page, app, file, id, { version } = {}) {
  await app.locator("[role=dialog] input[type=file]").setInputFiles(file)
  const card = app.getByTestId(`agent-card-${id}`)
  await card.waitFor({ timeout: 90000 })
  if (version) await card.getByText(version, { exact: true }).waitFor({ timeout: 30000 })
  await page.waitForTimeout(400)
  return card
}

/** Allow an agent. Its card has "Review permissions · N" (it stays there after allowing), which opens a dialog with "Allow all" and
 *  "Done"; a fresh install opens that dialog by itself. A card still waits while it shows the "N of M allowed" count.
 *  Does nothing when the agent is already allowed. */
export async function allowAgent(page, app, id) {
  const card = app.getByTestId(`agent-card-${id}`)
  const waiting = card.getByTestId("agent-perm-count")
  const allowAll = app.getByTestId("agent-perm-all")
  if (!(await allowAll.isVisible().catch(() => false))) {
    if (!(await waiting.isVisible().catch(() => false))) return
    await card.getByTestId(`agent-perm-open-${id}`).click()
  }
  await allowAll.click()
  await app.getByRole("button", { name: /^Done$/ }).click()
  await waiting.waitFor({ state: "detached", timeout: 15000 })
  await page.waitForTimeout(500)
}

/** Close the top sheet. Escape does not close the Agents sheet (its X does), so the X is pressed when `app` is given; Escape otherwise. */
export async function closeSheet(page, app) {
  const x = app ? app.locator("[data-slot=sheet-close]").last() : null
  if (x && (await x.isVisible().catch(() => false))) await x.click()
  else await page.keyboard.press("Escape")
  await page.waitForTimeout(700)
}

/** Add an installed agent to this chat from the Agents tab. */
export async function addAgentToChat(page, app, name) {
  await switchTab(page, app, "Agents")
  await app.locator("[cmdk-item]", { hasText: name }).first().click()
  await page.waitForTimeout(800)
  await page.keyboard.press("Escape")
  await page.waitForTimeout(400)
}

/** Type in the composer and send; wait for the model's reply, then for `calls` more requests that carry `match` (an agent's question). */
export async function sendAndWait(page, app, text, { match, calls = 1, timeout = 60000 } = {}) {
  const before = (await mockLog()).filter((r) => (match ? r.match === match : true)).length
  const box = app.getByLabel("Message input")
  await box.fill(text)
  await box.press("Enter")
  const t0 = Date.now()
  while (Date.now() - t0 < timeout) {
    const n = (await mockLog()).filter((r) => (match ? r.match === match : true)).length
    if (n - before >= calls) break
    await page.waitForTimeout(400)
  }
  // let the result reach the panels
  await page.waitForTimeout(2500)
}
