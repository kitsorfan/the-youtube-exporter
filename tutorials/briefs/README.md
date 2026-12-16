# Asking for a tutorial video

A brief is one page that says what a video should teach. You (or whoever wants the video) write
it; Claude Code turns it into a script for the recorder, which films the real app, narrates it with
an AI voice and adds captions. The person who asked for the video checks it twice before it's
final: once as stills, once as the film. It works for any web app set up as a
[product](../products/README.md).

## 1. Write the brief

Copy [TEMPLATE.md](TEMPLATE.md) into this folder, name it after the video
(`user-inviting-a-teammate.md`), and fill it in.
[examples/learner-one-minute-tour.md](examples/learner-one-minute-tour.md) is the brief behind a
finished video, [mensa-trainer/learner-one-minute-tour](../products/mensa-trainer/videos/learner-one-minute-tour.mts),
if you want to see what a good one looks like and how it becomes a script.

What makes a brief work:

- **One app, one audience, one role.** A video for new users shows a new user's screen. Admins get
  their own video.
- **Three to six topics.** Each gets a title card, so viewers always know where they are. A
  one-minute teaser can have fewer.
- **Say what to show and what to remember**, not the exact words. The narration is written from
  your brief and approved line by line. Put a line in quotes only if it must be said exactly.
- **Five minutes at most**, which is about 600 spoken words. One task per video is better than five.
- **Use the app's own words**: the names on its buttons and menus.

## 2. Hand it over

Keep the brief in `tutorials/briefs/`, next to the video made from it, and run
`/make-tutorial tutorials/briefs/<the-brief>.md` in Claude Code (see
[tutorials/README.md](../README.md#make-a-video-from-a-brief-with-claude-code)).

## 3. Check the stills (first review)

Before anything is filmed, there is a folder of pictures: **one per narration line**, with the
caption on screen and the part of the app it talks about highlighted. This is the moment to change
words, reorder, or cut. Reply with the picture numbers and what to change ("07: say 'workspace',
not 'project'"). Changes here cost minutes.

## 4. Check the video (final review)

| File                   | What it is                                                                   |
| ---------------------- | ---------------------------------------------------------------------------- |
| `<name>.mp4`           | The video: 1080p, AI narration, light background music, captions burnt in.   |
| `<name>.srt`, `.vtt`   | The captions as files, for YouTube and other players.                        |
| `<name>-voice-over.md` | The full script with timings, if someone wants to record a human voice-over. |

Small changes (a word, a sentence) are a re-record of a few minutes; the voice and captions follow
the new words automatically.

## Good to know

- **Everything on screen should be sample data.** Videos are recorded on demo accounts, and every
  video shows a "Demo · sample data" badge. When you check the stills, say so at once if you see a
  real person's name, email or anything else that isn't made up.
- **The voice is an AI voice** that runs on the recording machine: the narration isn't sent
  anywhere.
- **The AI assistant does see the app.** Claude Code reads the brief, the app's help pages, and
  screenshots of the screens it films, through Anthropic's service. That is one more reason
  everything on screen must be sample data.
- **The video shows what the app does today.** If the brief describes something the app can't do
  for that role, the answer is to change the brief (or the app), never to fake it on screen.
