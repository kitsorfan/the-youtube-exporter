---
name: publish
description: Take an approved explainer episode from its JSON to YouTube, with the final checks, the publish render with loudness mastering and description, the thumbnail and upload kit, a dry run and the upload through the YouTube Data API, scheduled or immediate. Use when the user says an episode is approved or ready, asks to render the final version, make the kit or thumbnail, upload, schedule or publish an episode or Short, or to set up YouTube uploading for a channel.
---

# Publish an episode

The argument is an episode (`<channel>/<id>`), optionally with a time (`--at=2026-12-20T17:00`).
Everything about the upload is in `explainers/README.md` ("Uploading to YouTube"); channel-level
advice in `docs/YOUTUBE.md`. All commands run from the repo root.

## Hard rules

- **Only what the user approved.** Publish an episode only after the user has said so in this
  conversation; a scheduled or private upload counts as publishing. When in doubt, stop after the dry
  run and ask.
- **Never print, copy or commit secrets** (`secrets/youtube-client.json`, `secrets/youtube-token-*.json`).
  The OAuth sign-in is the user's to do: tell them the command, do not run `auth` yourself unless they
  ask and are at the keyboard to pick the account.
- **Never bypass a blocking check.** Fix the episode instead. `--sources-later` only when the user
  explicitly says they will add the sources by hand.
- Do not run `--force` (a second upload of the same episode) unless the user asks for it.

## 1. Final checks

```bash
npm run episode:check -- <channel>/<id>
npm run episode:audit -- <channel>/<id>
```

Every `X` fixed; warnings read and either fixed or accepted by the user. If the audio is stale, run
`npm run episode:audio -- <channel>/<id>` first.

## 2. Publish render

```bash
npm run episode:render -- <channel>/<id>
```

This writes `out/episodes/<channel>/<day>/<id>-<slug>/<id>-<slug>.mp4` (mastered to -16 LUFS) and
`<id>-description.txt`. Read the description: hook, ask, chapters with sensible times, sources with
URLs, credits for every photo and the music, the AI-voice line. Spot-check the video: ffprobe for
duration and streams, and two or three frames
(`ffmpeg -ss <sec> -i <mp4> -frames:v 1 <png>`), especially the end card.

## 3. Kit

```bash
npm run episode:kit -- <channel>/<id>
```

Look at `<id>-thumbnail.jpg` (readable at phone size, no date or number) and read `<id>-upload.md`
(title, tags, settings, the comment to pin). A Short's kit lands in its parent's folder.

## 4. Dry run

```bash
npm run episode:upload -- <channel>/<id> --dry
```

It prints the plan (title, sizes, settings, playlist, visibility) and a "fix" list. Setup items
(`secrets/youtube-client.json` missing, not signed in for this channel) are the user's to do: point
them to the one-time setup in `explainers/README.md`. Other items: fix and repeat.

## 5. Upload (with the user's go-ahead)

```bash
npm run episode:upload -- <channel>/<id>                       # public now
npm run episode:upload -- <channel>/<id> --at=2026-12-20T17:00 # scheduled, local time
npm run episode:upload -- <channel>/<id> --private
```

It uploads, sets the thumbnail and playlist, and records the video in `channels/<channel>/uploads.json`.
Then:

- Tell the user what is left by hand in YouTube Studio (the script prints it): the end screen (a
  Short: the related video) and pinning the comment.
- A Short of this video: run `node explainers/scripts/describe.mjs <channel>/<short>` so its
  description links the parent, then publish the Short the same way.
- Add the URL to SERIES.md's episode entry if the channel keeps one there.

## Report

The video URL (or the scheduled time), the files in the upload folder, `uploads.json` changed (to
commit), and the manual steps left.
