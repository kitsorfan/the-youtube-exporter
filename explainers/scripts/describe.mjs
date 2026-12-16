// npm run episode:kit writes descriptions too; this one rewrites only the description, without rendering:
//   node explainers/scripts/describe.mjs <channel>/<id> [more ...|<channel>/all|all]
//
// Rewrites <id>-description.txt in the upload folder (out/episodes/<channel>/<day>/<id>-<slug>/) from the
// episode JSON and the narration manifest: use it after changing the title, hook, chapter names, tags,
// sources or credits. For an Instagram video it writes the caption (<id>-caption.txt). Chapter times
// follow src/lib/timeline.ts (6 frames lead-in + narration + 14 frames tail + holdSec per scene).
import fs from "node:fs";
import { CAPTION_LIMIT, DESCRIPTION_LIMIT, descriptionLines, episodeFiles, epKey, expandIds, isInstagram, loadEpisode, main, parseArgs, readManifest, rel, tagChars, timelineFromManifest } from "./lib.mjs";

main(async () => {
  const { positional } = parseArgs(process.argv.slice(2));
  for (const key of expandIds(positional)) {
    const ep = loadEpisode(key);
    const m = readManifest(ep);
    if (!m) {
      console.error(`${key}: no narration manifest yet (npm run episode:audio -- ${key})`);
      process.exitCode = 1;
      continue;
    }
    const text = descriptionLines(ep, timelineFromManifest(ep, m)).join("\n") + "\n";
    const file = episodeFiles(ep).description;
    fs.writeFileSync(file, text, "utf8");
    const n = [...text].length;
    const [what, limit, where] = isInstagram(ep) ? ["caption", CAPTION_LIMIT, "Instagram"] : ["description", DESCRIPTION_LIMIT, "YouTube"];
    console.log(`${epKey(ep)}: ${what} ${n} characters (${where} limit ${limit.toLocaleString("en")})${n > limit ? "  X TOO LONG" : ""} -> ${rel(file)}`);
    if (isInstagram(ep)) continue; // no tags or title on Instagram
    const tags = tagChars(ep.tags ?? []);
    console.log(`${epKey(ep)}: tags ${tags}/500 characters${tags > 500 ? "  X TOO LONG" : ""}; title ${ep.title.length}/100 (${ep.title.length > 70 ? "may be cut in search" : "fits"})`);
  }
});
