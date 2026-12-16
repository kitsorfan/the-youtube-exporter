/**
 * The camera: Chromium's own screencast, kept on a clock that only runs while
 * the camera rolls.
 *
 * Every frame the compositor produces is written to disk with the film time it
 * arrived at. Cutting (`clock.cut()`) stops film time, so whatever the app does
 * meanwhile (loading a page, waiting for the backend) never reaches the film:
 * the next frame stored is the screen as it stands when the camera rolls again.
 * That keeps the length of a video down to its script, however slow the
 * machine or the backend. The frames are encoded once, at the end, at a
 * constant frame rate.
 */
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import type { CDPSession, Page } from "@playwright/test";

export class Clock {
  private elapsed = 0;
  private since: number | null = null;

  /** Film time in milliseconds. */
  now() {
    return this.elapsed + (this.since === null ? 0 : performance.now() - this.since);
  }

  get rolling() {
    return this.since !== null;
  }

  roll() {
    if (this.since === null) this.since = performance.now();
  }

  cut() {
    if (this.since === null) return;
    this.elapsed += performance.now() - this.since;
    this.since = null;
  }

  /** Cuts and moves film time on by `ms`: a stretch the film shows retimed (see Film.endLapse). */
  advance(ms: number) {
    this.cut();
    this.elapsed += ms;
  }

  /** Cuts and winds film time back to `ms`, so whatever came after it never happened. */
  rewindTo(ms: number) {
    this.cut();
    this.elapsed = Math.min(this.elapsed, ms);
  }
}

interface Frame {
  file: string;
  /** Film time it was shown at, in milliseconds. */
  at: number;
}

/** A frame taken during a fast-forward, at real time `real` (performance.now()). */
interface LapseFrame {
  file: string;
  real: number;
}

/** During a fast-forward, keep at most one frame per this much real time. */
const LAPSE_EVERY_MS = 200;
/** After retiming, keep at most one frame per this much film time. */
const LAPSE_MIN_FILM_GAP_MS = 1000 / 60;

interface ScreencastFrame {
  data: string;
  sessionId: number;
}

export class Film {
  private frames: Frame[] = [];
  private latest: Buffer | null = null;
  private latestStored = true;
  private cdp: CDPSession | null = null;
  /** The fast-forward under way: its frames, the real times its stretches end at, and when it began. */
  private lapse: { frames: LapseFrame[]; marks: number[]; start: number; lastKept: number } | null =
    null;
  private lapseCount = 0;
  private readonly page: Page;
  private readonly dir: string;
  private readonly size: { width: number; height: number };
  readonly clock: Clock;

  constructor(page: Page, dir: string, clock: Clock, size: { width: number; height: number }) {
    this.page = page;
    this.dir = dir;
    this.clock = clock;
    this.size = size;
  }

  async start() {
    mkdirSync(this.dir, { recursive: true });
    const cdp = await this.page.context().newCDPSession(this.page);
    this.cdp = cdp;
    cdp.on("Page.screencastFrame", (frame: ScreencastFrame) => {
      cdp.send("Page.screencastFrameAck", { sessionId: frame.sessionId }).catch(() => {});
      this.latest = Buffer.from(frame.data, "base64");
      this.latestStored = false;
      if (this.lapse) this.storeLapse();
      else if (this.clock.rolling) this.store();
    });
    await cdp.send("Page.startScreencast", {
      format: "jpeg",
      quality: 94,
      maxWidth: this.size.width,
      maxHeight: this.size.height,
      everyNthFrame: 1,
    });
  }

  /** Start (or resume) film time, opening on the screen as it is now. */
  roll() {
    this.clock.roll();
    if (!this.latestStored) this.store();
  }

  /** Stop film time; nothing the page does is filmed until the next roll. */
  cut() {
    this.clock.cut();
  }

  /** Cuts, and drops what was filmed after `ms` (a loading screen that had already started). */
  rewindTo(ms: number) {
    this.clock.rewindTo(ms);
    this.frames = this.frames.filter((frame) => frame.at <= ms);
    this.latestStored = false;
  }

  private store() {
    if (!this.latest) return;
    const file = `f${String(this.frames.length + 1).padStart(6, "0")}.jpg`;
    writeFileSync(join(this.dir, file), this.latest);
    this.frames.push({ file, at: this.clock.now() });
    this.latestStored = true;
  }

