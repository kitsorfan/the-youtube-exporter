import { staticFile } from "remotion";
import type { AudioManifest, Episode, WordTiming } from "../types";
import type { SceneAudio } from "./timeline";
import { estimateWords } from "./timing";

export { channels, episodes, getChannel, getEpisode, episodeKey, mediaCredits } from "./registry";

const sameWords = (narration: string, words: WordTiming[]) => narration.split(/\s+/).filter((w) => w && w !== "||").join(" ") === words.map((w) => w.word).join(" ");

const estimated = (narration: string): SceneAudio => {
  const est = estimateWords(narration);
  return { file: null, words: est.words, durationSec: est.durationSec, estimated: true, stale: false };
};

const fetchJson = async <T,>(path: string): Promise<T | null> => {
  try {
    const res = await fetch(staticFile(path));
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
};

/** Where an episode's narration lives under public/. */
export const audioDir = (ep: Episode) => `audio/${ep.channel}/${ep.id}`;

/**
 * Load narration audio + word timings for every scene. Scenes without generated audio get an
 * estimated duration and evenly spread word timings, so the video can be previewed before TTS.
 */
export async function loadEpisodeAudio(ep: Episode): Promise<Record<string, SceneAudio>> {
  const manifest = await fetchJson<AudioManifest>(`${audioDir(ep)}/manifest.json`);
  const byId = new Map((manifest?.scenes ?? []).map((s) => [s.id, s]));
  const out: Record<string, SceneAudio> = {};
  await Promise.all(
    ep.scenes.map(async (scene) => {
      const entry = byId.get(scene.id);
      const words = entry ? await fetchJson<WordTiming[]>(entry.wordsFile) : null;
      if (!entry || !words) {
        out[scene.id] = estimated(scene.narration);
        return;
      }
      const lastEnd = words.length ? words[words.length - 1].end : 0;
      const textChanged = entry.narration != null ? entry.narration !== scene.narration : !sameWords(scene.narration, words);
      const voiceChanged = entry.voice !== undefined && (entry.voice !== ep.voice || entry.speed !== (scene.speed ?? ep.speed ?? 1) || JSON.stringify(entry.pacing ?? null) !== JSON.stringify(scene.pacing ?? null));
      const biteChanged = JSON.stringify(entry.bite ?? null) !== JSON.stringify(scene.bite ?? null);
      out[scene.id] = {
        file: entry.file,
        words,
        durationSec: Math.max(entry.durationSec, lastEnd + 0.2),
        estimated: false,
        stale: textChanged || voiceChanged || biteChanged || !entry.hash || lastEnd > entry.durationSec + 0.05,
      };
    }),
  );
  return out;
}
