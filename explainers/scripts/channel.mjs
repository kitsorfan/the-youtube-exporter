// npm run episode:kit [-- <channel>/<id> ... | <channel>/all | <channel> | all] [--no-art] [--port=3333]
//
// Channel art for every channel named (out/episodes/<channel>/art/: banner, avatar, watermark) and, per
// episode, an upload kit next to its video in the upload folder out/episodes/<channel>/<day>/<id>-<slug>/
// (a Short shares its parent's folder): <id>-thumbnail.jpg, <id>-description.txt (if the render has not
// written it yet), <id>-upload.md (title, tags, YouTube Studio settings from channel.json "youtube").
// A Short gets a vertical 1080x1920 <id>-thumbnail.jpg when its episode has a `thumbnail`.
// An Instagram video gets <id>-cover.jpg (1080x1920), <id>-caption.txt and Instagram's settings instead.
import { renderStill, selectComposition } from "@remotion/renderer";
import fs from "node:fs";
import path from "node:path";
import {
  bundleEngine,
  CAPTION_LIMIT,
  captionHashtags,
  checkEpisode,
  compositionId,
  descriptionLines,
  episodeFiles,
  epKey,
  expandIds,
  fmtTime,
  isInstagram,
  isShort,
  loadChannel,
  loadEpisode,
  main,
  OUT,
  parseArgs,
  readManifest,
  rel,
  runtimeSec,
  sibling,
  tagChars,
  uploadedUrl,
} from "./lib.mjs";

const CATEGORY = { 1: "Film & Animation", 10: "Music", 17: "Sports", 19: "Travel & Events", 20: "Gaming", 22: "People & Blogs", 23: "Comedy", 24: "Entertainment", 25: "News & Politics", 26: "Howto & Style", 27: "Education", 28: "Science & Technology" };

main(async () => {
  const { positional, flags } = parseArgs(process.argv.slice(2));
  const keys = expandIds(positional);
  if (!keys.length) throw new Error("No episodes found under channels/*/episodes/.");
  const port = flags.port ? Number(flags.port) : null;
  const serveUrl = await bundleEngine();

  const still = async (id, output, inputProps = {}) => {
    const composition = await selectComposition({ serveUrl, id, inputProps, port });
    fs.mkdirSync(path.dirname(output), { recursive: true });
    const jpeg = output.endsWith(".jpg");
    await renderStill({ composition, serveUrl, output, frame: 0, inputProps, port, imageFormat: jpeg ? "jpeg" : "png", ...(jpeg ? { jpegQuality: 92 } : {}) });
    console.log(`OK ${rel(output)}`);
  };

  if (!flags["no-art"]) {
    for (const ch of [...new Set(keys.map((k) => k.split("/")[0]))]) {
      const dir = path.join(OUT, ch, "art");
      await still(`banner-${ch}`, path.join(dir, "banner-2560x1440.jpg"), { channel: ch });
      await still(`avatar-${ch}`, path.join(dir, "avatar-800.png"), { channel: ch });
      await still(`watermark-${ch}`, path.join(dir, "watermark-150.png"), { channel: ch });
    }
  }

  for (const key of keys) {
    const ep = loadEpisode(key);
    const files = episodeFiles(ep);
    if (ep.thumbnail) await still(`thumb-${compositionId(ep.channel, ep.id)}`, files.thumbnail, { episodeId: epKey(ep) });
    // the render writes the description with chapter times; until then, one without chapters
    if (!fs.existsSync(files.description)) fs.writeFileSync(files.description, descriptionLines(ep, null).join("\n") + "\n", "utf8");
    if (isInstagram(ep)) instagramKit(ep, files);
    else youtubeKit(ep, files);
  }
  console.log("\nDone: channel art in out/episodes/<channel>/art/, upload kits next to the videos in out/episodes/<channel>/<day>/.");
});

