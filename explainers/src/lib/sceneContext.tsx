import React, { createContext, useContext, useMemo } from "react";
import { useVideoConfig } from "remotion";
import type { Episode, WordTiming } from "../types";
import { auditLog } from "./audit";
import type { ResolvedScene } from "./resolve";
import type { SceneSegment, Timeline } from "./timeline";
import { resolveCues } from "./timing";

export type SceneCtx = {
  episode: Episode;
  segment: SceneSegment;
  resolved: ResolvedScene;
  timeline: Timeline;
  words: WordTiming[];
  audioFrom: number;
  durationInFrames: number;
  captions: boolean;
  audit: boolean;
};

const Ctx = createContext<SceneCtx | null>(null);

export const SceneProvider: React.FC<{ value: SceneCtx; children: React.ReactNode }> = ({ value, children }) => <Ctx.Provider value={value}>{children}</Ctx.Provider>;

export const useSceneCtx = (): SceneCtx => {
  const v = useContext(Ctx);
  if (!v) throw new Error("useSceneCtx must be used inside a scene");
  return v;
};

/** Seconds a day card stays up when the first beat has no cue. */
export const CARD_SEC = 1.8;

/**
 * Start frame (scene-local) of every beat. Beat 0 starts at frame 0, or after the day card. Other
 * beats start at their cue word; beats whose cue is missing are spread between their neighbours.
 */
export const useBeatStarts = (): number[] => {
  const { words, audioFrom, audit, segment, resolved, durationInFrames } = useSceneCtx();
  const { fps } = useVideoConfig();
  return useMemo(() => {
    const beats = resolved.beats;
    const hasCard = Boolean(segment.scene.day);
    const cues = beats.map((b, i) => (i === 0 && !hasCard ? undefined : b.cue));
    const idx = resolveCues(words, cues);
    const wordFrame = (i: number, k: number) => audioFrom + Math.round((words[i].start + (beats[k]?.offset ?? 0)) * fps);
    const end = durationInFrames;
    const frames: number[] = idx.map((i, k) => (i >= 0 ? wordFrame(i, k) : -1));
    if (!hasCard) frames[0] = 0;
    else if (frames[0] < 0) frames[0] = Math.round(CARD_SEC * fps);
    if (audit) {
      idx.forEach((i, k) => {
        if (cues[k] && i < 0) auditLog("cue-miss", segment.scene.id, `beat ${k + 1}: "${cues[k]}" not in narration (timing interpolated)`);
      });
    }
    // interpolate missing cues between known neighbours
    for (let k = 1; k < frames.length; k++) {
      if (frames[k] >= 0) continue;
      let b = k + 1;
      while (b < frames.length && frames[b] < 0) b++;
      const fa = frames[k - 1];
      const fb = b < frames.length ? frames[b] : end - 10;
      for (let j = k; j < b; j++) frames[j] = Math.round(fa + ((fb - fa) * (j - k + 1)) / (b - k + 1));
      k = b - 1;
    }
    for (let k = 1; k < frames.length; k++) frames[k] = Math.max(frames[k], frames[k - 1] + 6);
    if (audit) {
      frames.forEach((f, k) => {
        const next = k + 1 < frames.length ? frames[k + 1] : end;
        if (next - f < 24) auditLog("short-beat", segment.scene.id, `beat ${k + 1} lasts ${((next - f) / fps).toFixed(2)}s`);
      });
    }
    return frames;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [words, resolved, audioFrom, fps, durationInFrames]);
};
