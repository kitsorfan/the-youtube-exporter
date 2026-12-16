# Editing a filmed talk

Lessons from turning one camera's recording of an evening talk (an introduction, a talk with slides,
questions from the audience) into videos for YouTube. This repository has no talk-editing pipeline;
this page is the method, with the tools that did the work, so you can build or run it again.

## What to deliver

| File | What it is |
| --- | --- |
| The full version | The whole evening, with an intro card and an outro card |
| The highlights | About 5 minutes of the best moments, fully captioned |
| `.srt` for each | The captions, to upload to YouTube and to proofread |
| A text file for each | Title, description and chapters, ready to paste |

The highlights are what most people will watch; the full version is the record.

## Sound first

A room recording sounds distant and echoey. Fix the voice before you cut anything.

1. **AI speech enhancement** (DeepFilterNet worked well) removes room noise and echo tails. Run it in
   its own Python environment if its dependencies clash with the rest.
2. **Blend the original back in where the enhancer goes too far.** It also removes distant voices: the
   audience's questions, the speaker turned towards the screen. On each transcribed word that it would
   cut by more than 12 dB, mix the original back in; elsewhere, cap the suppression at about 24 dB.
3. **An ffmpeg chain for the rest:** a rumble cut, an EQ for presence, levelling, compression,
   de-essing.
4. **Make two or three versions** (a clear EQ and a warmer one, for example) and let whoever owns the
   video choose by ear.

**Loudness:** about -14 LUFS (YouTube's playback level) keeping the voice's natural dynamics, with a
limiter for safety, and the intro and outro music about 10 LU under the voice. Louder masters were
compared: about -10 LUFS was still clean; about -7 LUFS crackled on laptop speakers. Compare variants on
the highlights, not on the full evening.

## Captions

- **Transcribe with Whisper** (`large-v3-turbo` for the whole recording, `large-v3` on the highlight
  windows). Room recordings, and languages other than English, are where it is weakest: read every
  caption through once.
- **Known texts come from the text, not the transcript.** Readings and quotations shown on the slides
  were aligned word by word against Whisper's timings, and set in a different typeface (a serif) so
  viewers can see they are quotations.
- **Keep the captions as data:** a list of source time ranges and the words spoken in each. Fixing a
  caption is an edit to that list and a re-render of the pieces that changed.

## Picture

- **Show the slides as images, not the filmed projector.** Export the deck to images (with its fonts
  installed for the export) and use a few layouts: the wide room, the speaker with the screen, a medium
  shot of the speaker, the slide with the speaker in a small frame, the slide full screen (still or with
  a slow push-in).
- **A grade and a light** help a dim hall: a warm key light on the speaker, the room falling off into
  darkness.
- **Lower thirds** name the speaker and the parts of the evening.
- **Intro and outro cards** built from the deck's own artwork and typefaces tie the video to the talk.

## The edit as data

Keep the plan in files: the slide timings, the clips of the highlights, the lower thirds, the captions.
Render in pieces and cache them, so a corrected caption re-renders seconds of video, not the evening.
A new voice track only needs a new mux.

## Permissions and credits

- Publish only with the speaker's and the organiser's agreement. Audience members asking questions
  didn't sign up to be on YouTube: keep their faces out of the picture, or ask them.
- Music, fonts and pictures follow the same rules as everything else here ([MEDIA.md](MEDIA.md)). The
  fonts used (EB Garamond, Fira Sans) are under the SIL Open Font License; keep the license files with
  them.
