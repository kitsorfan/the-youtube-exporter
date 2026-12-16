// Shared helpers for the episode scripts (studio, audio, still, render, check, audit, kit, upload).
//
// Episodes live in channels/<channel>/episodes/<id>-<slug>.json and are addressed as "<channel>/<id>"
// ("example/ep01"), as a bare id when only one channel has it ("ep01"), as "<channel>/all" (or just
// "<channel>") for a whole channel, or "all" / nothing for every episode of every channel.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CHANNEL_ID, compositionId, withChannelDefaults } from "../src/lib/episodeDefaults.ts";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
export const ENGINE = path.join(ROOT, "explainers");
export const CHANNELS = path.join(ROOT, "channels");
export const PUBLIC = path.join(ROOT, "public");
export const OUT = path.join(ROOT, "out", "episodes");
export const FPS = 30;
export { compositionId };

export const parseArgs = (argv) => {
  const flags = {};
  const positional = [];
  for (const a of argv) {
    if (a.startsWith("--")) {
      const i = a.indexOf("=");
      if (i < 0) flags[a.slice(2)] = true;
      else flags[a.slice(2, i)] = a.slice(i + 1);
    } else positional.push(a);
  }
  return { flags, positional };
};

export const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
export const rel = (f) => path.relative(ROOT, f).replace(/\\/g, "/");

// ------------------------------------------------------------------ channels and episodes

/** Channel ids: the folders under channels/ that have a channel.json. */
export const channelIds = () =>
  fs.existsSync(CHANNELS)
    ? fs
        .readdirSync(CHANNELS, { withFileTypes: true })
        .filter((d) => d.isDirectory() && fs.existsSync(path.join(CHANNELS, d.name, "channel.json")))
        .map((d) => d.name)
        .sort()
    : [];

const channelCache = new Map();
export const loadChannel = (id) => {
  if (channelCache.has(id)) return channelCache.get(id);
  const file = path.join(CHANNELS, id, "channel.json");
  if (!fs.existsSync(file)) throw new Error(`No channel "${id}" (channels: ${channelIds().join(", ") || "none"}). Make one with the new-channel skill.`);
  if (!CHANNEL_ID.test(id)) throw new Error(`channels/${id}: a channel folder name is lowercase letters, digits and dashes`);
  const ch = { ...readJson(file), id };
  if (!ch.name) throw new Error(`channels/${id}/channel.json: missing "name"`);
  channelCache.set(id, ch);
  return ch;
};

/** The episode files of a channel: { id, file }, sorted by id. */
export const episodeFilesOf = (channel) => {
  const dir = path.join(CHANNELS, channel, "episodes");
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => /^[A-Za-z0-9]+-.+\.json$/.test(f))
    .map((f) => ({ id: f.split("-")[0], file: path.join(dir, f) }))
    .sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true }));
};

/** "example/ep01" for an episode object. */
export const epKey = (ep) => `${ep.channel}/${ep.id}`;

/** Every episode key ("<channel>/<id>") of one channel, or of all. */
export const allEpisodeKeys = (channel) => (channel ? [channel] : channelIds()).flatMap((c) => episodeFilesOf(c).map((e) => `${c}/${e.id}`));

/** One argument -> episode keys. */
export const resolveKeys = (arg) => {
  if (!arg || arg === "all") return allEpisodeKeys();
  const norm = arg.replace(/\\/g, "/");
  if (norm.endsWith(".json")) {
    const m = path.resolve(norm).replace(/\\/g, "/").match(/channels\/([^/]+)\/episodes\/([A-Za-z0-9]+)-[^/]+\.json$/);
    if (!m) throw new Error(`${arg}: not an episode file under channels/<channel>/episodes/`);
    return [`${m[1]}/${m[2]}`];
  }
  const [a, b] = norm.split("/");
  if (b !== undefined) {
    loadChannel(a);
    if (b === "all" || b === "") return allEpisodeKeys(a);
    if (!episodeFilesOf(a).some((e) => e.id === b)) throw new Error(`No episode "${b}" in channels/${a}/episodes/ (have: ${episodeFilesOf(a).map((e) => e.id).join(", ") || "none"})`);
    return [`${a}/${b}`];
  }
  if (channelIds().includes(a)) return allEpisodeKeys(a);
  const hits = channelIds().filter((c) => episodeFilesOf(c).some((e) => e.id === a));
  if (hits.length === 1) return [`${hits[0]}/${a}`];
  if (hits.length > 1) throw new Error(`"${a}" is in more than one channel (${hits.join(", ")}): write it as ${hits.map((c) => `${c}/${a}`).join(" or ")}`);
  throw new Error(`No episode or channel "${a}". Episodes: ${allEpisodeKeys().join(", ") || "none"}`);
};

