# Molfar, your agent

Molfar is the AI agent built into Molfar Vertep. Everything here is plain files, and he edits those files for you. Read this page if you want to change something about your apps and do not want to do it by hand.

## Where he lives

Open the "Molfar" row on the start page. He gets his own tab, the agent page. Write in the box and press Enter to send (on a phone, Enter makes a new line and the arrow button sends). Type `/` for commands and templates, or `@` to name a file or a thing of an app (a character, lorebook, preset, persona, group, world, agent, chat or Chronicle record) so he looks at exactly that one. The list shows what you type after `@` as its search line; the chips under it show only one kind, or only files.

Stop ends a run at once; that reply then says "Stopped", so a cut-short answer never looks finished. A reply that could not be made says "Failed" with the reason; if nothing was done yet, "Try again" sends the same message once more. Notes and errors appear at the top right: a note goes away by itself, an error stays until you close it, and "Show all" opens a long one in full.

With an app open, "Split" puts Molfar on the left and the app live on the right, so you watch it change while you ask. On a phone he is just another tab.

## What he can do

Molfar can work through many files at once, such as every character card or all entries of a lorebook. Ask things like “How many cards have no tags?”, “Which entries are turned off?” or “What differs between these two books?”. He works the answer out on your computer and sends the model only the count and a short sample, which keeps such questions cheap. If a file could not be read, he says so, because the count then leaves it out.

He can also change the same field in several files in one step. Every file is checked first: if one check fails, nothing is written. If a file changes while he works, he reports which files were changed and which were left alone.

- Change an app: its screens, behavior, colors, layout.
- Create a new app from a starter, then build it out with you.
- Edit data inside apps, for example character cards and lorebooks, even very large ones.
- Add plugins and change themes.
- Generate pictures with the image models you set up.
- Look at a picture: a screenshot you attached or an image file in the workspace. If his own model cannot see, the "Vision model" from "Connections and models" looks and tells him.
- Keep notes, and propose memory entries and skills.
- If you are the administrator, help with accounts and server settings. Each such change waits for your approval.

