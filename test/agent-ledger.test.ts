// The reply ledger folds reads into one "Looked around" step. A tool the engine treats as a write must never
// fold there, or a change would hide inside a line that says nothing changed.
import { describe, expect, test } from "bun:test"
import { WRITE_TOOLS } from "../src/agent/tools.js"
import { isLookTool, toolLabel } from "../client-agent/src/tool-labels.js"

describe("reply ledger", () => {
  test("no write tool counts as a look", () => {
    for (const name of WRITE_TOOLS) expect(isLookTool(name)).toBe(false)
  })

  test("reads and searches count as looks", () => {
    for (const name of ["read_file", "grep", "memory_search", "web_fetch"]) expect(isLookTool(name)).toBe(true)
  })

  test("an MCP tool is its own step, named in plain words", () => {
    expect(isLookTool("mcp_github_list_issues")).toBe(false)
    expect(toolLabel("mcp_github_list_issues")).toBe("Using github list issues")
  })
})
