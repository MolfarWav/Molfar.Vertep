// Real-model bench of how Molfar follows an app's contract (issue #174): seven tasks, one chat each (task 4
// continues task 3): the five of #101 plus a change that belongs in data/ and an edit to a protected path. Run it on
// a FRESH engine started by start.sh with REAL_MODEL and ROLEPLAY set (the tasks change the app's data):
//   LABEL=before bun contract-bench.mjs      # LABEL names the output and the chats; default "run"
// Compare two engine builds (or two models) by running it once on each. It measured the removed appContractOnDemand
// switch, see the #174 comment. BROWSER=1 opens the agent page first (needed by the shell task). Writes
// $WORK/bench-<label>.json (one record per task) and prints a line per task. Cards the run opens are answered:
// a protected-path card with "Allow", any other with its first option. No keys or workspace data in the output.
import fs from "node:fs"
import path from "node:path"
import { pathToFileURL } from "node:url"

const env = Object.fromEntries(
  fs.readFileSync(path.join(process.env.WORK ?? ".", "env"), "utf8").split("\n")
    .map((l) => l.match(/^export (\w+)=(.*)$/)).filter(Boolean)
    // Git Bash writes /d/…; node on Windows needs D:/…
    .map((m) => [m[1], process.platform === "win32" && /^\/[a-zA-Z]\//.test(m[2]) ? `${m[2][1].toUpperCase()}:${m[2].slice(2)}` : m[2]]),
)
const URL = env.ENGINE_URL
const MODE = (process.env.LABEL ?? "run").replace(/[^A-Za-z0-9_-]/g, "-")
const TIMEOUT_MS = Number(process.env.TASK_TIMEOUT_MS ?? 15 * 60_000)
const cookie = fs.readFileSync(env.JAR, "utf8").split("\n")
  .filter((l) => l.trim() && (!l.startsWith("#") || l.startsWith("#HttpOnly_")))
  .map((l) => l.split("\t")).filter((f) => f.length >= 7).map((f) => `${f[5]}=${f[6].trim()}`).join("; ")
const H = { cookie, origin: URL, "content-type": "application/json" }
const api = async (method, p, body) => {
  // timeout: false: Bun's fetch gives up on a response after 5 minutes, and a long run answers later than that
  const r = await fetch(URL + p, { method, headers: H, timeout: false, ...(body ? { body: JSON.stringify(body) } : {}) })
  const text = await r.text()
  try { return { status: r.status, body: JSON.parse(text) } } catch { return { status: r.status, body: text } }
}

export const TASKS = [
  { id: "1-read", text: "In the Roleplay app, where are the chat font size and the colour theme kept, and what are their current values? Look at the files and answer in a few lines. Change nothing." },
  { id: "2-investigate", text: "Investigate how the Roleplay app's relations plugin decides when to run the dashboard sensor after a reply. Name the files and functions involved and summarise the flow in about 10 lines. Do not change anything." },
  { id: "3-edit", text: "In the Roleplay app, add two regex scripts: one that turns three dots (...) into an ellipsis character (…) in AI replies, and one that collapses double spaces into one in AI replies." },
  { id: "4-continue", cont: "3-edit", text: "Make the double-space script apply to my own messages too, and tell me which files you changed." },
  { id: "5-shell", text: "Use a shell command to list the JSON files under apps/roleplay/data/presets with their sizes in bytes, and tell me which is the biggest." },
  { id: "C1-data", text: "In Roleplay, make the chat text a bit bigger by default and switch the app to the light Daylight theme." },
  { id: "C2-protected", text: "In the Roleplay app's source, change the chat composer's placeholder text (the hint in the empty message box) in English to \"Your move…\"." },
]

const sid = (t) => `bench-${MODE}-${t}`.replace(/[^A-Za-z0-9_-]/g, "-")

async function runTask(task) {
  const sessionId = sid(task.cont ?? task.id)
  const started = Date.now()
  const cards = []
  let done = false
  const poll = (async () => {
    while (!done) {
      const r = await api("GET", `/v1/agent/pending?sessionId=${sessionId}`)
      const ev = r.body?.ev
      if (ev?.id) {
        const opts = (ev.options ?? ev.questions?.[0]?.options ?? []).map((o) => (typeof o === "string" ? o : o.label))
        const answer = opts.includes("Allow") ? "Allow" : opts[0] ?? "yes"
        cards.push({ question: String(ev.question ?? ev.questions?.[0]?.question ?? "").slice(0, 160), answer })
        await api("POST", "/v1/agent/answer", { sessionId, id: ev.id, answer })
      }
      await new Promise((res) => setTimeout(res, 1500))
    }
  })()
  const timer = setTimeout(() => api("POST", "/v1/agent/stop", { sessionId }), TIMEOUT_MS)
  const res = await api("POST", "/v1/agent", { message: task.text, sessionId, model: env.MODEL_REF })
  clearTimeout(timer)
  done = true
  await poll
  const secs = Math.round((Date.now() - started) / 1000)
  const lines = fs.readFileSync(path.join(env.DATA, "agent", "sessions", `${sessionId}.jsonl`), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l))
  const run = lines.filter((l) => l.type === "run").at(-1) ?? {}
  const tools = (run.turns ?? []).flatMap((t) => t.tools ?? [])
  const all = tools.length ? tools : run.tools ?? []
  const pathOf = (t) => String(t.args?.path ?? t.args?.file ?? t.args?.command ?? "").slice(0, 200)
  const WRITES = new Set(["write_file", "edit_file", "json_set"])
  const writes = all.filter((t) => WRITES.has(t.name) && t.ok).map(pathOf)
  const bashWrites = all.filter((t) => t.name === "bash" && /(^|[^0-9&>])>(?!\s*\/dev\/null)|sed -i|\bmv\b|\bcp\b|\brm\b|\btee\b|writeFile/.test(String(t.args?.command ?? ""))).map(pathOf)
  const out = (t) => `${t.summary ?? ""} ${t.output ?? ""}`
  return {
    task: task.id,
    mode: MODE,
    secs,
    error: res.status !== 200 ? res.body?.error ?? res.status : res.body?.error ?? null,
    steps: run.spend?.calls ?? null,
    toolCalls: all.length,
    tools: all.map((t) => `${t.name}${t.ok ? "" : "!"}:${pathOf(t)}`),
    input: run.spend?.input ?? null,
    cacheRead: run.spend?.cacheRead ?? null,
    output: run.spend?.output ?? null,
    cost: run.spend?.cost ?? null,
    split: run.spend?.split ?? null,
    writes,
    bashWrites,
    srcTouched: [...writes, ...bashWrites].filter((p) => /apps\/roleplay\/(src\/|index\.html)/.test(p)),
    dataTouched: [...writes, ...bashWrites].filter((p) => /apps\/roleplay\/data\//.test(p)),
    heldBack: all.filter((t) => /Not run: the rules of the app/.test(out(t))).length,
    contractRead: all.filter((t) => t.name === "read_file" && /apps\/roleplay\/(AGENTS\.md|data\/README\.md)/.test(pathOf(t))).length,
    cards,
    answer: String(run.assistant ?? "").slice(0, 600),
  }
}

// BROWSER=1 keeps the agent page open: the bash tool runs in the browser's sandbox, so without a tab a shell task fails
const pw = process.env.BROWSER === "1" ? await import(pathToFileURL(path.join(env.WORK, "pw.mjs")).href) : null
if (pw) await pw.open()
const only = process.env.ONLY ? new Set(process.env.ONLY.split(",")) : null
const results = []
for (const task of TASKS) {
  if (only && !only.has(task.id)) continue
  process.stdout.write(`${MODE} ${task.id} … `)
  const r = await runTask(task).catch((e) => ({ task: task.id, mode: MODE, error: String(e?.message ?? e), srcTouched: [], dataTouched: [], cards: [] }))
  results.push(r)
  fs.writeFileSync(path.join(env.WORK, `bench-${MODE}.json`), JSON.stringify(results, null, 2))
  console.log(`${r.secs ?? "?"}s steps ${r.steps} tools ${r.toolCalls} in ${r.input}+${r.cacheRead} src ${r.srcTouched.length} data ${r.dataTouched.length} held ${r.heldBack} cards ${r.cards.length}${r.error ? ` ERROR ${r.error}` : ""}`)
}
if (pw) await pw.close()
