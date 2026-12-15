// The trusted registry of Assistant tasks (#621 step 2). A request names a task by id and
// nothing else: fields, instruction, operations and limits come from here. Unknown ids are
// refused before any model call.
import { type AssistantTaskDef, parseTaskId, taskIdOf } from "./assistant-contract.js";

const FILE_EDIT: AssistantTaskDef = {
  name: "file.edit",
  version: 1,
  label: "Edit one file",
  target: "file",
  instruction: [
    "You change one text file the user picked. You see only that file and the request: no tools, no other files, no history.",
    'Reply with ONE JSON object and nothing else: {"summary": "<one sentence: what you changed>", "edits": [{"oldText": "<exact text now in the file>", "newText": "<what replaces it>"}]}.',
    "Each oldText must be copied exactly from the file (spaces and line breaks included) and occur there once; keep it short but unique. Edits apply in order.",
    "Change only what the request asks for. Keep the file's language, format and style. A JSON file must stay valid JSON.",
    'If the request needs anything beyond this one file (other files, running something, looking things up) or cannot be done as text edits, reply {"needsAgent": "<one sentence: what Agent mode would do>"}.',
  ].join("\n"),
  operations: ["replace"],
  limits: { maxGenerations: 2, maxRepairs: 1, maxTargetChars: 48_000, maxEdits: 20, maxOutputTokens: 4000 },
};

const REGISTRY: ReadonlyMap<string, AssistantTaskDef> = new Map([FILE_EDIT].map((t) => [taskIdOf(t), t]));

/** The task a request names, or null when the id is malformed or unknown. */
export function resolveTask(raw: unknown): AssistantTaskDef | null {
  const id = parseTaskId(raw);
  return id ? (REGISTRY.get(`${id.name}@${id.version}`) ?? null) : null;
}

/** Ids the page may offer. */
export const ASSISTANT_TASK_IDS: readonly string[] = [...REGISTRY.keys()];
