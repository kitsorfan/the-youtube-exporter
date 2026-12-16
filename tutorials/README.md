# Screen tutorials

_Developed and designed by Kitsos Orfanopoulos._

Narrated, captioned tutorial videos of your web apps, **recorded from the real running app by a
script**. You write a one-page brief, Claude Code turns it into a script, and the recorder films
the app in Chromium, reads the script out with an AI voice that runs on your machine, and writes:

- `<video>.mp4`: 1080p at 30 fps, captions burnt in, topic cards in the app's colours, a
  **Demo · sample data** badge, AI narration over light background music;
- `<video>.srt` and `<video>.vtt`: the captions as files, for YouTube and other players;
- `<video>-voice-over.md`: the script with the time of every line, for a human voice-over.

Change a line, record again, and the picture, voice, captions and timings all follow.

The worked example is [Mensa Trainer](https://github.com/kitsorfan/MensaTraining), a brain-training
app by the same author: its one-minute tour,
[`mensa-trainer/learner-one-minute-tour`](products/mensa-trainer/videos/learner-one-minute-tour.mts),
was made from [this brief](briefs/examples/learner-one-minute-tour.md).

## How it works

```mermaid
flowchart LR
  brief["① Brief<br/><small>whoever wants the video</small><br/>tutorials/briefs/#lt;name#gt;.md"]
  make["② /make-tutorial<br/><small>you + Claude Code</small><br/>checks the help docs,<br/>inspects the real screens,<br/>writes the script"]
  stills["③ Stills<br/>one picture<br/>per narration line"]
  review{"④ Review<br/><small>whoever asked for it</small>"}
  record["⑤ Record<br/>npm run tutorial:record"]
  out["⑥ Ready<br/>.mp4 · .srt · .vtt<br/>voice-over.md"]
  brief --> make --> stills --> review
  review -- "changes" --> make
  review -- "approved" --> record --> out
  classDef ask fill:#FDF0E6,stroke:#D9772F,color:#1B1F3B
  classDef dev fill:#E8F0FA,stroke:#2563A8,color:#1B1F3B
  classDef done fill:#1B1F3B,stroke:#1B1F3B,color:#F5F6FA
  class brief,review ask
  class make,stills,record dev
  class out done
```

Orange steps belong to the person who wants the video (often you), blue ones to you and Claude
Code. The review loop is cheap: changing the words and taking the stills again takes minutes, and
nothing is filmed until the stills are approved.

### What happens to each line when it records

```mermaid
sequenceDiagram
  autonumber
  participant V as Video script
  participant D as Director
  participant K as Kokoro voice (local)
  participant A as The real app (Chromium)
  participant F as Film
  V->>D: d.say("Each day brings three short workouts…", action)
  D->>K: speak the line, or reuse it from the voice cache
  K-->>D: WAV clip, 4.2 s
  D->>A: show the caption, run the action (point, click, highlight)
  A-->>F: frames, while the camera rolls
  Note over D,F: The line is held for exactly its clip's length.<br/>Loading after a click is cut, so it never reaches the film.
  Note over V,F: … every line, title card and topic card …
  D->>F: encode the frames (ffmpeg)
  D->>F: place each clip at its line's start, duck the music under it
  D->>F: write .srt, .vtt and voice-over.md from the same timeline
```

Every `say(...)` line is:

1. **spoken first**: Kokoro (an open text-to-speech model, run by Python on your machine) turns the
   line into a WAV, cached in `out/voice-cache`, so a re-record only speaks the lines that changed;
2. **held on screen for exactly that long**: the caption stays up and the action (pointing,
   clicking, highlighting) plays while the voice speaks. Loading is cut, so the length follows
   the script, not the speed of the laptop or the backend;
3. **mixed at the end**: ffmpeg encodes the frames, places each voice clip at its line's time,
   ducks the music under it, and writes the subtitles from the same timeline.

So the voice is not added after the video is exported: the narration sets the video's timing,
which is why voice, captions and picture never drift apart.

### One engine, one profile per app

The engine (`tutorials/record.mts`, `tutorials/lib/`) is the same for every app. What differs per
app lives in its profile, `tutorials/products/<app>/product.mts`: where it runs, how to sign in,
the accounts per role, its help docs, what to hide from the film, and its colours.

```mermaid
flowchart LR
  subgraph products["tutorials/products/ · one folder per app"]
    mensa["mensa-trainer · the worked example"]
    selftest["_selftest · no app at all"]
    other["your apps · any web app"]
  end
  profile["product.mts<br/>URL · sign-in<br/>accounts per role<br/>help docs · brand colours<br/>what to hide"]
  subgraph engine["Shared engine · record.mts + lib/ · the same for every app"]
    signin["Sign-in · form, saved-session, none"]
    director["Director · say, chapter, click, highlight, lapse"]
    overlay["Overlay · captions, cards, pointer, in the app's colours"]
    av["Film, voice, mix · Chromium, Kokoro, ffmpeg"]
  end
  mensa & selftest & other --> profile
  profile --> signin & director & overlay & av
  classDef app fill:#FDF0E6,stroke:#D9772F,color:#1B1F3B
  classDef core fill:#E8F0FA,stroke:#2563A8,color:#1B1F3B
  class mensa,selftest,other app
  class signin,director,overlay,av core
```

The products set up so far, and how to add yours: [products/README.md](products/README.md).

_The diagrams here are [Mermaid](https://mermaid.js.org): GitHub draws them. In VS Code, install the
"Markdown Preview Mermaid Support" extension to see them in the preview._

## Quick start

You need:

- **Node.js 22.18 or newer** (the scripts are TypeScript that Node runs as it is);
- **ffmpeg 5 or newer**: `winget install Gyan.FFmpeg`, `brew install ffmpeg`, or
  `sudo apt install ffmpeg` (Debian 12, Ubuntu 24.04 or newer; on older ones, a static build from
  ffmpeg.org);
- **[uv](https://docs.astral.sh/uv/)**, which sets up the voice's Python 3.12 for you:
  `winget install astral-sh.uv`, `brew install uv`, or `curl -LsSf https://astral.sh/uv/install.sh | sh`.
  (A Python 3.12 of your own works too.)
- **[Claude Code](https://claude.com/claude-code)**, to turn briefs into videos.

From the repo root:

```sh
npm install
npm run setup                                # the voice (~2 GB), Chromium, the music, your .env. Once.
npm run tutorial:record -- _selftest/smoke   # a 25-second video of a built-in page: no app, no password
```

If `out/tutorials/_selftest/smoke/smoke.mp4` plays with a voice, the tools work. On Linux, Chromium
also needs some system libraries: `sudo npx playwright install-deps chromium` (setup tells you).

Then start your app, set its password if it has one (next section), and:

```sh
npm run doctor -- <product>                  # the app, its accounts and a real sign-in, with fixes for what fails
npm run tutorial:stills -- <product>/smoke   # pictures only, in seconds: out/tutorials/<product>/smoke/stills/
npm run tutorial:record -- <product>/smoke   # the real MP4: out/tutorials/<product>/smoke/smoke.mp4
```

To try the worked example, check out [MensaTraining](https://github.com/kitsorfan/MensaTraining)
and start it (`npm install && npm run dev`, on port 5173), then
`npm run tutorial:stills -- mensa-trainer/learner-one-minute-tour`.

To update later: `git pull`, `npm install`, `npm run setup`.

### The password

Products that sign in with a form read the password from `<PRODUCT>_PASSWORD` (the product's id in
capitals, dashes as `_`: `MY_APP_PASSWORD`), else `TUTORIAL_PASSWORD`: the password of the sample
accounts in your local database. It never goes in a file, `.env` included.

**Claude Code only sees variables that were set before it started.** So set the password, then
start Claude Code from that same terminal:

```powershell
$env:MY_APP_PASSWORD = '…'; claude       # PowerShell
```

```sh
export MY_APP_PASSWORD='…'; claude       # macOS, Linux, Git Bash
```

With Claude Code in VS Code, close every VS Code window, then start VS Code from that terminal with
`code .` instead of `claude`: the extension gets the password from it.

If Claude Code is already running without it, start it again that way. Or keep it running and type
the `npm run tutorial:stills` and `npm run tutorial:record` commands in your own terminal, then tell
Claude they're done: it reads the stills from `out/`.

## Make a video from a brief (with Claude Code)

The guide to writing a brief is [briefs/README.md](briefs/README.md), with a
[template](briefs/TEMPLATE.md) and a [worked example](briefs/examples/learner-one-minute-tour.md).
With a brief in `tutorials/briefs/`, open Claude Code in the repo and run:

```
/make-tutorial tutorials/briefs/<the-brief>.md
```

The [make-tutorial skill](../.claude/skills/make-tutorial/SKILL.md) has Claude:

1. check the brief (product, role, topics, length) and list questions for whoever asked for it;
2. check every feature against the product's help docs, for that role;
3. look at the real screens as the role's account (`npm run tutorial:inspect`), to write locators
   against the app's real buttons and labels;
4. write `tutorials/products/<product>/videos/<id>.mts`, type-check it, run stills, and **look at
   every still**;
5. stop for the review of the stills, then film.

What gets reviewed: one picture per narration line, with its caption and highlight, in order.
Feedback comes back as still numbers ("07: say 'workspace'"); run the skill again with it. To make
videos of an app that isn't set up yet, run `/add-product` first.

## Before you record

1. **Your app runs locally**, with its backends and a local database. Each profile's default URL is
   your local setup; override it in `.env` (`MENSA_TRAINER_APP_URL`, `MY_APP_APP_URL`, ...). A
   Next.js app renders faster from a production build (`npm run build && npm start`) than from its
   dev server.
2. **The data on screen is your responsibility.** You record against your own local database, so
   use one with proper sample data, and the product's sample accounts. A copy of a production
   database holds real people's data: never record it. The badge says "Demo · sample data"; make
   it true. Remember too that Claude Code sends what it reads to Anthropic, including the
   screenshots and accessibility trees it looks at to write and check a video.
3. **The password is in your environment**, never in a file ([The password](#the-password)).
   Products that sign in by hand (`saved-session`) need
   `npm run tutorial:login -- <product> --as <role>` instead; the saved session is in `out/auth/`,
   which is never committed. Treat it like a password.

## Commands

From the repo root:

| Command                                             | What it does                                                                     |
| --------------------------------------------------- | -------------------------------------------------------------------------------- |
| `npm run setup`                                     | Installs the voice, Chromium and the music. Once, and after updates.             |
| `npm run doctor [-- <product>]`                     | Checks the tools, and a product's app, accounts and sign-in.                     |
| `npm run tutorial:inspect -- <product> --as <role>` | A screen's accessibility tree and screenshot, in `out/tutorials/inspect/<product>/`. |
| `npm run tutorial:login -- <product> --as <role>`   | Sign in by hand once, for products whose sign-in a script can't do.              |
| `npm run tutorial:stills -- <product>/<video>`      | One picture per narration line, no waiting, and the film's length. Always first. |
| `npm run tutorial:record -- <product>/<video>`      | The MP4, subtitles and voice-over script, in `out/tutorials/<product>/<video>/`. |
| `npm run typecheck`                                 | Type-checks every script.                                                        |

Inspect options: `--path /x` (the page), `--click '<selector>'` (repeatable, before the picture),
`--name <file>`, `--phone` (phone width, touch), `--headed`, `--app <url>`.

A bare video name works when only one product has it. Recording options, after the name:
`--headed` (watch the browser), `--app <url>`, `--wpm <n>` (the slowest the captions go),
`--silent` (no narration or music, for a human voice-over) and `--keep-frames`. If a run fails,
`out/tutorials/<product>/<video>/<video>-failure.png` shows the screen at the moment it stopped.

## Narration and music

`tutorials/soundtrack.json` sets the sound of every video (a product can name its own file in
`soundtrack`):

- **The voice** is the repo's shared narration voice, also used by the animated episodes: the
  [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) text-to-speech model (Apache 2.0), run on
  this machine by the [`kokoro`](https://github.com/hexgrad/kokoro) Python package and its
  `misaki` phonemizer (both Apache 2.0); the narration isn't sent anywhere. For words that aren't
  in its dictionary, misaki falls back on eSpeak NG through `phonemizer-fork` (both GPL-3.0), which
  `npm run setup` installs into `voice/.venv` on your machine; nothing of theirs is in this repo
  or in the videos. The model downloads from Hugging Face the first time it speaks (~330 MB).
  Every line is read in the voice `af_heart`, and so is every card. To try another voice, change
  `voice.name` (`af_bella`, `am_michael`, `bf_emma`, and more) or `voice.speed`. Names the voice
  says wrong go in `voice/pronunciations.json`, shared by every video in the repo.
- **The music** is a bed from the shared catalogue, `public/music/catalogue.json`, by its name:
  `"music": "carefree"`, "Carefree" by Kevin MacLeod (incompetech.com), licensed CC BY 4.0: free to
  use with the credit, which the end card shows and the voice-over script repeats. `npm run setup`
  downloads every bed and evens it to -20 LUFS; the tutorials mix it at -27 LUFS between lines,
  9 dB lower whenever the voice speaks, under the voice at -16 LUFS. To leave the music out, remove
  `music`.

The voice's Python packages are listed in `voice/requirements.txt`; the line-by-line speaker the
recorder starts is `voice/line_server.py`.

## Write a video

Or by hand: copy a video of the same product (or
`tutorials/products/mensa-trainer/videos/learner-one-minute-tour.mts`, or
`tutorials/products/_template/videos/smoke.mts`) into `tutorials/products/<product>/videos/`, give
it a new `id`, take its account from the product (`import product from "../product.mts"`,
`product.accounts.user`), list its `chapters` (three to six topics, each with a one-line `intro`),
and write its `run`. The director, `d`:

| Call                                                        | What it does                                                                                                                    |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `d.card({ kicker, title, subtitle, say })`, `d.uncard()`    | Full-screen title card, with the topics listed; `uncard` fades back to the app. `say` is what the voice reads over it.          |
| `d.chapter("Your day")`                                     | Opens that topic: a pause, its card, then its label in the corner. Straight after the title card, the title card turns into it. |
| `d.say(text, async () => {...})`                            | One line of narration. The action runs while its caption is up.                                                                 |
| `d.highlight(target or [targets])`, `d.highlight(null)`     | Dims everything but the target(s), or lifts the dimming.                                                                        |
| `d.point(target)`, `d.click(target)`                        | Glides the pointer there (and clicks). Loading after a click is cut.                                                            |
| `d.click(target, { until })`                                | A click that leaves for another page: cut until `until` is on screen.                                                           |
| `d.type(target, text)`, `d.press("Escape")`, `d.scroll(dy)` | Typing at typing speed, a key, smooth scrolling.                                                                                |
| `d.pause(ms)`, `d.quiet()`, `d.hidePointer()`               | Hold the picture; take the caption down; hide the pointer.                                                                      |
| `d.has(locator)`, `d.box(target)`                           | Is it on screen now (for lines that depend on the day's data); where it is.                                                     |
| `d.offCamera(async () => {...})`                            | Do something the viewer should not see, then roll again.                                                                        |
| `d.signInAs(account)`                                       | Off camera, sign another sample account in and open the app as it, to show the same thing from another role.                    |
| `d.lapse([stretch, ...], [ms, ...], label)`                 | Fast-forwards a real wait (a live AI answer, a long export): each stretch is fitted into `ms` of film, with a "sped up" pill on screen. |

A video can also set `corner: "right"` to move the chapter label and the badge to the bottom
right, when what it shows is in the app's bottom-left corner, and `prepare(context)` to add routes
and scripts to the recording browser before the app opens: a stand-in for a service too slow to
film, say, or the self-test's whole page (`_selftest/videos/smoke.mts`).

A target is a Playwright locator, a `{ x, y }` point or a `{ x, y, width, height }` box.

### Rules for a good video

- **Leave the data as you found it.** Open a panel to show it, then close it, rather than sending
  a request. If a video has to change something, undo it at the end, so the next recording starts
  from the same place.
- **Keep it under five minutes:** about 600 words of narration. One idea per line, in plain words,
  and in the app's own terms, the names on its buttons and pages.
- **Check what the role can actually do** in the product's help docs (`docs` in its profile). An
  item that is greyed out for a role is not something to show that role doing.
- **Avoid `.first()` when an app keeps hidden copies** of a menu or button (in a closed mobile
  drawer, for example): the director picks the copy that is on screen, but only if it sees them all.
- **Unnamed buttons** (an icon-only ⋮ or ✕) are easiest to reach from a text next to them:
  `p.getByText("Your project").locator("xpath=following::button[1]")`. Count buttons only while
  nothing else is open.
- **Dates move.** "Today" is the real date, so write against whatever the sample data shows on the
  day ("your next deadline", "next week"), never fixed dates. Better still, date the sample data
  from today, as Mensa Trainer's demo profile does.
- **Same picture every time.** If the app draws anything at random, seed it in the profile (Mensa
  Trainer's `SEEDED_RANDOM`), so the stills and the film show the same thing.
- **One topic at a time.** End a topic where the next one can start: say where the next page is
  in the topic's last line, and click there in the next topic's first line, after its card.

## What the film hides

In every product, `record.mts` hides Tailwind's `screen: xl` debug label (shown when the app uses
`tailwindcss-debug-screens` in development) and Next.js's dev tools bubble (when the app runs on
`next dev`). Each product hides the rest of what its users never see, in its profile's `css`,
`hide` and `afterOpen`: banners, "loaded" toasts, first-visit pop-ups. Scrollbars are hidden too,
and the pointer is drawn by the film, not the system.

## Inside the engine

- `record.mts` loads the video and its product, signs in with the product's method
  (`lib/signin.mts`), and runs the video.
- `lib/product.mts` defines a product profile and reads its `.env` overrides; `lib/paths.mts` says
  where everything goes (all of it under the repo's `out/`).
- `lib/film.mts` takes Chromium's screencast frames and keeps them on a clock that only runs while
  the camera rolls; ffmpeg encodes them at the end.
- `lib/overlay.mts` draws the pointer, captions, labels, spotlight and cards inside the page, in a
  closed shadow root that page queries cannot see, in the product's brand colours.
- `lib/director.mts` is the API above; `lib/timeline.mts` writes the subtitles and the voice-over
  script.
- `lib/voice.mts` starts `voice/line_server.py` (the shared Kokoro voice, `voice/tts.py`) and
  caches every clip; `lib/soundtrack.mts` finds the music bed in the catalogue, mixes it with the
  narration and puts it into the MP4.
- `lib/redact.mts` masks session tokens and passwords in everything the commands print: Playwright's
  errors include the URL it was opening and the values it was typing.

Type-check with `npm run typecheck`. After changing `tutorials/lib/`, also run
`npm run tutorial:record -- _selftest/smoke`.

## Adding an app

The one real decision when adding an app is how the recorder signs in to it:

```mermaid
flowchart TD
  q{"How do people sign in<br/>to the app?"}
  q -- "its own email + password page" --> f["form<br/>the recorder fills it in;<br/>password from #lt;ID#gt;_PASSWORD"]
  q -- "single sign-on, MFA, magic link" --> s["saved-session<br/>sign in by hand once:<br/>npm run tutorial:login"]
  q -- "no sign-in, or everything<br/>is in the browser" --> n["none<br/>seed sample data in<br/>afterOpen if needed"]
```

The rest of its profile is filled in from the template; `/add-product` walks through it. See
[products/README.md](products/README.md).

## When something goes wrong

- `npm run doctor -- <product>` names what's missing and how to fix it.
- A run that stops leaves `out/tutorials/<product>/<video>/<video>-failure.png`: the screen at that
  moment. Usually a locator that no longer matches, or a panel still open from the line before.
- When asking someone for help, send the command, its last lines and the doctor's output. Never
  include a password, a token or anything from `out/auth/`.