/** Positional arguments -> episode keys (nothing or "all" = every episode). */
export const expandIds = (positional) => {
  if (!positional.length) return allEpisodeKeys();
  return [...new Set(positional.flatMap(resolveKeys))];
};

/** The JSON file of an episode key. */
export const episodeFile = (key) => {
  const [channel, id] = resolveKeys(key)[0].split("/");
  return episodeFilesOf(channel).find((e) => e.id === id).file;
};

/** An episode, with the channel's defaults filled in (the same rules as the Remotion bundle). */
export const loadEpisode = (key) => {
  const keys = resolveKeys(key);
  if (keys.length !== 1) throw new Error(`"${key}" names ${keys.length} episodes; name one`);
  const [channel, id] = keys[0].split("/");
  const { file } = episodeFilesOf(channel).find((e) => e.id === id);
  let raw;
  try {
    raw = readJson(file);
  } catch (e) {
    throw new Error(`${rel(file)}: ${e.message}`);
  }
  const ep = withChannelDefaults(raw, loadChannel(channel), path.basename(file));
  if (ep.id !== id) throw new Error(`${rel(file)}: the file name says "${id}" but "id" is "${ep.id}"`);
  return ep;
};

/** Another episode of the same channel (a Short's parent), or null. */
export const sibling = (ep, id) => {
  try {
    return loadEpisode(`${ep.channel}/${id}`);
  } catch {
    return null;
  }
};

// ------------------------------------------------------------------ audio, music, media

export const audioDir = (ep) => path.join(PUBLIC, "audio", ep.channel, ep.id);

export const readManifest = (ep) => {
  const f = path.join(audioDir(ep), "manifest.json");
  return fs.existsSync(f) ? readJson(f) : null;
};

/** The music bed of an episode from public/music/catalogue.json (levels merged), "none" -> undefined,
 * an unknown id -> null. */
export const musicTrack = (ep) => {
  if (!ep.music || ep.music === "none") return undefined;
  const cat = readJson(path.join(PUBLIC, "music", "catalogue.json"));
  const bed = cat.beds?.[ep.music];
  return bed ? { ...cat.levels, ...bed, id: ep.music } : null;
};

/** Credits of the channel's media (channels/<channel>/media.json), by path under public/. */
export const mediaCredits = (channel) => {
  const f = path.join(CHANNELS, channel, "media.json");
  if (!fs.existsSync(f)) return {};
  return Object.fromEntries(Object.entries(readJson(f)).filter(([k]) => !k.startsWith("_")));
};

/** Every photo/clip an episode shows (beat media, soundbites, dossier photos, thumbnail pictures). */
export const mediaUsed = (ep) => {
  const out = new Set();
  for (const s of ep.scenes) {
    if (s.bite?.src) out.add(s.bite.src);
    for (const b of s.beats) {
      if (b.media?.src) out.add(b.media.src);
      if (b.widget?.kind === "dossier" && b.widget.photo) out.add(b.widget.photo);
    }
  }
  for (const p of ep.thumbnail?.photos ?? []) out.add(p);
  if (ep.thumbnail?.backdrop) out.add(ep.thumbnail.backdrop);
  return [...out];
};

const PRON_FILE = path.join(ROOT, "voice", "pronunciations.json");
/** Same hash as voice/build_audio.py writes into the manifest. */
export const pronunciationsHash = () =>
  fs.existsSync(PRON_FILE) ? createHash("sha256").update(fs.readFileSync(PRON_FILE, "utf8").replace(/\r\n/g, "\n")).digest("hex").slice(0, 16) : "";

// ------------------------------------------------------------------ formats

/** A vertical YouTube Short (format "short", id like "ep01s"). */
export const isShort = (ep) => ep.format === "short";
/** A vertical Instagram video (format "instagram", id like "ep01i"): a story of its own, not a preview. */
export const isInstagram = (ep) => ep.format === "instagram";
/** Shorts and Instagram videos: 1080x1920, and the first frame is a cover. */
export const isVertical = (ep) => isShort(ep) || isInstagram(ep);

