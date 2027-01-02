// The release check of issue #628: the same guide question, card change and lookup over many records,
// each done the old way and the new way, on one engine started by start.sh. No browser is needed.
//   .claude/skills/browser-check/start.sh $W && WORK=$W bun .claude/skills/browser-check/release-check.mjs
// With the mock model the turns are scripted below, so the ROUNDS AND TOOL CALLS ARE A SCRIPT, not a finding. What is
// real there is the size of each request the engine builds and what ends up on disk. For numbers that say something
// about cost, start the engine with REAL_MODEL (see start.sh); the same file then sends the same words to that model.
//   LABEL=after   names the output, $W/release-<label>.json and .md (default "run")
//   RUNS=3        a real model: repeat each case and print the median (default 1)
//   ONLY=guide-quick,card-agent   some of the cases
// To compare two engine builds, run it once on each with its own LABEL. An engine without run modes answers the
// quick and assistant cases as an agent: the table says which mode answered.
// Cards the run opens are answered (the approval of a change with its yes) and counted. Everything it writes is made up
// and goes to release-check/ in the throwaway workspace.
import fs from "node:fs"
import path from "node:path"

const WORK = process.env.WORK ?? "/tmp/molfar-vertep-check"
const native = (p) => (process.platform === "win32" && /^\/[a-zA-Z]\//.test(p ?? "") ? `${p[1].toUpperCase()}:${p.slice(2)}` : p)
const env = Object.fromEntries(
  fs.readFileSync(path.join(WORK, "env"), "utf8").split("\n").map((l) => /^export (\w+)=(.*)$/.exec(l)).filter(Boolean).map((m) => [m[1], native(m[2])]),
)
const LABEL = (process.env.LABEL ?? "run").replace(/[^A-Za-z0-9_-]/g, "-")
const MOCK = env.MODEL_REF === env.MOCK_MODEL_REF
const RUNS = MOCK ? 1 : Math.max(1, Number(process.env.RUNS) || 1)
const only = new Set((process.env.ONLY ?? "").split(",").filter(Boolean))
const TIMEOUT_MS = Number(process.env.TASK_TIMEOUT_MS ?? 10 * 60_000)
const cookie = fs.readFileSync(env.JAR, "utf8").split("\n")
  .filter((l) => l.trim() && (!l.startsWith("#") || l.startsWith("#HttpOnly_")))
  .map((l) => l.split("\t")).filter((f) => f.length >= 7).map((f) => `${f[5]}=${f[6].trim()}`).join("; ")
const api = async (method, p, body) => {
  const r = await fetch(env.ENGINE_URL + p, { method, headers: { cookie, origin: env.ENGINE_URL, "content-type": "application/json" }, timeout: false, ...(body ? { body: JSON.stringify(body) } : {}) })
  const text = await r.text()
  try { return { status: r.status, body: JSON.parse(text) } } catch { return { status: r.status, body: text } }
}
const script = (turns) => fetch(`${env.MOCK_URL}/__turns`, { method: "POST", body: JSON.stringify(turns) })

// ---------- the made-up records ----------
const DIR = "release-check"
const root = path.join(env.DATA, DIR)
const ROLES = ["healer", "smith", "scout", "scribe"]
/** 24 cards. Two are called Mira: a change that lands on the other one is caught on disk. */
const CARDS = Array.from({ length: 24 }, (_, i) => ({
  id: `card-${String(i + 1).padStart(2, "0")}`,
  name: i === 4 || i === 17 ? "Mira" : `Person ${i + 1}`,
  role: ROLES[i % ROLES.length],
  town: i % 3 ? "Harbour" : "Hill",
  description: `${`Card ${i + 1} is a made-up person who exists for this check only. `.repeat(12)}They like quiet evenings.`,
  scenario: "A market day. Nothing here is from a real chat.",
}))
const fileOf = (id) => `${DIR}/cards/${id}.json`
const seed = () => {
  fs.rmSync(root, { recursive: true, force: true })
  fs.mkdirSync(path.join(root, "cards"), { recursive: true })
  for (const c of CARDS) fs.writeFileSync(path.join(env.DATA, fileOf(c.id)), `${JSON.stringify(c, null, 2)}\n`)
}
const MATCH = CARDS.filter((c) => c.role === "healer" && c.town === "Hill").map((c) => c.id)
const TARGET = CARDS[17]
const NEW_SCENARIO = "A rainy evening at the ferry."

/** What is wrong with the cards on disk after a run that should have changed only `changed`. */
function diskProblem(changed) {
  for (const c of CARDS) {
    let now
    try { now = JSON.parse(fs.readFileSync(path.join(env.DATA, fileOf(c.id)), "utf8")) } catch { return `${c.id} is gone or broken` }
    const want = c.id === changed?.id ? changed : c
    if (JSON.stringify(now) !== JSON.stringify(want)) return `${c.id} is not as it should be`
  }
  return ""
}

// ---------- the cases ----------
const GUIDE = "How big can a profile backup file be at most, and what should I use when my profile is bigger than that?"
const guideOk = (answer) => (/512/.test(answer) && /sync/i.test(answer) ? "" : "the answer lacks 512 MB or Sync")
const CHANGE = `In @${fileOf(TARGET.id)} set the scenario to exactly "${NEW_SCENARIO}" and change nothing else.`
const LOOKUP = `How many of the cards in ${DIR}/cards have the role "healer" and the town "Hill"? Give the number and the ids of those cards. Change nothing.`
const lookupOk = (answer) => {
  const ids = new Set(answer.match(/card-\d\d/g) ?? [])
  if (ids.size !== MATCH.length || MATCH.some((id) => !ids.has(id))) return `expected ${MATCH.join(", ")}`
  return new RegExp(`\\b${MATCH.length}\\b|\\btwo\\b`, "i").test(answer) ? "" : "the number is missing"
}
const GUIDE_ANSWER = "One backup file holds at most 512 MB. For a bigger profile use Sync (Settings, Sync)."
const LOOKUP_ANSWER = `${MATCH.length} cards: ${MATCH.join(", ")}.`
const edit = { oldText: `"scenario": ${JSON.stringify(TARGET.scenario)}`, newText: `"scenario": ${JSON.stringify(NEW_SCENARIO)}` }
const CASES = [
  {
    id: "guide-agent", task: "Guide question", way: "before: Agent", body: { message: GUIDE }, ok: guideOk,
    mock: [{ tool: "skill_load", args: { name: "vertep-guide" } }, { tool: "skill_load", args: { name: "vertep-guide", file: "pages/moving.md" } }, { text: GUIDE_ANSWER }],
  },
  { id: "guide-quick", task: "Guide question", way: "after: Quick answer", body: { message: GUIDE, runMode: "quick", lang: "en" }, ok: guideOk, mock: [{ text: "vertep-guide/moving" }, { text: GUIDE_ANSWER }] },
  {
    id: "card-agent", task: "Change one card", way: "before: Agent", body: { message: CHANGE }, changed: { ...TARGET, scenario: NEW_SCENARIO },
    mock: [{ tool: "read_file", args: { path: fileOf(TARGET.id) } }, { tool: "edit_file", args: { path: fileOf(TARGET.id), ...edit } }, { text: "The scenario is changed." }],
  },
  {
    id: "card-assistant", task: "Change one card", way: "after: Assistant", body: { message: CHANGE, runMode: "assistant", task: "file.edit@2" }, changed: { ...TARGET, scenario: NEW_SCENARIO },
    mock: [{ text: JSON.stringify({ summary: "Set the scenario.", file: fileOf(TARGET.id), edits: [edit], more: false }) }],
  },
  {
    id: "lookup-read", task: "Lookup over 24 records", way: "before: search, then read", body: { message: `${LOOKUP} Do not use json_batch.` }, ok: lookupOk,
    mock: [{ tool: "grep", args: { pattern: "\"role\": \"healer\"", path: `${DIR}/cards` } }, { tools: CARDS.filter((c) => c.role === "healer").map((c) => ({ tool: "read_file", args: { path: fileOf(c.id) } })) }, { text: LOOKUP_ANSWER }],
  },
  {
    id: "lookup-batch", task: "Lookup over 24 records", way: "after: one batch", body: { message: LOOKUP }, ok: lookupOk,
    mock: [
      { tool: "json_batch", args: { steps: [{ id: "r", op: "select", sources: CARDS.map((c) => fileOf(c.id)), fields: ["/id", "/role", "/town"] }, { id: "h", op: "filter", from: "r", field: "/role", equals: "healer" }, { id: "m", op: "filter", from: "h", field: "/town", equals: "Hill" }], return: { from: "m", fields: ["/id"], limit: 10 } } },
      { text: LOOKUP_ANSWER },
    ],
  },
]

const YES = /^(Apply|Allow|Yes|Approve|Go on|Continue)\b/i
async function runCase(c, n) {
  seed()
  if (MOCK) await script(c.mock)
  const sessionId = `release-${LABEL}-${c.id}-${n}-${Date.now().toString(36)}`.slice(0, 64)
  const approvals = []
  let done = false
  const cards = (async () => {
    while (!done) {
      const ev = (await api("GET", `/v1/agent/pending?sessionId=${sessionId}`)).body?.ev
      if (ev?.id) {
        const opts = (ev.options ?? ev.questions?.[0]?.options ?? []).map((o) => (typeof o === "string" ? o : o.label))
        const answer = opts.find((o) => YES.test(o)) ?? opts[0] ?? "yes"
        approvals.push({ question: String(ev.question ?? ev.questions?.[0]?.question ?? "").slice(0, 160), answer })
        await api("POST", "/v1/agent/answer", { sessionId, id: ev.id, answer })
      }
      await new Promise((r) => setTimeout(r, 200))
    }
  })()
  const timer = setTimeout(() => api("POST", "/v1/agent/stop", { sessionId }), TIMEOUT_MS)
  const t0 = Date.now()
  const res = await api("POST", "/v1/agent", { ...c.body, sessionId, model: env.MODEL_REF })
  const ms = Date.now() - t0
  clearTimeout(timer)
  done = true
  await cards
  // the requests as they left (the prompt inspector), helper calls after the answer left out
  const calls = ((await api("GET", "/v1/inspector")).body?.entries ?? []).filter((e) => e.chatId === sessionId || e.sessionId === sessionId)
  const sum = (f) => calls.reduce((a, e) => a + (f(e) ?? 0), 0)
  const known = calls.length > 0 && calls.every((e) => e.usage)
  const turns = res.body?.turns ?? []
  const tools = turns.flatMap((t) => t.tools ?? [])
  const answer = String(res.body?.finalText ?? "")
  const error = res.status === 200 ? res.body?.error : (res.body?.error ?? `HTTP ${res.status}`)
  const problem = error ? `error: ${error}` : diskProblem(c.changed) || c.ok?.(answer) || ""
  const split = res.body?.spend?.split
  return {
    case: c.id,
    task: c.task,
    way: c.way,
    mode: res.body?.runMode ?? calls[0]?.runMode ?? "agent",
    contextWindow: calls[0]?.contextWindow ?? null,
    rounds: calls.length,
    toolCalls: tools.length,
    tools: tools.map((t) => `${t.name}${t.ok ? "" : "!"}`),
    /** Tool definitions in the first request: 0 means the model saw none. */
    toolSchemas: calls.length ? calls.at(-1).tools?.names?.length ?? 0 : null,
    // what the engine estimates it sent, by part (every round added up)
    sent: sum((e) => e.estimate),
    sentTools: sum((e) => e.tools?.tokens),
    split: split ?? null,
    // what the provider counted; the mock counts characters / 4
    input: known ? sum((e) => e.usage.input) : null,
    cacheRead: known ? sum((e) => e.usage.cacheRead) : null,
    output: known ? sum((e) => e.usage.output) : null,
    repairs: res.body?.repairs ?? null,
    failedCalls: calls.filter((e) => e.error).length,
    ms,
    approvals,
    correct: !problem,
    problem,
    answer: answer.slice(0, 400),
  }
}

const median = (xs) => { const s = xs.filter((x) => x !== null).sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : null }
const num = (x) => (x === null ? "unknown" : Math.round(x).toLocaleString("en"))
const all = []
for (const c of CASES) {
  if (only.size && !only.has(c.id)) continue
  for (let n = 1; n <= RUNS; n++) {
    const r = await runCase(c, n).catch((e) => ({ case: c.id, task: c.task, way: c.way, correct: false, problem: String(e?.message ?? e), approvals: [], tools: [], rounds: null, toolCalls: null, sent: null, input: null, cacheRead: null, output: null, ms: null, toolSchemas: null, failedCalls: null }))
    all.push(r)
    console.log(`${r.correct ? "ok  " : "FAIL"} ${c.id}${RUNS > 1 ? ` #${n}` : ""}: ${r.rounds} rounds, ${r.toolCalls} tools [${r.tools.join(" ")}], sent ~${num(r.sent)}, ${r.approvals.length} approvals, ${num(r.ms)} ms${r.problem ? ` · ${r.problem}` : ""}`)
  }
}
const rows = CASES.map((c) => ({ c, rs: all.filter((r) => r.case === c.id) })).filter((x) => x.rs.length).map(({ c, rs }) => {
  const m = (k) => num(median(rs.map((r) => r[k] ?? null)))
  return `| ${c.task} | ${c.way} | ${[...new Set(rs.map((r) => r.mode ?? "?"))].join(", ")} | ${m("rounds")} | ${m("toolCalls")} | ${m("toolSchemas")} | ${m("sent")} | ${m("input")} | ${m("cacheRead")} | ${m("output")} | ${m("failedCalls")} | ${m("ms")} | ${num(median(rs.map((r) => r.approvals.length)))} | ${rs.filter((r) => r.correct).length}/${rs.length} |`
})
const windows = [...new Set(all.map((r) => r.contextWindow).filter(Boolean))].map(num).join(", ") || "unknown"
const note = `Context window: ${windows} tokens. ${MOCK
  ? "A stand-in model with scripted turns. Rounds, tool calls, output and time are the script, not a finding. \"Sent\" is the engine's own estimate of the requests it really built; input is the stand-in's count of their characters divided by 4. Nothing here says what a real model would cost."
  : `A real model (${RUNS} run${RUNS > 1 ? "s, medians" : ""}). Input, cached and output are the provider's numbers; "sent" is the engine's estimate.`}`
const table = [note, "", "| Task | Way | Mode that answered | Rounds | Tool calls | Tools offered | Sent, estimate | Input | Cached | Output | Failed calls | Time, ms | Approvals | Correct |", `|${"---|".repeat(14)}`, ...rows].join("\n")
fs.writeFileSync(path.join(WORK, `release-${LABEL}.json`), JSON.stringify({ label: LABEL, standInModel: MOCK, runs: RUNS, results: all }, null, 2))
fs.writeFileSync(path.join(WORK, `release-${LABEL}.md`), `${table}\n`)
console.log(`\n${table}\n\nwritten: release-${LABEL}.json, release-${LABEL}.md in ${WORK}`)
process.exit(all.every((r) => r.correct) ? 0 : 1)
