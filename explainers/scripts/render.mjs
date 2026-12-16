// npm run episode:render -- <channel>/<id> [more ...|<channel>/all|all] [--draft] [--scenes=s01,s02]
//   [--no-captions] [--no-music] [--no-master] [--concurrency=8] [--port=3333] [--sources-later]
//
// Renders 1920x1080 MP4s (1080x1920 for a Short or an Instagram video) into the upload folder
// out/episodes/<channel>/<day>/<id>-<slug>/, masters the audio (two-pass loudnorm, -16 LUFS / -1.5 dBTP)
// and writes the YouTube description (chapters + credits) next to each video as <id>-description.txt;
// for an Instagram video, the caption as <id>-caption.txt.
// --draft and --scenes renders go to the folder's drafts/ (a draft carries a DRAFT badge). A publish
// render refuses to run while a blocking check fails (npm run episode:check); --draft renders anyway.
// --sources-later lets a publish render through when the only blocker is an empty `sources` list
// (then add the sources to the description by hand).
// --port pins Remotion's local file server: use it when another dev server already listens on 3000.
import { renderMedia, selectComposition } from "@remotion/renderer";
import fs from "node:fs";
import path from "node:path";
import { bundleEngine, checkEpisode, compositionId, episodeFiles, epKey, expandIds, ffmpegLoudnorm, fmtTime, isInstagram, loadEpisode, main, measureLoudness, parseArgs, rel, writeDescription } from "./lib.mjs";

main(async () => {
  const { flags, positional } = parseArgs(process.argv.slice(2));
  const keys = expandIds(positional);
  if (!keys.length) throw new Error("No episodes found under channels/*/episodes/.");
  const draft = Boolean(flags.draft);
  const sourcesLater = Boolean(flags["sources-later"]);
  const scenes = typeof flags.scenes === "string" ? flags.scenes.split(",") : [];
  const port = flags.port ? Number(flags.port) : null;

  const plans = [];
  for (const key of keys) {
    const ep = loadEpisode(key);
    const issues = checkEpisode(ep);
    console.log(`\n${epKey(ep)} | ${ep.title}`);
    for (const i of issues) console.log(`  ${i.blocking ? "X" : "!"} ${i.msg}`);
    const waived = (i) => sourcesLater && i.code === "no-sources";
    if (sourcesLater && issues.some(waived)) console.log(`  --sources-later: add the sources to the description by hand before publishing`);
    if (issues.some((i) => i.blocking && !waived(i)) && !draft) {
      console.error(`  Not rendering ${epKey(ep)} for publishing: fix the X items, or pass --draft.`);
      process.exitCode = 1;
      continue;
    }
    plans.push(ep);
  }
  if (!plans.length) process.exit(1);

  console.log(`\nBundling...`);
  const serveUrl = await bundleEngine();
  for (const ep of plans) {
    const key = epKey(ep);
    const files = episodeFiles(ep);
    const suffix = [scenes.length ? "cut" : "", draft ? "draft" : ""].filter(Boolean).join("-");
    const outDir = suffix ? path.join(files.dir, "drafts") : files.dir;
    fs.mkdirSync(outDir, { recursive: true });
    const base = `${ep.id}-${ep.slug}${suffix ? "-" + suffix : ""}`;
    const raw = path.join(outDir, `${base}.raw.mp4`);
    const final = suffix ? path.join(outDir, `${base}.mp4`) : files.video;
    const inputProps = { episodeId: key, captions: !flags["no-captions"], draft, music: !flags["no-music"], onlyScenes: scenes };
    const composition = await selectComposition({ serveUrl, id: compositionId(ep.channel, ep.id), inputProps, port });
    const seconds = composition.durationInFrames / composition.fps;
    console.log(`\n${key} | ${composition.width}x${composition.height} | ${composition.durationInFrames} frames | ${fmtTime(seconds)}`);
    let lastPct = -1;
    const t0 = Date.now();
    await renderMedia({
      composition,
      serveUrl,
      codec: "h264",
      outputLocation: flags["no-master"] ? final : raw,
      inputProps,
      crf: 18,
      imageFormat: "jpeg",
      jpegQuality: 92,
      pixelFormat: "yuv420p",
      audioCodec: "aac",
      audioBitrate: "192k",
      concurrency: flags.concurrency ? Number(flags.concurrency) : null,
      port,
      onProgress: ({ progress }) => {
        const pct = Math.floor(progress * 100);
        if (pct !== lastPct && pct % 10 === 0) {
          lastPct = pct;
          console.log(`  ${pct}%  (${fmtTime((Date.now() - t0) / 1000)} elapsed)`);
        }
      },
    });
    if (!flags["no-master"]) {
      console.log("  Mastering audio (loudnorm -16 LUFS, -1.5 dBTP)...");
      ffmpegLoudnorm(raw, final);
      fs.rmSync(raw);
    }
    const loud = measureLoudness(final);
    if (loud) console.log(`  Final loudness: ${loud.I.toFixed(1)} LUFS, true peak ${loud.TP.toFixed(1)} dBTP`);
    if (loud && !flags["no-master"] && loud.TP > -1) console.log(`  ! true peak ${loud.TP.toFixed(1)} dBTP is above -1 dBTP: listen for clipping`);
    const descFile = suffix ? path.join(outDir, `${base}.${isInstagram(ep) ? "caption" : "description"}.txt`) : files.description;
    const chapters = writeDescription(ep, composition.props.timeline, descFile);
    console.log(`OK ${rel(final)}  (${fmtTime(seconds)}, rendered in ${fmtTime((Date.now() - t0) / 1000)})`);
    console.log(`OK ${rel(descFile)}${isInstagram(ep) ? "" : `  (${chapters.length} chapters)`}`);
  }
});
