import type { WordTiming } from "../types";

// Lip flaps for dialogue: while an actor speaks a word, the mouth opens and closes once per
// syllable.

const syllables = (word: string) => Math.max(1, (word.toLowerCase().replace(/[^a-z]/g, "").match(/[aeiouy]+/g) ?? []).length);

/** How open `who`'s mouth is at `t` seconds into the scene audio (0 = closed, 1 = wide open). */
export const mouthAt = (words: WordTiming[], who: string, t: number): number => {
  for (const w of words) {
    if (w.who !== who || t < w.start || t >= w.end) continue;
    const n = syllables(w.word);
    const ph = (((t - w.start) / (w.end - w.start)) * n) % 1;
    return ph < 0.7 ? Math.sin((ph / 0.7) * Math.PI) : 0;
  }
  return 0;
};

/** Does any word of this scene belong to a speaker (a dialogue scene)? */
export const hasDialogue = (words: WordTiming[]) => words.some((w) => w.who);
