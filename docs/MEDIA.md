# Media: what you may use, and where to find it

Every photo, clip, map, track and font in a video must be one you may use, and every one is credited:
on screen while it shows, and in the description. Each channel lists its files in
`channels/<id>/media.json`; the field names are in [explainers/README.md](../explainers/README.md).

## The rule

**Only public domain, CC0 or CC BY.** Nothing else, including:

- **Never CC BY-SA.** Share-alike asks that adaptations carry the same license, and a video built on a
  BY-SA photo can be read as an adaptation, binding the whole video to BY-SA. Avoid the question.
- **No NC or ND licenses.** Non-commercial rules out a monetized channel, and you don't want to replace
  pictures the day you start earning. No-derivatives rules out a crop or a colour grade.
- **No news-agency or broadcaster footage, no stills from TV, no screenshots of other people's
  videos, no stock without a license that allows reuse.**

**"We're not monetized yet" is no exception.** A channel without ads still gets Content ID claims and
copyright strikes; three strikes close it, subscribers and all. And reused footage counts against the
channel when it later applies for monetization. When the question came up on the geopolitics channel,
the recording it wanted turned out to be a government work anyway: the license rule usually has a
legal way through.

**A license tag is a claim, not a fact.** Open the file's source page once before publishing. An
unsourced newspaper scan with a doubtful "public domain" tag was left out, all the more because a fact
check had found a misattributed photo of the same person going around. A government site can also carry agency photos
(AP, Reuters, Getty) that are not public domain: read each photo's own credit line.

## Good sources

