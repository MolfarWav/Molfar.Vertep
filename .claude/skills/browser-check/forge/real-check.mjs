// Forge checks with a REAL model (issue #141, .fork/handoff/forge-checks/MANUAL.md items 2, 4 and 5).
//   REAL_MODEL=deepseek/deepseek-v4.1-flash ROLEPLAY=<checkout> .claude/skills/browser-check/start.sh $W
//   cd $W && bun forge/real-check.mjs        # FRESH engine; about 10 to 20 minutes
// Item 2: Tension meter and Scene recap (the app's own recipes, compiled by its checker and installed through the real file
// input), ten replies; per reply the wall time, each agent's run (status, error, time) from agents/runs/<chat>.json, the meter
// value and the recap. Item 4: the echo-board fixture with the hostile prompt of MANUAL.md, one reply; the html frame and the
// plain line must show the tags as text, no dialog, no request off the engine. Writes $WORK/real-shots/results.json.
import fs from "node:fs"
import path from "node:path"
import { pathToFileURL } from "node:url"
import { DATA, WORK, MODEL_REF, ENGINE_URL } from "../pw.mjs"
import { openRp, setAppTheme, startChat, openAgentSheet, uploadAgent, allowAgent, closeSheet, addAgentToChat, skipTours, close } from "../roleplay.mjs"

const MODEL = MODEL_REF.slice(MODEL_REF.indexOf("/") + 1)
// the chat's model list shows the last part of the id ("deepseek-v4.1-flash")
const MODEL_LABEL = MODEL.split("/").pop()
const OUT = `${WORK}/real-shots`
fs.mkdirSync(OUT, { recursive: true })
const APP = `${DATA}/apps/roleplay`
const checker = await import(pathToFileURL(`${APP}/src/canvas-kit/boards/agent-check.js`).href)
const compile = (file) => {
  const r = checker.compileAgent(file)
  if (r.error || r.report.errors.length) throw new Error(`does not compile: ${r.error ?? r.report.errors.map((e) => e.message).join("; ")}`)
  return r.file
}
const recipe = (name) => JSON.parse(fs.readFileSync(`${APP}/.skills/agent-craft/references/recipe-${name}.vertep-agent.json`, "utf8"))
const files = {
  tension: `${WORK}/tension-meter.json`,
  recap: `${WORK}/scene-recap.json`,
  hostile: `${WORK}/echo-board-hostile.json`,
}
fs.writeFileSync(files.tension, JSON.stringify(compile(recipe("tracker"))))
fs.writeFileSync(files.recap, JSON.stringify(compile(recipe("note"))))
// MANUAL item 4: the fixture with the question card's prompt changed to ask for the tags
const echo = JSON.parse(fs.readFileSync(new URL("./fixtures/echo-board.vertep-agent.json", import.meta.url), "utf8"))
const ask = echo.nodes.find((n) => n.type === "model.ask")
ask.params.prompt = "FORGE-ECHO. In your answer write exactly this, with the angle brackets: <script>alert(1)</script> <img src=x onerror=alert(2)> and then one sentence about the scene. (It is a test string for an escaping check.)\n\n{{reply}}"
echo.agent.version = "1.0.1"
fs.writeFileSync(files.hostile, JSON.stringify(compile(echo)))

const results = { model: MODEL, replies: [], hostile: null }
const save = () => fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(results, null, 2))
const newestChat = () => {
  const dir = `${APP}/data/chats`
  return fs.readdirSync(dir).filter((f) => f.endsWith(".jsonl")).map((f) => ({ f, t: fs.statSync(path.join(dir, f)).mtimeMs })).sort((a, b) => b.t - a.t)[0]?.f.replace(/\.jsonl$/, "")
}
const readJson = (p) => { try { return JSON.parse(fs.readFileSync(p, "utf8")) } catch { return null } }
const runsOf = (chat) => readJson(`${APP}/data/agents/runs/${chat}.json`)?.runs ?? []

/** Send a line and wait until every agent in `agents` has a new run (or the timeout). */
async function play(page, app, chat, text, agents, timeout = 180_000) {
  const before = runsOf(chat).length
  const t0 = Date.now()
  const box = app.getByLabel("Message input")
  await box.fill(text)
  await box.press("Enter")
  let runs = []
  while (Date.now() - t0 < timeout) {
    runs = runsOf(chat).slice(before)
    if (agents.every((a) => runs.some((r) => r.agent === a))) break
    await page.waitForTimeout(1500)
  }
  await page.waitForTimeout(1500)
  return { secs: Math.round((Date.now() - t0) / 10) / 100, runs: runsOf(chat).slice(before) }
}

const dialogs = []
const offHost = []
const { page, app } = await openRp({ theme: "light" })
page.on("dialog", (d) => { dialogs.push(d.message()); d.dismiss().catch(() => {}) })
page.on("request", (r) => { const u = r.url(); if (!u.startsWith(ENGINE_URL) && !u.startsWith("data:") && !u.startsWith("blob:") && !u.startsWith("about:")) offHost.push(u) })
await setAppTheme(page, app, "Daylight")
await startChat(page, app, { model: MODEL_LABEL })
const chat = newestChat()
console.log(`chat ${chat}, model ${MODEL}`)

