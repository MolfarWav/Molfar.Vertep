# Task for the built-in agent: card skills know the Summary (Molfar.Vertep#678)

Run after Roleplay is updated to the release that has the Summary. Copy the text below to the agent.

---

Roleplay cards can now carry a Summary: `extensions.molfar_profile.summary` (also on each `cast` member), free prose that chats get INSTEAD of
`lists` when `"on": true` and `text` is not empty.

1. Look in the workspace for my own copies of the skills `edit-large-card`, `card-craft` and `card-habits` (workspace `skills/`, not the ones inside
   `apps/roleplay/.skills`). If there are none, say so and stop: the app's own skills are already up to date.
2. For each copy, compare it with the app's version in `apps/roleplay/.skills/<name>/SKILL.md` and propose adding only the passage about the Summary.
   Keep everything I changed myself.
3. The rule the passage must carry: while the Summary is on, a change in `lists` reaches no chat, so change `summary.text` too (card-ops field
   `profile.summary`) or tell me to press Rewrite in Profile > Personality. Never switch `on` yourself. `covers` names the sections the text already holds.
4. Change no cards. Show me the diff of each skill before saving.
