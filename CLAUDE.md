# The YouTube Exporter

Developed and designed by Kitsos Orfanopoulos (www.kitsorfan.com). Keep this credit at the top of
README.md and in package.json's `author` when you change them.

A toolkit for YouTube videos with a local AI narrator (Kokoro). Two pipelines share one voice, one
pronunciation list and one music catalogue:

- **Screen tutorials** (`tutorials/`): a Playwright script films a real running web app and narrates
  it. Guide: [tutorials/README.md](tutorials/README.md). Skills: `/make-tutorial`, `/add-product`.
- **Animated episodes** (`explainers/` engine, `channels/<channel>/` content): an episode JSON is
  narrated, word-timed and rendered by Remotion into a 16:9 video, a Short or an Instagram video,
  with its thumbnail, description and upload. Reference: [explainers/README.md](explainers/README.md).
  Skills: `/new-channel`, `/write-episode`, `/publish`.

The craft (hooks, lengths, writing for the voice, pacing, sound, thumbnails, licensing, YouTube
setup) is in [docs/](docs/README.md). Read [docs/PLAYBOOK.md](docs/PLAYBOOK.md) before writing any
narration.

## Commands

```sh
npm run setup                                   # once: voice env, Chromium, music beds, sound effects, .env
npm run doctor [-- <product>]                   # tools; with a product, its app, accounts and sign-in
npm run typecheck                               # both engines and the root scripts

npm run tutorial:inspect -- <product> --as <role> --path /x   # accessibility tree + screenshot, for locators
npm run tutorial:login   -- <product> --as <role>             # saved-session products: sign in by hand once
npm run tutorial:stills  -- <product>/<video>                 # a picture per narration line, in seconds
npm run tutorial:record  -- <product>/<video>                 # MP4 + .srt + .vtt + voice-over script
npm run tutorial:record  -- _selftest/smoke                   # checks the toolchain with no app

npm run episode:audio  -- <channel>/<id>        # Kokoro narration + word timings (cached by hash)
npm run episode:check                           # definition of done for every episode
npm run episode:audit  -- <channel>/<id>        # cue misses, short beats, caption overflow, pronunciations
npm run episode:still  -- <channel>/<id> all --beats --sheet   # one PNG per beat + a contact sheet
npm run episode:render -- <channel>/<id> --draft       # draft MP4 (DRAFT badge); without --draft: publish
npm run episode:kit    -- <channel>              # channel art + thumbnail, description, upload.md per episode
npm run episode:upload -- <channel> --dry       # what would be uploaded next, with its checks
npm run episode:upload -- <channel> auth        # once per channel: sign in to its YouTube account
npm run episode:studio                          # Remotion Studio
```

Episodes are `<channel>/<id>`, `<channel>/all` or `all`; tutorials are `<product>/<video>`. A bare id
works when only one channel or product has it. Remotion composition ids are `<channel>-<id>`.

## Hard rules

- **Look before you film.** Always run stills (`tutorial:stills`, `episode:still ... --beats`) and
  open the PNGs: every caption matches its picture, nothing overflows, the highlight is on the right
  thing. Only then record or render.
- **Sample data only, in tutorials.** Each person records against their own local data and uses the
  product's sample accounts. If a still shows what looks like a real person's data, stop and say so.
- **Passwords never go in a file**: not `.env`, a script, a commit or memory. Tutorials read
  `<PRODUCT>_PASSWORD` or `TUTORIAL_PASSWORD` from the environment, and you only see variables set
  before Claude Code started. If one is missing, say so once and stop; never ask for it in chat.
  Saved sessions (`out/auth/`) and YouTube credentials (`secrets/`) are secrets too: never print,
  copy or commit them.
- **Leave the app's data as you found it**, and show only what the role can really do.
- **Every fact sourced, every quote exact.** Episodes list `sources`; quotes are exact public
  statements with who and when; analysis is marked as analysis. Real people appear only in licensed
  photos, never as drawn characters.
- **Media: public domain, CC0 or CC BY only** (never CC BY-SA), fetched with
  `tools/fetch_commons.py` or recorded by hand in the channel's `media.json`, credited on screen and
  in the description. `episode:check` blocks a publish render otherwise.
- **Write for the voice**: no acronyms in narration, clock times in words, commas where the voice
  should breathe, no `[word](/phonemes/)` markup. Pronunciation fixes go in
  `voice/pronunciations.json`; changing it marks every episode's audio stale.
- **Engines stay generic.** A product's differences go in `tutorials/products/<id>/product.mts`, a
  channel's in `channels/<id>/channel.json`; never a product's or channel's name, URL, colour or rule
  in `tutorials/lib/`, `tutorials/record.mts` or `explainers/src/`. After changing an engine, run
  `npm run typecheck` and its smoke test (`tutorial:record -- _selftest/smoke`, or a draft render of
  `example/ep01`).
- **Uploading is the owner's call.** Run `episode:upload -- <channel> --dry` and show the plan; upload
  only when asked. End screens and the pinned comment are done by hand in YouTube Studio.

## Where things are

- `tutorials/`: `record.mts`, `inspect.mts`, `login.mts`, `lib/` (the director API in
  `lib/director.mts`), `products/<id>/` (profile + `videos/*.mts`), `briefs/`, `soundtrack.json`.
  Runs on Node's built-in TypeScript: erasable syntax only (no enums, parameter properties or
  namespaces).
- `explainers/`: `src/` (compositions, widgets, stage, captions; the channel's brand is applied per
  composition by `applyBrand`; channels and episodes are found automatically, no registry to edit),
  `scripts/` (one per `episode:*` command, shared helpers in `scripts/lib.mjs`), `remotion.config.js`.
- `channels/<id>/`: `channel.json`, `SERIES.md` (the bible: read it before writing an episode),
  `episodes/<id>-<slug>.json`, `media.json`, `uploads.json`. `channels/example/` is the demo.
- `voice/`: `tts.py` (Kokoro, pacing, pronunciations), `align.py` (word timings), `build_audio.py`
  (episodes), `line_server.py` (tutorials), `pronunciations.json`, `voices.json` + `voices.py`
  (characters' voices in dialogue; Pocket TTS in the optional `voice/.venv-voices`, else Kokoro).
  Python 3.12 in `voice/.venv`.
- `public/`: `music/catalogue.json` (the beds; mp3s fetched by setup), `sfx/`, `media/<channel>/`,
  `audio/` (generated).
- `tools/`: `fetch_commons.py`, `contact_sheet.py`, `make_sfx.py`.
- `out/`: everything generated: `out/tutorials/`, `out/episodes/<channel>/`, `out/auth/`,
  `out/voice-cache/`. Never committed.

## Git

Personal project: commit with the repository's local identity (`git config user.email` must be the
GitHub no-reply address, not a work email). Conventional Commits, scoped by area or episode
(`feat(widgets): ...`, `fix(tutorials): ...`, `docs(example/ep01): ...`). Never commit `out/`,
generated audio, music mp3s, `.env`, `secrets/` or `out/auth/`. See [docs/WORKFLOW.md](docs/WORKFLOW.md).