/** The upload kit for a YouTube video or Short. */
function youtubeKit(ep, files) {
  const channel = loadChannel(ep.channel);
  const yt = channel.youtube ?? {};
  const short = isShort(ep);
  const key = epKey(ep);
  const thumbFile = path.basename(files.thumbnail);
  const descFile = path.basename(files.description);
  const tags = (ep.tags ?? []).join(", ");
  const blocking = checkEpisode(ep).filter((i) => i.blocking);
  const m = readManifest(ep);
  const sec = runtimeSec(ep, m);
  const parent = short && ep.parent ? sibling(ep, ep.parent) : null;
  const parentUrl = parent ? uploadedUrl(parent) : null;
  const playlist = short ? (yt.shortsPlaylist ?? null) : (yt.playlist ?? null);
  const language = yt.language ?? channel.language ?? "en";
  const cat = yt.categoryId ?? "27";
  const synthetic = yt.containsSyntheticMedia ?? false;
  const shortNotes = short
    ? [
        "## Short",
        `- Vertical 1080x1920, ${sec !== null ? `${sec.toFixed(1)} s` : "length unknown until the audio is built"} (a Short is 3 minutes at most; under 60 s is the usual target).`,
        "- Upload it like any video; YouTube files it under Shorts because it is vertical and short.",
        ep.thumbnail
          ? `- Thumbnail: ${thumbFile} (1080x1920). Upload it as the Short's custom thumbnail where YouTube offers that (the YouTube app's Short editor); where only a frame can be picked, pick the title card in the first seconds.`
          : "- Thumbnail: pick a frame in the Shorts editor (the title card in the first seconds reads best).",
        parent ? `- Related video: link the full video, ${parent.id} "${parent.title}"${parentUrl ? ` (${parentUrl})` : ""} (Studio > Details > Related video).` : "- Related video: link the full video if there is one.",
        "- #Shorts is in the description; the title does not need it.",
        "",
      ]
    : [];
  const lines = [
    `# Upload kit: ${key} ${ep.title}`,
    "",
    `Channel: ${channel.name}${channel.handle ? ` (${channel.handle})` : ""}`,
    `Video: ${fs.existsSync(files.video) ? path.basename(files.video) : `(not rendered yet: npm run episode:render -- ${key})`}${m ? ` (narration ${fmtTime(m.totalSec)})` : ""}`,
    short ? (ep.thumbnail ? `Thumbnail: ${thumbFile} (1080x1920)` : "Thumbnail: none (a frame of the Short, chosen in Studio)") : `Thumbnail: ${thumbFile} (1280x720)`,
    "",
    "## Upload",
    `- With the API: \`npm run episode:upload -- ${key} --dry\`, then without --dry (sets everything below except the end screen and the pinned comment).`,
    "- By hand: YouTube Studio > Create > Upload videos, and fill in what follows.",
    "",
    "## Title",
    ep.title,
    "",
    "## Description",
    `Paste ${descFile} (hook, chapters, credits). The first two lines show above "...more".`,
    "",
    `## Tags (${tagChars(ep.tags ?? [])}/500 chars)`,
    tags || "(none)",
    "",
    ...shortNotes,
    "## YouTube Studio settings",
    `- Audience: ${yt.madeForKids ? "Yes, it's made for kids." : "No, it's not made for kids."}`,
    `- Category: ${CATEGORY[cat] ?? cat}. Language: ${language}. Captions are burned in.`,
    `- Altered or synthetic content: ${synthetic ? "Yes." : "No."} The narrator is an AI voice that does not imitate a real person, and the description says so.`,
    "- Paid promotion: No. Allow embedding: Yes. License: Standard YouTube License.",
    `- Playlist: ${playlist ? `"${playlist}"` : "none set (channel.json youtube.playlist / shortsPlaylist)"}.`,
    `- Comments: on. Pin this comment: ${ep.ask}`,
    short ? "- End screen: none (Shorts have no end screens; the related-video link does that job)." : "- End screen (last 5 s, over the end card): Subscribe element + a video (\"Best for viewer\").",
    "- Visibility: upload as Private, watch the processed video once with sound, then Publish or Schedule.",
    "",
    "## Before publishing",
    blocking.length ? blocking.map((i) => `- [ ] ${i.msg}`).join("\n") : "- [x] npm run episode:check passes",
    "- [ ] Watch it once with sound (Kokoro can misread a word; fix it in voice/pronunciations.json or reword).",
    ...(ep.factsAsOf ? [`- [ ] Re-check the facts against the news of the day (facts as of ${ep.factsAsOf}).`] : []),
    "",
  ];
  fs.writeFileSync(files.upload, lines.join("\n"), "utf8");
  console.log(`OK ${rel(files.upload)}${fs.existsSync(files.video) ? "" : " (video not rendered yet)"}`);
}

/** The upload kit for an Instagram video: the caption, the cover, and the settings in the app. */
function instagramKit(ep, files) {
  const key = epKey(ep);
  const m = readManifest(ep);
  const sec = runtimeSec(ep, m);
  const blocking = checkEpisode(ep).filter((i) => i.blocking);
  const caption = fs.readFileSync(files.description, "utf8");
  const chars = [...caption.trimEnd()].length;
  const lines = [
    `# Upload kit: ${key} ${ep.title} (Instagram)`,
    "",
    `Video: ${fs.existsSync(files.video) ? path.basename(files.video) : `(not rendered yet: npm run episode:render -- ${key})`} (1080x1920, ${sec !== null ? fmtTime(sec) : "length unknown until the audio is built"})`,
    ep.thumbnail ? `Cover: ${path.basename(files.thumbnail)} (1080x1920; the title sits inside the 3:4 crop the profile grid shows)` : "Cover: none (pick a frame: the title card in the first seconds)",
    `Caption: ${path.basename(files.description)} (${chars}/${CAPTION_LIMIT} characters, ${captionHashtags(ep).length}/5 hashtags)`,
    "",
    "A video of its own, not a preview: it tells the whole story and does not point to YouTube.",
    "",
    "## Post it (Instagram app: + > Reel)",
    `- Pick ${path.basename(files.video)} from the phone's library (send it over from this folder first). Keep Instagram's own music off: the video has its music.`,
    "- Edit cover > Add from camera roll: the cover JPG. Check the profile-grid preview (3:4): the title should sit in the middle.",
    `- Caption: paste ${path.basename(files.description)} as it is. Links in a caption do not work; the credits stay as text.`,
    "- Share to Feed: on.",
    "- Advanced settings > Add AI label: on (the narration is an AI voice).",
    "- Once per phone, in Settings > Data usage and media quality: \"Upload at highest quality\" on.",
    `- After posting, pin a first comment with the question: ${ep.ask}`,
    "",
    "## Before posting",
    blocking.length ? blocking.map((i) => `- [ ] ${i.msg}`).join("\n") : "- [x] npm run episode:check passes",
    "- [ ] Watch it once with sound on a phone (captions must clear the buttons on the right).",
    "",
  ];
  fs.writeFileSync(files.upload, lines.join("\n"), "utf8");
  console.log(`OK ${rel(files.upload)}${fs.existsSync(files.video) ? "" : " (video not rendered yet)"}`);
}
