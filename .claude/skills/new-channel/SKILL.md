---
name: new-channel
description: Set up a new YouTube channel for the explainer engine, a folder under channels/ with its channel.json (name, brand colours and fonts, narrator voice, music, format targets, checks, YouTube settings), SERIES.md bible, media.json and uploads.json, and prove it with a first still, thumbnail and channel art. Use when the user wants another channel, a new brand or series, or to rebrand an existing channel.
---

# Set up a new channel

The design questions (audience, promise, tone, formats, look, voice) are in `docs/NEW-CHANNEL.md`;
every `channel.json` field is in `explainers/README.md` ("channel.json"). All commands run from the
repo root.

## Hard rules

- **Ask, don't invent, the identity.** The channel's name, handle, audience and promise come from the
  user. Propose options when asked, but never publish a name or handle the user has not chosen.
- **Never imitate an existing brand**: no other channel's name, logo, colours-and-name combination or
  catchphrases.
- **The engine stays generic.** A channel is data in `channels/<id>/`. Do not edit `explainers/src` to
  brand a channel; if a needed option is missing, say so and propose the engine change separately.
- **Secrets stay in `secrets/`.** Never print or commit a token.

## 1. Settle the basics with the user

Ask what you don't know (keep it to one round):

1. Name, tagline, handle, language.
2. What the videos explain, for whom, and how long (the formats: video, Short, Instagram).
3. Look: `terminal` (dark data look: maps, numbers, panels) or `cel` / `line` (cartoon). Mood for
   the terminal look: `dark` or `bright`.
4. Factual (sources required) or fiction/comedy (no sources)?

## 2. Create the folder

```
channels/<id>/            id = lowercase letters, digits, dashes
  channel.json
  SERIES.md
  media.json              {}
  uploads.json            {"uploads": {}}
  episodes/
```

Start from `channels/example/channel.json` and change:

- `name`, `tagline`, `handle`, `language`, `kicker` (the title card's small line).
- `look`, `mood`.
- `brand.colors`: at least `accent` and `accentDim` (one signal colour, readable on `bg`), and `bg`/`bg2`
  if the channel should not be night blue. `brand.fonts`: `title`, `body`, `mono` from `FONT_LIBRARY`
  in `explainers/src/theme.ts`; add `subsets` for non-Latin scripts. Translate `labels` for a channel
  not in English.
- `voice`: audition two or three Kokoro voices on a real line
  (`npm run episode:audio -- <channel>/<id> --voice=af_heart --speed=0.95` on a test episode), then set
  `narrator`, `speed`, `pacing`. `docs/VOICE.md` has the choices.
- `music`: a bed from `public/music/catalogue.json` that fits the mood (or `"none"`).
- `ask`, `formats` (word ranges and seconds per format), `checks` (`requireSources`: `true`, a list of
  looks, or leave out; `requireFactsAsOf`).
- `description`: `footer` lines, `aiVoice`, `mapNote`, `analysisNote`, `ascii` (Latin scripts only).
- `youtube`: `channelTitle` (exactly as on YouTube), `playlist`, `shortsPlaylist`, `categoryId`,
  `language`, `madeForKids`, `containsSyntheticMedia`.

Write `SERIES.md` from the skeleton in `docs/NEW-CHANNEL.md` with what the user told you; leave
`<placeholders>` for what is still open and list them in your report.

## 3. Prove it

Write a short first episode (the `write-episode` skill, or a two-scene test the user can delete), then:

```bash
npm run typecheck
npm run episode:audio -- <id>/<episode>
npm run episode:check -- <id>/all
npm run episode:still -- <id>/<episode> all --beats --sheet
npm run episode:kit -- <id>
```

Look at the stills, the thumbnail and `out/episodes/<id>/art/` (banner, avatar, watermark): the accent
readable, the name not cut off on the banner, the fonts loaded (a wrong font name fails loudly). Adjust
`channel.json` and repeat.

## 4. YouTube

If the user will upload from here, walk them through "Uploading to YouTube" in `explainers/README.md`:
the playlists exist in Studio, `secrets/youtube-client.json` is in place (one client for all channels),
then they run `npm run episode:upload -- <id> auth` themselves and pick the channel's account.
`npm run episode:upload -- <id> --dry` shows what is still missing.

## Report

The folder, the choices made, the open placeholders in SERIES.md, the paths of the stills and art to
look at, and anything the user still has to do (YouTube setup, a logo decision).
