---
name: make-tutorial
description: Turn a brief (a .md in tutorials/briefs/) into a narrated, captioned screen tutorial video of one of the web apps in tutorials/products/, recorded from the real running app, or revise an existing tutorial from review feedback. Use when the user names a brief, asks for a new tutorial or screen recording of their app, or sends changes to a tutorial's stills or film.
---

# Make a tutorial video from a brief

The argument is a brief (`tutorials/briefs/<name>.md`) or a video (`<product>/<id>`) with feedback.
Work through the steps in order. Stop and report at the two checkpoints (after stills, after film)
unless the user said to go straight through. The guide is `tutorials/README.md`; all commands run
from the repo root.

## Hard rules

- **Sample data only.** Whoever records is responsible for using sample data and the product's
  sample accounts. If a still or a screen you inspect shows what looks like a real person's name,
  email, or other personal or customer data, stop and point it out before going on.
- **Passwords never go in a file** (not `.env`, a script, a commit or memory), and never ask for one
  in chat. They come from `<PRODUCT>_PASSWORD` or `TUTORIAL_PASSWORD` in the environment.
  Saved sessions (`out/auth/`) are secrets too: never print, copy or commit them.
- **Leave the data as you found it.** Open panels to show them and close them again. If a video
  must send something, it undoes it before it ends.
- **Show only what the role can really do.** If the brief asks for something the role can't do,
  tell the person who asked for the video; never fake it on screen.
- **Always run stills, and look at them**, before filming.
- **Product differences go in the profile, never in the engine.** Fix one video in its script, one
  product in its `product.mts`. Change `tutorials/record.mts` or `tutorials/lib/` only when asked,
  then `npm run typecheck` and `npm run tutorial:record -- _selftest/smoke`.

## 0. Which product, and is it ready?

The brief's `product:` names it: a folder in `tutorials/products/`. If it isn't there, the product
has to be set up first: say so and offer `/add-product`. Read
`tutorials/products/<product>/product.mts`: its accounts (roles), its sign-in method, its docs,
and any TO DO notes.

Run `npm run doctor -- <product>`. The app, the accounts and the sign-in must pass; the voice and
music only matter for filming. If the app isn't reachable, ask the user to start it (its profile
says how). If the password is missing, running the doctor again won't help: your shell only has
what was set before Claude Code started. Tell the user once, and stop until they have done one of
these:

- set `<PRODUCT>_PASSWORD` (or `TUTORIAL_PASSWORD`) in a terminal and start Claude Code again from
  it ("The password" in tutorials/README.md); or
- keep this session, and run each `npm run tutorial:stills` / `npm run tutorial:record` in their
  own terminal when you ask, telling you when it's done. You still write the script and look at
  the stills.

A `saved-session` product needs `npm run tutorial:login -- <product> --as <role>`, which the user
does by hand.

## 1. Read the brief

Check, and list anything missing or doubtful as questions for the brief's `owner`:

- `role` is one of the product's accounts.
- 3–6 topics, each with what to show and what to remember (a one-minute teaser may have fewer).
- `length` is at most 5 minutes: about 600 narrated words, which is 4 minutes of speech at 150 a
  minute, plus the cards and pauses.

Pick the id: lowercase with dashes, starting with who it's for (`user-inviting-a-teammate`,
`admin-roles-and-permissions`, `learner-one-minute-tour`), numbered within that audience if the
product's videos are, and not already in the product's `videos/`.
For a revision, read the video's `.mts` and the feedback instead, and go to step 4.

## 2. Check the facts in the help docs

For every topic, find the doc pages in the product's `docs` folder (grep for the feature's name)
and confirm, **for this role**:

- the feature exists and the role can use it;
- the app's exact labels for buttons, menus and statuses: the narration uses them;
- settings that change what is shown, and what the sample data has.

If the profile names docs but the doctor shows them with ⚠ (folder not found), the user's checkout
is somewhere else: ask them to set `<PRODUCT>_DOCS` in `.env` to it, and don't write lines about
features until you can read the docs. If the product has no docs, read what the app has instead
(its README, its source if it's on this machine) and ask the brief's owner what is still unclear.
If the brief asks for something the role can't do, or describes it differently, stop and ask.
Don't film around it.

## 3. Look at the real screens

For each screen the video visits, as the brief's role:

```sh
npm run tutorial:inspect -- <product> --as <role> --path <page> [--click '<selector>' ...] --name <short-name>
```

It prints the accessibility tree and saves `out/tutorials/inspect/<product>/<name>.png` and
`.aria.yml`. Open the PNG. Build locators from what the tree shows:
`p.getByRole("button", { name: "Invite member" })`, `p.getByText("Pending", { exact: true })`.
Prefer role + name; fall back to text next to an unnamed control (tutorials/README.md, "Rules for a
good video"). Click only things that open; never anything that saves.

## 4. Write the script

Start from the closest model: another video of the same product if there is one, else
`tutorials/products/mensa-trainer/videos/learner-one-minute-tour.mts` (a full video) or
`tutorials/products/_template/videos/smoke.mts` (the bare minimum, any product). Write
`tutorials/products/<product>/videos/<id>.mts`, and:

- `import product from "../product.mts"` and use `account: product.accounts.<role>`;
- `chapters` = the brief's topics, each with a one-line `intro`;
- open with `d.card({ kicker: "For <audience> · …", title, subtitle })`, then `d.chapter(...)` per topic;
- one `d.say(line, action)` per idea. The action shows what the line talks about while it is said
  (`d.highlight`, `d.point`, `d.click`). Lift the highlight (`d.highlight(null)`) before moving on;
- end each topic where the next one starts (tutorials/README.md, "One topic at a time");
- close with an end card: past the last topic it ticks every topic and carries the music credit.

Narration rules:

- Plain, friendly, second person ("your projects"). Under ~25 words a line. One idea a line.
- The app's labels, exactly as on screen. Lines the brief quotes, word for word.
- No dates or names that change: "today", "next week", "one of your recent projects".
- Each topic's "remember" point is said, clearly, once.
- A name the voice gets wrong goes in `voice/pronunciations.json` (shared by every video), not in a
  misspelling in the caption.

Then `npm run typecheck`.

## 5. Stills, and look at every one

```sh
npm run tutorial:stills -- <product>/<id>
```

- If it fails, `out/tutorials/<product>/<id>/<id>-failure.png` shows the screen when it stopped.
  Fix the locator or the step (often: something still open, or a wait for a panel) and run again.
- When it passes, **open every PNG** in `out/tutorials/<product>/<id>/stills/`, in order, and check:
  the caption matches what is on screen; the highlight and pointer are on what the line names;
  nothing unrelated is open; nothing looks like real people's data (if it does, stop and say so).
- The last line gives the words and the length the film will have. Over 5:00: cut lines, not speed.

**Checkpoint 1:** report the stills folder, the length, the number of lines, and any doubts, so
the person who asked for the video can review the narration line by line. Apply their changes,
then run stills again.

## 6. Film

```sh
npm run tutorial:record -- <product>/<id>
```

It takes about as long as the video plus encoding. Lines already spoken are reused from the voice
cache (`out/voice-cache/`), so a re-record after small changes only speaks the new lines.

**Checkpoint 2:** report the paths of `out/tutorials/<product>/<id>/<id>.mp4`, `.srt`, `.vtt` and
`<id>-voice-over.md`, and the final length.

## Revisions

Feedback names stills by number or quotes a line. Change the script, run stills for a quick check,
and record again. If feedback asks for something the role can't do, say so, with the doc page.
