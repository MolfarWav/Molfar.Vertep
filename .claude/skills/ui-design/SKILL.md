---
name: ui-design
description: How the interface of Molfar Vertep's apps is built - the shared rules, and each app's own look, pieces and owner's decisions (Roleplay and Social City have a reference). Use before drawing, building, restyling or reviewing any screen, panel, popup, window, button, menu, setting, help text or mock-up, also when asked "зроби екран", "намалюй макети", "варіанти", "переробити панель", "додай кнопку", "redesign", "make it look better". Goes with ux-review, which is the check before and after.
---

# UI design: one grammar, a voice per app

Two skills, two jobs. This one says **how it is built**: what looks like what, which piece to take, what the
owner already decided. `ux-review` says **whether it works**: can a user find it, understand it, use it.
Order: read this, write the UI plan of `ux-review` section 1, draw if needed, build, run the `ux-review` walk-through.

## Which file to read

| App | Reference | State |
|---|---|---|
| Roleplay | `references/roleplay-vertep.md` | written after the audit of 2026-12, checked against Roleplay 4.229.0 |
| Social City | `references/social-city.md` | written after the audit of 2026-12, checked against Social 0.25.2 |
| any other app, the shell, a plugin panel | none yet | the rules below, the app's own tokens and the nearest screen; ask the owner where taste decides |

When two sources disagree: the owner's word in this conversation, then the app's reference, then this file, then
`ux-review`, then any general design skill. General skills (frontend-design, impeccable and the like) are made for
landing pages: take a technique from them, never their look.

## The way of working

1. **Look at what was decided.** `gh issue list --state all --search "<screen>"`, the reference's "Decided" table,
   the app's own notes. An odd-looking screen is often the owner's own pick. Do not redesign one of those; say what
   you found and ask.
2. **Read the app's reference** and the screen's code. List the shared pieces you will use by file path.
3. **Draw first when taste decides** (a new screen, a new layout, anything the user sees every day). See "Drawings".
   A fix, a setting row or a button that follows a rule or a recipe needs no drawing.
4. **Build only what was picked.** An approval covers that variant on that screen, not its neighbours.
5. **Check**: the app's tests, then `browser-check` in dark, light and 390 px, in the longest language. Look at the
   pictures yourself. Then the `ux-review` walk-through.
6. **Write it down.** What the owner picked goes into the reference's "Decided" table with the date, in the same change.

## Drawings

- Two or three variants beside **today's** screen, each with one line of what it wins and what it costs, and your pick.
- In the app's real tokens, fonts and widths (desktop and 390 px, dark and light). A mock that ignores the present
  colours or the real width was rejected.
- Cover the hard case too: a long name, an empty list, a hundred rows, one character and a group.
- Invented content only. Never the user's own cards, chats or screenshots.
- Say where every present function went. A variant that drops one has to say so.

## Shared rules

Numbered so a review can name them. **[test]** means a test can hold it, and the app's reference says which one does; the
rest is for the eyes.

### Weight and colour
- **C1. One loud button per surface.** A page, a window and a popup are one surface each; a save bar is its surface's loud
  button, so nothing else there is filled. What commits or starts (Save, Create, Start, Send, Buy) is filled and
  larger, like "Buy" in a shop; everything else steps down: tonal, outline, ghost. Four equal buttons have no main one.
- **C2. Colour means one thing in the whole app.** What acts, what is chosen, what is broken and what is brand are four
  different treatments, named in the app's reference. The hue of a block or tab (C6) says only what kind of content it is:
  it sits on the icon, the heading and a soft fill, never on a button.
- **C3. Colour is never alone.** An icon, a word or a shape says the same.
- **C4. Tokens only** [test]. No hex in a component: a custom theme changes tokens and misses the hex.

### Finding and reading
- **C5. Reuse, then extend, then invent.** The second way of doing the same thing is a bug. A shared piece that does not
  fit is extended in place.
- **C6. Different things look different, same things look the same.** Blocks and tabs have their own hue and icon; two
  screens doing the same job (two editors, two lists) have the same frame.
- **C7. No walls of text.** One line under a control. A longer word about **one control** goes behind an "i" by its label;
  about a **whole place**, behind the "?" by its title. Lead with what matters now, then
  chips and short groups.
- **C8. Nothing smaller than 12 px** [test]. A chip that does not fit gets shorter words, not smaller letters.
- **C9. An icon has a caption** wherever there is room, and a line saying what it does in a menu of actions. Icon-only
  buttons have an `aria-label`.
- **C10. Technical details wait under "Details".** Ids, permissions, JSON, model refs. The first line says in plain words
  what it means for the user.

### Doing and undoing
- **C11. An editor waits, a lone setting acts at once.** A place where a person writes texts or changes many things that
  belong together has a draft and one visible save bar with a list of changes, and **everything in it waits**, switches and
  numbers too. A setting on a page without a save bar saves itself. Never both ways on one surface.
- **C12. Undo beats a question.** Ask first only when it cannot be undone; name the object and what is lost.
- **C13. Nothing covers the main action.** Not a toast, not a news card, not a keyboard.
- **C14. "Reset" gives what a new install has** [test], and says what stays.
- **C15. A number has a unit, a range and a default** that suits most people; out of range is corrected on the spot and
  said in words.
- **C16. Waiting is visible.** A placeholder in the shape of what comes, never an empty page or a dead button.

### Help
- **C17. Help comes when asked.** A "?" by the title: what is here, then "show me" step by step. No tour starts by
  itself on every screen; at most one, in the place where a newcomer starts.
- **C18. An empty screen teaches.** What goes here and the first action, in one block.

### Words
- **C19. Every text goes through the app's language file** [test], also toasts, errors, `aria-label`, empty states, dates
  ("2 days ago"), language names and plural forms. What a model reads is not a screen text: keep it apart.
- **C20. One name for one thing**, on the button, the title, the message, the help and the guide. When a name changes,
  the guide and help change with it, in every language that names it.
- **C21. A button is a verb and an object.** "Save changes", not "OK". Ukrainian runs a third longer than English: check it.

### Phone
- **C22. 390 px is a design, not a squeeze.** Targets 40 px or more, the main button full width near the thumb, one
  scroll direction, nothing hover-only, popups full screen.
- **C23. The same places on the phone and the desktop**, in the same groups with the same colours. Another layout, not
  another app.

### Tests that hold the style
A sentence in a skill holds a style the least; a failing test holds it the most. A rule broken twice gets a small test in
the app's repository: it counts today's breaches in the source, keeps that number in the test, and fails when the count grows
(Roleplay's `test/type-scale.test.ts` is the model).

## When the owner corrects something

Fix it, then ask yourself if it was about this screen or about a habit. A habit becomes a rule: here when it is true for
every app, in the reference when it is true for one. Write it as the owner said it, with the date and the reason. Do not
turn one remark into a rule for screens they did not speak of.

## Adding an app

After its audit, one file in `references/`, about 150 lines, with the same headings as Roleplay's: Voice, Frame, Colour,
Type and space, Pieces, Recipes, Decided, Do not, Tests, Owners. Only what differs from this file. An app that is not
public keeps its reference in its own private repository, and the table above says so without details.