  /**
   * Starts a fast-forward: film time stops, but the screen keeps being kept, a few frames a second,
   * with the real time each arrived at. `endLapse` then fits them into a few seconds of film.
   */
  startLapse() {
    this.clock.cut();
    this.lapseCount += 1;
    this.lapse = { frames: [], marks: [], start: performance.now(), lastKept: -Infinity };
    this.storeLapse(true);
  }

  /** Ends one stretch of the fast-forward and starts the next (each is retimed on its own). */
  markLapse() {
    if (!this.lapse) return;
    this.lapse.marks.push(performance.now());
    this.storeLapse(true);
  }

  private storeLapse(force = false) {
    const lapse = this.lapse;
    if (!lapse || !this.latest) return;
    const now = performance.now();
    if (!force && now - lapse.lastKept < LAPSE_EVERY_MS) return;
    const file = `l${String(this.lapseCount).padStart(3, "0")}-${String(lapse.frames.length + 1).padStart(5, "0")}.jpg`;
    writeFileSync(join(this.dir, file), this.latest);
    lapse.frames.push({ file, real: now });
    lapse.lastKept = now;
    this.latestStored = true;
  }

  /**
   * Ends the fast-forward: stretch i (between the marks) becomes `stretchMs[i]` of film, its frames
   * spread evenly over it in the order they came. Film time moves on by the total.
   */
  endLapse(stretchMs: number[]) {
    const lapse = this.lapse;
    if (!lapse) return 0;
    this.storeLapse(true);
    this.lapse = null;
    const bounds = [lapse.start, ...lapse.marks, performance.now()];
    if (bounds.length - 1 !== stretchMs.length) {
      throw new Error(`A fast-forward of ${bounds.length - 1} stretches got ${stretchMs.length} lengths.`);
    }
    const base = this.clock.now();
    let offset = 0;
    let lastAt = -Infinity;
    stretchMs.forEach((ms, i) => {
      const from = bounds[i];
      const to = bounds[i + 1];
      const span = Math.max(1, to - from);
      const last = i === stretchMs.length - 1;
      for (const frame of lapse.frames) {
        if (frame.real < from || frame.real > to || (!last && frame.real === to)) continue;
        const at = base + offset + ((frame.real - from) / span) * ms;
        if (at - lastAt >= LAPSE_MIN_FILM_GAP_MS) {
          this.frames.push({ file: frame.file, at });
          lastAt = at;
        } else {
          unlinkSync(join(this.dir, frame.file));
        }
      }
      offset += ms;
    });
    this.clock.advance(offset);
    this.latestStored = true;
    return (bounds[bounds.length - 1] - bounds[0]) / Math.max(1, offset);
  }

  async stop() {
    this.cut();
    await this.cdp?.send("Page.stopScreencast").catch(() => {});
  }

