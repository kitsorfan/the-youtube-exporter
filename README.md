# The YouTube Exporter

_Developed and designed by Kitsos Orfanopoulos ([www.kitsorfan.com](https://www.kitsorfan.com))._

Make YouTube videos with an AI narrator that runs on your own machine. Two kinds:

- **Screen tutorials** (`tutorials/`): a Playwright script drives your real web app in Chromium
  while the narrator explains it. Captions, a pointer, highlights and topic cards are drawn in the
  page; the narration sets the timing, so voice, captions and picture never drift apart. Out comes
  an MP4, `.srt` and `.vtt` captions, and a voice-over script.
- **Animated episodes** (`explainers/` + `channels/`): an episode is a JSON script. The narration is
  spoken, word-timed and cut into scenes; each picture (a map, a stat, a quote, a chart, archive
  footage, stick figures in an office) cuts in on a word of the narration. Remotion renders the
  16:9 video, a vertical Short and an Instagram cut, and writes the thumbnail and a ready-to-paste
  description with chapters, sources and credits. One command uploads it to YouTube.

Both share one voice ([Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), run locally),
one pronunciation list and one library of music beds. And both are built to be driven by
[Claude Code](https://claude.com/claude-code): you write a brief, Claude writes the script, you
review the stills, and only then is anything rendered.

This is everything learned making several channels this way (geopolitics briefings, a career
explainer with an animated professor, an office comedy) and narrated tutorials for web apps,
turned into one toolkit. The lessons are in [docs/](docs/README.md).

## How it works

```mermaid
flowchart LR
  idea["Brief or topic"] --> script["Script<br/><small>Claude Code + you</small>"]
  script --> voice["Narration<br/><small>Kokoro, local</small>"]
  voice --> stills["Stills<br/><small>one picture per line</small>"]
  stills --> review{"Review"}
  review -- "changes" --> script
  review -- "approved" --> render["Render<br/><small>Chromium + ffmpeg<br/>or Remotion</small>"]
  render --> kit["MP4 · captions<br/>thumbnail · description"]
  kit --> yt["YouTube"]
```

The narration is made first and sets the timing of everything else. Each line or scene is spoken
once and cached by its text, voice and pacing, so changing one line re-speaks only that line.
Review is cheap: stills take seconds, and nothing long is rendered until the stills look right.

## Quick start

You need **Node.js 22.18+**, **ffmpeg 5+** and **[uv](https://docs.astral.sh/uv/)** (it fetches the
Python 3.12 the voice needs). On Windows: `winget install OpenJS.NodeJS Gyan.FFmpeg astral-sh.uv`;
on macOS: `brew install node ffmpeg uv`.

```sh
git clone https://github.com/kitsorfan/the-youtube-exporter.git
cd the-youtube-exporter
npm install
npm run setup        # the voice (~2 GB with torch), Chromium, the music beds, sound effects, .env. Once.
npm run doctor       # checks every tool, with fixes for what fails
```

Then make one of each:

```sh
npm run tutorial:record -- _selftest/smoke     # a 25-second tutorial of a built-in page: no app needed
npm run episode:audio  -- example/ep01         # narrate the demo episode
npm run episode:render -- example/ep01 --draft # render it
```

The tutorial lands in `out/tutorials/_selftest/smoke/`, the episode in `out/episodes/example/`.

## Commands

| Command | What it does |
| --- | --- |
| `npm run setup` | One-time setup: voice environment, Chromium, music beds, sound effects, `.env`. Safe to re-run. |
| `npm run doctor [-- <product>]` | Checks the tools; with a product, also its app, accounts and sign-in. |
| `npm run typecheck` | Type-checks both engines. |
| **Tutorials** | [tutorials/README.md](tutorials/README.md) |
| `npm run tutorial:inspect -- <product> --as <role>` | A screen's accessibility tree and screenshot, for writing locators. |
| `npm run tutorial:login -- <product> --as <role>` | Sign in by hand once, for apps a script can't sign in to. |
| `npm run tutorial:stills -- <product>/<video>` | One picture per narration line, in seconds. Always first. |
| `npm run tutorial:record -- <product>/<video>` | The MP4, `.srt`, `.vtt` and voice-over script. |
| **Episodes** | [explainers/README.md](explainers/README.md) |
| `npm run episode:audio -- <channel>/<id>` | Speaks the narration and times every word (cached). |
| `npm run episode:still -- <channel>/<id> all --beats --sheet` | One PNG per picture and a contact sheet, for review. |
| `npm run episode:check` | Definition of done for every episode: audio fresh, media licensed, lengths, limits. |
| `npm run episode:audit -- <channel>/<id>` | Cue misses, short beats, caption overflow, guessed pronunciations. |
| `npm run episode:render -- <channel>/<id> [--draft]` | The MP4 and its description. A publish render refuses while a check fails. |
| `npm run episode:kit -- <channel>` | Channel art, and per episode the thumbnail, description and upload notes. |
| `npm run episode:upload -- <channel> [--dry]` | Uploads the next episode to YouTube (Data API). Once per channel: `-- <channel> auth`. |
| `npm run episode:studio` | Remotion Studio, to scrub through every channel's episodes (build their audio first). |

## With Claude Code

Open Claude Code in this folder. The skills in [.claude/skills/](.claude/skills/) carry the
workflow and the rules:

| Skill | For |
| --- | --- |
| `/make-tutorial <brief>` | A brief in `tutorials/briefs/` → a video script → stills to review → the recording. |
| `/add-product` | Set up a new web app to make tutorials of. |
| `/new-channel` | Design a channel: its bible, brand, voice, music and art. |
| `/write-episode` | A topic or brief → an episode script → narration → stills to review → the render. |
| `/publish` | Check, publish render, upload kit, upload, and what's left by hand. |

## What's where

```text
tutorials/            screen-tutorial engine (Playwright): record.mts, lib/, products/, briefs/
explainers/           animated-episode engine (Remotion): src/, scripts/
channels/<channel>/   a channel: channel.json, SERIES.md (its bible), episodes/, media.json
  example/            the demo channel: renders right after setup, no third-party media
voice/                the shared narrator: Kokoro, pronunciations.json, audio builders
public/               music beds (catalogue.json), sound effects, licensed media, generated audio
tools/                Python helpers: Wikimedia Commons fetcher, contact sheets, sound effects
docs/                 the knowledge: playbook, voice, media licensing, YouTube, new channels
out/                  everything generated (never committed)
```

## Licenses

The code is [MIT](LICENSE). What it makes uses:

- **The voice**: Kokoro-82M (Apache 2.0) through the `kokoro` and `misaki` packages; misaki can fall
  back to eSpeak NG (GPL-3.0) for unknown words. They are installed on your machine by
  `npm run setup`; nothing of theirs is in this repository, and the narration never leaves your
  machine. Say in your descriptions that the narration is an AI voice.
- **The music**: Kevin MacLeod's tracks from [incompetech.com](https://incompetech.com), CC BY 4.0:
  free to use with the credit, which the tools put on the end card or into the description.
- **Media you add**: only public domain, CC0 or CC BY, credited on screen and in the description.
  See [docs/MEDIA.md](docs/MEDIA.md).
