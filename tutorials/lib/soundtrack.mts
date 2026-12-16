/**
 * The film's sound: each line's and card's narration placed where it comes up on screen, over a
 * music bed that dips while the voice speaks, mixed and put into the MP4.
 *
 * Which voice and which bed: tutorials/soundtrack.json (or the file a product names). The bed is
 * one of the repo's shared music beds, by name, from public/music/catalogue.json; `npm run setup`
 * downloads every bed and evens it to -20 LUFS.
 *
 * Levels, the tutorials' own mix: the voice at -16 LUFS, what players and platforms expect for
 * speech, and the music at -27 LUFS between lines, lowered by another 9 dB around every stretch of
 * speech. The dips come from the timeline (we know when every clip plays), so they are the same on
 * every recording.
 */
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Cue } from "./director.mts";
import { filterGraphFile, findFfmpeg } from "./film.mts";
import { MUSIC_CATALOGUE, PUBLIC_DIR, TUTORIALS } from "./paths.mts";
import type { KokoroSettings } from "./voice.mts";

/** tutorials/soundtrack.json: the narration's voice and the music bed under every video. */
export interface SoundtrackSettings {
  voice: KokoroSettings & { engine: "kokoro"; label: string };
  /** A bed in public/music/catalogue.json, e.g. "carefree"; leave it out for no music. */
  music?: string;
}

/** A bed from the catalogue, as the recorder needs it. */
export interface MusicBed {
  name: string;
  /** Absolute path of the prepared MP3 (public/music/<name>.mp3). */
  file: string;
  /** Its CC BY credit, for the end card and the voice-over script. */
  credit: string;
  /** Where `npm run setup` downloads it from. */
  source: string;
}

interface Catalogue {
  beds: Record<string, { title: string; file: string; source: string; credit: string; license: string }>;
}

/** The music beds every video can use (public/music/catalogue.json). */
export function musicCatalogue(): Catalogue {
  return JSON.parse(readFileSync(MUSIC_CATALOGUE, "utf8")) as Catalogue;
}

/** A bed by its name in the catalogue, with a clear error naming the beds there are. */
export function musicBed(name: string): MusicBed {
  const beds = musicCatalogue().beds;
  const bed = beds[name];
  if (!bed) {
    throw new Error(`There is no music bed "${name}" in public/music/catalogue.json. Beds: ${Object.keys(beds).join(", ")}.`);
  }
  return { name, file: join(PUBLIC_DIR, bed.file), credit: bed.credit, source: bed.source };
}

/** Reads a soundtrack settings file (relative to tutorials/) and finds its music bed. */
export function loadSoundtrack(file = "soundtrack.json") {
  const settings = JSON.parse(readFileSync(join(TUTORIALS, file), "utf8")) as SoundtrackSettings;
  const music = settings.music ? musicBed(settings.music) : undefined;
  if (music && !existsSync(music.file)) {
    throw new Error(
      `The music bed "${music.name}" is missing (${music.file}): run npm run setup, or record with --silent.`
    );
  }
  return { voice: settings.voice, music };
}

const VOICE_LUFS = -16;
const MUSIC_LUFS = -27;
/** How far the music dips under the voice. */
const DUCK_DB = -9;
/** The music starts to dip this long before the voice, and comes back over this long after it. */
const DUCK_IN_S = 0.35;
const DUCK_OUT_S = 0.7;
/** Lines closer together than this keep the music down between them, so it does not pump. */
const DUCK_BRIDGE_S = 1.4;

function ffmpeg(args: string[]) {
  return new Promise<void>((resolve, reject) => {
    const child = spawn(findFfmpeg(), ["-hide_banner", "-loglevel", "error", "-y", ...args], {
      stdio: ["ignore", "inherit", "pipe"],
    });
    let errors = "";
    child.stderr.on("data", (chunk) => (errors = (errors + String(chunk)).slice(-4000)));
    child.on("error", reject);
    child.on("close", (code) =>
      code === 0 ? resolve() : reject(new Error(`ffmpeg failed (${code}):\n${errors}`))
    );
  });
}

/** A file's integrated loudness in LUFS (its first `seconds`, if given). */
function loudness(file: string, seconds?: number) {
  const args = ["-hide_banner", "-nostats"];
  if (seconds) args.push("-t", String(seconds));
  args.push("-i", file, "-af", "loudnorm=print_format=json", "-f", "null", "-");
  const run = spawnSync(findFfmpeg(), args, { encoding: "utf8", maxBuffer: 1 << 26 });
  const found = /"input_i"\s*:\s*"(-?[\d.]+)"/.exec(run.stderr ?? "");
  if (!found) throw new Error(`Could not measure the loudness of ${file}`);
  return Number(found[1]);
}

/** When the voice speaks, in seconds, with lines close together joined into one stretch. */
function speech(cues: Cue[]) {
  const spans = cues
    .filter((cue) => cue.voice)
    .map((cue) => {
      const from = (cue.start + cue.voice!.leadMs) / 1000;
      return { from, to: from + cue.voice!.ms / 1000 };
    });
  const joined: { from: number; to: number }[] = [];
  for (const span of spans) {
    const last = joined[joined.length - 1];
    if (last && span.from - last.to < DUCK_BRIDGE_S) last.to = Math.max(last.to, span.to);
    else joined.push({ ...span });
  }
  return joined;
}

