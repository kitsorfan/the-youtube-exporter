// npm run episode:check [-- <channel>/<id> ... | <channel>/all | all]
//
// The definition-of-done status of each episode: audio fresh, music present, media licensed, no date or
// episode number on the thumbnail, description and tag limits, format lengths, word targets and the
// channel's editorial rules. X = blocking (a publish render refuses), ! = a warning.
import { checkEpisode, epKey, expandIds, fmtTime, loadEpisode, main, parseArgs, readManifest, wordCount } from "./lib.mjs";

main(async () => {
  const { positional } = parseArgs(process.argv.slice(2));
  const keys = expandIds(positional);
  if (!keys.length) throw new Error("No episodes found under channels/*/episodes/.");
  let failed = false;
  for (const key of keys) {
    const ep = loadEpisode(key);
    const issues = checkEpisode(ep);
    const m = readManifest(ep);
    const beats = ep.scenes.reduce((a, s) => a + s.beats.length, 0);
    console.log(`\n${epKey(ep)} | ${ep.format ?? "video"} | ${ep.title} | ${ep.scenes.length} scenes, ${beats} beats | ${wordCount(ep)} words${m ? ` | narration ${fmtTime(m.totalSec)}` : ""}`);
    if (!issues.length) console.log("  OK ready to render for publishing");
    else if (!issues.some((i) => i.blocking)) console.log("  OK ready to render for publishing (warnings below)");
    for (const i of issues) console.log(`  ${i.blocking ? "X" : "!"} ${i.msg}`);
    if (issues.some((i) => i.blocking)) failed = true;
  }
  process.exitCode = failed ? 1 : 0;
});
