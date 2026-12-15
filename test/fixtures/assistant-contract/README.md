# Assistant task contract fixtures (#628)

Shared cases for the Assistant task contract (`src/agent/assistant-contract.ts`, contract 1).
Each repository that runs Assistant tasks keeps a copy of these files and checks its own parser
against them, so a proposal means the same thing everywhere.

- `task-input.json`: what one call receives (task ID, request ID, target, base revision, the
  selected text and the person's words).
- `proposal-ok.json`: a proposal that applies to the input's text.
- `proposal-needs-agent.json`: the task saying the request is too big for it.
- `proposal-unknown-key.json`: refused, the contract allows no other keys.
- `proposal-missing-text.json`: parses, but its `oldText` is not in the input, so applying it fails.