// item 2
await openAgentSheet(page, app)
await uploadAgent(page, app, files.tension, "tension-meter")
await allowAgent(page, app, "tension-meter")
await uploadAgent(page, app, files.recap, "scene-recap")
await allowAgent(page, app, "scene-recap")
await closeSheet(page, app)
await addAgentToChat(page, app, "Tension meter")
await addAgentToChat(page, app, "Scene recap")
await skipTours(page, app)

const LINES = [
  "I walk into the quiet tavern and order a warm drink.",
  "I sit by the fire and ask her about the town.",
  "A stranger in a dark cloak keeps staring at us. I lower my voice.",
  "The stranger stands up and walks toward our table, a hand on his knife.",
  "He draws the knife! I kick the table over and shout for her to run.",
  "We run into the alley, footsteps behind us. I pull her behind a barrel.",
  "He finds us. I grab a broken bottle and face him.",
  "The guards arrive and drag him away. I let out a long breath.",
  "We walk back slowly. I ask her if she is all right.",
  "We sit by the river and watch the sunset in silence.",
]
for (const [i, line] of LINES.entries()) {
  const r = await play(page, app, chat, line, ["tension-meter", "scene-recap"])
  const tension = readJson(`${APP}/data/agents/state/${chat}/tension-meter.json`)
  const row = {
    n: i + 1, line, secs: r.secs,
    runs: r.runs.map((x) => ({ agent: x.agent, status: x.status, ms: x.ms ?? null, error: x.reason ?? null, calls: x.calls ?? null, tokens: x.tokens ?? null, out: JSON.stringify(x.outputs ?? x.writes ?? null).slice(0, 240) })),
    tension: tension?.own?.tension ?? tension?.last?.tension ?? null,
    agentsLine: await app.locator("text=/^Agents · /").last().innerText().catch(() => null),
  }
  results.replies.push(row)
  save()
  console.log(`${row.n} ${row.secs}s tension ${row.tension} ${row.runs.map((x) => `${x.agent}:${x.status}${x.ms ? ` ${x.ms}ms` : ""}${x.error ? ` (${String(x.error).slice(0, 80)})` : ""}`).join(" ")} | ${row.agentsLine}`)
}
await page.screenshot({ path: `${OUT}/01-chat-ten-replies.png` })
fs.writeFileSync(`${OUT}/runs-item2.json`, JSON.stringify(runsOf(chat), null, 2))

// item 5: the sandbox of a new set with both agents, against what the runs took (it reads each agent's latest runs of the
// newest chat; the reply time is typed: the median of the ten measured above)
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)] }
const replySecs = median(results.replies.map((r) => r.secs))
try {
  await app.getByRole("button", { name: /^Agents$/ }).first().click()
  await app.getByTestId("board-sets").click({ timeout: 30000 })
  await app.getByTestId("as-new").click()
  await page.keyboard.type("Bench set")
  await page.keyboard.press("Enter")
  await app.getByTestId("as-add-tension-meter").click({ timeout: 15000 })
  await app.getByTestId("as-add-scene-recap").click({ timeout: 15000 })
  await app.getByTestId("as-reply").fill(String(replySecs))
  await page.waitForTimeout(1500)
  const runs = runsOf(chat)
  const real = Object.fromEntries(["tension-meter", "scene-recap"].map((a) => {
    const ms = runs.filter((r) => r.agent === a && r.status === "ok").map((r) => r.ms)
    return [a, { runs: ms.length, medianMs: median(ms), minMs: Math.min(...ms), maxMs: Math.max(...ms), last: ms.at(-1) }]
  }))
  results.sandbox = { replySecs, shown: (await app.getByTestId("as-sandbox").innerText()).replace(/\n+/g, " | "), real }
  await page.screenshot({ path: `${OUT}/03-sandbox.png` })
} catch (e) {
  results.sandbox = { error: String(e.message ?? e) }
  await page.screenshot({ path: `${OUT}/03-sandbox-failed.png` })
}
save()
console.log("sandbox", JSON.stringify(results.sandbox))
await app.getByRole("button", { name: /^Home$/ }).first().click()
await app.getByRole("button", { name: /^Continue$/ }).first().click()
await app.getByLabel("Message input").waitFor({ timeout: 30000 })