/** YouTube's limits: description 5,000 characters, tags 500, title 100, a Short 3 minutes. */
export const DESCRIPTION_LIMIT = 5000;
export const SHORT_HARD_SEC = 180;
/** Instagram's limits for a caption: 2,200 characters, 5 hashtags; a Reel 3 minutes. */
export const CAPTION_LIMIT = 2200;
export const CAPTION_HASHTAGS = 5;
export const INSTAGRAM_HARD_SEC = 180;

/** Engine defaults for a channel.json without `formats`. */
export const FORMAT_DEFAULTS = {
  video: { words: [400, 600] },
  short: { words: [70, 140], targetSec: 60, maxSec: SHORT_HARD_SEC },
  instagram: { words: [200, 300], maxSec: 150 },
};

/** The word and length targets for an episode's format (the channel's over the defaults). */
export const formatTarget = (ep) => {
  const kind = ep.format ?? "video";
  return { ...FORMAT_DEFAULTS[kind], ...(loadChannel(ep.channel).formats?.[kind] ?? {}) };
};

// ------------------------------------------------------------------ the upload folder

const DAY_DIR = /^(\d{4}-\d{2}-\d{2})$/;
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** The upload folder: out/episodes/<channel>/<day>/<id>-<slug>/. The day is the episode's `factsAsOf`,
 * else the day of its first render. A Short or an Instagram video shares its parent's folder, so
 * everything made from one video is uploaded from one place. When `factsAsOf` changes, the existing
 * folder moves with it (one folder per video). */
export const episodeDir = (ep) => {
  const lead = isVertical(ep) && ep.parent ? (sibling(ep, ep.parent) ?? ep) : ep;
  const name = `${lead.id}-${lead.slug}`;
  const base = path.join(OUT, lead.channel);
  fs.mkdirSync(base, { recursive: true });
  const existing = fs
    .readdirSync(base, { withFileTypes: true })
    .filter((d) => d.isDirectory() && DAY_DIR.test(d.name))
    .map((d) => path.join(base, d.name, name))
    .find((p) => fs.existsSync(p));
  const day = lead.factsAsOf ?? (existing ? path.basename(path.dirname(existing)) : today());
  const dir = path.join(base, day, name);
  if (fs.existsSync(dir)) return dir;
  fs.mkdirSync(path.dirname(dir), { recursive: true });
  if (existing) {
    fs.renameSync(existing, dir);
    if (!fs.readdirSync(path.dirname(existing)).length) fs.rmdirSync(path.dirname(existing));
    console.log(`  moved ${rel(existing)} -> ${rel(dir)} (factsAsOf changed)`);
  } else fs.mkdirSync(dir);
  return dir;
};

/** An episode's files in its upload folder. The episode id leads every name, so a thumbnail or a
 * description is never uploaded to the wrong video. Instagram calls them the caption and the cover. */
export const episodeFiles = (ep) => {
  const dir = episodeDir(ep);
  const ig = isInstagram(ep);
  return {
    dir,
    video: path.join(dir, `${ep.id}-${ep.slug}.mp4`),
    description: path.join(dir, `${ep.id}-${ig ? "caption" : "description"}.txt`),
    thumbnail: path.join(dir, `${ep.id}-${ig ? "cover" : "thumbnail"}.jpg`),
    upload: path.join(dir, `${ep.id}-upload.md`),
  };
};

/** Where stills go: out/episodes/<channel>/stills/<name>/ (dev sheets: out/episodes/_dev/stills/<name>/). */
export const stillsDir = (channel, name) => path.join(OUT, channel, "stills", name);

// ------------------------------------------------------------------ timing

const LEAD_IN = 6;
const TAIL = 14;

/** Runtime in seconds from the narration manifest, as src/lib/timeline.ts lays it out
 * (6 frames lead-in + narration + 14 frames tail + holdSec, per scene). Null without audio. */
export const runtimeSec = (ep, manifest = readManifest(ep)) => {
  if (!manifest) return null;
  const byId = new Map(manifest.scenes.map((s) => [s.id, s]));
  return ep.scenes.reduce((a, s) => a + (LEAD_IN + TAIL) / FPS + (byId.get(s.id)?.durationSec ?? 0) + (s.holdSec ?? 0), 0);
};

/** Scene start frames from the manifest (for chapters without a render). */
export const timelineFromManifest = (ep, manifest = readManifest(ep)) => {
  if (!manifest) return null;
  const byId = new Map(manifest.scenes.map((s) => [s.id, s]));
  let cursor = 0;
  const segments = ep.scenes.map((scene) => {
    const seg = { from: cursor, scene };
    cursor += LEAD_IN + Math.round((byId.get(scene.id)?.durationSec ?? 0) * FPS) + TAIL + Math.round((scene.holdSec ?? 0) * FPS);
    return seg;
  });
  return { segments };
};