| Source | License | Good for |
| --- | --- | --- |
| [Wikimedia Commons](https://commons.wikimedia.org), via `tools/fetch_commons.py` | Mixed; the fetcher accepts only the allowed ones | Almost anything; check each file |
| U.S. government works: White House, National Archives, Department of Defense, official congressional portraits | Public domain | Leaders, officials, events, the military |
| [Kremlin.ru](https://en.kremlin.ru) | CC BY 4.0 | Russian leadership, summits |
| [president.gov.ua](https://www.president.gov.ua) | CC BY 4.0 | Ukrainian leadership |
| Other presidencies and press offices | Varies (some CC BY 2.0 or 4.0, some public domain) | Check each one's terms |
| Universal Newsreel on the [Internet Archive](https://archive.org) | Public domain since 1976 | 1930s–1960s archive footage |
| Congressional committee recordings, from the committee's own site | Public domain (U.S. government work) | Hearings, real voices |
| Library map and poster collections | Often public domain (check the rights statement) | Old maps, posters, cartoons |
| [Natural Earth](https://www.naturalearthdata.com) | Public domain | Map data |

## Wikimedia Commons

`tools/fetch_commons.py` reads a file's license from Commons' metadata, refuses anything not allowed,
and records the credit for you. Its exact arguments are in `--help`:

```sh
voice/.venv/Scripts/python tools/fetch_commons.py --help
voice/.venv/Scripts/python tools/fetch_commons.py "File:Exact title on Commons.jpg" <destination>
```

- **Use the exact `File:` title** from the file's page on Commons.
- **Commons rate-limits original files hard.** After a few downloads it answers HTTP 429 for originals;
  once, after four episodes were fetched in parallel, every original got 429 for over half an hour while
  thumbnails still downloaded. So:
  - **ask for a standard thumbnail width** (1280 px for most pictures, 960 for a small one, 1920 for a
    full-frame backdrop). Commons serves those from a cache
    ([the standard widths](https://w.wiki/GHai)), and a 1280 px photo is plenty in a 1080p frame;
  - **fetch one episode at a time**, and let the fetcher wait out `Retry-After`.
- **Short links save description space:** `https://commons.wikimedia.org/?curid=<page id>`.
- **Many Commons photos are BY-SA.** When the only photos of something are BY-SA (a court's building,
  a 1955 ceremony from a national archive), draw it instead: a map, a document panel, a timeline.

## Footage

- **Archive newsreels:** download from the Internet Archive, cut to the seconds you use, and record the
  credit by hand in `media.json`, in the same commit as the file:

  ```sh
  ffmpeg -ss 00:01:12 -i newsreel.mp4 -t 8 -an -vf scale=1920:-2 -c:v libx264 -crf 20 yalta-arrival.mp4
  ```

  (`-an` drops the sound, since b-roll plays under the narration; `-crf 20` keeps it sharp and small.)
- **Hearings: from the committee's own site, never a broadcaster's upload.** The hearing itself is a
  public-domain government work, but C-SPAN's or a network's copy carries their claim.
- **Cutting short windows from a live archive (HLS).** U.S. Senate committees stream their archive
  through Akamai, at
  `https://www-senate-gov-media-srs.akamaized.net/hls/live/<stream>/<committee>/<committee><MMDDYY>/master/index_1.m3u8`
  (yt-dlp's `senategov` extractor lists the stream ids). The Senate's closed captions sit next to it as
  WebVTT in `text_1.m3u8`. Download the captions first to find each line's time, then cut only the
  windows you need:

  ```sh
  ffmpeg -nostdin -ss 1534.2 -i "<...>/index_1.m3u8" -t 12.5 -c:v libx264 -crf 20 -c:a aac bite-01.mp4
  ```

  `-ss` before `-i` seeks in the stream instead of downloading it all; `-nostdin` keeps ffmpeg from
  waiting on the keyboard in a script. Time each soundbite against the recording itself
  ([VOICE.md](VOICE.md#soundbites-a-real-voice)), since captions and transcripts may run on different
  clocks.

## Credits

- **On screen:** a credit line under every photo and clip while it shows. The explainers take it from
  `media.json`.
- **In the description:** every file used, by title, author, source and license (the order Creative
  Commons recommends), with a link. For example:
  `"Signing ceremony, 1945" by U.S. Signal Corps, public domain, via Wikimedia Commons: <link>`.
- **A crop or a colour grade of a CC BY photo is fine.** CC BY asks you to say you changed it, so add
  "(cropped)" to its credit.
- **Map data:** a line such as "Map data: Natural Earth (public domain). Crimea is shown as part of
  Ukraine."
- **Credit public-domain files too.** It isn't required, but it tells viewers where the picture comes
  from.

## Files someone hands you

- **Only when the person handing over the file holds the rights and confirms it**, in writing. Record it
  by hand in `media.json` with who cleared it and when, and an honest credit ("supplied by the channel",
  "Used with permission").
- **Never go and fetch such images yourself.**
- **A design sent as a picture with unknown rights gets rebuilt** from licensed parts, not used as is.

## Honest captions

- **Say what the picture is**: "a later copy", "a 1940s poster", "leaders and invited guests" for a
  photo of a summit's outreach session. Never imply it is the exact object or moment in the narration
  when it isn't.
- **Keep the colour where it carries meaning**: historical maps, flags and cartoons. Other photos and
  clips can take the channel's grade.
- **Keep printed dates off thumbnails**: a podium backdrop or a map's legend dates a picture.

## Faces of real people

Decide this per channel and write it in its `SERIES.md`. The three channels made three different
choices:

- **News:** leaders and officials appear only in licensed photos (official portraits, press-pool photos
  under a free license), unaltered apart from the colour grade. No caricatures, no AI-generated
  pictures. Private people are never pictured.
- **Education:** no faces of real people at all, not even painted portraits. The careers channel shows
  artifacts, manuscripts, documents, objects, buildings and X-rays instead.
- **Comedy:** no real people, companies or brands. The cast is fictional and drawn in code.

Thumbnails follow the same rules as the video.

## Music

The beds are Kevin MacLeod's ([incompetech.com](https://incompetech.com)), licensed CC BY 4.0: free to
use with the credit. They are listed in `public/music/catalogue.json`; `npm run setup` downloads each
one and evens it to -20 LUFS, so one set of mix levels fits them all. They are not in git.

| Bed | Mood | Used by |
| --- | --- | --- |
| `carefree` | light, friendly ukulele | tutorials, the careers channel |
| `elevator` | deadpan elevator jazz | office comedy |
| `chaos` | suspense: synth drone and percussion | geopolitics (the default) |
| `lightless`, `darkfog`, `investigations` | dark or curious ambience | geopolitics |
| `odyssey` | bright synths | geopolitics, brighter explainers |
| `beautyflow` | arpeggiated synth, forward and calm | the Instagram versions |

- **The credit**, in the description (episodes), on the end card (tutorials) and in an Instagram caption:
  `Music: "Carefree" by Kevin MacLeod (incompetech.com), licensed under CC BY 4.0: https://creativecommons.org/licenses/by/4.0/`
- **To add a bed:** pick a steady track. Measure its loudness range:

  ```sh
  ffmpeg -hide_banner -i track.mp3 -af ebur128 -f null - 2>&1 | tail -12
  ```

  Under about 10 LU (the `LRA` line) sits well under a voice. Add an entry to `catalogue.json` (title,
  artist, file, source, license, credit, mood) and run `npm run setup`.
- **No commercial music.** On Instagram and TikTok, a trending sound comes only from the app's own
  library, added in the app (post a version without music for that).
- **YouTube's Audio Library** is another source; read its terms before using a track outside YouTube.
- **Synthesized placeholder beds and effects sounded cheap** and were replaced. A real track is worth the
  credit line.

## Fonts

- **Open licenses only**, usually the SIL Open Font License: Inter, JetBrains Mono, Rubik, EB Garamond,
  Fira Sans and Mr Dafoe were all used, loaded from Google Fonts. Keep the license text next to any font
  file in the repo.
- **Never a brand's or a game's font or logo**, even for a look that borrows its style.
- **A web app's own licensed fonts** (for tutorials) are each person's own copy and never committed;
  `tutorials/products/*/fonts/` is ignored.

## Keep media small

Git keeps every version of every file forever.

- Cut clips to the seconds you use; fetch 1280 px thumbnails rather than originals; save photos as JPEG.
- GitHub rejects files over 100 MB and warns above 50 MB.
- Past about 1 GB of media, move it to Git LFS ([WORKFLOW.md](WORKFLOW.md#what-belongs-in-git)).