/**
 * ffmpeg's expression parser gives up past about 95 nested max(...), so the stretches go into
 * groups, one volume filter each. Stretches are at least DUCK_BRIDGE_S apart, so at most one
 * group is ever ducking, and the chain sounds exactly like a single filter would.
 */
const STRETCHES_PER_FILTER = 40;

/** The music's volume filters: down by DUCK_DB while the voice speaks, with short ramps. */
export function duckFilters(cues: Cue[]): string[] {
  const dip = 1 - Math.pow(10, DUCK_DB / 20);
  const ramps = speech(cues).map(
    ({ from, to }) =>
      `min(clip((t-${(from - DUCK_IN_S).toFixed(3)})/${DUCK_IN_S},0,1),` +
      `clip((${(to + DUCK_OUT_S).toFixed(3)}-t)/${DUCK_OUT_S},0,1))`
  );
  const filters: string[] = [];
  for (let i = 0; i < ramps.length; i += STRETCHES_PER_FILTER) {
    const down = ramps.slice(i, i + STRETCHES_PER_FILTER).reduce((all, ramp) => `max(${all},${ramp})`);
    filters.push(`volume='1-${dip.toFixed(4)}*${down}':eval=frame`);
  }
  return filters;
}

export interface Soundtrack {
  /** Music under the whole film, looped if it is shorter. */
  music?: string;
}

/**
 * Mixes the narration in `cues` (and the music) for a film `seconds` long and puts it into
 * `video`, written to `out`. Working files go next to `out` and are removed afterwards.
 */
export async function addSoundtrack(
  video: string,
  out: string,
  cues: Cue[],
  seconds: number,
  { music }: Soundtrack
) {
  const voiced = cues.filter((cue) => cue.voice);
  const voiceFile = `${out}.voice.wav`;
  const mixFile = `${out}.mix.m4a`;
  const graphFile = `${out}.graph.txt`;
  const length = seconds.toFixed(3);
  try {
    // 1. The narration on its own, every clip at its place, as long as the film.
    if (voiced.length) {
      const inputs = voiced.flatMap((cue) => ["-i", cue.voice!.file]);
      const placed = voiced.map((cue, i) => {
        const at = Math.max(0, Math.round(cue.start + cue.voice!.leadMs));
        return `[${i}:a]aresample=48000,pan=stereo|c0=c0|c1=c0,adelay=${at}:all=1[c${i}]`;
      });
      const joined =
        voiced.length > 1
          ? `${voiced.map((_, i) => `[c${i}]`).join("")}amix=inputs=${voiced.length}:normalize=0[v]`
          : "[c0]anull[v]";
      writeFileSync(
        graphFile,
        [...placed, `${joined};[v]apad=whole_dur=${length}[out]`].join(";\n")
      );
      await ffmpeg([
        ...inputs,
        ...filterGraphFile(graphFile),
        "-map",
        "[out]",
        "-t",
        length,
        voiceFile,
      ]);
    }

    // 2. Voice and music at their levels, the music dipping under the voice.
    const inputs: string[] = [];
    const graph: string[] = [];
    const mix: string[] = [];
    if (voiced.length) {
      const gain = VOICE_LUFS - loudness(voiceFile);
      inputs.push("-i", voiceFile);
      graph.push(`[0:a]volume=${gain.toFixed(2)}dB[voice]`);
      mix.push("[voice]");
    }
    if (music) {
      const index = voiced.length ? 1 : 0;
      const gain = MUSIC_LUFS - loudness(music, seconds);
      inputs.push("-stream_loop", "-1", "-i", music);
      graph.push(
        `[${index}:a]atrim=0:${length},asetpts=N/SR/TB,aresample=48000,` +
          `aformat=channel_layouts=stereo,volume=${gain.toFixed(2)}dB,` +
          duckFilters(cues).map((filter) => `${filter},`).join("") +
          `afade=t=in:d=1.5,afade=t=out:st=${Math.max(0, seconds - 4).toFixed(3)}:d=4[music]`
      );
      mix.push("[music]");
    }
    if (!mix.length) return false;
    graph.push(
      `${mix.join("")}${mix.length > 1 ? `amix=inputs=${mix.length}:normalize=0,` : ""}` +
        "alimiter=limit=0.9:level=disabled[out]"
    );
    writeFileSync(graphFile, graph.join(";\n"));
    await ffmpeg([
      ...inputs,
      ...filterGraphFile(graphFile),
      "-map",
      "[out]",
      "-t",
      length,
      "-c:a",
      "aac",
      "-b:a",
      "192k",
      mixFile,
    ]);

    // 3. Into the film, the picture untouched.
    await ffmpeg([
      "-i",
      video,
      "-i",
      mixFile,
      "-map",
      "0:v",
      "-map",
      "1:a",
      "-c",
      "copy",
      "-movflags",
      "+faststart",
      out,
    ]);
    return true;
  } finally {
    for (const file of [voiceFile, mixFile, graphFile]) rmSync(file, { force: true });
  }
}