/** Spoken words ("||" pause markers don't count). */
export const wordCount = (ep) => ep.scenes.reduce((a, s) => a + s.narration.split(/\s+/).filter((w) => w && w !== "||").length, 0);

export const fmtTime = (sec) => {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, "0")}`;
};

// ------------------------------------------------------------------ checks

const MONTH = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
/** "19 NOV", "8-19 NOV", "NOV 2026", "November 12", "2026", "08.11", "Thursday". */
const DATE_RE = new RegExp(
  [`\\b\\d{1,2}(?:\\s*[-–]\\s*\\d{1,2})?\\s+${MONTH}\\b`, `\\b${MONTH}\\.?\\s+\\d{1,4}\\b`, `\\b(?:19|20)\\d{2}\\b`, `\\b\\d{2}\\.\\d{2}\\b`, `\\b(?:mon|tues|wednes|thurs|fri|satur|sun)day\\b`].join("|"),
  "i",
);

/** YouTube counts a multi-word tag with its quotes, plus the commas between tags. */
export const tagChars = (tags) => tags.reduce((n, t) => n + t.length + (/\s/.test(t) ? 2 : 0), 0) + Math.max(0, tags.length - 1);

/** Definition-of-done checks. `blocking` issues stop a publish render (use --draft to override). */
export const checkEpisode = (ep) => {
  const issues = [];
  const add = (blocking, msg, code) => issues.push({ blocking, msg, code });
  const channel = loadChannel(ep.channel);
  const key = epKey(ep);
  const music = musicTrack(ep);
  if (music === null) add(true, `unknown music "${ep.music}" (beds are listed in public/music/catalogue.json)`);
  else if (music && !fs.existsSync(path.join(PUBLIC, music.file))) add(true, `music file public/${music.file} is missing (run: npm run setup)`);
  for (const s of ep.scenes) {
    if (/\[[^\]]*\]/.test(s.narration)) add(true, `${s.id}: narration contains [brackets] (placeholder or phoneme markup)`);
  }
  const manifest = readManifest(ep);
  const rebuild = `(run: npm run episode:audio -- ${key})`;
  if (!manifest) add(true, `no narration audio yet ${rebuild}`);
  else {
    if (manifest.pronunciationsHash !== undefined && manifest.pronunciationsHash !== pronunciationsHash()) add(true, `voice/pronunciations.json changed since the audio was built ${rebuild}`);
    const pacingChanged = Object.entries(ep.pacing ?? {}).filter(([k, v]) => manifest.pacing?.[k] !== v).map(([k]) => k);
    if (pacingChanged.length) add(true, `pacing (${pacingChanged.join(", ")}) changed since the audio was built ${rebuild}`);
    const byId = new Map(manifest.scenes.map((s) => [s.id, s]));
    for (const s of ep.scenes) {
      const m = byId.get(s.id);
      if (!m) {
        add(true, `${s.id}: no audio ${rebuild}`);
        continue;
      }
      if (!fs.existsSync(path.join(PUBLIC, m.file)) || !fs.existsSync(path.join(PUBLIC, m.wordsFile))) {
        add(true, `${s.id}: audio files missing ${rebuild}`);
        continue;
      }
      if (!m.hash) add(true, `${s.id}: audio of unknown origin ${rebuild}`);
      const speed = s.speed ?? ep.speed ?? 1;
      if (m.voice !== undefined && (m.voice !== ep.voice || m.speed !== speed)) add(true, `${s.id}: audio voice ${m.voice} @ ${m.speed}, episode wants ${ep.voice} @ ${speed} ${rebuild}`);
      if (JSON.stringify(m.pacing ?? null) !== JSON.stringify(s.pacing ?? null)) add(true, `${s.id}: scene pacing changed since the audio was built ${rebuild}`);
      if (m.narration !== s.narration) add(true, `${s.id}: audio is stale (narration changed) ${rebuild}`);
      if (JSON.stringify(m.bite ?? null) !== JSON.stringify(s.bite ?? null)) add(true, `${s.id}: soundbite changed since the audio was built ${rebuild}`);
      if (JSON.stringify(m.lines ?? null) !== JSON.stringify(s.lines ? s.lines.map((l) => ({ who: l.who, text: l.text })) : null)) add(true, `${s.id}: dialogue lines changed since the audio was built ${rebuild}`);
    }
  }
  // media: every file exists and is licensed in the channel's media.json
  const credits = mediaCredits(ep.channel);
  for (const src of mediaUsed(ep)) {
    if (!fs.existsSync(path.join(PUBLIC, src))) add(true, `media file public/${src} is missing`);
    const c = credits[src];
    if (!c) add(true, `${src}: no license entry in channels/${ep.channel}/media.json (fetch it with tools/fetch_commons.py)`);
    // a file whose rights were confirmed by hand (`cleared`: who and when) is listed, not blocked
    else if (c.cleared) add(false, `${src}: "${c.license}", rights confirmed by hand (${c.cleared})`);
    else if (!/^(public domain|cc0|cc by \d)/i.test(c.license)) add(true, `${src}: license "${c.license}" is not allowed (public domain, CC0, CC BY)`);
  }
  // never a date on a thumbnail; a vertical video's first frame is its cover, so it counts too
  const cover = [["thumbnail", ep.thumbnail?.text], ["thumbnail sub", ep.thumbnail?.sub], ["thumbnail chip", ep.thumbnail?.chip]];
  if (isVertical(ep)) {
    const w = ep.scenes[0]?.beats[0]?.widget ?? {};
    cover.push(["cover kicker", w.kicker], ["cover title", w.title], ["cover sub", w.sub]);
  }
  for (const [where, text] of cover) {
    const hit = typeof text === "string" && text.replace(/[*\n]/g, " ").match(DATE_RE);
    if (hit) add(true, `${where} shows a date ("${hit[0]}"): never put a date on a thumbnail or a vertical video's cover`);
  }
  // never show the episode number anywhere on screen or on a thumbnail
  const numbered = [];
  const collect = (v, where) => {
    if (typeof v === "string") numbered.push([where, v]);
    else if (v && typeof v === "object") for (const x of Object.values(v)) collect(x, where);
  };
  for (const s of ep.scenes) for (const b of s.beats) collect([b.widget, b.media?.label, b.media?.caption], `${s.id} beat`);
  collect([ep.thumbnail?.text, ep.thumbnail?.sub, ep.thumbnail?.chip], "thumbnail");
  for (const [where, text] of numbered) {
    const hit = text.match(/\b(?:briefing|episode|ep\.?|part)\s*(?:no\.?\s*)?#?\s*\d+/i);
    if (hit) add(true, `${where} shows the episode number ("${hit[0]}"): never number the episodes on screen`);
  }
  // editorial rules from channel.json
  const rs = channel.checks?.requireSources;
  const needSources = Array.isArray(rs) ? rs.includes(ep.look) : Boolean(rs);
  if (needSources && !(ep.sources ?? []).length) add(true, `no sources: this channel lists the sources for its facts in \`sources\`${Array.isArray(rs) ? ` (episodes of the ${ep.look} look)` : ""}`, "no-sources");
  if (channel.checks?.requireFactsAsOf && !ep.factsAsOf) add(true, 'no "factsAsOf": this channel dates its facts (YYYY-MM-DD)');
  const noUrl = (ep.sources ?? []).filter((x) => !x.url);
  if (noUrl.length) add(false, `${noUrl.length} source(s) have no url and are listed by title only: ${noUrl.map((x) => x.title).slice(0, 3).join("; ")}${noUrl.length > 3 ? "; ..." : ""}`);
  if (ep.title.length > 100) add(true, `title is ${ep.title.length} characters (YouTube allows 100)`);
  if (/[<>]/.test(ep.title)) add(true, "title contains < or >, which YouTube rejects");
  const target = formatTarget(ep);
  const sec = runtimeSec(ep, manifest);
  if (isShort(ep)) {
    if (!ep.parent) add(false, "a Short should name its full video in `parent` (it goes into the description)");
    const max = Math.min(SHORT_HARD_SEC, target.maxSec ?? SHORT_HARD_SEC);
    if (sec !== null && sec > max) add(true, `runs ${sec.toFixed(1)} s: ${max === SHORT_HARD_SEC ? "YouTube treats only videos up to 3 minutes as Shorts" : `this channel's Shorts are ${max} s at most`}`);
    else if (sec !== null && target.targetSec && sec > target.targetSec) add(false, `runs ${sec.toFixed(1)} s: aim for ${target.targetSec} s or less`);
  } else if (isInstagram(ep)) {
    const max = Math.min(INSTAGRAM_HARD_SEC, target.maxSec ?? INSTAGRAM_HARD_SEC);
    if (sec !== null && sec > max) add(true, `runs ${fmtTime(sec)}: an Instagram video is ${fmtTime(max)} at most`);
    if (/\b(youtube|full (briefing|video|episode)|on (the|our) channel|subscribe)\b/i.test([ep.hook, ...ep.scenes.map((s) => s.narration)].join(" ")))
      add(false, "the hook or narration points to YouTube or a full video: an Instagram video stands on its own");
    const tags = captionHashtags(ep);
    if (tags.length > CAPTION_HASHTAGS) add(true, `${tags.length} hashtags: Instagram allows ${CAPTION_HASHTAGS} per post`);
  } else {
    if (sec !== null && target.maxSec && sec > target.maxSec) add(false, `runs ${fmtTime(sec)}: this channel's videos are ${fmtTime(target.maxSec)} at most`);
    else if (sec !== null && target.targetSec && sec > target.targetSec * 1.25) add(false, `runs ${fmtTime(sec)}: the target is about ${fmtTime(target.targetSec)}`);
  }
  // the description, with the chapters block counted from the scene titles
  const titles = isVertical(ep) ? [] : ep.scenes.filter((s) => s.chapter).map((s) => s.chapter);
  const chapterLen = titles.length >= 3 ? "CHAPTERS\n".length + titles.reduce((a, t) => a + 6 + [...t].length + 1, 0) + 1 : 0;
  const descLen = [...descriptionLines(ep, null).join("\n")].length + 1 + chapterLen;
  if (isInstagram(ep)) {
    if (descLen > CAPTION_LIMIT) add(true, `caption is ${descLen} characters (Instagram allows ${CAPTION_LIMIT}); shorten the hook, sources or credits`);
  } else if (descLen > DESCRIPTION_LIMIT) add(true, `description is about ${descLen} characters (YouTube allows ${DESCRIPTION_LIMIT}); shorten sources or credits`);
  const tagLen = tagChars(ep.tags ?? []);
  if (tagLen > 500) add(true, `tags are ${tagLen} characters as YouTube counts them (YouTube allows 500)`);
  if (!isVertical(ep) && titles.length > 0 && titles.length < 3) add(false, `${titles.length} chapter(s): YouTube shows chapters only from 3 on`);
  const words = wordCount(ep);
  const [lo, hi] = target.words ?? [0, Infinity];
  if (words < lo || words > hi) add(false, `narration is ${words} words (this channel's target for a ${ep.format ?? "video"} is ${lo}-${hi})`);
  return issues;
};

// ------------------------------------------------------------------ description and caption

/** YouTube chapters: one per scene with a `chapter` field (the first always at 0:00). */
export const chaptersFromTimeline = (timeline) => {
  const out = [];
  for (const seg of timeline.segments) if (seg.scene.chapter) out.push({ start: seg.from / FPS, title: seg.scene.chapter });
  if (out.length) out[0].start = 0;
  return out;
};

/** Credit lines for the photos and clips an episode uses, and the CC licences they need linked. */
const mediaCreditLines = (ep) => {
  const credits = mediaCredits(ep.channel);
  const seen = new Set();
  const lines = [];
  const licences = new Set();
  for (const src of mediaUsed(ep)) {
    const c = credits[src];
    if (!c) continue;
    const title = c.title.replace(/\.(jpe?g|png|gif|webp|tiff?|svg)\b/gi, ""); // a Commons file name without ".jpg"
    const line = `${title}: ${c.credit}, ${c.license}.${c.source ? ` ${c.source}` : ""}`;
    if (!seen.has(line)) lines.push(line);
    seen.add(line);
    const v = c.license.match(/^CC BY(?:-SA)? (\d\.\d)$/i);
    if (v) licences.add(`${c.license.toUpperCase()}: https://creativecommons.org/licenses/${/-SA/i.test(c.license) ? "by-sa" : "by"}/${v[1]}/`);
  }
  return { lines, licences: [...licences] };
};

const usesMap = (ep) => ep.scenes.some((s) => s.beats.some((b) => b.widget?.kind === "map" || b.widget?.kind === "globe")) || Boolean(ep.thumbnail?.regions?.length) || ep.thumbnail?.art === "map";

const DEFAULT_MAP_NOTE = "Map: Natural Earth (public domain).";
const DEFAULT_AI_VOICE = "Narration voice is AI-generated (Kokoro TTS).";

/** The channel's lines between the chapters and the rule (a channel line, links). */
const footerLines = (channel) => channel.description?.footer ?? (channel.tagline ? [`${channel.name}: ${channel.tagline}`] : []);

/** The record under the rule: facts date, sources, media credits, map note, music credit, AI voice. */
const recordLines = (ep, channel, { links }) => {
  const { lines: mediaLines, licences } = mediaCreditLines(ep);
  const music = musicTrack(ep);
  const d = channel.description ?? {};
  const out = ["----------"];
  if (ep.factsAsOf) out.push(`Facts as of ${ep.factsAsOf}.${d.analysisNote ? ` ${d.analysisNote}` : ""}`, "");
  if ((ep.sources ?? []).length) out.push(links ? "SOURCES" : "Sources:", ...ep.sources.map((x) => (links && x.url ? `${x.title}: ${x.url}` : links ? x.title : `- ${x.title}`)), "");
  if (mediaLines.length) out.push(links ? "PHOTOS AND FOOTAGE" : "Photos:", ...mediaLines.map((l) => (links ? l : `- ${l}`)), ...(licences.length ? [`Licences: ${licences.join(" | ")}`] : []), "");
  if (usesMap(ep) && d.mapNote !== "") out.push(d.mapNote ?? DEFAULT_MAP_NOTE);
  if (music?.credit) out.push(music.credit);
  if (d.aiVoice !== "") out.push(d.aiVoice ?? DEFAULT_AI_VOICE);
  return out;
};

/** An Instagram caption's hashtags: `hashtags`, or the first tags (Instagram takes 5 at most). */
export const captionHashtags = (ep) => (ep.hashtags ?? (ep.tags ?? []).slice(0, CAPTION_HASHTAGS)).map((t) => "#" + t.replace(/[^\p{L}\p{N}]/gu, ""));

/** The Instagram caption (2,200 characters at most): the hook and the question first, then, under a
 * rule, the record (sources by title: links do not work in a caption). No chapters and no link to
 * YouTube: the video stands on its own. */
const captionLines = (ep) => {
  const channel = loadChannel(ep.channel);
  return [...ep.hook.split("\n"), "", ep.ask, "", ...footerLines(channel), ...(footerLines(channel).length ? [""] : []), ...recordLines(ep, channel, { links: false }), "", captionHashtags(ep).join(" ")];
};

/** The URL of an uploaded episode (recorded in channels/<channel>/uploads.json), or its `youtube` field. */
export const uploadedUrl = (ep) => {
  const rec = readUploads(ep.channel).uploads?.[ep.id];
  return rec?.videoId ? `https://youtu.be/${rec.videoId}` : (ep.youtube ?? null);
};

export const descriptionLines = (ep, timeline) => {
  if (isInstagram(ep)) return captionLines(ep);
  const channel = loadChannel(ep.channel);
  const short = isShort(ep);
  // a Short has no chapters (YouTube ignores them there)
  const chapters = timeline && !short ? chaptersFromTimeline(timeline) : [];
  const tags0 = ep.hashtags ?? (ep.tags ?? []).slice(0, 3);
  const hashtags = (short && !tags0.some((t) => /^shorts$/i.test(t)) ? ["Shorts", ...tags0] : tags0).map((t) => "#" + t.replace(/[^\p{L}\p{N}]/gu, ""));
  const parent = short && ep.parent ? sibling(ep, ep.parent) : null;
  const parentUrl = parent ? uploadedUrl(parent) : null;
  const footer = footerLines(channel);
  const lines = [
    ...ep.hook.split("\n"),
    "",
    ...(parent ? (parentUrl ? [`Full video: "${parent.title}"`, parentUrl, ""] : [`Full video on the channel: "${parent.title}"`, ""]) : []),
    ep.ask,
    "",
    ...(chapters.length >= 3 ? ["CHAPTERS", ...chapters.map((c) => `${fmtTime(c.start)} ${c.title}`), ""] : []), // YouTube needs 3+
    ...footer,
    ...(footer.length ? [""] : []),
    ...recordLines(ep, channel, { links: true }),
    ...(hashtags.length ? ["", hashtags.join(" ")] : []),
  ];
  return lines.map(channel.description?.ascii ? youtubeSafe : (s) => s.replace(/[<>]/g, ""));
};

const PLAIN = { "·": "|", "•": "-", "…": "...", "—": "-", "–": "-", "‘": "'", "’": "'", "“": '"', "”": '"', "×": "x", " ": " " };
const LETTERS = { ø: "o", Ø: "O", æ: "ae", Æ: "AE", œ: "oe", Œ: "OE", ß: "ss", ł: "l", Ł: "L", đ: "d", Đ: "D", ð: "d", Ð: "D", þ: "th", Þ: "Th", ı: "i" };

/** Plain-ASCII text for YouTube Studio (a channel's `description.ascii`): typographic punctuation becomes
 * ASCII, accents are dropped, `<` and `>` (always invalid there) and anything else outside printable
 * ASCII are removed. Letters that do not decompose into a base letter and an accent (ø, ß) are spelled
 * out first, so "Jørgen" stays "Jorgen", not "Jrgen". */
export const youtubeSafe = (s) =>
  s
    .replace(/[øØæÆœŒßłŁđĐðÐþÞı]/g, (c) => LETTERS[c])
    .replace(/[·•…—–‘’“”× ]/g, (c) => PLAIN[c])
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[<>]/g, "")
    .replace(/[^\t\x20-\x7E]/g, "");

