---
name: write-episode
description: Write or revise an animated, narrated explainer episode (a JSON script in channels/<channel>/episodes/) and take it to a checked draft render, in the terminal data look or a cartoon look, as a video, YouTube Short or Instagram cut. Use when the user asks for a new episode, video, Short or cartoon for one of the channels, gives a topic or a brief for one, or sends feedback on an episode's script, stills or render.
---

# Write an episode

The argument is a channel and a topic or brief (`example "how tides work"`), or an existing episode
(`example/ep02`) with feedback. The reference for every field is `explainers/README.md`; how to write
for a voice is in `docs/PLAYBOOK.md` and `docs/VOICE.md`. All commands run from the repo root.

Stop and report at the two checkpoints (after the stills, after the draft) unless the user said to go
straight through.

## Hard rules

- **Facts need sources.** Every number, date and claim in a factual episode comes from a source you
  can name, with a URL, in `sources`; set `factsAsOf` to today. If you cannot verify something, leave
  it out or say so to the user. Never invent a statistic.
- **Quotes are exact.** A `quote` widget holds the speaker's own words, attributed with when. A
  paraphrase is never in quote marks.
- **No real people as drawings.** The cartoon cast is fictional. A real person appears only in a
  licensed photo (media.json), never as a stick figure or a caricature.
- **Every picture is licensed** in `channels/<channel>/media.json` before it is used (public domain,
  CC0, CC BY; `tools/fetch_commons.py` records it). Never CC BY-SA, never "found on the web".
- **No dates or episode numbers** on thumbnails or covers, no "episode 3" on screen.
- **The channel's bible wins.** Read `channels/<channel>/SERIES.md` first and follow its tone, formats
  and "Never" list. Record what the user decides in its direction log.
- Do not change the engine (`explainers/src`, `explainers/scripts`) to fix one episode. Fix the
  episode. Change the engine only when asked, then `npm run typecheck` and render a dev sheet.

## 1. Read

- `channels/<channel>/channel.json` (look, voice, formats' word targets, checks) and `SERIES.md`.
- One existing episode of the same look and format as a model (`channels/example/episodes/` has one
  of each: ep01 terminal video, ep01s Short, ep02 cel cartoon).
- For a revision: the episode, and the feedback. Change only what the feedback asks.

## 2. Write the script

Create `channels/<channel>/episodes/<id>-<slug>.json`. The next id follows the channel's last
(`ep03`); a Short of `ep03` is `ep03s` with `"parent": "ep03"`.

- **Narration first.** Write the scenes' `narration` as it will be heard: short sentences, one thought
  each, numbers as said. Hook in the first scene (the whole idea in two sentences), a `chapter` on each
  scene of a long video (3+), the `ask` at the end. Keep within the channel's `formats.<format>.words`.
- **`||` for a beat** where the picture should land with a pause.
- **Then the beats.** One picture idea per beat, each `cue`d on a word that is really in that
  scene's narration (the first beat needs none). A beat every 3-6 seconds; never under 0.8 s.
  Pick the widget that shows the sentence: a number -> `stat`, places -> `map`, a comparison ->
  `bars`/`versus`, steps -> `list`/`log`, a person's words -> `quote`. The last scene ends on an
  `endcard` with `holdSec` 2-3.
- **Cartoons**: `set`, `cast`/`props`/`notes` in the shorthand, `camera` on who is talking, `day` on the
  first scene. Dialogue scenes use `lines` (see README "Dialogue").
- **The rest**: `title` (under 70 characters reads best), `hook` (two lines), `tags`, `thumbnail` (a
  video needs one: 2-5 big words, one `*accented*`), `sources`, `factsAsOf`.

## 3. Audio and checks

```bash
npm run episode:audio -- <channel>/<id>
npm run episode:check -- <channel>/<id>
npm run episode:audit -- <channel>/<id>
```

Fix every `X`. For warnings: words outside the target -> trim or extend the narration; runtime over
target -> cut. From the audit: a `cue-miss` means the cue word is not in the narration (fix the cue);
`caption-overflow` -> shorter words in that line; words Kokoro guessed -> if it says one wrong,
rewrite the word or add it to `voice/pronunciations.json` (shared by every channel: tell the user).
Re-run `episode:audio` after any narration change; it rebuilds only what changed.

## 4. Stills (checkpoint)

```bash
npm run episode:still -- <channel>/<id> all --beats --sheet
```

Open `out/episodes/<channel>/stills/<id>-sheet.png` and the single stills, and look: text cut off or
overlapping, an empty frame, a widget too dense, a cast member out of frame, a map focused on the wrong
place. Fix and repeat. Then `npm run episode:still -- thumb-<channel>-<id>` and look at the thumbnail.
Report to the user with the sheet's path.

## 5. Draft (checkpoint)

```bash
npm run episode:render -- <channel>/<id> --draft
```

The draft lands in the upload folder's `drafts/`. Extract a few frames with ffmpeg if you need to
check motion (`ffmpeg -ss 12 -i <mp4> -frames:v 1 out.png`). Report the path, the runtime, and what you
were unsure about (facts you could not fully verify, pictures you left out).

## 6. When the user approves

Hand over to the `publish` skill (final render, kit, upload), and add the episode to `SERIES.md`'s
"Episodes" with its editorial choices.
