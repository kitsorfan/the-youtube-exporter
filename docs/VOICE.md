# The voice

Every video here is narrated by [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), an open
text-to-speech model (Apache 2.0 weights) that runs on your own machine. Both pipelines share it:
`voice/tts.py` speaks, `voice/align.py` maps its timings onto the narration's words for the captions,
and `voice/pronunciations.json` fixes the words it gets wrong.

How to write narration that reads well is in [PLAYBOOK.md](PLAYBOOK.md#5-writing-narration-for-a-tts-voice).
Where each setting goes in a channel or episode file: [explainers/README.md](../explainers/README.md);
for tutorials: [tutorials/README.md](../tutorials/README.md).

## Setup

- `npm run setup` creates `voice/.venv` (about 2 GB with torch) and downloads the model.
- **Python 3.12.** kokoro 0.9.x does not install on 3.13 yet. By hand:
  `uv venv voice/.venv --python 3.12 && uv pip install --python voice/.venv -r voice/requirements.txt`.
- Kokoro runs on the CPU, at about twice real time. Narration audio is cached by a hash of its text and
  settings, so only changed scenes or lines are spoken again.
- The narration is generated locally and is not sent anywhere.

## Voices that were used, and turned down

Kokoro has 54 preset voices in several languages. An id starts with the language and the voice's
gender: `af_` American female, `am_` American male, `bf_`/`bm_` British. The list is the model's
[VOICES.md](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md).

| Voice | Speed | Used for | Notes |
| --- | --- | --- | --- |
| `af_heart` | 1.0 | Screen tutorials, every line and card | Clear and friendly; about 150 words a minute |
| `am_michael` | 0.9 | The serious narrator (geopolitics) and the deadpan one (office comedy) | Liked on both. With the slow pacing, about 130 words a minute |
| `am_fenrir` | 1.0 | Professor Voc, the careers channel's mascot | From the third episode on, alone |
| `am_fenrir,bm_fable` | 0.9 | Professor Voc's first two episodes and trailer | A blend: the two voices' embeddings mixed |
| `af_heart` for the mascot | | Turned down | Professor Voc is male; a female voice didn't fit him |

- **A blend** is two ids joined by a comma. It uses the first voice's language (accent and
  pronunciation rules), so `am_fenrir,bm_fable` speaks American English.
- **Lock the voice per channel.** Changing it mid-run makes the channel sound like a different one.
  Published episodes keep the voice they went out with; the careers channel's first episodes keep the
  blend.
- **Match the voice to the character.** A male mascot gets a male voice; a serious channel a calm,
  low one.

## Auditioning

Try a real line from your script, with a name, a number and a question in it, in two or three voices
at the same speed:

```sh
voice/.venv/Scripts/python voice/tts.py "Read the signals before the shock." --voice am_michael --speed 0.9 --out out/test.wav
voice/.venv/Scripts/python voice/tts.py "Hi guys, Professor Voc here. Quick question before we start." --voice am_fenrir --out out/voc.wav
```

(On macOS and Linux: `voice/.venv/bin/python`.) The helper applies `voice/pronunciations.json` and the
sentence-by-sentence pacing below; `--unpaced` reads it in one pass instead, `--clauses` also splits
at colons. Listen on laptop speakers and on a phone, not only on headphones.

## Pacing

Kokoro on its own runs sentences together with very short gaps, which sounds flat and rushed. So the
narration is **synthesized sentence by sentence**, with a chosen silence after each kind of
punctuation.

- **Why not one pass per scene?** It was tried and turned down: Kokoro speaks long passages about 30%
  faster, and even at a matched speed, sentence by sentence sounded better.
- **Why `"clauses": false`?** With clauses on, the text is also split at colons and semicolons. A
  half-sentence synthesized on its own ends with a full-stop intonation, so "Next stop: ancient Greece."
  sounds choppy. Every channel preset turns it off.
- **`||` in the narration** is a held silence of `beat` seconds (a dramatic pause). Captions, cue
  matching and word counts never see it.

### The keys

| Key | Silence after | Default (`voice/tts.py`) |
| --- | --- | --- |
| `sentence` | a full stop | 0.38 s |
| `exclaim` | an exclamation mark | 0.34 s |
| `question` | a question mark | 0.5 s |
| `ellipsis` | `...` or `…` | 0.7 s |
| `colon` | a colon or semicolon (only with `clauses` on) | 0.24 s |
| `lead` | before the first word of a scene | 0.15 s |
| `tail` | after the last word of a scene | 0.3 s |
| `beat` | a `\|\|` pause | 1.4 s |
| `clauses` | split at colons and semicolons too | `true` |

Speed is separate (`speed`, 1.0 by default): it changes how fast the words are spoken, not the gaps.

### Presets

**The slow preset** (the house pace; geopolitics and office comedy): speed 0.9 and

```json
"pacing": { "clauses": false, "sentence": 0.6, "exclaim": 0.55, "question": 0.7, "ellipsis": 0.95, "lead": 0.2, "tail": 0.55, "beat": 1.6 }
```

About 130 words a minute. The first comedy season ran at about 170 at the defaults and was too fast.

**The hook preset**, for a fast opening scene before the channel intro: scene speed 1.1 and these keys
merged over the episode's pacing:

```json
"pacing": { "sentence": 0.3, "question": 0.4, "exclaim": 0.3, "lead": 0.1, "tail": 0.25 }
```

**The vertical preset** (Shorts and Instagram videos): the slow preset with shorter sentence gaps,

```json
"pacing": { "clauses": false, "sentence": 0.5, "exclaim": 0.5, "question": 0.55, "ellipsis": 0.95, "lead": 0.2, "tail": 0.55, "beat": 1.6 }
```

