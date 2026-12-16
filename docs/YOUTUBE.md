# Publishing: YouTube, Shorts and Instagram

Setting up a channel, what to fill in for every video, uploading through the YouTube Data API, and the
vertical versions. Platform limits are as of late 2026; they change, so check the platform's own help
page when something doesn't fit.

## Before you start

- **Use a personal Google account, not a work one.** An employer's admin can block YouTube or end up
  owning the channel.
- **Create the channel as a Brand Account** (youtube.com/channel_switcher > Create a channel), so other
  people can help manage it later without your password.
- **Claim the handle first** (youtube.com/handle), and the same handle on Instagram and TikTok on the
  same day. Only each platform can confirm a handle is free; pick a fallback before you need it. If your
  videos show the handle on screen, settle it before the first render.
- **Verify the channel by phone** (youtube.com/verify). Custom thumbnails need it.

## Channel setup

| Slot | Size | Notes |
| --- | --- | --- |
| Banner | 2560×1440, JPG or PNG, under 6 MB | Name, tagline and mark inside the centred 1546×423 safe area: phones show only that; TVs show it all |
| Profile picture | 800×800 | Shown as a small circle: one simple mark in the middle |
| Video watermark | 150×150 transparent PNG | Display for the entire video; it becomes a subscribe button on hover |
| Description | 1,000 characters at most | What the channel does, its promise, its standards, its rhythm, the tagline |
| Keywords | Settings > Channel > Basic info | A dozen topics people search for |
| Links | | The Instagram or TikTok profile, a website |

The channel art can be drawn in code like the videos (the author's channels rendered banner, avatar and
watermark as Remotion stills), so it matches the look exactly.

An about text that worked, for the geopolitics channel:

```text
The world is changing faster than the headlines. Resilience Monitor reads the signals behind them: geopolitics, defence, energy and the economy.

Each briefing takes one moment that could reshape the world and explains it calmly: what each power wants, how the map looks from each capital, what history says, and which signals to watch next.

Every fact is dated and sourced in the description. Analysis and scenarios are clearly marked as ours.

New briefings when the world moves.

Read the signals before the shock.
```

(One line per paragraph, so it pastes without hard line breaks.)

**Layout** (Customization > Layout): a channel trailer for people who haven't subscribed (30–60 s; the
comedy channel's ran 46 s, kept out of the playlists), the latest upload as the featured video for
returning subscribers, then sections: Videos, Popular videos, the playlists.

**Playlists:** one per format to start ("Briefings", "Shorts"); themes later if they help.

**Upload defaults** (Settings > Upload defaults):

- **Category:** News & Politics, Comedy or Education, whichever the channel is.
- **Language** of title, description and video: English.
- **Audience: not made for kids.** Set it on the channel too (Settings > Channel > Advanced settings).
- **License:** Standard YouTube License; embedding allowed.
- **Comments on, holding potentially inappropriate ones for review.** Political comments need
  moderation.
