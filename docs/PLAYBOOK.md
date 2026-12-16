# Playbook: what makes these videos work

These lessons come from three channels and a set of screen tutorials, all made with an AI narrator:

- **Resilience Monitor**, serious geopolitics briefings in a dark "monitoring terminal" look;
- **Corporatation**, office comedy, first as animated stick-figure stories, then as screen-based reels;
- **Vocatorium**, a careers channel where a cartoon mascot, Professor Voc, tells the history of one job
  per episode;
- **screen tutorials**, recorded from a real web app by a script.

Each rule says what to do and, briefly, why. The numbers are the ones that worked. The engines'
exact fields are in [explainers/README.md](../explainers/README.md) and
[tutorials/README.md](../tutorials/README.md); this page is about the craft.

**Contents:** [Format and length](#1-choose-the-format-and-the-length) ·
[The hook](#2-the-hook-the-first-20-seconds) · [Structure](#3-structure) · [Pictures](#4-pictures) ·
[Writing for the voice](#5-writing-narration-for-a-tts-voice) · [Pacing and pauses](#6-pacing-and-pauses) ·
[Captions](#7-captions) · [Sound](#8-sound) · [Thumbnails and titles](#9-thumbnails-and-titles) ·
[Descriptions](#10-description-chapters-tags-sources-credits) ·
[Accuracy and fairness](#11-accuracy-and-fairness) · [Tutorials](#12-screen-tutorials) ·
[The review loop](#13-the-review-loop) · [Checklist](#checklist-before-publishing)

## 1. Choose the format and the length

The word count is the length. At the house pace (about 130 words a minute, see
[VOICE.md](VOICE.md#pacing)) a video runs about *words ÷ 130* minutes, plus about 1.6 s for each `||`
pause and the holds at scene ends.

| Format | Frame | Words | Length | What it is |
| --- | --- | --- | --- | --- |
| Long video | 1920×1080 | 400–600 | about 4 min | One story, 5–7 scenes, chapters |
| YouTube Short | 1080×1920 | 70–140 | under 60 s | A preview that points to the long video |
| Instagram video | 1080×1920 | 200–300 | 2:30 at most | A story of its own, not a preview |
| Screen tutorial | 1920×1080 | about 600 at most | under 5 min | 3–6 topics in one app, for one role |
| Screen comedy reel | 1080×1920 | none (no narrator) | 20–40 s; a story in chapters 50–90 s | One joke on one app screen |

- **Shorter won.** The geopolitics briefings started at 6:30–8:20 and were cut to about 4 minutes. One
  essay went from 843 words and 6:53 to 524 words and about 4:15, with no new facts.
- **Cut whole sections, not words.** One history beat instead of three; each player in a few lines.
  Squeezing every sentence keeps the length and loses the rhythm.
- **Long only when the material carries it.** Eight minutes is YouTube's threshold for mid-roll ads,
  and the careers channel ran 8–10 minutes (1,500–1,750 words) because its history segment held up.
  Never pad to reach eight.
- **A tutorial over 5:00 loses lines, not speed.** Speeding up the voice makes it harder to follow.
- **A set per story.** A long video can come with a Short and an Instagram video, each with its own
  script and audio (see [YOUTUBE.md](YOUTUBE.md#shorts) and
  [YOUTUBE.md](YOUTUBE.md#instagram-reels)).

## 2. The hook: the first 20 seconds

People decide in the first seconds. Spend them on the story, not on the channel.

- **The whole pitch comes before the title card**: a picture everyone knows, the news peg, and one
  concrete reveal that the video pays off later. An essay on *1984* opened: "Most people know 1984 for
  Big Brother. Few remember its map. ... And Orwell's war zone? It contains the Strait of Hormuz."
  Then a `||` pause and a one-line promise over the title card: "Here is what Orwell got right. And
  what he got wrong."
- **45–60 words, a cut every 2–3 seconds, no pause inside the hook**, and no spoken channel name or
  episode title in it.
- **Check when the reveal lands.** The scene's word timings give the second it is spoken; it should
  be at or before 20 s.
- **A faster hook, then the intro.** Open on the most striking concrete fact ("Republicans just lost
  Texas."). Read the hook scene a little faster (scene speed 1.1 with short pauses: the
  [hook preset](VOICE.md#presets)). Then a short scene at the normal pace: "This is Resilience
  Monitor." on the logo, and the promise on the title card. Give that short scene no chapter: under 10
  seconds is too short for a YouTube chapter.
- **Comedy:** "What if ...?", three or four short consequences, and an ominous last line ("And the only
  thing growing faster than the company... is the org chart."). Then the title card: "Your Startup
  Becomes Corporate. 100 days. Let's see if you survive."
- **Reels without a narrator:** a hook line on screen that states the situation, so frame 0 makes sense
  on its own ("My manager at 4:58 on a Friday:").
- **A sound word read by a TTS voice can sound robotic as an opener.** The careers channel dropped its
  spoken "Tick-tock!" at the top and kept it only in the sign-off.

## 3. Structure

- **A chapter on every scene.** YouTube needs at least three, the first at 0:00, each at least 10
  seconds; they come from the scene start times. Name them for what happens ("Day 30: Dave leaves",
  "The money"), not "Part 2".
- **An outline that bends to the story.** The geopolitics briefing, as a starting point:

  | Part | Content | Words |
  | --- | --- | --- |
  | Hook | Picture everyone knows, news peg, one reveal paid off later | 45–60 |
  | Title card + promise | A held pause, then one line saying what the video answers | 8–15 |
  | Background | The history the headline leans on, with archive footage | 70–100 |
  | The core | The players or the map, whichever carries the story; the link to the viewer's life | 150–200 |
  | Analysis | What it means; scenarios, marked as ours | 70–100 |
  | Close | Three signals to watch, the lesson, the sign-off, one question, the end card | 60–80 |

  The career episodes were a fixed sequence (name origin, history stops, a day in the life, myths,
  education, salary, "will AI replace this job?"). The comedy episodes went day by day, with a day card
  per chapter. Pick a shape and let each story bend it.
- **Give viewers what they came for.** On the careers channel, viewers liked the history most, so it
  became the core: 10–12 stops on a timeline, about half the narration. The quiz scene was dropped.
- **One idea per line.** Short declarative sentences. In tutorials, under about 25 words a line.
- **Every video stands alone.** No "next time", no next title, no "as we saw last week", and no episode
  number on screen (ids like `ep06` stay in file names). Viewers arrive from search and
  recommendations in any order. And a teaser is a promise you can't edit: the careers channel teased
  the next job in its outro, then made a different one, three times.
- **A recurring cast is fine, like a sitcom**, as long as no video depends on another.
- **Comedy: one continuous story beats a list of gags.** The narrator talks about what we see ("This is
  you. Desk forty-one, third floor."), with cause and effect running from day to day and callbacks at
  the end. Rule of three, then a twist. Each day escalates. End on a reversal.
- **End the same way every time:** the lesson, the sign-off ("This is Resilience Monitor. Read the
  signals before the shock."), one question for the comments, and an end card held for 5 seconds (2 on
  a Short). The question goes in three places: the end card, the description and the pinned comment.
  Make it answerable in a word or a choice: "Which scenario do you expect?", "How many reorgs have you
  survived?".

## 4. Pictures

- **One picture per sentence, often more.** A list of three gets a picture per item. The first comedy
  season had too few; its rewrite had 147 pictures in 8 minutes, one about every 3 seconds. A 4-minute
  briefing has 55–70. Static pictures count: a new picture is what keeps the eye.
- **Cut on the word.** In the explainers a beat (a picture) cuts in on its `cue` word in the narration.
  Cues are searched in order, so each must come after the previous one.
- **Show what is said.** A map for every geographic claim; a number as a stat or bars, with its date; a
  quote in a quote card with who and when; a person in a file card with a licensed photo; a date as a
  day card ("Sunday, November eighth." spoken, the date on screen, the first picture on the next word).
- **Label what the picture is.** Archive footage carries its source on screen ("Archive // Universal
  Newsreel"); an illustration says so ("Scenario 01 // illustration", "Not a real document").
- **Vertical frames want fewer, bigger pictures.** Keep panel lines short (about 30 characters of mono
  text), drop file cards that have no photo, and set each photo's focus point: a landscape photo shows
  only a vertical slice of itself.
- **The first frame of a vertical video is its cover.** Start with the title over a photo on the very
  first beat. No date on it. A bright photo once made the white title unreadable: pick a darker picture
  or dim it.
- **When you can't license a picture, draw it.** No free photo of a building, a treaty signing or a
  person: use a map, a document panel or a timeline instead (see [MEDIA.md](MEDIA.md)).

## 5. Writing narration for a TTS voice

The captions show the narration exactly as written, and the voice reads it exactly as written. Write
for both. Details and tools: [VOICE.md](VOICE.md).

- **Numbers in digits, so the captions show digits.** Kokoro reads years ("1988", "2002"), counts
  ("259"), money ("$433 million") and percentages ("70%") correctly. Spell out one to nine. Check how
  each number will be read in `npm run episode:audit`.
- **Clock times in words:** "nine oh two", "five forty". Kokoro reads "9:02" badly. Spoken dates as
  words too: "November eighth".
- **Commas for the voice.** Put a comma where the voice would otherwise run two clauses together:
  "Voters who called the economy bad, voted Democratic." Print grammar would leave it out; the ear
  needs it. Read each sentence as the narrator will say it.
- **No acronyms or initialisms.** Say "the United Nations", "Human Resources", "the help desk", "vice
  president". Kokoro read "IT portal" as "it portal", and the captions follow the audio. A name in
  capitals that is said as a word (BRICS) needs a pronunciation entry, or Kokoro may spell it out. No
  spelled-out letters ("C. E. E. E."). The comedy channel kept acronyms off the screen too, and clocks
  without AM/PM.
- **Write abbreviations out:** "Professor Voc" in narration, "Prof. Voc" only in titles and
  thumbnails.
- **Watch heteronyms.** "A learned teacher" was read as the verb ("lurnd"). Reword it; a pronunciation
  override would change every "learned" in every video.
- **Write around foreign words** the voice would guess: "their Latin name meant the watchmen" instead
  of "vigiles". The word can still be on screen. The same for names the voice can't say: the
  narration said "the Attorney General" and the name went on screen.
- **A possessive needs its own pronunciation entry** ("Netanyahu" and "Netanyahu's").
- **Never put phoneme markup (`[word](/phonemes/)`) or `[placeholders]` in narration.** Both end up in
  the captions or in the voice. Pronunciations live in `voice/pronunciations.json`.
- **Punctuation is pacing.** A question gets a longer pause than a full stop; an ellipsis a longer one
  still ("is... the org chart.").

## 6. Pacing and pauses

- **The house pace is slow:** `am_michael` at speed 0.9 with long pauses, about 130 words a minute.
  The first comedy season ran at about 170 and was too fast. Presets: [VOICE.md](VOICE.md#presets).
- **`||` in the narration is a held silence** (1.6 s on the geopolitics channel). Captions, cues and
  word counts never see it. Put one after a reveal, before a key word, and at section turns: about 6–9
  in a 4-minute video, 2–3 in an Instagram video, none inside the hook.
- **`holdSec` holds the picture after a scene's narration:** 1–2 s at section ends, 5 s on a long
  video's end card, 2 s on a Short's, 0.4–0.6 s between scenes and about 2.5 s at the end of an
  Instagram video.
- **A Short that runs over 60 seconds** loses a pause or half a second of hold first. One Short was read
  at speed 1.05 with 0.45 s sentence pauses to fit in 58 s (the house pace would have run 64).

## 7. Captions

- **Burned in and word-timed**, with the spoken word lit in the accent colour. Many people watch
  without sound; captions also carry names and numbers the ear misses.
- **Paginated by sentence, never overflowing.** `npm run episode:audit` measures them with the real
  font.
- **Clear of the apps' buttons in vertical video:** keep the bottom 470 px free for YouTube's title and
  channel line, and narrow the captions on Instagram (x 100–940 of 1080) to clear the like, comment
  and share column on the right.
- **Captions show what you wrote**, so a misspelled name is wrong on screen even when the voice gets it
  right. Fix pronunciation in `voice/pronunciations.json`, never by misspelling.
- **Tutorials also write `.srt` and `.vtt` files.** Upload the `.srt` to YouTube as the video's
  subtitles; the voice-over script with timings is there for anyone who wants to record a human voice.
- **Dialogue:** break caption pages at speaker changes and show the speaker's name.

## 8. Sound

- **Voice at -16 LUFS**, peaks below -1 dBTP.
- **Music under it, never against it.** Every bed in `public/music/catalogue.json` is evened to -20
  LUFS with an EQ dip around 1.7 kHz (room for the voice). It plays at about -23 LUFS between lines and
  about -29.5 LUFS under the voice, so roughly 13 dB under the narration, and swells about 6 dB in the
  pauses. Ducking releases only on a real silence (about a second), so the music breathes in `||`
  pauses and end holds, not between words.
- **Pick a bed by mood and loudness range.** A steady bed (loudness range under about 10 LU) sits under
  a voice; a dynamic track fights it. A suspense drone for crisis briefings, bright synths for an
  explainer, deadpan elevator jazz for office comedy, a light ukulele for tutorials.
- **Give each platform its own bed.** The Instagram versions use a different track from the YouTube
  briefing, so they don't sound like the same video cut down.
- **Real music, not synthesized placeholders.** The careers channel's self-synthesized bed and effects
  sounded cheap and were replaced by a Kevin MacLeod track (CC BY) and no effects at all.
- **Sound effects: sparse in serious videos.** On the geopolitics channel, effects on every cut, map and
  stamp were too much. The only effect left is typing, on about half of the typed fact panels (the key
  ones), and only while each line types. Nothing on cuts, maps, stamps, quotes or archive footage.
- **In screen comedy, effects are the rhythm:** a pop per message, the music cut on the step before
  the punchline (silence, typing dots, then the hit), a zoom and a shake on the punchline, and the music
  back for the outro.
- **Loop long tracks before they fade.** A bed whose original fades out at 5:40 loops at 5:00 with a
  6-second crossfade.

## 9. Thumbnails and titles

### Thumbnails

- **Two to four words, one accent.** `"The New\n*Yalta?*"`: starred words take the accent colour.
- **A face, from a licensed photo**, unaltered apart from the colour grade. Zoom a wide shot to a
  portrait rather than using a small face. Faces of the week's story worked best on the geopolitics
  channel. See [MEDIA.md](MEDIA.md#faces-of-real-people) for whose faces are allowed.
- **Never a date**: no day, month, year or weekday on a thumbnail, a Short's cover or an Instagram
  cover. A date makes a video look old next week. Watch for dates printed in the picture: a podium
  backdrop, a map's legend.
- **Borrow a look, never a brand.** One thumbnail used an 80s-Miami-night style. It took the colours,
  the neon and the palms; never a game's logo, font, name or characters.
- **A design someone sends as an image, with unknown rights, gets rebuilt** in vector from licensed
  parts, not pasted in.
- **No episode numbers.**
- **Vertical:** a Short's thumbnail is 1080×1920 with the title in the middle band. An Instagram cover
  keeps the title inside the centred 3:4 crop that the profile grid shows (y 240–1680 of 1920).

### Titles

- **The question the video answers.** Keep the question mark while the answer is uncertain: "The New
  Yalta, Confirmed?" (the format was confirmed, the map was not).
- **When the premise is one side's charge, the title stays a question** ("Democrats vs AI: China
  Wins?") and the video gives the answer in its own terms.
- **A formula helps a comedy channel be recognized**: "Reply All: 5 Hours Survival".
- **No dates, no episode numbers, at most 100 characters**, the key words first.

## 10. Description, chapters, tags, sources, credits

The explainers write the description at render time; keep the same shape when you write one by hand.

1. Two lines of hook (the part shown before "more").
2. Chapters, from the scene start times.
3. The question for the comments.
4. Sources, by title with a link, and "Facts as of" the date they were checked.
5. Credits for every media file used, and the music credit.
6. Notes: the map data, and that the narration is an AI voice.

- **At most 5,000 characters.** When it runs over: shorter source titles, sources grouped by website,
  full credit lines only where the license asks for them (CC BY), Commons' short
  `https://commons.wikimedia.org/?curid=<page id>` links, and no source that nothing in the script rests
  on alone.
- **Tags:** at most 500 characters in all. A few channel defaults plus the story's names.
- **A Short's description** names and links the long video and carries `#Shorts`.
- **An Instagram caption** replaces the description: at most 2,200 characters and 5 hashtags; sources
  by title, since links don't work in captions; the same credits.
- **A source that arrives without a link** is listed by title until the link comes.

## 11. Accuracy and fairness

Content is code too: the same care, the same review.

- **Every factual claim has a source** in the episode file, listed in the description, with the date
  the facts were checked. A date-sensitive fact carries its date on screen ("Abu Dhabi // 10 to 11
  November").
- **Check a brief against its sources and fix the wording when it doesn't hold.** "Bigger than the
  Netherlands" did not hold, so the script said "about the size of", with the caveat on air: scale, not
  equivalence. "Ninety years ago" became "In 1940" because the map on screen is dated 1940.
- **Exact quotes only.** From the recording itself or an exact published text, with who and when, in a
  quote card. A paraphrase never goes in quote marks. When published versions of a quote differ, or
  only paraphrases can be found, paraphrase it. A cut inside a quote is marked "…". A line widely
  attributed to a famous author turned out to trace back to a publisher's press statement; it was not
  used.
- **Separate fact from analysis in the wording:** "our reading", "analysts say", "seems to", "our
  estimate". Scenarios carry "illustration"; a mock document says "Not a real document".
- **A negative claim can't be sourced.** "He has never said so" became "That is their reading."
- **Drop what only aggregators report.** Use the verified older figure over a newer one seen only in
  secondary reports.
- **Balance:** state each side's position in its own terms, and attribute criticism to whoever made it.
- **Private people:** named only as the reporting names them, with "suspected" and "not charged" where
  that applies, and never pictured. If the role is the relevant fact, leave the name out.
- **Real people appear only in licensed photos**, the archive, and as names on maps and panels. No
  invented speech, no AI-generated pictures of them.
- **No mockery of anyone's looks.** Mocking lines from a hearing were left out even though they were on
  the record.
- **Maps follow international law**: Crimea is drawn as part of Ukraine (UN General Assembly resolution
  68/262), and disputed areas are labelled, not silently assigned.
- **Previews date fast.** A video about an upcoming event goes up before it, is written so nothing
  depends on the outcome, and gets a pinned comment or a short follow-up afterwards. An updated version
  is a new post, not a silent edit.
- **Comedy has its own rules:** every company and character is fictional; roast systems and rituals
  (meetings, dashboards, reorgs), not people's looks or identities; no brand names ("the chat app",
  "the work social network"). Inspired by a TV show? Take only situations every office has, none of its
  characters, names, catchphrases or scenes.
- **Keep every video distinct.** YouTube demonetizes mass-produced, repetitive content. A template is
  only the frame; the stories inside must be new each time.
- **Write down your editorial choices.** Each episode's entry in the channel's `SERIES.md` lists what
  changed from the brief and why, and what was not used and why. It is the record you'll want when a
  comment says you got something wrong.

## 12. Screen tutorials

- **One app, one audience, one role per video.** A video for managers shows a manager's screen. One
  task per video beats five.
- **Sample data only.** The film carries a "Demo · sample data" badge: make it true. A local copy of a
  production database holds real people's data. If a still shows what looks like a real customer or
  colleague, stop. Claude Code also sends the screenshots it checks to Anthropic: one more reason for
  sample data only.
- **Leave the data as you found it.** Open a panel to show it, then close it, rather than sending a
  request. If a video must change something, undo it at the end, so the next recording starts from the
  same place.
- **Show only what the role can do.** Check the app's help docs for that role. A greyed-out item is not
  something to show the role doing. If a brief asks for it, go back to whoever wrote the brief; never
  fake it on screen.
- **Dates move.** "Today" is the real date when you film. Write "your next appointment", "next week",
  "one of your upcoming items", never a fixed date.
- **Use the app's own words**, exactly as on its buttons and menus.
- **3–6 topics, each with its own card.** End a topic where the next one starts: say where the next page
  is in the last line, and click there in the next topic's first line.
- **The narration sets the timing.** Each line is spoken first and held on screen for exactly its
  clip's length; loading after a click is cut. So a slow laptop never shows in the film.
- **Be honest about slow services.** Play back an answer prepared beforehand, or film the real wait sped
  up with a label that says so.
- **Stills before filming**, always (next section).

## 13. The review loop

Look before you render. A wrong caption costs a minute to fix at the stills stage and a full render
later.

1. **Audio and audit.** `npm run episode:audio`, then `npm run episode:audit`: cue words that were never
   found, pictures too short to read, caption overflow, words the voice had to guess, how numbers will
   be read.
2. **Stills.** `npm run episode:still` makes one picture per beat; `npm run tutorial:stills` one per
   narration line, with its caption and highlight. Put them on a contact sheet
   (`tools/contact_sheet.py`, `--aspect 9:16` for vertical) and look at every one: the caption matches
   the picture, nothing is clipped, nothing sits under an app's buttons.
3. **Feedback by still number.** "07: say 'Settings', not 'Preferences'." Apply it, take the stills
   again.
4. **A draft render** (with a DRAFT badge) or a test cut of a few scenes. Watch it once, end to end,
   with sound: names, numbers, music level.
5. **`npm run episode:check`**, the definition of done, then the publish render. It refuses while the
   audio is stale (narration, voice, speed, pacing or pronunciations changed since the last
   `episode:audio`).
6. **The upload kit** (`npm run episode:kit`), the upload, a last look at the processed video on
   YouTube.

Keep earlier versions of a published video in an `old/` folder next to the upload files, outside git.

## Checklist before publishing

- [ ] Length in range for the format; the hook's reveal lands by about 20 s.
- [ ] No episode number, "next time" or next title anywhere; no date on the thumbnail or cover.
- [ ] `episode:audit` clean; every guessed word listened to; numbers read as intended.
- [ ] Stills reviewed on a contact sheet; vertical: clear of the apps' buttons, title inside the 3:4 crop.
- [ ] Draft watched once with sound, end to end.
- [ ] Every claim sourced, facts re-checked against the day's news, "facts as of" updated.
- [ ] Every quote exact, with who and when; analysis marked as analysis.
- [ ] Every media file public domain, CC0 or CC BY, credited on screen and in the description.
- [ ] `episode:check` clean; publish render without the DRAFT badge.
- [ ] Description under 5,000 characters with chapters, sources, credits, music credit, AI-voice note and
      the question; tags under 500 characters.
- [ ] After upload: end screen, pinned comment, playlist; a Short's related video; the processed video
      watched once.
- [ ] The published commit tagged ([WORKFLOW.md](WORKFLOW.md#tag-what-you-publish)).
- [ ] Tutorials: sample data only, data left as found, every action possible for the role, no fixed
      dates, stills approved by whoever asked for the video.