export const writeDescription = (ep, timeline, file) => {
  fs.writeFileSync(file, descriptionLines(ep, timeline).join("\n") + "\n", "utf8");
  return isVertical(ep) ? [] : chaptersFromTimeline(timeline);
};

// ------------------------------------------------------------------ uploads record

const uploadsFile = (channel) => path.join(CHANNELS, channel, "uploads.json");
/** channels/<channel>/uploads.json: what is on YouTube ({ uploads: { ep01: { videoId, ... } } }). */
export const readUploads = (channel) => {
  const f = uploadsFile(channel);
  return fs.existsSync(f) ? readJson(f) : { uploads: {} };
};
export const writeUploads = (channel, data) => fs.writeFileSync(uploadsFile(channel), JSON.stringify(data, null, 2) + "\n", "utf8");

// ------------------------------------------------------------------ tools

/** Bundle the Remotion project (explainers/src) with the repo's public/ folder. */
export const bundleEngine = async () => {
  const { bundle } = await import("@remotion/bundler");
  return bundle({ entryPoint: path.join(ENGINE, "src", "index.ts"), publicDir: PUBLIC, rootDir: ROOT });
};

export const venvPython = () => {
  const win = path.join(ROOT, "voice", ".venv", "Scripts", "python.exe");
  const nix = path.join(ROOT, "voice", ".venv", "bin", "python");
  if (fs.existsSync(win)) return win;
  if (fs.existsSync(nix)) return nix;
  throw new Error("The voice venv (voice/.venv) is missing. Run: npm run setup");
};

