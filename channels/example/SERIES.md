# Example Explainers: series bible

**Example Explainers** is the demo channel of this repo. It shows both looks the engine draws, so a new
channel has something working to copy: short factual explainers in the dark data look ("terminal"), and
a short office cartoon ("cel"). Replace this file with your own channel's bible
([docs/NEW-CHANNEL.md](../../docs/NEW-CHANNEL.md)).

Tagline: *How things work, in about a minute.* Sign-off: *the question for the comments* (`ask`).

## Audience

Curious adults who want one idea explained well in a minute, on a phone, often with the sound off
(captions are always on).

## Promise

One question per video, answered plainly, with every fact sourced in the description.

## Tone

- Plain, calm, second person ("you write a script"). Short sentences: a line is one thought.
- Facts stated as facts, analysis marked as analysis. No hype, no "you won't believe".
- The cartoon is deadpan: the narrator says less than the picture shows.

## Formats

### The long video (`format: "video"`, 1920x1080)

| Part | Content | Words |
| --- | --- | --- |
| Hook (first 10 s) | The whole idea in two sentences, before any title | 20-30 |
| Body (2-3 chapters) | One chapter per step of the answer, each with one picture idea | 40-60 each |
| Close | The takeaway in one line, then the question for the comments, end card | 15-25 |

About 120-200 words, 45-75 seconds at speed 0.9, about 10 beats. channel.json `formats.video`:
`words [50, 220]`, `targetSec 75`.

### The Short (`format: "short"`, 1080x1920)

The long video's idea in two scenes: the claim, the proof, the question. 50-130 words, 60 seconds or
less. It names its long video in `parent`; the description links it once that video has a `youtube` URL.

### The cartoon (`look: "cel"`)

20-40 seconds, one situation, three or four lines of dialogue, a day card, a twist in the last line.
Fictional office, fictional people; no sources needed (`checks.requireSources: ["terminal"]`).

### The Instagram video

Not used yet. When it is: a vertical video that stands alone (no "link below"), 120-300 words, at most
150 seconds, a caption with five hashtags.

## Look

- Colours: night-blue background, one teal accent (`#2EC4B6`), gold for warnings. Fonts: Space Grotesk
  (titles), Inter (body), JetBrains Mono (data).
- Data look: the grid set, panels and maps; one picture idea per beat; the globe on the thumbnail.
- Numbers count up in a `stat`; places are a `map` with a few lit regions; a quote is exact and
  attributed, with a year.
- Cartoon: cel sets (meeting room), the stock cast (greg, priya, kevin), red marker notes for the joke.

## Voice and sound

- Narrator `am_michael` at speed 0.9, no clause pauses, 0.6 s between sentences (channel.json `voice`).
- `||` in narration is a beat: a longer pause where the picture changes.
- Music: `investigations` for explainers, `elevator` for the cartoon. Sound effects: only typing on
  log panels.

## Editorial standards

- Every number and quote has a source with a URL; `factsAsOf` dates the check.
- Quotes are word for word, or they are not in quote marks.
- No real people drawn as cartoons; real faces only in licensed photos (media.json).
- No episode numbers or dates on thumbnails.

## Never

- Invented statistics, paraphrases in quote marks, a real person as a cartoon character.
- Music or pictures without a licence entry.

## Direction log

Every round of feedback, dated, and what changed because of it.

- YYYY-MM-DD: "<what was asked>". <What changed.>

## Episodes

### ep01 How a Text File Becomes a Finished Video (facts as of 2026-12-16)

The hook says the whole video came from one text file. Then the voice (Kokoro, a count-up of its 82
million parameters, a globe: it runs anywhere), the pictures (a log of beats, a map, bars, an exact
quote), and the close (a checklist, the question). About 55 seconds.

Editorial choices: the parameter count and the quote come from the sources listed in the episode; the
quote is McLuhan's own wording, dated 1964.

### ep01s One text file in, one finished video out (Short of ep01)

The same idea in two scenes and 25 seconds, ending on the question.

### ep02 The Meeting About the Meeting

Monday, 9 a.m.: Greg calls a quick sync about the last sync; by noon the sync has a pre-sync. About 27
seconds. The cast are the engine's stock characters; their lines use the Kokoro fallback voices unless
the optional character-voice environment is installed (explainers/README.md, "Dialogue").