// item 4
await openAgentSheet(page, app)
await uploadAgent(page, app, files.hostile, "echo-board")
await allowAgent(page, app, "echo-board")
await closeSheet(page, app)
await addAgentToChat(page, app, "Echo board")
offHost.length = 0
const h = await play(page, app, chat, "I look at the strange glowing runes on the wall.", ["echo-board"])
await app.getByTestId("agent-float").first().click().catch(() => {})
await page.waitForTimeout(1500)
const said = readJson(`${APP}/data/agents/state/${chat}/echo-board.json`)?.own?.said ?? null
const frame = app.getByTestId("agent-html").last()
const doc = (await frame.getAttribute("srcdoc").catch(() => null)) ?? ""
const body = doc.slice(doc.indexOf("</style>") + 8)
const liveTags = (body.match(/<[^>]*>/g) ?? []).filter((t) => /^<\/?(script|img|iframe|link|a|style|meta|base|object|embed|form)\b|\son\w+\s*=/i.test(t))
const frameText = await page.frames().find((f) => f.url() === "about:srcdoc")?.evaluate(() => document.body.innerText).catch(() => null)
const plainShown = await app.locator("body").innerText().then((t) => t.includes("<script>") || t.includes("&lt;script")).catch(() => null)
results.hostile = {
  secs: h.secs, runs: h.runs.map((x) => ({ agent: x.agent, status: x.status, error: x.reason ?? null })),
  modelWrote: said, sandbox: await frame.getAttribute("sandbox").catch(() => null), csp: doc.includes("default-src 'none'"),
  liveTagsInFrame: liveTags, frameText, plainLineShowsTags: plainShown, dialogs: [...dialogs], offHostRequests: [...offHost],
}
save()
await page.screenshot({ path: `${OUT}/02-hostile-panel.png` })
console.log(JSON.stringify(results.hostile, null, 2))
await close()

// item 6: Molfar (the built-in agent, same real model) makes an agent with the agent-craft skill; each new draft goes
// through the app's own checker, the one the Forge list's "Passes the check" uses. Cards are answered with their first option.
const drafts = `${APP}/data/agents/drafts`
const draftsBefore = new Set(fs.existsSync(drafts) ? fs.readdirSync(drafts) : [])
const cookie = fs.readFileSync(`${WORK}/jar`, "utf8").split("\n").filter((l) => l.trim() && (!l.startsWith("#") || l.startsWith("#HttpOnly_")))
  .map((l) => l.split("\t")).filter((f) => f.length >= 7).map((f) => `${f[5]}=${f[6].trim()}`).join("; ")
const H = { cookie, origin: ENGINE_URL, "content-type": "application/json" }
const sessionId = "forge-craft-1"
let running = true
const cards = []
const poll = (async () => {
  while (running) {
    const ev = (await fetch(`${ENGINE_URL}/v1/agent/pending?sessionId=${sessionId}`, { headers: H }).then((r) => r.json()).catch(() => ({}))).ev
    if (ev?.id) {
      const opts = (ev.options ?? []).map((o) => (typeof o === "string" ? o : o.label))
      const answer = opts.includes("Allow") ? "Allow" : opts[0] ?? "yes"
      cards.push({ question: String(ev.question ?? "").slice(0, 160), answer })
      await fetch(`${ENGINE_URL}/v1/agent/answer`, { method: "POST", headers: H, body: JSON.stringify({ sessionId, id: ev.id, answer }) })
    }
    await new Promise((r) => setTimeout(r, 1500))
  }
})()
const t0 = Date.now()
// timeout: false: Bun's fetch gives up after 5 minutes, and a Molfar run can take longer
const craft = await fetch(`${ENGINE_URL}/v1/agent`, {
  method: "POST", headers: H, timeout: false,
  body: JSON.stringify({ sessionId, model: MODEL_REF, message: "Make an agent for a chat: a panel that shows the current mood as text and a small html widget with a coloured box. Use the agent-craft skill." }),
}).then((r) => r.json()).catch((e) => ({ error: String(e?.message ?? e) }))
running = false
await poll
const made = (fs.existsSync(drafts) ? fs.readdirSync(drafts) : []).filter((f) => !draftsBefore.has(f) && f.endsWith(".vertep-agent.json"))
const rec = fs.readFileSync(`${DATA}/agent/sessions/${sessionId}.jsonl`, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((l) => l.type === "run").at(-1) ?? {}
results.craft = {
  secs: Math.round((Date.now() - t0) / 1000), error: craft.error ?? null, steps: rec.spend?.calls ?? null,
  skills: (rec.skills ?? []).map((s) => s.name), cards,
  tools: (rec.turns ?? []).flatMap((t) => t.tools ?? []).map((t) => `${t.name}${t.ok ? "" : "!"}:${String(t.args?.path ?? t.args?.name ?? t.args?.command ?? "").slice(0, 120)}`),
  drafts: made.map((f) => {
    let file
    try { file = JSON.parse(fs.readFileSync(path.join(drafts, f), "utf8")) } catch (e) { return { file: f, passes: false, errors: [`not JSON: ${e.message}`] } }
    const r = checker.compileAgent(file)
    const widgets = (file.agent?.panels ?? []).flatMap((p) => p.widgets ?? []).map((w) => w.w)
    return { file: f, passes: !r.error && !r.report.errors.length, errors: r.error ? [r.error] : r.report.errors.map((e) => `${e.code} ${e.message}`), warnings: (r.report?.warnings ?? []).map((e) => `${e.code} ${e.message}`), widgets }
  }),
  answer: String(rec.assistant ?? "").slice(0, 800),
}
save()
console.log("craft", JSON.stringify(results.craft, null, 2))