He looks before he changes, works in small steps, checks his work, and finishes with a short report of what changed and how to undo it. While he works, the line above his reply names the step he is on in plain words ("Reading a file", "Changing settings"), counts the steps when he is done and names a step that failed. Under it, the list of steps stays open: reads and searches fold into one "Looked around" line, his reasoning folds into one "Reasoning" line, and each change is its own step with its diff. "Steps / Master view" at the top of the list switches to the raw log (each tool's own name, its arguments and how long it took) with a link to the prompt in the Inspector. Your last pick holds for every chat.

## His name, his picture and your colours

In Settings > Molfar, the "Name and portrait" block lets you call him something else and give him your own picture. The name shows across the app, in notifications and in the guide, and he answers to it. "Use the default name" and "Use the default picture" bring Molfar back. The picture is cropped to a square. Only you can change them: he cannot. In his standing instructions you can write `{{agent}}` where he should say his own name.

To change the colours of the interface, open the menu at the top right and press "New theme from this one" under Theme. It saves the colours you see now as a file, `themes/<name>.json`, and switches to it. Then ask Assistant to change them: type @, pick that file, and say what you want, for example "make the accent closer to maroon and the dark colours a little more blue". You see the change before you press Apply. If Assistant would use a colour name that does not exist, or make the text hard to read, it corrects itself first. Agent mode can also make a theme from nothing, with the skill "shell-theme".

## What he asks first

- **Big or unclear requests.** For a new app or a large feature he asks a few questions with options first.
- **Protected files.** By default an app's source files and its main page are protected, and so are his own standing instructions and the model parameters file. A card asks "Allow" or "Don't allow", and the answer covers that one request only. You edit the list in Settings, Molfar.
- **Cost.** Before a big task, a paid test generation or a paid picture, he shows an estimate and waits for your yes. Once you say go on to a big task, a thin bar over the message box sets what the run has spent against that estimate ("80% of the estimate · $0.40 of $0.50"), with Review (every step in full) and Stop. From 80% it turns amber and says "Close to the estimate", and past it "Over the estimate". It only measures: nothing stops by itself when the estimate runs out. Change this in Settings, Molfar, Cost checks.
- **Shell commands.** Depending on the mode, below.
- **Changes to an app's data.** An app can ask before Molfar changes its data through it; Roleplay does, for applying or undoing changes to a character card. A card shows the app's question, what would change, and the app's own two buttons ("Apply" and "Skip" unless the app names them), in every mode, Works on its own too. Only yes sends the change; on no nothing is written and he goes on without it.

A yes or no about a step he is about to take (a protected file, a shell command, a memory entry, a cost) shows inside that step in his reply, marked "Waiting for you", with the command or the diff, the choices, and "Skip and explain" to say no with a reason he reads. The step list opens by itself, and a line above the message box says he waits, with "Show" to scroll back to the step. A question he asks you (with options or in your own words) stays above the message box.
- **A very long task.** After every 150 tool calls he asks whether to go on; "Stop" makes him report what is done and what is left. With cost checks off he does not ask.

He also stops by himself when he goes in circles: the same call with the same answer is refused from the fifth time, and after many refusals the run ends with a line saying so. What he changed stays.

## How a message runs

The row above the message box holds everything that decides how your next message runs: how much Molfar does, the model and its reasoning, and the permissions. While he works, a change there applies to the next message. As Agent he also reads a message you send meanwhile, after his current step. A quick answer and Assistant read none: your words wait in the box until the answer is done.

- **Quick answer** (2 model calls) is the guide's reference desk: ask how something in Molfar Vertep or an installed app works. The first call picks the guide pages that answer the question, the second answers from them, with the steps. No tools, no files, no earlier messages, so it is cheap and fast. When the guide does not cover the question, the reply says so and names the closest pages. If you ask it to do or check something in your workspace, the reply says that is Agent's job and offers "Ask again as Agent". A quick reply is marked "Quick answer".
- **Assistant** works on up to 3 files you pick with @: a card, a lorebook, a preset, an agent, a world, a chat, a Chronicle record or any text file. It reads only those files and your words. It either answers about them (for example sums up a chat or judges a card) or changes one of them, shown as a diff with "Apply" and "Don't apply"; nothing is written before you press Apply. A picture stored inside a file, such as a card's portrait, does not count towards how large the file may be and stays as it is. Chats are only read, never changed. In a chat that only plans it shows the change and writes nothing. If the file changed while the card was open, nothing is written and the reply says so. A request too big for it ends with "Ask again as Agent". The reply is marked "Assistant" with how it ended.
  Beside Assistant in the menu (under it on a phone) you pick the most calls one message may take: 1-2 (the default), 2-3, 3-5 or 5-7. A bigger budget lets a long change go in steps, still with one Apply at the end. If the calls run out first, you get the part done so far to apply, and the reply says to pick more calls or ask again for the rest.
- **Agent** (many calls) works in your workspace: it reads, changes and checks files, apps and settings.

The last pick stays for every chat until you change it.

In a project, a new chat starts with the model and reasoning you picked last in that project.

Next to the model, a small mark says where it runs: "On this machine" (a model on your own computer or home network) or "Cloud" (at the provider, over the internet). If the model list does not say where a model runs, it reads "Not known". On a phone the same line is at the bottom of the model sheet.

Under each reply, one line says what it took, for example "2 model calls · 6 tool calls · 12.0k tok". Tap it for the details. The token counts are the provider's own; how the input splits into prompt, tools, earlier tasks and tool results is Molfar's estimate. If the provider reported no counts, the line says "usage not reported" instead of 0. The prompt inspector marks quick answers and Assistant requests, and lists them with the chat they belong to.

## Mode

The permissions picker in that row (the shield) decides what he may do without asking. Each chat keeps its own choice; a new chat starts with your last one.

- **Works on its own** plans big changes first, then edits and runs commands.
- **Asks before commands** skips the plan step and shows each shell command for your yes.
- **Only plans** only reads and plans, and changes nothing. After a plan, "Apply proposal" switches to Works on its own and carries it out.

## How to undo

Under a reply that changed something you see one line, such as "Changed 3 files · memory +1 · 2 questions", with "What changed" (the list of files, memory entries and skills) and Undo. Undo asks first, then puts each app's code back as it was before that run and forgets the memory entries the run saved. Your chats and uploads stay. A skill the run saved, an entry that replaced an older one, or an entry he removed ("memory −1") is not undone there; change those in Memory and skills. An app's project settings also have Checkpoints: saved points of the app's code, which Molfar takes before he changes the app. You can add your own with "Save checkpoint", and Restore asks first. Every restore is itself saved, so it can be undone.

## Memory and skills

"Memory and skills" is in the ⋯ menu at the top of the chat. It opens as cards: About you and everything, one card per project that has memory, Skills, My commands (your own prompts from the commands folder), Templates and the prompt inspector; a card opens its editor, and Back returns to the cards. The search box above the cards searches all memory. Memory holds what he keeps between chats; he proposes entries and saves one only when you agree. Ask him to forget something and he shows the entry with "Remove", "Later" and "Keep"; only "Remove" deletes it. Skills are short instructions for a kind of job; "New skill" writes one and "Improve with Molfar" refines it. See [[projects-and-chats]] for the project-specific ones.

### The Inbox

The bell at the top of the page holds what waits for you, with a number when something does. A card that proposes a memory entry or a skill has three answers: "Save", "Later" and "Skip". "Later" leaves the proposal in the Inbox, and so does a card nobody answered, and a suggestion Molfar makes after a long task.

- A memory entry can be edited before you save it. A skill is shown whole, or as a diff when it changes a skill you already have, and is saved as it is shown. To change it, skip it and tell Molfar what to fix.
- "Skip" is remembered, so Molfar does not bring the same proposal back. "Skip all" clears the list.
- A chat that finished while you were in another chat waits in the Inbox too, with "Open" and "Dismiss". The chat list marks it the same way.

## Good to know

- Small or free models: "Small-model mode" in Settings, Molfar sends a shorter prompt.
- The prompt inspector (⋯ menu at the top) shows what the model was really sent. Its total with "≈" is the engine's own estimate, counted on the high side; "in / out" is what the provider counted. The Roleplay prompt peek counts with another method, so it shows a lower number for the same prompt.
- Long chats can be folded into a summary with "Compact conversation" or `/compact`.
- Words used here are explained in [[glossary]].
