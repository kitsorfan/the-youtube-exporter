# The episode engine (explainers)

Animated, narrated videos made from a JSON script: one file per episode, one folder per channel. You
write the scenes (what is said) and the beats (what is shown while it is said); the engine speaks the
narration with Kokoro TTS on your own computer, times every word, draws the pictures to those words
with [Remotion](https://www.remotion.dev), mixes music under the voice, masters the loudness and writes
the YouTube description, thumbnail and upload kit. `npm run episode:upload` can then publish it.

This page is the reference: commands, every field of `channel.json` and of an episode, what each look
and widget draws, the checks, the outputs and the YouTube upload. How to write well for it (voice,
pacing, editorial rules) is in [docs/](../docs/README.md); the demo channel is
[channels/example/](../channels/example/).

- [Quick start](#quick-start)
- [Layout](#layout)
- [Commands](#commands)
- [channel.json](#channeljson)
- [Episode files](#episode-files)
- [Narration, pacing and pronunciation](#narration-pacing-and-pronunciation)
- [Looks](#looks)
- [Widgets](#widgets)
- [Maps and globes](#maps-and-globes)
- [Photos, clips and soundbites](#photos-clips-and-soundbites)
- [The cartoon stage](#the-cartoon-stage)
- [Dialogue](#dialogue)
- [Formats and safe zones](#formats-and-safe-zones)
- [Music and sound effects](#music-and-sound-effects)
- [Thumbnails and channel art](#thumbnails-and-channel-art)
- [Checks](#checks)
- [Outputs](#outputs)
- [Uploading to YouTube](#uploading-to-youtube)
- [Changing the engine](#changing-the-engine)

## Quick start

```bash
npm run setup                                   # once: node modules, the voice venv, music, sound effects
npm run episode:audio -- example/all            # narration for the demo channel (first run downloads Kokoro)
npm run episode:check                           # every episode: ready, or what blocks it
npm run episode:still -- example/ep01 all --beats --sheet   # look at it before rendering
npm run episode:render -- example/ep01 --draft  # a quick draft with a DRAFT badge
npm run episode:render -- example/ep01          # the publish render, description included
npm run episode:kit -- example                  # channel art, thumbnails, upload notes
npm run episode:studio                          # Remotion Studio: scrub every episode live
```

## Layout

```
channels/<channel>/
  channel.json        brand, voice, music, targets, checks, YouTube settings (below)
  SERIES.md           the series bible: audience, tone, formats, direction log (docs/NEW-CHANNEL.md)
  media.json          a licence entry for every photo, clip or document the channel uses
  uploads.json        what episode:upload has published (written by the script)
  episodes/*.json     one file per episode; any file name, the id is inside
explainers/
  src/                the Remotion project (compositions, looks, widgets, the cartoon stage)
  scripts/            the npm scripts (lib.mjs holds the shared logic and every check)
  remotion.config.js  render settings (JPEG frames, H.264 CRF 18, AAC 192k)
voice/                Kokoro TTS + word timing (build_audio.py, speech_audit.py, voices.json)
tools/                fetch_commons.py, contact_sheet.py, make_sfx.py
public/               music/, sfx/, media/<channel>/ (licensed files), audio/ (built, not in git)
secrets/              the YouTube OAuth client and per-channel tokens (never in git)
out/episodes/         renders, stills, kits (not in git)
```

A channel id is the folder name: lowercase letters, digits and dashes. An episode id is letters and
digits ("ep01", "ep01s" for its Short, "ep01i" for an Instagram cut). Remotion knows an episode as
`<channel>-<id>` ("example-ep01"); every script takes it as `<channel>/<id>`.

## Commands

Every episode command takes one or more **keys**: `example/ep01`, `example/all` (the channel's
episodes), `example` (same), `all` (every channel), a bare `ep01` when only one channel has it, or a
path to the JSON.

| Command | What it does |
| --- | --- |
| `npm run episode:audio -- <keys> [--only=s01,s02] [--force] [--voice=af_heart] [--speed=1.1] [--no-normalize]` | Speaks each scene (Kokoro, or the cut of a soundbite), times every word, writes `public/audio/<channel>/<id>/` and its `manifest.json`. Only changed scenes are rebuilt (hash of text, voice, speed, pacing, lines, bite and `voice/pronunciations.json`). `--voice`/`--speed` are for auditions. |
| `npm run episode:check [-- <keys>]` | The definition of done for each episode ([Checks](#checks)). `X` blocks a publish render, `!` is a warning. No keys = every episode. |
| `npm run episode:audit -- <keys> [--verbose]` | Renders one frame per scene in audit mode and reports beat cues missing from the narration, beats under 0.8 s, caption lines too wide for their box; then `voice/speech_audit.py` lists words Kokoro had to guess, how numbers were read, and silences that run long. |
| `npm run episode:still -- <key> [sceneId\|all] [--beats] [--at=0.3,0.8] [--frame=123] [--no-captions] [--sheet]` | PNG stills into `out/episodes/<channel>/stills/<id>/`. `--beats` = one per beat (60% in), `--sheet` tiles them into `<id>-sheet.png`. Any other composition works too: `npm run episode:still -- dev-widgets --frame=0,60`, `thumb-example-ep01`, `banner-example`. |
| `npm run episode:render -- <keys> [--draft] [--scenes=s01,s02] [--no-captions] [--no-music] [--no-master] [--concurrency=8] [--sources-later]` | The MP4 (1920x1080, or 1080x1920 for vertical formats), loudness-mastered to -16 LUFS / -1.5 dBTP, and the description (or the Instagram caption) next to it. A publish render refuses while a blocking check fails; `--draft` renders anyway into `drafts/` with a DRAFT badge. `--sources-later` lets the empty-sources blocker through (add them to the description by hand). |
| `npm run episode:kit [-- <channel>\|<keys>] [--no-art]` | Channel art (banner, avatar, watermark) and per episode the thumbnail (or vertical cover), the description if the render has not written it, and `<id>-upload.md`: title, tags, the YouTube Studio settings and the comment to pin. |
| `npm run episode:upload -- <channel> [id] [--dry] [--at=2026-12-11T17:00] [--private] [--force]` | Uploads to YouTube ([below](#uploading-to-youtube)). |
| `npm run episode:studio [-- --port=3000]` | Remotion Studio with every channel, episode, thumbnail, the channel art and the dev sheets. Edited JSON shows up live; the narration must exist first. |
| `node explainers/scripts/describe.mjs <keys>` | Rewrites only the description (after changing title, hook, chapters, tags or sources) without rendering. |
| `npm run typecheck` | TypeScript for the engine and the tutorials. |

`--port=3333` pins Remotion's local file server on render, still, audit and kit (when port 3000 is
taken).

## channel.json

Everything but `name` is optional; the types are `Channel` in [src/types.ts](src/types.ts).

| Field | Meaning |
| --- | --- |
| `name` | The channel's name as on YouTube. Drawn on the logo widget, banner, avatar, end card. |
| `tagline` | One line under the name (banner, logo widget). |
| `handle` | `@handle` on YouTube and Instagram (banner, watermark). |
| `language` | BCP-47 language of narration and text (`"en"`). |
| `kicker` | The title card's small line above the title (`"Example // Explainer"`). An episode's title widget can override it. |
| `look`, `mood` | Default look (`"terminal"`, `"cel"`, `"line"`; engine default `"terminal"`) and mood of the terminal look (`"dark"`, `"bright"`). |
| `brand.colors` | The terminal look's palette: `bg`, `bg2`, `panel`, `accent`, `accentDim`, `line`, `lineDim`, `grid`, `text`, `muted`, `white`, and the tones `red`, `gold`, `blue`, `violet`, `yellow`, `teal` (all `#RRGGBB`; `panel` any CSS colour). Leave out what you keep; defaults in `DEFAULT_COLORS` in [src/theme.ts](src/theme.ts). The accent is the one signal colour: kickers, cursor, the spoken caption word, the subscribe button. |
| `brand.fonts` | `title`, `body`, `mono`, `subsets`: Google Fonts by family name from `FONT_LIBRARY` in [src/theme.ts](src/theme.ts) (Inter, Space Grotesk, JetBrains Mono, Montserrat, Oswald, Bebas Neue, Playfair Display, Noto Sans, ...; add another with one import line). `subsets` defaults to `["latin"]`; add `"greek"`, `"cyrillic"`, `"latin-ext"` for other scripts. |
| `voice.narrator`, `voice.speed`, `voice.pacing` | Kokoro voice id (engine default `am_michael`), speed (default 1.0) and pause lengths ([below](#narration-pacing-and-pronunciation)). An episode or a scene can override each. |
| `music` | Default music bed: an id in `public/music/catalogue.json`, or `"none"`. |
| `ask` | Default question for the comments (description, pinned comment, end card). |
| `labels` | On-screen words of the terminal look, to translate: `subscribe`, `subscribed`, `follow`, `following`, `quote`, `file`, `document`, `log`, `versusLeft`, `versusRight`, `hud`, `feed`, `image`, `endcardAsk`, `noun`. |
| `formats.video` / `.short` / `.instagram` | `words: [min, max]` (narration words; warns outside), `targetSec` (warns above), `maxSec` (blocks a Short or Instagram video above it; warns for a video). Engine defaults: video words 400-600; Short words 70-140, target 60 s, max 180 s; Instagram words 200-300, max 150 s. |
| `checks.requireSources` | `true` = every episode needs `sources`; a list of looks (`["terminal"]`) = only those episodes (a cartoon needs none); omitted = never required. |
| `checks.requireFactsAsOf` | Every episode needs `factsAsOf`. |
| `description.footer` | Lines after the chapters (a channel line, links). Default: `<name>: <tagline>`. |
| `description.aiVoice` | The AI-voice disclosure line. Default: "Narration voice is AI-generated (Kokoro TTS)." |
| `description.mapNote` | Credit line for episodes with a map or globe. Default: "Map: Natural Earth (public domain)." |
| `description.analysisNote` | Sentence after "Facts as of ..." (how analysis is marked). |
| `description.ascii` | Fold the description to plain ASCII (quotes, dashes, accents). Latin-script channels only. `<` and `>` are always removed. |
| `youtube.channelTitle` | The YouTube channel the upload sign-in must belong to (default `name`): the upload refuses another. |
| `youtube.playlist`, `youtube.shortsPlaylist` | Playlist names for videos and Shorts. Make them in YouTube Studio first: the upload adds to an existing playlist and says so if it finds none by that name. |
| `youtube.categoryId` | 27 Education, 28 Science & Technology, 25 News & Politics, 22 People & Blogs, 23 Comedy, ... |
| `youtube.language`, `madeForKids`, `containsSyntheticMedia` | Studio settings the upload (and the kit's notes) apply: default language, the "made for kids" answer, the "altered or synthetic content" answer. |

A new channel: copy `channels/example/`, rename the folder, edit `channel.json`, empty `episodes/`,
`media.json` (`{}`) and `uploads.json` (`{"uploads": {}}`), rewrite `SERIES.md`. The Studio and every
script find it by itself. The `new-channel` skill walks through it.

## Episode files

`channels/<channel>/episodes/<anything>.json`, typed as `Episode` in [src/types.ts](src/types.ts).

| Field | Meaning |
| --- | --- |
| `id` | Letters and digits, unique in the channel. |
| `slug` | Kebab-case; names the upload folder `<id>-<slug>`. |
| `title` | YouTube title, 100 characters at most, no `<` `>`. |
| `hook` | First lines of the description (and of an Instagram caption). |
| `format` | `"video"` (default, 1920x1080), `"short"` (1080x1920 YouTube Short), `"instagram"` (1080x1920, stands alone). |
| `parent` | Shorts and Instagram cuts: the id of the full video. A Short's description links it once the parent has `youtube`; both are filed in the parent's upload folder. |
| `look`, `mood` | Override the channel's. |
| `voice`, `speed`, `pacing` | Override the channel's narrator. |
| `music` | Override the channel's bed (`"none"` for silence). |
| `ask` | The question for the comments (end card, description, pinned comment). |
| `tags`, `hashtags` | YouTube tags (500 characters in all); hashtags for the description (default: the first tags) and the Instagram caption (5 at most). |
| `thumbnail` | Required for a video; optional cover for vertical formats ([Thumbnails](#thumbnails-and-channel-art)). |
| `sources` | `[{ "title", "url" }]`, listed in the description. |
| `factsAsOf` | `YYYY-MM-DD` the facts were checked: in the description, and the upload folder's date. |
| `youtube` | The published URL (set after upload; a Short links its parent's). |
| `sfxAuto` | `true` turns on the automatic sound effects on cuts and widget events. |
| `scenes` | The scenes, in order. |

**A scene** is a stretch of narration with its pictures:

| Field | Meaning |
| --- | --- |
| `id` | `s01`, `s02`, ... unique in the episode. |
| `narration` | What is said. `||` marks a beat (a longer pause). A dialogue scene gives `lines` instead. |
| `lines` | Dialogue: `[{ "who": "narrator" \| <cast id>, "text", "pause"? }]` ([Dialogue](#dialogue)). |
| `chapter` | Starts a YouTube chapter with this name (3 or more chapters, or YouTube ignores them). |
| `day` | `{ "label": "DAY 1", "sub": "Monday, 8:59 AM" }`: a day card and a corner counter (cartoon looks). |
| `hud`, `noHud` | Stats panel values from this scene on (merged), or hide it. |
| `holdSec` | Extra seconds of picture after the narration (an end card). |
| `speed`, `pacing` | This scene's narrator speed and pauses (a faster hook). |
| `bite` | A soundbite instead of the narrator ([below](#photos-clips-and-soundbites)). |
| `beats` | The pictures, at least one. |

**A beat** changes the picture at a cue word:

| Field | Meaning |
| --- | --- |
| `cue` | The narration word(s) where the beat starts (case and punctuation ignored; the first occurrence after the previous cue). The first beat starts with the scene. |
| `offset` | Seconds after the cue word starts (a reaction in the pause after a line: cue its last word). |
| `set`, `dark`, `tone`, `setText` | Background, night palette, `"sepia"`, and text on the set (a screen, a sign). Inherited from the previous beat (across scenes) until changed. |
| `widget` | One widget ([Widgets](#widgets)) plus `side`: `"center"` (default), `"left"`, `"right"`, `"top"`. |
| `cast`, `props`, `notes`, `fx` | The cartoon stage ([below](#the-cartoon-stage)). |
| `keep` | Reuse the previous beat's cast, props, notes and fx; what is given here replaces them. |
| `camera` | Shot on the stage: `"wide"`, `"close:greg"`, `"medium:priya"`, `"two:greg,priya"`, `"ots:greg>priya"`, `"low:kevin"`, `"high"`, plus `"+push"`, `"+pull"`, `"+orbit"`, `"+pan"`. |
| `zoom` | `"in"`, `"out"`, `"punch"`, `"none"`: a simple move on the whole frame. |
| `media` | A photo or clip ([below](#photos-clips-and-soundbites)). |
| `hud` | Stats panel changes from this beat on. |
| `sfx`, `sfxAuto` | Sound effects for this beat ([below](#music-and-sound-effects)); `sfxAuto: false` silences the automatic ones. |

Timing: each scene is 6 frames of lead-in, the narration, 14 frames of tail and `holdSec`. Beats split
the scene at their cue words, so the picture always changes on the word.

## Narration, pacing and pronunciation

- Write for the ear: short sentences, numbers as they are said when it matters ("eighty-two
  million"), no brackets (a check blocks them: they look like placeholders).
- `||` is a beat: a pause of `pacing.beat` seconds where the picture changes.
- **Pacing keys** (seconds, merged channel < episode < scene): `sentence` (after . ; default 0.38),
  `question` (0.5), `exclaim` (0.34), `ellipsis` (0.7), `colon` (0.24), `lead` (silence before the
  first word, 0.15), `tail` (after the last, 0.3), `beat` (`||`, 1.4), and `clauses: false` to split
  only at sentence ends (no pauses at colons and semicolons).
- **Voices**: any Kokoro id (`am_michael`, `af_heart`, `bf_emma`, `bm_george`, ...; blends like
  `am_fenrir,bm_fable`). Audition with `--voice` and `--speed` on `episode:audio` (then rebuild
  without them). [docs/VOICE.md](../docs/VOICE.md) has the choices and the lessons.
- **Pronunciation**: `voice/pronunciations.json` maps a word to Kokoro phonemes, for every video in
  the repo. `episode:audit` lists the words Kokoro guessed; add the ones it gets wrong. Changing the
  file marks all audio stale (`episode:audio` rebuilds only the scenes that contain the words).

## Looks

| Look | What it is |
| --- | --- |
| `terminal` | The dark data look: a grid, panels of glass, typed kickers, maps and globes, scanlines and a vignette, captions with the spoken word in the accent colour. Sets: `grid` (default), `void` (darker, code rain only), `aurora` (for the bright mood), plus the painted `summit`, `palace`, `monitor` and `none`. `mood: "bright"` lifts it (softer scanlines, photos in their own colours). The cartoon cast can stand in it. |
| `cel` | Painted cartoon sets with soft shading: `office`, `openOffice`, `cubicles`, `meeting`, `hallway`, `lobby`, `cafeteria`, `serverRoom`, `home`, `bedroom`, `street`, `summit`, `palace`, `monitor`, `none`; the other sets of the line look are drawn in line art over a painted backdrop. Bold title cards, sticker-like widgets, a day card. |
| `line` | Plain line-art cartoon on paper: `blank`, `office`, `openOffice`, `cubicles`, `meeting`, `home`, `bedroom`, `lobby`, `street`, `road`, `stairwell`, `serverRoom`, `forest`, `beach`, `cafeteria`, `hallway`, `ballroom`, `rooftop`, `startup`. |

Every look takes the channel's `name`, `tagline`, `kicker`, `labels` and the end-card button; the
terminal look also takes `brand.colors` and `brand.fonts` (the cartoon looks keep their own paper
palette, with the brand's fonts for titles). `npm run episode:still -- dev-sets` and `dev-cel` show
every set.

## Widgets

One per beat, in `widget`. All widgets work in every look unless marked; the terminal look draws the
ones marked **T** in its own style. `tone` is a colour name. Terminal look: `red`/`bad`, `gold`,
`blue`/`cyan`, `violet`/`purple`, `yellow`, `teal`/`green`/`good`, `white`, `slate`/`grey`, `emerald`,
`orange`, `pink`, `sky`, `lime` (anything else is the accent), all from `brand.colors`. Cartoon looks:
`green`/`good`, `red`/`bad`, `gold`/`yellow`, `purple`, `grey`, else blue. See them all: `npm run episode:still -- dev-widgets --frame=0,60,120 --sheet`.

| `kind` | Fields | Notes |
| --- | --- | --- |
| `title` **T** | `title`, `sub?`, `kicker?` | The title card. `kicker` defaults to the channel's; `""` hides it. |
| `logo` **T** | `tagline?`, `definition?`, `term?` | The channel's word mark; with `definition`, a dictionary entry for `term` (default: the name). |
| `stat` **T** | `value`, `label?`, `sub?`, `tone?`, `count?` | A big number that counts up (`count: false` for years). |
| `bars` **T** | `title?`, `bars: [{label, value, tone?, text?}]` | Horizontal bars; `text` replaces the printed value. |
| `chart` | `title?`, `series: [{name, points, tone?}]`, `xLabels?`, `yLabel?` | A line chart. |
| `list` **T** | `title?`, `items`, `style?` (`check`, `bullet`, `number`, `cross`, `box`), `stamp?` | Items appear one by one. |
| `quote` **T** | `text`, `who`, `when?`, `tone?` | An exact quote, attributed. Never a paraphrase in quote marks. |
| `versus` **T** | `left`, `right`, `leftSub?`, `rightSub?`, `leftHead?`, `rightHead?` | Two columns (heads default to `labels.versusLeft/Right`). |
| `scenarios` **T** | `title?`, `items: [{label, text, odds?, tone?}]`, `highlight?` | Options or outcomes side by side. |
| `memo` **T** | `from`, `title`, `body`, `sign?` | A document. |
| `progress` **T** | `label`, `value` (0-100), `sub?`, `tone?` | A bar filling up. |
| `meter` | `label`, `value` (0-100), `tone?`, `sub?` | A gauge. |
| `poster` **T** | `text`, `sub?`, `tone?` | One big word or line. |
| `clock` **T** | `time`, `label?`, `tone?` | A clock face. |
| `endcard` **T** | `ask?`, `next?` | The question (default: the episode's `ask`) and a subscribe button (follow, on Instagram). |
| `map` **T** | see [Maps and globes](#maps-and-globes) | |
| `globe` T only | `title?`, `rotate?`, `spin?`, `regions?`, `pins?`, `arcs?` | A rotating wireframe globe. |
| `log` T only | `title?`, `lines`, `tone?` | Terminal output typed line by line; a line starting with `!` is red. With `"sfx": ["typing"]` the keys sound while it types. |
| `dossier` T only | `name`, `role?`, `photo?`, `focus?`, `fields: [[k, v]]`, `status?`, `tone?`, `flag?` | A file card with a licensed photo or a flag. |
| `flags` T only | `title?`, `items: [{code?, label, sub?, pending?}]`, `highlight?`, `shown?`, `cols?` | A grid of flag tiles. |
| `flagword` T only | `text`, `flags`, `kicker?`, `sub?` | A word whose letters are filled with flags. |
| `slide` | `title`, `bullets?`, `footer?`, `big?` | A presentation slide. |
| `calendar` | `title?`, `days?`, `events`, `tone?` | A week view. |
| `inbox` | `title?`, `count`, `items` | Unread mail. |
| `email` | `from`, `to?`, `subject`, `body?`, `button?`, `stamp?` | One email. |
| `chat` | `channel?`, `messages: [{from, text, tone?}]` | A chat thread. |
| `phone` | `title?`, `notifications: [{app, text}]` | A lock screen. |
| `org` | `title?`, `levels: string[][]`, `highlight?`, `cross?` | An org chart. |
| `matrix` | `title?`, `x`, `y`, `quadrants` (4), `dot?`, `dotLabel?` | A 2x2. |
| `bell` | `title?`, `labels?`, `highlight?`, `highlightLabel?` | A bell curve. |
| `invoice` | `title?`, `lines: [[item, amount]]`, `total`, `stamp?` | A bill. |
| `board` | `title?`, `columns`, `cards: [[column, text]]` | A kanban board. |
| `form` | `title`, `rows: [{label, rating?}]` | A review form. |
| `stickies` | `title?`, `notes` | Sticky notes. |
| `ticket` | `key`, `title`, `status`, `points?`, `fields?` | An issue tracker ticket. |
| `portal` | `title?`, `heading?`, `fields: [{label, value, error?}]`, `button?`, `stamp?`, `tone?` | A web form. |

Flag codes (src/stage/Flags.tsx): `us cn ru ua eu de gb fr pl dk gl ve ir in tr br jp ussr white za eg et
ae id by bo kz cu my th ug uz ng vn`. Add one there when you need it.

## Maps and globes

A `map` widget draws Natural Earth 1:110m countries (public domain).

| Field | Meaning |
| --- | --- |
| `focus` | A preset (`world`, `europe`, `americas`, `eastAsia`, `middleEast`, `africa`, `southAsia`, `oceania`, `eurasia`, `greenland`, `ukraine`, `crimea`, `taiwan`, `hormuz`) or `[west, south, east, north]`. |
| `from` | Start there and fly to `focus` during the first second. |
| `center` | Central longitude of the projection (105 puts East Asia in the middle). |
| `regions` | `[{ names, tone, label?, at?, size?, shown? }]`: countries by their Natural Earth name, or a group: `@americas`, `@europe`, `@formerSoviet`, `@eastAsia`, `@gulf`, `@brics`, `@bricsPartners` (src/map/world.ts). They fill one after another. |
| `zones` | `[{ points: [[lon, lat], ...], tone?, label?, at?, size?, shown? }]`: dashed areas that are not countries. |
| `pins`, `arrows` | `[{ at, label?, tone? }]`, `[{ from, to, tone?, label? }]` with `[lon, lat]` points. |
| `under` | Draw the map under the stage (with `set: "none"`): the cast stands on it. |
| `instant` | Everything at once, no staggered reveal. |

A `globe` takes `rotate: [lon, lat]` (the side facing you), `spin` (degrees per second), `regions`,
`pins` and `arcs: [{ from, to, tone? }]`. Episodes that show a map or globe get the `mapNote` credit.

## Photos, clips and soundbites

Every file shown lives under `public/media/<channel>/` and has an entry in `channels/<channel>/media.json`,
keyed by its path under `public/`:

```json
{
  "media/example/harbour.jpg": {
    "title": "Harbour at dawn",
    "credit": "Jane Doe",
    "license": "CC BY 4.0",
    "source": "https://commons.wikimedia.org/wiki/File:Harbour.jpg",
    "kind": "photo"
  }
}
```

`kind` is `photo`, `video`, `map`, `document` or `image` (the on-screen credit says it). Allowed
licences: public domain, CC0, CC BY. A file supplied with the rights confirmed by hand adds
`"cleared": "<who>, <date>"` and is listed instead of blocked. Keys starting with `_` are comments.
The credit shows on screen while the file does and goes into every description that uses it, with the
CC licence links. Fetch from Wikimedia Commons with the licence recorded for you:

```bash
voice/.venv/Scripts/python tools/fetch_commons.py --channel=example "File:Some photo.jpg" some-photo.jpg [--width=1920] [--kind=map]
```

(`voice/.venv/bin/python` on macOS and Linux.) It refuses anything but public domain, CC0 and CC BY.
Where to find good pictures: [docs/MEDIA.md](../docs/MEDIA.md).

**`media`** on a beat:

| Field | Meaning |
| --- | --- |
| `src` | `"media/<channel>/file.jpg"` (or `.mp4`). |
| `side` | `"center"` (full frame, default), `"left"`, `"right"` (an inset beside the cast). |
| `move` | Ken Burns on photos: `"in"` (default), `"out"`, `"left"`, `"right"`, `"none"`. |
| `focus`, `zoom` | CSS object-position of the point of interest; `zoom: 2` enlarges around it. |
| `from` | Seconds into a clip. |
| `caption` | Lower-third label. |
| `sepia` | Archive look. |
| `dim`, `tint`, `label` | Terminal look: a background-coloured veil (0-1), `"green"` monochrome or `"none"`, the header line ("ARCHIVE // 1950"; default `labels.image`/`labels.feed`). |

**Soundbites.** A scene with `"bite": { "src": "media/<channel>/talk.mp4", "from": 12.4, "to": 19.8 }`
plays that cut of the recording instead of the narrator. `narration` must then be the exact
transcript of the cut (captions and cues use it); `episode:audio` times its words with Whisper and
warns where they differ from what is heard. A beat whose `media.src` is the same file, with no `from`,
plays the picture in sync. The recording needs a media.json entry like any file (public-domain
hearings and speeches; [docs/RECORDED-TALKS.md](../docs/RECORDED-TALKS.md)).

## The cartoon stage

The stage is 1920x1080 with the ground at y 836; x runs left to right. `cast`, `props` and `notes`
take objects or compact strings ([src/lib/shorthand.ts](src/lib/shorthand.ts)):

```
cast:  who[:pose[:face]][@x[,y]][*scale][<|>|!][~toX][+desk|+chair|+front|+armchair|+perch][^hold[=text]][#TAG][|speech]
       "you:typing:tired@640+desk#YOU"   "greg:point:smug@1250<|Quick sync?"   "you:walk@200~900"
       "priya:think@900|?Is this a meeting"   (a speech starting with ? is a thought bubble)
props: kind[:variant][@x[,y]][*scale][<][|text]
       "door@1500|HR"   "plant:dead@300"   "papers@800,690*1.4"   "clock@960,300|9:00"
notes: TEXT@x,y[>x2,y2]
       "$900/HOUR@1400,260>1300,420"   (a red marker note, with an arrow to x2,y2)
```

`<` and `>` face left or right, `!` faces the camera; `~x` walks there during the beat; `+front`
seats the actor behind a desk facing the camera. A bubble or tag carried over unchanged from the
previous beat stays put (no second pop).

- **Cast** (fictional; real people never appear as drawings, only in licensed photos): `you`, `greg`,
  `priya`, `kevin`, `brenda`, `leon`, `dave`, `sam`, `coach`, `owl`, `it`, `guard`, `bot`, `vp`,
  `founder`, `diplomat`, `soldier`, `parrot` (perches with `+perch`), `extra` .. `extra6`. See
  `dev-cast`. Caption speaker chips name them (src/components/Captions.tsx `SPEAKERS`).
- **Poses**: `stand wave point pointUp shrug armsUp cheer panic facepalm think crossed hips typing sit
  slump headDesk sleep walk run present hold carry phone clap kneel lie jump crouch trustFall catch
  talk dance bow read sitFloor shiver nod rest chin` (`dev-poses`).
- **Faces**: `neutral happy grin sad shock angry tired dead smug nervous blank sleep cry wink bored`.
- **Held items** (`^item`, `^item=text`): `mug phone briefcase clipboard box paper laptop pizza badge mic
  sticky sign bagel trophy suitcase umbrella stapler tablet ticket flag newspaper` (`^flag=fr`).
- **Props**: `desk chair laptop monitor mug papers plant door gate whiteboard screen printer cooler
  clock pizza box briefcase trophy poster building car bus tree bed alarm phone server fire beanbag
  pingpong table podium stairs helicopter sticky money bagels elevator couch umbrella palm suitcase
  coffeeMachine trash house raft campfire sign cake window exit rope lamp badge chandelier speaker rug
  binders paperStack cabinet frontDesk ticketMachine queueSign fridge toaster flag deskFlag tv tanker
  barrel chip warhead globe gasPump pylon` (`dev-props`). Some take a variant: `plant:dead`,
  `door:open`, `screen:chart`/`screen:down`, `car:driver`, `bus:passengers`, `alarm:ring`,
  `desk:bare`, `badge:denied`, `raft:sinking`, `flag:<code>`.
- **Effects** (`fx`): `confetti rain sweat shake alarm zzz flash smoke emails papers money stars hearts
  question sparkles notifications tickets`.
- **Notes**: red marker annotations; objects take `color`, `size`, `rotate`.
- **Day card**: a scene's `day`. **HUD**: `hud` on a scene or beat, e.g. `{ "MEETINGS": "3", "COFFEE": "5" }`;
  numbers count when they change.
- **Camera**: frames the stage on the named actors (see the beat table); the stage zooms smoothly
  between shots.

## Dialogue

A scene can be spoken by several voices:

```json
{ "id": "s01", "lines": [
  { "who": "narrator", "text": "Monday, nine a.m." },
  { "who": "greg", "text": "Quick sync, everyone?" },
  { "who": "priya", "text": "Is this about the last sync?", "pause": 0.6 }
], "beats": [ ... ] }
```

`narrator` lines use the episode's Kokoro voice. A cast id is voiced from
[voice/voices.json](../voice/voices.json): `voice` is a Pocket TTS voice, `kokoro` the Kokoro voice used
when Pocket TTS is not installed, `fx` optional ffmpeg filters (the parrot's). Out of the box every
line is Kokoro. For distinct character voices, install the optional environment once (Pocket TTS needs
its own torch):

```bash
uv venv voice/.venv-voices --python 3.12
uv pip install --python voice/.venv-voices pocket-tts soundfile numpy faster-whisper
```

(or set `CHARACTER_VOICE_PYTHON` to a Python that has them). Either way the captions carry a speaker chip on
character lines and the speaking actor's mouth moves. Pocket TTS ignores `pronunciations.json`: keep invented names out of
character lines. Try it on one scene first: synthetic dialogue is easy to make slow and unfunny
([docs/VOICE.md](../docs/VOICE.md)).

## Formats and safe zones

| Format | Frame | Where things go |
| --- | --- | --- |
| `video` | 1920x1080 | Widgets anywhere; captions along the bottom. |
| `short` | 1080x1920 | Widgets in y 250-1210, x 60-1020; captions from y 1250; the bottom 470 px stay clear for YouTube's title and channel line, the right edge for its buttons. |
| `instagram` | 1080x1920 | As a Short, captions kept 140 px clear of the right-hand buttons; widgets inside the 3:4 profile-grid crop (y 240-1680). The end card asks to follow; the caption replaces the description; the narration must not point to YouTube. |

The same widgets lay themselves out for each frame ([src/lib/layout.tsx](src/lib/layout.tsx)).

## Music and sound effects

- **Music** comes from [public/music/catalogue.json](../public/music/catalogue.json) (Kevin MacLeod, CC BY
  4.0; `npm run setup` downloads and levels the beds). It loops under the voice and ducks while
  anyone speaks, swelling in real pauses. The credit goes into the description by itself.
- **Sound effects** (public/sfx, synthesized by `tools/make_sfx.py`): `typing click select ping
  whoosh impact boom riser data scan transmission projector pulse glitch1 glitch2 glitch3`. Place them
  per beat: `"sfx": ["typing"]`, `"sfx": ["boom", "riser@-2.6", "ping@1.2*0.5"]` (`name[@seconds][*volume]`;
  negative seconds count back from the end of the beat). `"typing"` on a `log` beat plays while the
  lines type. The automatic effects (cuts, widget events) are off unless the episode sets
  `"sfxAuto": true`. Keep them sparse.
- **Mastering**: the publish render runs a two-pass loudnorm to -16 LUFS integrated, -1.5 dBTP.

## Thumbnails and channel art

`thumbnail` on an episode (required for a video, 1280x720; optional 1080x1920 cover for vertical
formats):

| Field | Meaning |
| --- | --- |
| `text` | Big title; `*stars*` mark words in the accent colour, `\n` breaks lines. No dates or episode numbers (blocked). |
| `sub`, `chip`, `accent`, `bg` | A second line, a small label chip, the star colour (tone or hex), the background. |
| Terminal look: `photos`, `photoFocus`, `photoZoom` | Licensed photos side by side behind the title. |
| Terminal look: `backdrop`, `backdropFocus`, `backdropZoom` | A picture behind everything in its own colours (a historic map). |
| Terminal look: `art`, `regions` | Without photos: `"globe"` (default; the wireframe globe turned toward `regions`) or `"map"` (a world map lighting `regions`). |
| Terminal look: `flags` | Title letters filled with flags. |
| Cartoon looks: `set`, `dark`, `cast`, `props`, `notes`, `fx` | A staged scene as on a beat. |

Channel art (`npm run episode:kit`): `banner-<channel>` (2560x1440; keep the middle 1546x423 for
phones), `avatar-<channel>` (800x800), `watermark-<channel>` (150x150), from the channel's name,
tagline, handle and brand.

## Checks

`npm run episode:check` (X blocks the publish render, ! warns):

| Blocks | Warns |
| --- | --- |
| Unknown music bed or missing file | Sources without a URL |
| `[brackets]` in narration | A Short without `parent` |
| Narration audio missing or stale (text, voice, speed, pacing, lines, bite or pronunciations changed) | Runtime over the format's `targetSec` (video: 25% over) or the video `maxSec` |
| A media file missing, unlicensed, or not PD/CC0/CC BY (`cleared` files are listed, not blocked) | Words outside the format's `words` range |
| A date on the thumbnail (or a vertical video's first title card, its cover); "episode 3", "ep. 3", "part 3" in any widget, media label or the thumbnail | Fewer than 3 chapters |
| No `sources` / no `factsAsOf` where `checks` require them | An Instagram hook or narration pointing to YouTube |
| Title over 100 characters or with `<` `>` | Media used under `cleared` |
| A Short over `maxSec` (180 s at most), an Instagram video over `maxSec` (180 s at most), over 5 caption hashtags | |
| Description over 5000 characters (caption 2200), tags over 500 | |

`npm run episode:audit` adds what only a render shows: cues not found in the narration (the beat start
is guessed), beats under 0.8 s, caption lines too wide, Kokoro's guessed words and number readings,
and silences longer than the pacing allows.

## Outputs

```
out/episodes/<channel>/
  art/                         banner-2560x1440.jpg, avatar-800.png, watermark-150.png
  stills/<id>/                 episode:still PNGs (stills/<id>-sheet.png: the contact sheet)
  <day>/<id>-<slug>/           the upload folder; <day> = factsAsOf, else the day it was first made
    <id>-<slug>.mp4            the publish render
    <id>-description.txt       hook, ask, chapters, footer, sources, credits, AI-voice note, hashtags
    <id>-thumbnail.jpg         (a vertical format: <id>-cover.jpg for Instagram)
    <id>-upload.md             title, tags, Studio settings, the comment to pin, what to do by hand
    <id>-caption.txt           Instagram only
    ep01s-...                  a Short or Instagram cut lands in its parent's folder
    drafts/                    --draft and --scenes renders
```

Changing `factsAsOf` moves the folder to the new date.

## Uploading to YouTube

`npm run episode:upload` publishes a rendered episode with its title, description, tags, thumbnail,
category, language, made-for-kids and altered-content answers, and adds it to the playlist.

**One-time setup** (all in the Google account that owns the channel; more in
[docs/YOUTUBE.md](../docs/YOUTUBE.md)):

1. In the [Google Cloud console](https://console.cloud.google.com), create a project and enable the
   **YouTube Data API v3**.
2. Configure the OAuth consent screen (Google Auth Platform): audience **External**, then **Publish
   app**. In "Testing", Google expires the sign-in after 7 days.
3. Create an OAuth client of type **Desktop app**, download its JSON and save it as
   `secrets/youtube-client.json`. One client serves every channel.
4. Sign in once per channel:
   ```bash
   npm run episode:upload -- example auth
   ```
   A browser opens; pick the channel's account (and the channel, if the account has several). Google
   may warn that it "hasn't verified this app": it is your own; Advanced > Go to (your app). The
   refresh token is saved as `secrets/youtube-token-<channel>.json`. It is a password: `secrets/` is
   ignored by git; never paste or send it.

**Each upload:**

```bash
npm run episode:upload -- example --dry          # the plan: which episode, title, sizes, and what is missing
npm run episode:upload -- example                # the next episode not yet on YouTube, published now
npm run episode:upload -- example/ep02 --at=2026-12-20T17:00   # scheduled (local time; uploads private until then)
npm run episode:upload -- example ep01s --private
```

Without an id it takes the next one: the first episode, in id order, after the last one recorded in
`channels/<channel>/uploads.json` (or found on the channel by its title). It refuses while the video,
thumbnail or description is missing, while a blocking check fails, when the sign-in belongs to another
channel than `youtube.channelTitle`, and when the episode is already up (`--force` uploads again).
`--at` must be at least 15 minutes ahead. Instagram videos are skipped: post those by hand with the
caption from the kit. The upload is resumable (32 MB chunks); then it sets the thumbnail and the
playlist, records the video id in `uploads.json` (commit it) and prints what is left to do by hand in
YouTube Studio: the end screen (a Short: its related video) and pinning the `ask` as a comment. A
Short's description links its parent from `uploads.json` (or the parent's `youtube` field): after the
parent is up, run `node explainers/scripts/describe.mjs <channel>/<short>` (or render the Short again)
before uploading the Short.

`--dry` never needs secrets: it prints the plan and a "fix" list (no client file, no token for this
channel, a missing render) and exits 1 if anything is missing.

## Changing the engine

- **Entry points**: [src/index.ts](src/index.ts) registers [src/Root.tsx](src/Root.tsx), which builds one
  folder of compositions per channel from [src/lib/registry.ts](src/lib/registry.ts). The registry finds
  every `channel.json`, `media.json` and episode at bundle time (webpack `import.meta.webpackContext`),
  so nothing needs registering.
- **Brand**: [src/theme.ts](src/theme.ts) holds mutable `T` (terminal palette), `fonts`, `LABELS` and
  `BRAND`; `applyBrand(channel)` sets them at the top of every composition. Use them (and
  `alpha()`/`mix()`) instead of literal colours or names.
- **Defaults**: [src/lib/episodeDefaults.ts](src/lib/episodeDefaults.ts) fills an episode from its
  channel; the Node scripts import it directly and `voice/build_audio.py` mirrors it. Keep them in step.
- **Timing**: [src/lib/timeline.ts](src/lib/timeline.ts) (scene lengths) and
  [src/lib/timing.ts](src/lib/timing.ts) (beats from cue words); `scripts/lib.mjs` and the description's
  chapter times use the same rule.
- **Widgets**: [src/widgets/](src/widgets/) (`Widgets.tsx` cartoon, `TerminalWidgets.tsx` terminal,
  `MapWidget.tsx`, `GlobeWidget.tsx`); add the type to `Widget` in types.ts and a case in each renderer.
  **Stage**: [src/stage/](src/stage/) (Stick figures, props, sets, fx, flags).
- **Checks** live in `checkEpisode` in [scripts/lib.mjs](scripts/lib.mjs); a check with `true` blocks.
- **Dev sheets**: `dev-poses`, `dev-cast`, `dev-props`, `dev-sets`, `dev-cel`, `dev-widgets` in the
  Studio or via `episode:still`. Render a sheet after a change to the stage or widgets.
- **Render settings** are in [remotion.config.js](remotion.config.js). It is JavaScript on purpose:
  Remotion's CLI wants a `tsconfig.json` at the repo root for a TypeScript config, and this repo keeps
  one per project (`explainers/`, `tutorials/`). The scripts pass the same settings to
  `@remotion/renderer` themselves.
- After any change: `npm run typecheck`, `npm run episode:check`, and stills of an affected episode.
