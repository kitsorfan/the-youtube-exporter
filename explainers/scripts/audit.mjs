// npm run episode:audit -- <channel>/<id> [more ...|<channel>/all|all] [--verbose] [--port=3333]
//
// Renders one frame per scene with inputProps.audit = true and collects what the scenes log:
//   cue-miss          a beat cue isn't in the narration (its start is interpolated)
//   short-beat        a beat shorter than 0.8 s (flashes by)
//   caption-overflow  a caption line is wider than its box (measured with the real font)
// Then runs voice/speech_audit.py (words Kokoro has to guess, number readings, timing).
import { renderStill, selectComposition } from "@remotion/renderer";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { bundleEngine, compositionId, expandIds, loadEpisode, main, parseArgs, readManifest, ROOT, run, venvPython } from "./lib.mjs";

main(async () => {
  const { positional, flags } = parseArgs(process.argv.slice(2));
  const keys = expandIds(positional);
  if (!keys.length) throw new Error("No episodes found under channels/*/episodes/.");
  const port = flags.port ? Number(flags.port) : null;
  const missing = keys.filter((k) => !readManifest(loadEpisode(k)));
  if (missing.length) throw new Error(`No narration audio yet for ${missing.join(", ")}: run npm run episode:audio -- ${missing.join(" ")}`);
  const serveUrl = await bundleEngine();
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "episode-audit-"));
  let problems = 0;

  for (const key of keys) {
    const ep = loadEpisode(key);
    const id = compositionId(ep.channel, ep.id);
    const inputProps = { episodeId: key, captions: true, draft: false, music: false, onlyScenes: [], audit: true };
    const composition = await selectComposition({ serveUrl, id, inputProps, port });
    const logs = new Set();
    for (const seg of composition.props.timeline.segments) {
      await renderStill({
        composition,
        serveUrl,
        inputProps,
        port,
        frame: seg.from + Math.floor(seg.durationInFrames / 2),
        output: path.join(tmp, `${id}-${seg.scene.id}.png`),
        onBrowserLog: (log) => {
          if (log.text.startsWith("[audit]")) logs.add(log.text.slice(8));
        },
      });
    }
    const lines = [...logs].sort();
    const issues = lines.filter((l) => !l.startsWith("caption-fill"));
    problems += issues.filter((l) => !l.startsWith("short-beat")).length;
    console.log(`\n${key}: ${issues.length} note(s)`);
    for (const l of issues) console.log(`  ! ${l}`);
    if (flags.verbose) for (const l of lines.filter((l) => l.startsWith("caption-fill"))) console.log(`    ${l}`);
  }
  fs.rmSync(tmp, { recursive: true, force: true });

  console.log("\nSpeech audit (pronunciation + word timings):");
  run(venvPython(), ["-W", "ignore", path.join(ROOT, "voice", "speech_audit.py"), ...keys], { env: { ...process.env, PYTHONIOENCODING: "utf-8" } });
  process.exitCode = problems ? 1 : 0;
});
