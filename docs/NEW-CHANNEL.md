# Designing a new channel

A channel here is a folder, `channels/<id>/`: `channel.json` for what the engine needs (brand, voice,
music, targets, YouTube settings; fields in [explainers/README.md](../explainers/README.md)),
`SERIES.md` for everything a writer needs (the series bible), `episodes/`, and `media.json` for the
credits. With Claude Code, `/new-channel` walks you through it.

Settle the questions below before the first episode, write the answers in `SERIES.md`, then make a
pilot. Expect the pilot to change the plan: all three of the author's channels changed course after
their first episodes ([worked examples](#worked-examples)).

## The questions to settle

1. **Audience.** Who, specifically? "A curious general audience, teens to adults, people thinking about
   careers." "Office workers who send jokes to their coworkers." A vague audience gives vague videos.
2. **Promise and tagline.** What does every video give the viewer, in one line? *Read the signals
   before the shock.* *Surviving modern work, one day at a time.* A name with a story helps:
   *corporatation* (noun), "the slow process by which a small team that builds things becomes a big
   company that schedules things." Check the handle, the domain and the trademark databases (USPTO,
   EUIPO) before you fall in love with a name.
3. **Tone.** Sober or deadpan or friendly? Who is "you" in the narration? What is never in it (jokes on a
   serious channel; winking at the camera on a deadpan one)?
4. **Format and length.** Which formats (long video, Short, Instagram video, reel), how many words each,
   and the outline: a table of parts with words per part ([PLAYBOOK.md](PLAYBOOK.md#1-choose-the-format-and-the-length)).
5. **Look.** One background colour, one accent colour, two fonts, the backgrounds, one recurring shot,
   how numbers, maps and people appear. A reference image says more than a paragraph. Try it on stills
   before you write ten scripts.
6. **Voice.** Which Kokoro voice, at what speed, with which pacing preset; the opening line and the
   sign-off. Audition it on a real line ([VOICE.md](VOICE.md#auditioning)).
7. **Music and sound.** A bed per format, and whether there are sound effects at all
   ([PLAYBOOK.md](PLAYBOOK.md#8-sound)).
8. **What is on screen.** Licensed photos and archive footage, widgets drawn in code, a mascot, a
   fictional cast, app screens? Whose faces may appear ([MEDIA.md](MEDIA.md#faces-of-real-people))?
9. **Editorial standards.** How claims are sourced, how quotes are handled, how analysis is marked, how
   maps treat disputed land, what happens when news overtakes a video
   ([PLAYBOOK.md](PLAYBOOK.md#11-accuracy-and-fairness)).
10. **What you will never do.** Write the list. "No mockery of anyone's looks." "No brand names." "No
    photos of real faces." "No episode numbers." "No 'next time'."
11. **Rhythm and platforms.** How often, on which day, and where first: YouTube, or Instagram and TikTok.

## The series bible

Copy this skeleton into `channels/<id>/SERIES.md` and fill it in. Keep it current: it is what you, a
collaborator and Claude Code read before writing an episode.

```markdown
# <Channel>: series bible

**<Channel>** (noun): <the definition, or the story of the name>.
<One paragraph: what the channel does, and for whom.>

Tagline: *<tagline>*. Sign-off: *<the last line of every video>*.

## Audience

## Promise

## Tone

- <register, person, sentence length>
- <what is never in it>

## Formats

### The long video

| Part | Content | Words |
| --- | --- | --- |
| Hook (first 20 s) | <the pitch, before the title card> | 45-60 |
| Title card + promise | <one line saying what the video answers> | 8-15 |
| <part> | <content> | <words> |
| Close | <lesson, sign-off, one question, end card> | <words> |

About <N> words, about <N> minutes at the house pace, about <N> pictures.

### The Short

### The Instagram video

## Look

- Colours: <background>, <one accent>. Fonts: <titles>, <data or body>.
- Backgrounds and the recurring shot.
- How numbers, maps, people and quotes appear.

## Voice and sound

- Voice <id> at speed <n>, pacing preset <name>.
- Opening line, sign-off, catchphrases.
- Music bed per format; sound effects (or none).

## Editorial standards

- Sources, quotes, fact and analysis, faces, maps, previews.

## Never

- <the list>

## Direction log

Every round of feedback, dated, and what changed because of it.

- YYYY-MM-DD: "<what was asked>". <What changed.>

## Episodes

### <id> <Title> (facts as of YYYY-MM-DD)

<The story in one paragraph, beat by beat.>

Editorial choices: <what changed from the brief and why; what was not used and why; the pictures and
their licenses>.
```

The **direction log** and the per-episode **editorial choices** are the two sections that paid off
most: they record why the channel looks and sounds the way it does, and why a claim was worded the way
it was.

## Worked examples

### Resilience Monitor: geopolitics briefings

**Concept.** Narrated briefings on great-power politics, defence, energy and the economy. *Resilience*
is the ability to absorb a shock and keep going; the channel reads the signals so the viewer is not
surprised by the shock. Sober and precise: short declarative sentences, the weight in the facts, not
the adjectives. Second person only where it connects to the viewer's life ("Your fuel passes through
the Strait of Hormuz.").

**Look.** A dark "monitoring terminal": deep navy, one amber signal colour, slate wireframes, Inter for
titles and JetBrains Mono for data, a short glitch on every cut, scanlines, captions on navy glass with
the spoken word in amber. Most pictures are drawn in code: maps with each power in a fixed colour, a
wireframe globe, a file card per player, typed fact panels, quote cards, three scenario cards, bars and
stats. Archive footage is framed as a monitored feed. A brighter mood (glows in flag colours, photos in
their own colours, a brighter bed) serves explainers that shouldn't feel gloomy; the dark one stays
for war and crisis.

**Voice and music.** `am_michael` at 0.9 with the slow preset, about 130 words a minute. A suspense bed
(synth drone and percussion) that swells in the pauses; a brighter one for the bright mood; a third for
the Instagram versions. Typing sounds on some fact panels and nothing else.

**What changed after the first episodes.**

- **Shorter:** from 6:30–8:20 to about 4 minutes (400–600 words), whole sections cut.
- **Hookier:** the whole pitch in the first 20 seconds, then a faster hook scene before "This is
  Resilience Monitor."
- **More formats:** a Short with every briefing, then an Instagram video that tells the whole story on
  its own, with its own music.
- **Sparser sound:** effects on every event were too much; only typing on the key panels stayed.
- **House rules from review:** no episode numbers on screen, no dates on thumbnails, numbers in digits
  so the captions show digits, commas placed for the voice.
- **Real voices:** later episodes cut soundbites from public-domain hearing recordings, with the
  narrator only between them.
- **Topic choice:** the stories that travelled furthest had leaders' faces, a yes-or-no world question
  and the week's news; later topics were picked to match.
- **Briefs from someone else** (facts, outline, sources) are followed, but every number is checked
  against its source, and each change is recorded in the episode's editorial choices.

### Corporatation: office comedy

**Concept.** A comedy channel that roasts modern corporate life in the format of stick-figure survival
videos: "What if your startup became corporate? 100 Days Survival." A "What if...?" cold open, a title
card, then day by day, with a survival HUD of stats that only get worse, and a twist at the end. The
narration is a deadpan survival guide in the second person: it treats a reply-all storm like a
heatwave and never winks. The company has no name; the cast recurs like a sitcom's (you, a designer
friend, an eager intern, the executive from a 40,000-person company, Human Resources). Roast systems,
not people. The sign-off: "Would you survive? Tell us in the comments. See you next quarter."

**Look.** First, line-art stick figures. Then, from a reference image, a painted "cel" look:
one-point-perspective office sets with ceiling lights and cubicle rows, thick outlines and flat shaded
fills, a rounded title face, and a recurring close-up of you behind a front-facing desk, buried in
binders and paper.

**Voice and music.** `am_michael`, liked from the start. A deadpan elevator-jazz bed.

**What changed after the first episodes.**

- **Slower:** season 1 ran at about 170 words a minute; speed 0.9 and longer pauses brought it to 130.
- **More pictures:** a new picture for every sentence, often more; the rewritten first episode has 147
  in 8 minutes.
- **Standalone:** no episode mentions, no "next time", no next title on the end card.
- **Relatable:** in-joke and pun names were dropped for ordinary ones.
- **One story per video:** a continuous thread with cause, effect and callbacks, instead of a list of
  gags.
- **No acronyms**, in narration or on screen, after the voice read "IT" as "it".
- **Then the focus moved to vertical reels, Instagram first, and the characters went.** The stick
  figures, then chunky 3D toy characters with synthesized dialogue, were rejected: the graphics, the
  dialogue and the slow pace. The reels have no characters and no voices. Each joke plays out on one
  screen of office life (a chat, a lock screen filling with mail, a calendar, a post on the work social
  network), drawn pixel-perfect in code: a hook line, messages popping in with sound effects, the music
  cut before the punchline, a zoom on it, one callback, the outro. Code draws app screens perfectly;
  that is where the quality came from.
- **Reel length:** first 14–24 s, then 20–40 s ("a bit slower to catch up"), and stories in chapters of
  50–90 s, with a middle (a side plot, a fake fix) rather than a jump to the punchline.
- The long episodes were never uploaded.

### Vocatorium: careers, with Professor Voc

**Concept.** "The place of callings." Professor Voc, a friendly, slightly nerdy alarm clock with round
glasses and a bow tie, "clocks in" to a different job each episode: where its name comes from, its
history on a timeline, a day in the life hour by hour, the kinds of the job, three myths, the education
path, the salary, and a "Will AI replace this job?" meter given as his opinion. For a curious general
audience, teens to adults. 8–10 minutes. The mascot is an original character, not based on any
existing one.

**Look.** Flat, rounded and friendly: warm cream background, navy text, one accent colour per job, which
is also the thumbnail background (so the mascot's red case must stand out against it). Everything is
drawn in code: the mascot, his outfit for each job, the icons, the history drawings. Archive photos of
artifacts, manuscripts and buildings from Commons, never faces.

**Voice and music.** First a blend, `am_fenrir,bm_fable` at 0.9; from the third episode `am_fenrir`
alone at 1.0 with `clauses` off. `af_heart` was tried and turned down: Professor Voc is male. The
music: a light ukulele bed, no effects.

**What changed after the first episodes.**

- **The history became the core:** viewers liked it most, so it grew to 10–12 stops, about half the
  narration.
- **The quiz was dropped**, and so was the spoken "Tick-tock!" at the top, which sounded robotic. The
  sign-off "Tick-tock, see you soon!" stayed.
- **Real music:** the self-synthesized placeholder bed and effects sounded cheap; a CC BY track and no
  effects replaced them.
- **Sentence by sentence:** one Kokoro pass per scene was tried and turned down.
- **Teasers are promises:** the outro teased the next job, and three times the next episode was a
  different one. Standalone endings avoid that.
- **No faces, not even painted portraits**; captions say honestly what a picture is ("a later copy").

## What the three have in common

- The first episodes are the real design review. Make pace, voice, look and length settings, so a change
  is an edit, not a rewrite.
- Slow narration, a picture per sentence, a hook before the title card, standalone videos.
- Every fact sourced, every picture licensed and credited, every video different from the last.