A Short that must fit under 60 s can go to speed 1.05 with 0.45 s sentence gaps.

**The mascot** (careers channel): `am_fenrir` at 1.0 with `{ "clauses": false }` and the default gaps.

Put the preset in the channel's voice settings so every episode inherits it; an episode or a scene
overrides only what it needs.

## Pronunciation overrides

`voice/pronunciations.json` maps a word to [misaki](https://github.com/hexgrad/misaki) phonemes, the
phoneme set Kokoro reads ([EN_PHONES.md](https://github.com/hexgrad/misaki/blob/main/EN_PHONES.md)).
Before synthesis, every whole-word match (any case) is rewritten as `[word](/phonemes/)`; the captions
keep the spelling. An entry for "Voc" does not touch "Vocatorium".

```json
"Merz": "mˈɛɹts",
"Netanyahu": "nˌɛtənjˈɑhu",
"Netanyahu's": "nˌɛtənjˈɑhuz",
"BRICS": "bɹˈɪks",
"Roche": "ɹˈOʧ"
```

- `ˈ` marks the stressed syllable, `ˌ` a secondary stress. Capital letters are diphthongs: `A` as in
  "day", `I` as in "eye", `O` as in "go", `W` as in "now", `Y` as in "boy".
- **A possessive needs its own entry.** "Netanyahu" does not cover "Netanyahu's".
- **All-caps names said as a word** (BRICS, SWIFT) need an entry, or Kokoro may spell them out.
- **The file is shared by every video in the repo**, tutorials and episodes. An override changes the
  word everywhere, so don't override a real English word for one sentence: reword the sentence
  (see heteronyms in [PLAYBOOK.md](PLAYBOOK.md#5-writing-narration-for-a-tts-voice)).

### Finding a word's phonemes

1. **Find the words Kokoro guesses.** `npm run episode:audit -- <channel>/<id>` lists the words that
   are in neither misaki's dictionaries nor `pronunciations.json`, with the phonemes the espeak fallback
   guessed. That fallback is where mispronunciations come from: listen to those words first.
2. **Build the sound from real words.** Ask misaki for the phonemes of words that sound like the parts:

   ```sh
   voice/.venv/Scripts/python -c "from misaki import en, espeak; g2p = en.G2P(trf=False, british=False, fallback=espeak.EspeakFallback(british=False)); print(g2p('Merz. mare its.')[0])"
   ```

   This prints `mˈɜɹz. mˈɛɹ ɪts.`: espeak guesses "murz"; "mare" plus "ts" gives `mˈɛɹts`. On a Windows
   console, set `PYTHONIOENCODING=utf-8` first, or the phoneme characters fail to print. With
   `fallback=None` instead, an unknown word prints as `❓`.
3. **Add the entry and audition it** with `voice/tts.py`, which applies the file.
4. **Rebuild the audio.** Changing the file marks every episode's audio stale, and a publish render
   refuses stale audio. `npm run episode:audio` rebuilds; scenes whose text doesn't contain the word
   come back from the cache. For a published episode that you won't render again, it doesn't matter.

When a name still sounds wrong, say the role in the narration ("the Attorney General", "the
governor-elect") and put the name on screen.

## Character voices (optional)

The comedy channel tried dialogue: scenes made of `lines`, each with a speaker, where the narrator
used Kokoro and every character had a voice of its own from Pocket TTS (the `pocket-tts` package), a
small local TTS model with many voices.

- Pocket TTS wants its own torch, so it lives in a second environment:
  `uv venv voice/.venv-voices --python 3.12 && uv pip install --python voice/.venv-voices pocket-tts soundfile numpy faster-whisper`.
- Each character got a voice in a map, with optional ffmpeg effects (a parrot was a man's voice pitched
  up and made warbly). Each line was recorded once and cached by text and voice.
- Whisper checked every take and flagged one that said something else.
- Gaps of 0.32 s between characters and 0.5 s around the narrator kept the scene moving.
- Pocket TTS does not read `pronunciations.json`: keep made-up names out of character lines.
- **The lesson:** the synthetic dialogue was found slow and unfunny, and the comedy reels dropped voices
  altogether. Try it on one scene before you build a channel on it. Whether the explainers engine here
  takes dialogue `lines` is in [explainers/README.md](../explainers/README.md).

## Soundbites: a real voice

A scene can play a cut of a real recording instead of the narrator (the geopolitics channel used a
Senate hearing's best moments). Use only recordings you may use: public domain or CC BY, taken from the
original source ([MEDIA.md](MEDIA.md#footage)).

- The scene's narration is **the exact transcript of the cut**, so captions and cues work as usual.
- `npm run episode:audio` cuts the sound with ffmpeg at the narration's loudness and times the words
  with Whisper (faster-whisper, in `voice/.venv`). Where the transcript and what Whisper heard differ, it
  says so. **Fix the transcript to what is said, never the other way round.**
- The music ducks under a soundbite as under the narrator.
- Official captions and third-party transcripts may run on different clocks (one hearing's captions ran
  11:42 ahead of a transcript's). Time each cut from the recording itself.
- A soundbite episode runs longer than the usual 4 minutes; that's fine when the footage is the point.

## Saying it's an AI voice

- **Every description says the narration is an AI voice**, which model and voice, and that it does not
  imitate a real person: "Narration: AI voice (Kokoro TTS). It does not imitate a real person."
- **YouTube's altered or synthetic content question:** the author's channels answer **No**: the photos
  and footage are real and unaltered, the narrator does not imitate a real person, and the description
  discloses the AI voice. Answer **Yes** if a voice ever imitates a real person or makes a real person
  seem to say something. The rules change; read YouTube's current help page when you set up the channel.
- **Instagram:** turn on the AI label for a video with AI narration. Screen reels with no voice and no
  generated images don't need it.