- **Default tags:** a few the channel always uses.
- **Altered or synthetic content:** the author's channels answer **No**. Photos and footage are real and
  unaltered, the comedy is plainly cartoon or drawn screens, the AI narrator does not imitate a real
  person, and every description says the voice is AI. See [VOICE.md](VOICE.md#saying-its-an-ai-voice)
  for when the answer is Yes.

## Every video

| Field | Limit | Practice |
| --- | --- | --- |
| Title | 100 characters | The question the video answers; key words first; no dates, no episode numbers |
| Description | 5,000 characters | Hook, chapters, the question, sources, credits, notes ([PLAYBOOK.md](PLAYBOOK.md#10-description-chapters-tags-sources-credits)) |
| Chapters | At least 3, the first at 0:00, each at least 10 s | Timestamps in the description, from the scene starts |
| Tags | 500 characters in all | Channel defaults plus the story's names |
| Thumbnail | 1280×720, JPG or PNG, under 2 MB | [PLAYBOOK.md](PLAYBOOK.md#9-thumbnails-and-titles) |
| Subtitles | | Upload a tutorial's `.srt` |
| End screen | Last 5–20 s; the video must be at least 25 s | Subscribe and "Best for viewer" over the end card |
| Pinned comment | | The question for the comments |

- `npm run episode:kit` writes each video's upload kit: the thumbnail and the text to paste. What it
  contains is in [explainers/README.md](../explainers/README.md).
- **Upload as Private, watch the processed version once with sound, then publish or schedule.**
- **The end screen and the pinned comment are set by hand** in YouTube Studio (Editor > End screen >
  Import from video, if an earlier video has one). The API can do neither.

## Uploading with the YouTube Data API

`npm run episode:upload` uploads a finished video with its title, description, tags, thumbnail and
playlist, straight from the kit. Its exact arguments (dry run, scheduling, private) are in
[explainers/README.md](../explainers/README.md).

### One-time setup

All of it in the Google account that owns the channel.

1. **[Google Cloud console](https://console.cloud.google.com):** create a project.
2. **APIs & Services > Library:** enable **YouTube Data API v3**.
3. **Google Auth Platform** (the OAuth consent screen): choose the **External** audience, then
   **Publish app**. While the app is in "Testing", Google expires the sign-in after 7 days and every
   upload asks you to sign in again.
4. **Clients > Create client > Desktop app.** Download its JSON and save it as
   `secrets/youtube-client.json`. `secrets/` is ignored by git.
5. **Sign in once** with `npm run episode:upload` in its auth mode (for example
   `npm run episode:upload -- <channel> auth`; see [explainers/README.md](../explainers/README.md)).
   - **Pick the right channel.** If one Google account holds several channels, the sign-in asks which
     one. Signing in to the wrong one uploads to the wrong one.
   - Google warns that it "hasn't verified this app": it is your own app. Advanced > Go to (your app).
6. **The token the sign-in saves is a password.** It stays in `secrets/`: never commit it, paste it or
   send it.

### Each upload

- Check the plan first (which video, its title, the description's length, the tags), then upload.
  Videos are a few hundred MB; the upload is resumable.
- Then by hand: the end screen, the pinned comment, and a Short's related video.
- **Quota:** uploads had their own quota of 100 a day when this was written; the thumbnail and playlist
  calls use the project's ordinary daily quota. Plenty for a channel; check the Data API's quota page
  before bulk uploads.
- **Unaudited projects:** since November 2026, videos uploaded from an unaudited API project are no
  longer locked to private (Data API revision history). If yours come out locked, check that page.

## Shorts

A Short is any vertical (or square) video up to 3 minutes. The author's are under 60 seconds.

- **1080×1920.** Keep the bottom 470 px free for YouTube's title and channel line and the right edge
  free for its buttons. The geopolitics layout puts widgets in a stage at x 60–1020, y 250–1210, captions
  from y 1250, and map titles at y 150, under the top bar.
- **The shape of a Short:** the news in the first sentence over the cover frame (the title on a photo),
  three or four facts with a picture each, one line of analysis marked as such, then "The full briefing
  is on the channel." and an end card.
- **Publish the long video first, then the Short.** In Studio > Details, set the Short's **Related
  video** to the long one, so viewers can go from the Short to the full video. Once the long video is
  live, put its link in the Short's description too, with `#Shorts`.
- **Thumbnail:** the first frame is the cover. Where the YouTube app offers a custom thumbnail for a
  Short, upload the vertical one; where it only lets you pick a frame, pick the title in the first
  seconds.
- No end screens on Shorts. Put them in a **Shorts** playlist.

## Instagram Reels

- **Account:** Professional > Creator (insights, Trial Reels, the music library). Bio at most 150
  characters. Link the YouTube channel. Use the same profile picture on every platform.
- **Length:** Reels can run 3 minutes. The geopolitics channel's Instagram videos stay at 2:30 at most
  and tell the whole story on their own: they never point to YouTube.
- **1080×1920, with captions narrowed** (x 100–940) to clear the like, comment, share and audio buttons
  down the right side.
- **Cover:** upload the 1080×1920 cover JPG (Edit cover > Add from camera roll). The profile grid shows a
  centred 3:4 crop (y 240–1680 of 1920): keep the title inside it and check the grid preview.
- **Caption:** at most 2,200 characters and 5 hashtags (Instagram's cap since December 2025; hashtags in
  your first comment count too). The hook, the question, then the record: sources by title (links don't
  work in captions), photo and music credits, the AI-voice note.
- **The end card says FOLLOW, not SUBSCRIBE.** A video posted to several apps can tap both: the comedy
  outro taps Follow, then Subscribe.
- **Turn on the AI label** (Advanced settings) for AI narration.
- **Share to Feed on.** Post the original MP4, never a download from another app with its watermark.
- **Pin your own comment** with the question, and reply to comments in the first hour.

What to read in Insights, per Reel:

- **Skip rate / 3-second hold:** people swiping in the first second means the hook is weak.
- **Average watch time against length:** under about 70% means it drags; cut a step.
- **Sends:** shares by direct message are the strongest signal for reach on Instagram, and the whole
  point of relatable comedy.
- **Rewatches:** people going back to read a fast punchline.

## Cross-posting plans

**A news story as a set.** One story makes three videos, each with its own script and audio: the long
video, a Short that points to it, and an Instagram video that stands alone with a different music bed.
Publish the long video, then the Short the same day; the Instagram video can go before or after.

**Comedy reels on every app.** The office-comedy reels went out as one MP4 to Instagram, TikTok and
YouTube Shorts on the same day:

- **Every weekday at 12:00 New York time** (17:00 London): lunch in the US and the end of the workday in
  Europe, when people send office jokes to coworkers. After three weeks, Insights shows when followers
  are active; move the time if needed.
- **The first two weeks: short reels that need no context** (under 45 s). A new account is judged on
  whether strangers watch to the end.
- **Seasonal reels on their date**; in holiday weeks, three posts, the longer stories.
- **Mix the grid:** spread the screen types and keep neighbours in different colours.
- **After week 2, pin the three best** to the top of the grid.
- **Checkpoints after 10 and 20 posts:** read the hold, the watch percentage and the sends; write what
  worked into the channel's `SERIES.md`, and make the next batch from it.
- **When one takes off, make one or two more of its kind that same week**, while people are still
  finding the account.
- **Keep at least three weeks of posts ready.**
- **Trial Reels** (shown to non-followers first) need some followers; once you have them, use them for
  tests (a second hook line, a trending sound), not for every post.
- **A version without music** lets you add a trending sound from the app's own library, kept low under
  the effects.
- Instagram's Share to Facebook switch is free extra reach.

## Cadence and habits

- **Launch with a small backlog:** the trailer and three videos, the strongest first, so the first
  visitors can binge. Then one a week, same day and hour. A backlog of seven more gave seven weeks to
  make new videos and read the comments.
- **A news channel publishes when the world moves**, and a preview before its event.
- **One upload folder per story and day.** Everything to upload for a long video, its Short and its
  Instagram video sits in one folder: each video, its description or caption, its thumbnail or cover,
  and its upload notes (title, tags, Studio settings). Draft renders go in `drafts/` inside it, earlier
  versions in `old/`. Upload from that folder and nothing gets mixed up.
- **Monetization:** the YouTube Partner Program asked for 1,000 subscribers plus either 4,000 public
  watch hours in 12 months or 10 million Shorts views in 90 days when this was written; check YouTube's
  official page. Mid-roll ads need videos of 8 minutes or more.
- **Keep every video distinct.** YouTube's policy against mass-produced, repetitive content is the main
  risk for a channel built on templates. New scripts and new pictures every time keep you clear of it.