  /** Encodes the stored frames, each held until the next one arrived, into an H.264 MP4. */
  async encode(out: string, fps: number) {
    if (this.frames.length === 0) throw new Error("Nothing was filmed.");
    const end = this.clock.now();
    const lines = ["ffconcat version 1.0"];
    this.frames.forEach((frame, i) => {
      const next = i + 1 < this.frames.length ? this.frames[i + 1].at : end;
      lines.push(
        `file '${frame.file}'`,
        `duration ${(Math.max(0, next - frame.at) / 1000).toFixed(4)}`
      );
    });
    // The concat demuxer ignores the last entry's duration unless the file is listed again.
    lines.push(`file '${this.frames[this.frames.length - 1].file}'`);
    const list = join(this.dir, "frames.ffconcat");
    writeFileSync(list, lines.join("\n") + "\n");

    const args = [
      "-y",
      "-loglevel",
      "error",
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      list,
      "-vf",
      // Screencast JPEGs are full range; editors and players expect the TV range of yuv420p.
      `fps=${fps},scale=${this.size.width}:${this.size.height}:flags=lanczos:in_range=pc:out_range=tv,format=yuv420p`,
      "-color_range",
      "tv",
      "-c:v",
      "libx264",
      "-preset",
      "slow",
      "-crf",
      "16",
      // Exactly the film's length: ffmpeg 9 honours the last frame's duration and also shows the
      // repeated entry, which would otherwise hold the closing card a few seconds too long.
      "-t",
      (end / 1000).toFixed(3),
      "-movflags",
      "+faststart",
      out,
    ];
    const ffmpeg = findFfmpeg();
    await new Promise<void>((resolve, reject) => {
      const child = spawn(ffmpeg, args, { stdio: ["ignore", "inherit", "inherit"] });
      child.on("error", reject);
      child.on("exit", (code) =>
        code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}`))
      );
    });
    return { frames: this.frames.length, seconds: end / 1000 };
  }
}

/** Every ffmpeg.exe winget has unpacked, newest build first (winget often leaves it off the PATH). */
function wingetBuilds(): string[] {
  const local = process.env.LOCALAPPDATA;
  if (!local) return [];
  const packages = join(local, "Microsoft", "WinGet", "Packages");
  const found = [join(local, "Microsoft", "WinGet", "Links", "ffmpeg.exe")];
  if (!existsSync(packages)) return found;
  for (const name of readdirSync(packages)) {
    if (!name.toLowerCase().includes("ffmpeg")) continue;
    for (const build of readdirSync(join(packages, name)).sort().reverse()) {
      found.push(join(packages, name, build, "bin", "ffmpeg.exe"));
    }
  }
  return found;
}

let ffmpegPath: string | null = null;
let ffmpegMajor: number | undefined;

/** The oldest ffmpeg the recorder works with: Debian 12 ships 5.1, Ubuntu 24.04 ships 6.1. */
const OLDEST_FFMPEG = 5;

/** How to get one, for error messages and the setup and doctor hints. */
export const FFMPEG_INSTALL =
  "Windows: winget install Gyan.FFmpeg · macOS: brew install ffmpeg · " +
  "Linux: sudo apt install ffmpeg (Debian 12, Ubuntu 24.04 or newer) or a static build from ffmpeg.org";

/** An ffmpeg's major version, from `ffmpeg -version`; undefined for builds from git, which are new. */
function versionOf(path: string): number | undefined {
  const out = spawnSync(path, ["-hide_banner", "-version"], { encoding: "utf8" }).stdout ?? "";
  const found = /^ffmpeg version n?(\d+)\.\d/m.exec(out);
  return found ? Number(found[1]) : undefined;
}

/** The ffmpeg found's major version (undefined: a build from git). */
export function ffmpegVersion(): number | undefined {
  findFfmpeg();
  return ffmpegMajor;
}

/**
 * The options that read a filter graph from a file: `-/filter_complex` from ffmpeg 7, whose later
 * versions dropped `-filter_complex_script`, which is all ffmpeg 5 and 6 understand.
 */
export function filterGraphFile(file: string): string[] {
  const major = ffmpegVersion();
  return major !== undefined && major < 7 ? ["-filter_complex_script", file] : ["-/filter_complex", file];
}

/**
 * The first ffmpeg 5+ with libx264 that answers: $FFMPEG, the PATH, then the usual installers.
 * Checked before filming, so a missing or old one stops the run before it starts, not at the end.
 */
export function findFfmpeg(): string {
  if (ffmpegPath) return ffmpegPath;
  const candidates = [
    process.env.FFMPEG,
    "ffmpeg",
    ...wingetBuilds(),
    "C:/ProgramData/chocolatey/bin/ffmpeg.exe",
    join(homedir(), "scoop", "shims", "ffmpeg.exe"),
    "/opt/homebrew/bin/ffmpeg",
    "/usr/local/bin/ffmpeg",
    "/usr/bin/ffmpeg",
  ];
  let tooOld = "";
  const found = candidates.find((path) => {
    if (!path) return false;
    const probe = spawnSync(path, ["-hide_banner", "-encoders"], { encoding: "utf8" });
    if (probe.status !== 0 || !probe.stdout.includes("libx264")) return false;
    const major = versionOf(path);
    if (major !== undefined && major < OLDEST_FFMPEG) {
      tooOld ||= ` (${path} is ffmpeg ${major})`;
      return false;
    }
    ffmpegMajor = major;
    return true;
  });
  if (!found) {
    throw new Error(
      `Recording needs ffmpeg ${OLDEST_FFMPEG} or newer, with libx264${tooOld}. ${FFMPEG_INSTALL}. ` +
        "Set FFMPEG to its path if it is somewhere unusual."
    );
  }
  ffmpegPath = found;
  return found;
}
