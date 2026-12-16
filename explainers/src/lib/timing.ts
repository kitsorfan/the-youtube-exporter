import type { WordTiming } from "../types";

// ---- seconds <-> frames

export const secToFrames = (sec: number, fps: number) => Math.round(sec * fps);
export const framesToSec = (frames: number, fps: number) => frames / fps;

export const formatTimestamp = (sec: number) => {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}` : `${m}:${String(r).padStart(2, "0")}`;
};

// ---- word lookup

export const cleanWord = (w: string) =>
  w
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");

/** Index of the word being spoken at time t (seconds from audio start), or -1. */
export const wordIndexAt = (words: WordTiming[], t: number): number => {
  let lo = 0;
  let hi = words.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (words[mid].start <= t) {
      found = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return found;
};

/** Like wordIndexAt, but only while the word is actually being voiced. */
export const voicedWordAt = (words: WordTiming[], t: number): number => {
  const i = wordIndexAt(words, t);
  return i >= 0 && t < words[i].end ? i : -1;
};

/** Find a (possibly multi-word) cue in the narration, starting at word index `from`. */
export const findCue = (words: WordTiming[], cue: string, from = 0): number => {
  const parts = cue.split(/\s+/).map(cleanWord).filter(Boolean);
  if (!parts.length) return -1;
  outer: for (let i = Math.max(0, from); i <= words.length - parts.length; i++) {
    for (let k = 0; k < parts.length; k++) {
      const w = cleanWord(words[i + k].word);
      // allow only plural/possessive endings: "myth" matches "myths", "voc" matches "voc's",
      // but "nine" must not match "ninety" and "us" must not match "use"
      const rest = w.startsWith(parts[k]) ? w.slice(parts[k].length) : null;
      if (rest === null || !/^(|s|es|'s)$/.test(rest)) continue outer;
    }
    return i;
  }
  return -1;
};

/**
 * Resolve a list of cues to word indexes, searching sequentially through the narration so
 * repeated words map to the right occurrence. Missing cues stay -1.
 */
export const resolveCues = (words: WordTiming[], cues: (string | undefined)[], from = 0): number[] => {
  let cursor = from;
  return cues.map((cue) => {
    if (!cue) return -1;
    const idx = findCue(words, cue, cursor);
    if (idx >= 0) cursor = idx + 1;
    return idx;
  });
};

// ---- estimates (used before audio has been generated)

const CHARS_PER_SEC = 14.5;

/** Spread narration words over an estimated duration, mirroring tools/align.py's fallback. */
export const estimateWords = (narration: string): { words: WordTiming[]; durationSec: number } => {
  const tokens = narration.split(/\s+/).filter((w) => w && w !== "||");
  const weights = tokens.map((w) => Math.max(w.replace(/[^\p{L}\p{N}]/gu, "").length, 1) + 1.5);
  const total = weights.reduce((a, b) => a + b, 0);
  const speech = Math.max(narration.length / CHARS_PER_SEC, 0.5);
  const lead = 0.3;
  let acc = 0;
  const words = tokens.map((w, i) => {
    const start = lead + (acc / total) * speech;
    acc += weights[i];
    const end = lead + (acc / total) * speech - 0.02;
    return { word: w, start: +start.toFixed(3), end: +end.toFixed(3) };
  });
  return { words, durationSec: speech + lead * 2 };
};

export const countSyllables = (word: string) => {
  const w = cleanWord(word).replace(/e$/, "");
  const groups = w.match(/[aeiouy]+/g);
  if (/^\d+$/.test(w)) return Math.min(6, w.length + 1);
  return Math.max(1, groups ? groups.length : 1);
};
