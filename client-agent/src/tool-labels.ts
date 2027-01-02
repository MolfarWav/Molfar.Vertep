// What a tool step is doing, in plain words, for the step list and its folded summary line.
// A tool missing here (an MCP server's, or one added later) reads as "Using <its name>".

const LABELS: Record<string, string> = {
  read_file: "Reading a file",
  write_file: "Writing a file",
  edit_file: "Changing a file",
  grep: "Searching the files",
  json_get: "Reading settings",
  json_set: "Changing settings",
  bash: "Running a command",
  git: "Working with the history",
  app_check: "Checking the app",
  app_console: "Reading the app's console",
  app_create: "Creating an app",
  app_deps: "Installing packages",
  app_rebuild: "Rebuilding the app",
  app_request: "Calling the app",
  ask_user: "Asking you",
  bug_solution: "Looking up a known fix",
  chats: "Working with chats",
  checkpoint: "Saving a checkpoint",
  image_generate: "Making a picture",
  image_look: "Looking at a picture",
  memory_propose: "Updating memory",
  memory_search: "Searching memory",
  model_try: "Trying a model",
  plugin_log: "Reading a plugin's log",
  run_budget: "Estimating the task",
  server_settings: "Server settings",
  skill_edit: "Changing a skill",
  skill_load: "Reading a skill",
  skill_propose: "Proposing a skill",
  tools_enable: "Turning on more tools",
  web_fetch: "Reading a web page",
  admin_create_user: "Creating a user",
  admin_list_users: "Listing users",
  agent_dry_run: "Trying the agent",
}

/** "edit_file" → "Changing a file"; an MCP tool, named mcp_<server>_<tool> by the engine,
 *  "mcp_github_list_issues" → "Using github list issues". */
export function toolLabel(name: string): string {
  const known = LABELS[name]
  if (known) return known
  return `Using ${name.replace(/^mcp_/, "").replace(/_/g, " ")}`
}

/** What a list of steps is doing now. Tools of one turn run side by side and may end in any order, so it is the
 *  newest one without a result, not the last in the list; with none, the last step (between two calls). */
export function currentStep(parts: readonly { type: string; toolName?: string; result?: unknown }[], indices: readonly number[]): string {
  const last = parts[indices[indices.length - 1] ?? -1]
  if (last?.type === "reasoning") return "Thinking"
  const working = [...indices].reverse().find((i) => parts[i]?.type === "tool-call" && parts[i]?.result === undefined)
  const step = working === undefined ? last : parts[working]
  return step?.type === "tool-call" && step.toolName ? toolLabel(step.toolName) : ""
}

/** Tools that only look and change nothing. Consecutive looks fold into one "Looked around" step; every
 *  other tool (a write, a command, an MCP tool we cannot vouch for) stays a step of its own. */
const LOOK_TOOLS = new Set([
  "read_file",
  "grep",
  "json_get",
  "memory_search",
  "skill_load",
  "web_fetch",
  "image_look",
  "app_console",
  "app_check",
  "plugin_log",
  "admin_list_users",
  "run_budget",
])

export const isLookTool = (name: string): boolean => LOOK_TOOLS.has(name)