export const run = (cmd, args, opts = {}) => {
  const r = spawnSync(cmd, args, { stdio: "inherit", ...opts });
  if (r.status !== 0) throw new Error(`${path.basename(cmd)} exited with ${r.status}`);
  return r;
};

export const ffmpegLoudnorm = (input, output, { I = -16, TP = -1.5, LRA = 11 } = {}) => {
  const base = `loudnorm=I=${I}:TP=${TP}:LRA=${LRA}`;
  const probe = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", input, "-af", `${base}:print_format=json`, "-f", "null", "-"], { encoding: "utf8" });
  const m = probe.stderr.match(/\{[^{}]*"input_i"[^{}]*\}/);
  if (!m) throw new Error("loudnorm measurement failed:\n" + probe.stderr.slice(-800));
  const s = JSON.parse(m[0]);
  // linear loudnorm only scales: a loud voice-plus-music transient can still end up over 0 dBFS. A
  // limiter 1 dB under the true-peak target catches it; it runs at 4x the sample rate, so it also
  // catches the peaks between samples that the AAC encode would otherwise push over the target.
  const limit = Math.pow(10, (TP - 1) / 20).toFixed(3);
  const filter = `${base}:measured_I=${s.input_i}:measured_TP=${s.input_tp}:measured_LRA=${s.input_lra}:measured_thresh=${s.input_thresh}:offset=${s.target_offset}:linear=true,aresample=192000,alimiter=limit=${limit}:attack=2:release=50:level=0,aresample=48000`;
  run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", input, "-c:v", "copy", "-af", filter, "-ar", "48000", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", output]);
};

export const measureLoudness = (file) => {
  const probe = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-af", "loudnorm=print_format=json", "-f", "null", "-"], { encoding: "utf8" });
  const m = probe.stderr.match(/\{[^{}]*"input_i"[^{}]*\}/);
  if (!m) return null;
  const s = JSON.parse(m[0]);
  return { I: +s.input_i, TP: +s.input_tp };
};

/** Run a script's main function and print errors without a stack (unless DEBUG is set). */
export const main = (fn) =>
  fn().catch((e) => {
    console.error(`\n${process.env.DEBUG ? e.stack : e.message}`);
    process.exit(1);
  });
