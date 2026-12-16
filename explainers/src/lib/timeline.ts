import type { Episode, Scene, WordTiming } from "../types";
import { secToFrames } from "./timing";

/** Narration audio for one scene. `file` is null while audio has not been generated yet. */
export type SceneAudio = {
  file: string | null;
  words: WordTiming[];
  durationSec: number;
  estimated: boolean;
  stale: boolean;
};

export const LEAD_IN = 6; // frames of picture before the narration starts
export const TAIL = 14; // frames after the narration ends

export type SceneSegment = {
  kind: "scene";
  key: string;
  scene: Scene;
  index: number;
  from: number;
  durationInFrames: number;
  audio: SceneAudio;
  audioFrom: number;
};

export type Segment = SceneSegment;

export type Timeline = {
  segments: Segment[];
  durationInFrames: number;
  /** Narration intervals in absolute frames, for music ducking. */
  speech: [number, number][];
};

export const buildTimeline = (ep: Episode, audio: Record<string, SceneAudio>, fps: number): Timeline => {
  let cursor = 0;
  const segments: Segment[] = ep.scenes.map((scene, index) => {
    const a = audio[scene.id];
    const dur = LEAD_IN + secToFrames(a.durationSec, fps) + TAIL + secToFrames(scene.holdSec ?? 0, fps);
    const seg: SceneSegment = { kind: "scene", key: scene.id, scene, index, from: cursor, durationInFrames: dur, audio: a, audioFrom: LEAD_IN };
    cursor += dur;
    return seg;
  });
  // Speech spans for music ducking: split at silences of PAUSE_SEC or more (the "||" pauses), so the
  // music can swell inside a scene, not only between scenes.
  const PAUSE_SEC = 0.9;
  const speech: [number, number][] = [];
  for (const s of segments) {
    const ws = s.audio.words;
    if (!ws.length) continue;
    const at = (sec: number) => s.from + s.audioFrom + secToFrames(sec, fps);
    let start = ws[0].start;
    for (let i = 1; i < ws.length; i++) {
      if (ws[i].start - ws[i - 1].end >= PAUSE_SEC) {
        speech.push([at(start), at(ws[i - 1].end)]);
        start = ws[i].start;
      }
    }
    speech.push([at(start), at(ws[ws.length - 1].end)]);
  }
  return { segments, durationInFrames: Math.max(cursor, 1), speech };
};
