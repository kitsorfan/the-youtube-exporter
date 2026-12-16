/**
 * Writes the timeline out for the people working on the video after us:
 *
 * - `<id>.srt` and `<id>.vtt`: the narration as subtitles, for players and
 *   editors that show captions themselves (the MP4 already has them burned in).
 *   Long lines are split into pieces of at most two short rows, each piece on
 *   screen for its share of the line.
 * - `<id>-voice-over.md`: the script for the voice-over, every line with the
 *   time it comes up and how long it stays, grouped by chapter.
 */
import { writeFileSync } from "node:fs";
import type { Cue } from "./director.mts";

const ROW = 42;

function stamp(ms: number, separator: "," | ".") {
  const total = Math.max(0, Math.round(ms));
  const h = Math.floor(total / 3600000);
  const m = Math.floor(total / 60000) % 60;
  const s = Math.floor(total / 1000) % 60;
  const pad = (n: number, width = 2) => String(n).padStart(width, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)}${separator}${pad(total % 1000, 3)}`;
}

/** "1:05.3": minutes and seconds to a tenth, rounded before splitting, so never "1:60.0". */
function clock(ms: number) {
  const tenths = Math.round(Math.max(0, ms) / 100);
  return `${Math.floor(tenths / 600)}:${((tenths % 600) / 10).toFixed(1).padStart(4, "0")}`;
}

/** "2:05": a length in whole minutes and seconds, rounded before splitting, so never "1:60". */
export function minutesSeconds(ms: number) {
  const seconds = Math.round(Math.max(0, ms) / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/** Breaks a piece into rows of about ROW characters, as even as the words allow. */
function rows(text: string) {
  return text.length <= ROW ? [text] : balanced(text.split(/\s+/), Math.ceil(text.length / ROW));
}

/** Splits words into `count` runs of about the same length. */
function balanced(words: string[], count: number) {
  const target = words.join(" ").length / count;
  const out: string[] = [];
  let run: string[] = [];
  for (const word of words) {
    if (run.length && out.length < count - 1 && (run.join(" ") + " " + word).length > target) {
      out.push(run.join(" "));
      run = [];
    }
    run.push(word);
  }
  out.push(run.join(" "));
  return out;
}

/**
 * Splits a line into pieces that fit two rows: at its sentences and clauses where they fit,
 * otherwise into runs of about the same length, so no piece is left with a word or two.
 */
function chunks(text: string): string[] {
  const max = ROW * 2;
  if (text.length <= max) return [text];
  const clauses = text.match(/[^.!?:;]+[.!?:;]+|[^.!?:;]+$/g)?.map((c) => c.trim()) ?? [text];
  const out: string[] = [];
  // Whole clauses join up while they fit; the halves of a long one stay on their own.
  let lastWhole = false;
  for (const clause of clauses) {
    const last = out[out.length - 1];
    if (last && lastWhole && (last + " " + clause).length <= max) {
      out[out.length - 1] = `${last} ${clause}`;
    } else if (clause.length <= max) {
      out.push(clause);
      lastWhole = true;
    } else {
      out.push(...splitLong(clause, max));
      lastWhole = false;
    }
  }
  return out;
}

/** A clause too long for one piece: at the comma nearest its middle, else into even runs. */
function splitLong(clause: string, max: number): string[] {
  if (clause.length <= max) return [clause];
  const middle = clause.length / 2;
  let best = -1;
  for (let i = clause.indexOf(","); i >= 0; i = clause.indexOf(",", i + 1)) {
    if (best < 0 || Math.abs(i - middle) < Math.abs(best - middle)) best = i;
  }
  if (best >= 0 && Math.abs(best - middle) < clause.length / 4) {
    return [
      ...splitLong(clause.slice(0, best + 1).trim(), max),
      ...splitLong(clause.slice(best + 1).trim(), max),
    ];
  }
  return balanced(clause.split(/\s+/), Math.ceil(clause.length / max));
}

/** Subtitle pieces of at most two rows, each on screen for its share of the line. */
function pieces(cues: Cue[]) {
  const out: { start: number; end: number; text: string }[] = [];
  for (const cue of cues.filter((c) => c.kind === "line")) {
    const parts = chunks(cue.text);
    const total = parts.reduce((n, part) => n + part.length, 0);
    let at = cue.start;
    for (const part of parts) {
      const share = ((cue.end - cue.start) * part.length) / total;
      out.push({ start: at, end: at + share, text: rows(part).join("\n") });
      at += share;
    }
  }
  return out;
}

export function writeSubtitles(base: string, cues: Cue[]) {
  const parts = pieces(cues);
  const srt = parts
    .map((p, i) => `${i + 1}\n${stamp(p.start, ",")} --> ${stamp(p.end, ",")}\n${p.text}\n`)
    .join("\n");
  writeFileSync(`${base}.srt`, srt);
  const vtt = parts
    .map((p) => `${stamp(p.start, ".")} --> ${stamp(p.end, ".")}\n${p.text}\n`)
    .join("\n");
  writeFileSync(`${base}.vtt`, `WEBVTT\n\n${vtt}`);
}

export interface ScriptHeader {
  title: string;
  audience: string;
  account: string;
  recordedOn: string;
  /** The product's name, e.g. "Mensa Trainer". */
  product?: string;
  seconds: number;
  wordsPerMinute: number;
  /** What is already in the MP4's sound, if anything: the narration's voice, the music. */
  sound?: string[];
}

export function writeVoiceOverScript(file: string, header: ScriptHeader, cues: Cue[]) {
  const words = cues
    .filter((c) => c.kind === "line")
    .reduce((n, c) => n + c.text.split(/\s+/).length, 0);
  const out = [
    `# ${header.title} — voice-over script`,
    "",
    `For: ${header.audience}. Length ${clock(header.seconds * 1000)}, ${words} words of narration.`,
    `Recorded ${header.recordedOn} as ${header.account}${header.product ? `, in ${header.product}` : ""}; everything on screen is sample data.`,
    "",
    ...(header.sound ? [...header.sound, ""] : []),
    `Each line comes up as a caption at the time shown and stays for the time in brackets, which is`,
    `what it takes to read it aloud at about ${header.wordsPerMinute} words a minute. Read each line while`,
    "its caption is up. If a line needs more room, change the words or the pace in the video script",
    "and record again: the timings here follow.",
    "",
    "Each topic opens on a card, after a short pause. Read the topic's name over its card, or leave",
    "the pause: it is the break between topics.",
    "",
  ];
  let chapter = "";
  for (const cue of cues) {
    if (cue.chapter !== chapter) {
      chapter = cue.chapter;
      out.push(`## ${chapter || "Opening"}`, "");
    }
    const span = `**${clock(cue.start)}** (${((cue.end - cue.start) / 1000).toFixed(1)} s)`;
    const label = {
      card: "*Title card:* ",
      chapter: "*Topic card, the break between topics:* ",
      line: "",
    }[cue.kind];
    // A card shows more than is said over it, so say what is.
    const said =
      cue.kind === "line" ? "" : cue.voice ? ` Narration: “${cue.voice.said}”` : " No narration.";
    out.push(`${span} ${label}${cue.text}${said}`, "");
  }
  writeFileSync(file, out.join("\n"));
}
