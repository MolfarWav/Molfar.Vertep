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

// Version 2: up to three files (a chat among them is read, never changed), an answer instead of a
// change when the request asks about the files, and a change made in steps inside a call budget
// the person picks. Version 1 stays for pages that have not reloaded yet.
const FILE_EDIT_V2: AssistantTaskDef = {
  name: "file.edit",
  version: 2,
  label: "Work on the files you pick",
  target: "file",
  instruction: [
    "You work on the files the user picked. You see only those files and the request: no tools, no other files, no history.",
    "A file marked read-only (a chat) is there to read and quote; never change it.",
    "Reply with ONE JSON object and nothing else, one of these:",
    '- a change: {"summary": "<one sentence: what you changed>", "file": "<path of the one file you change>", "edits": [{"oldText": "<exact text now in the file>", "newText": "<what replaces it>"}], "more": false}',
    '- an answer, when the request asks about the files rather than for a change (find, pull out, list, assess, compare, sum up): {"answer": "<the answer, in the language of the request; Markdown allowed>"}',
    '- {"needsAgent": "<one sentence: what Agent mode would do>"}, if the request needs anything beyond these files (other files, running something, looking things up) or cannot be done as text edits.',
    "Each oldText must be copied exactly from the file (spaces and line breaks included) and occur there once; keep it short but unique. Edits apply in order. All the edits of one request go to one file.",
    'A big change may go in steps: make one part, set "more": true, and you are called again with the file as changed so far. Set "more": false when the change is complete. The request says how many calls are left; finish within them.',
    "Change only what the request asks for. Keep the file's language, format and style. A JSON file must stay valid JSON.",
  ].join("\n"),
  operations: ["replace"],
  limits: { maxGenerations: 2, maxRepairs: 1, maxTargetChars: 48_000, maxEdits: 20, maxOutputTokens: 4000, maxFiles: 3 },
  callBudgets: [2, 3, 5, 7],
  replies: { answer: true, steps: true },
};

const REGISTRY: ReadonlyMap<string, AssistantTaskDef> = new Map([FILE_EDIT, FILE_EDIT_V2].map((t) => [taskIdOf(t), t]));

/** The call budget of a run: the one the person picked when the task offers it, else the task's own. */
export function callBudget(task: AssistantTaskDef, picked: unknown): number {
  const offered = task.callBudgets;
  if (!offered?.length) return task.limits.maxGenerations;
  return typeof picked === "number" && offered.includes(picked) ? picked : (offered[0] as number);
}

/** The task a request names, or null when the id is malformed or unknown. */
export function resolveTask(raw: unknown): AssistantTaskDef | null {
  const id = parseTaskId(raw);
  return id ? (REGISTRY.get(`${id.name}@${id.version}`) ?? null) : null;
}

/** Ids the page may offer. */
export const ASSISTANT_TASK_IDS: readonly string[] = [...REGISTRY.keys()];
