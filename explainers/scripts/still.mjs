// npm run episode:still -- <channel>/<id> [sceneId|all] [--beats] [--at=0.3,0.8] [--frame=123] [--no-captions] [--sheet] [--port=3333]
// npm run episode:still -- dev-widgets --frame=0,60,120      (any other composition: dev sheets, thumb-..., banner-...)
//
// PNG stills -> out/episodes/<channel>/stills/<id>/ (dev sheets: out/episodes/_dev/stills/<id>/).
// --beats renders one still per beat, 60% into the beat (beat starts are found from the cue words the
// same way the scene does it); --at picks points in each scene instead (fractions). --sheet then tiles
// them into one contact sheet (<id>-sheet.png next to the folder) with tools/contact_sheet.py.
// Look at the stills before anyone reviews the video: text overflow, overlaps and empty frames show up here.
import { renderStill, selectComposition } from "@remotion/renderer";
import fs from "node:fs";
import path from "node:path";
import { bundleEngine, channelIds, compositionId, epKey, isVertical, loadEpisode, main, parseArgs, rel, resolveKeys, ROOT, run, stillsDir, venvPython } from "./lib.mjs";

const clean = (w) => w.toLowerCase().replace(/[’']/g, "'").replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
const findCue = (words, cue, from) => {
  const parts = cue.split(/\s+/).map(clean).filter(Boolean);
  outer: for (let i = Math.max(0, from); i <= words.length - parts.length; i++) {
    for (let k = 0; k < parts.length; k++) {
      const w = clean(words[i + k].word);
      const rest = w.startsWith(parts[k]) ? w.slice(parts[k].length) : null;
      if (rest === null || !/^(|s|es|'s)$/.test(rest)) continue outer;
    }
    return i;
  }
  return -1;
};

const sheet = (dir, name, vertical) => {
  const out = path.join(path.dirname(dir), `${name}-sheet.png`);
  const args = [path.join(ROOT, "tools", "contact_sheet.py"), path.join(dir, "*.png"), "--out", out];
  if (vertical) args.push("--aspect", "9:16", "--cols", "6", "--width", "300");
  run(venvPython(), args);
  console.log(`OK ${rel(out)}`);
};

main(async () => {
  const { flags, positional } = parseArgs(process.argv.slice(2));
  const target = positional[0];
  if (!target) throw new Error("Name an episode (example/ep01) or a composition (dev-widgets).");
  const port = flags.port ? Number(flags.port) : null;

  // an episode, or any other composition by its Remotion id
  let key = null;
  try {
    const keys = resolveKeys(target);
    if (keys.length === 1) key = keys[0];
  } catch {}

  if (!key) {
    if (!/^[a-zA-Z0-9-]+$/.test(target)) throw new Error(`"${target}" is neither an episode nor a composition id`);
    const folder = channelIds().find((c) => target.endsWith(`-${c}`) || target.includes(`-${c}-`)) ?? "_dev";
    const dir = stillsDir(folder, target);
    fs.mkdirSync(dir, { recursive: true });
    const serveUrl = await bundleEngine();
    const composition = await selectComposition({ serveUrl, id: target, inputProps: {}, port });
    const frames = String(flags.frame ?? "0").split(",").map(Number);
    for (const frame of frames) {
      const output = path.join(dir, `${target}-f${frame}.png`);
      await renderStill({ composition, serveUrl, frame, output, inputProps: {}, imageFormat: "png", port });
      console.log(`OK ${rel(output)}`);
    }
    if (flags.sheet) sheet(dir, target, composition.height > composition.width);
    return;
  }

  const ep = loadEpisode(key);
  const dir = stillsDir(ep.channel, ep.id);
  fs.mkdirSync(dir, { recursive: true });
  const which = positional[1] ?? "all";
  const serveUrl = await bundleEngine();
  const inputProps = { episodeId: epKey(ep), captions: !flags["no-captions"], draft: false, music: false, onlyScenes: [] };
  const composition = await selectComposition({ serveUrl, id: compositionId(ep.channel, ep.id), inputProps, port });
  const segs = composition.props.timeline.segments;
  const jobs = [];
  if (flags.frame !== undefined) for (const f of String(flags.frame).split(",")) jobs.push({ frame: Number(f), name: `${ep.id}-f${f}` });
  else {
    const fractions = String(flags.at ?? "0.6").split(",").map(Number);
    for (const seg of segs) {
      if (which !== "all" && seg.scene.id !== which) continue;
      if (flags.beats) {
        const words = seg.audio.words;
        let cursor = 0;
        const starts = seg.scene.beats.map((b, i) => {
          if (i === 0 && !seg.scene.day) return 0;
          if (!b.cue) return i === 0 ? 54 : null;
          const w = findCue(words, b.cue, cursor);
          if (w < 0) return null;
          cursor = w + 1;
          return seg.audioFrom + Math.round(words[w].start * 30) + Math.round((b.offset ?? 0) * 30);
        });
        starts.forEach((s, i) => {
          if (s === null) {
            console.log(`! ${seg.scene.id} beat ${i + 1}: cue "${seg.scene.beats[i].cue}" not found`);
            return;
          }
          const next = starts.slice(i + 1).find((x) => x !== null) ?? seg.durationInFrames;
          jobs.push({ frame: seg.from + Math.round(s + (next - s) * 0.6), name: `${ep.id}-${seg.scene.id}-b${String(i + 1).padStart(2, "0")}` });
        });
      } else {
        for (const f of fractions) jobs.push({ frame: Math.min(seg.from + Math.round(seg.durationInFrames * f), composition.durationInFrames - 1), name: `${ep.id}-${seg.scene.id}-${Math.round(f * 100)}` });
      }
    }
  }
  if (!jobs.length) throw new Error(`Nothing to render for "${which}". Scenes: ${segs.map((s) => s.scene.id).join(", ")}`);
  // a fresh set: stills of scenes that no longer exist would mislead a review
  if (which === "all" && flags.frame === undefined) for (const f of fs.readdirSync(dir)) if (f.endsWith(".png")) fs.rmSync(path.join(dir, f));
  for (const j of jobs) {
    const output = path.join(dir, `${j.name}.png`);
    await renderStill({ composition, serveUrl, frame: j.frame, output, inputProps, imageFormat: "png", port });
    console.log(`OK ${rel(output)} (frame ${j.frame})`);
  }
  if (flags.sheet) sheet(dir, ep.id, isVertical(ep));
});
