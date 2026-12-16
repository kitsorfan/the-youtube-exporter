import React, { useMemo } from "react";
import { AbsoluteFill, type CalculateMetadataFunction, Html5Audio, Sequence, staticFile } from "remotion";
import { BeatScene } from "./components/BeatScene";
import { layoutFor, LayoutProvider } from "./lib/layout";
import { MoodProvider } from "./lib/mood";
import { getChannel, getEpisode, loadEpisodeAudio } from "./lib/loadEpisode";
import { musicBed } from "./lib/music";
import { resolveEpisode } from "./lib/resolve";
import { SceneProvider } from "./lib/sceneContext";
import { buildTimeline, type Timeline } from "./lib/timeline";
import { applyBrand, FPS, fonts, T } from "./theme";

export type EpisodeProps = {
  /** "<channel>/<id>", e.g. "example/ep01". */
  episodeId: string;
  captions: boolean;
  draft: boolean;
  music: boolean;
  /** Render only these scene ids. Empty = all. */
  onlyScenes: string[];
  audit?: boolean;
  timeline?: Timeline;
};

export const defaultEpisodeProps = (episodeId: string): EpisodeProps => ({ episodeId, captions: true, draft: false, music: true, onlyScenes: [] });

export const calculateEpisodeMetadata: CalculateMetadataFunction<EpisodeProps> = async ({ props }) => {
  const full = getEpisode(props.episodeId);
  if (props.onlyScenes.length) {
    const unknown = props.onlyScenes.filter((id) => !full.scenes.some((s) => s.id === id));
    if (unknown.length) throw new Error(`Unknown scene id(s) for ${full.channel}/${full.id}: ${unknown.join(", ")}`);
  }
  const ep = props.onlyScenes.length ? { ...full, scenes: full.scenes.filter((s) => props.onlyScenes.includes(s.id)) } : full;
  const audio = await loadEpisodeAudio(ep);
  const timeline = buildTimeline(ep, audio, FPS);
  for (const seg of timeline.segments) seg.index = full.scenes.findIndex((s) => s.id === seg.scene.id);
  return { durationInFrames: timeline.durationInFrames, props: { ...props, timeline } };
};

const bridgeSpans = (spans: [number, number][], bridge: number) => {
  const out: [number, number][] = [];
  for (const [a, b] of spans) {
    const last = out[out.length - 1];
    if (last && a - last[1] < bridge) last[1] = Math.max(last[1], b);
    else out.push([a, b]);
  }
  return out;
};

export const EpisodeComposition: React.FC<EpisodeProps> = ({ episodeId, captions, draft, music, timeline, audit = false }) => {
  const ep = getEpisode(episodeId);
  applyBrand(getChannel(ep.channel));
  const resolved = useMemo(() => resolveEpisode(ep), [ep]);
  if (!timeline) return null;
  const segs = timeline.segments;
  const track = musicBed(ep.music);
  const spans = bridgeSpans(timeline.speech, track?.bridgeFrames ?? 30);
  const estimated = segs.some((s) => s.audio.estimated);
  const stale = segs.some((s) => s.audio.stale);
  const flags = [estimated && "no narration audio", stale && "stale audio"].filter(Boolean) as string[];

  const musicVolume = (f: number) => {
    if (!track) return 0;
    const { level, underVoice, duckInFrames: din, duckOutFrames: dout } = track;
    let v = level;
    for (const [a, b] of spans) {
      if (f >= a - din && f <= b + dout) {
        const k = f < a ? (a - f) / din : f > b ? (f - b) / dout : 0;
        v = Math.min(v, underVoice + (level - underVoice) * k);
      }
    }
    const fadeOut = Math.min(1, (timeline.durationInFrames - f) / 60);
    const fadeIn = Math.min(1, f / 20);
    return v * Math.max(0, fadeOut) * fadeIn;
  };

  return (
    <LayoutProvider value={layoutFor(ep.format)}>
    <MoodProvider value={ep.mood}>
    <AbsoluteFill style={{ background: ep.look === "terminal" ? T.bg : "#F6F3EC" }}>
      {segs.map((seg) => (
        <Sequence key={seg.key} from={seg.from} durationInFrames={seg.durationInFrames} name={`${seg.scene.id}${seg.scene.chapter ? ` · ${seg.scene.chapter}` : ""}`} premountFor={10}>
          <SceneProvider
            value={{
              episode: ep,
              segment: seg,
              resolved: resolved[seg.scene.id],
              timeline,
              words: seg.audio.words,
              audioFrom: seg.audioFrom,
              durationInFrames: seg.durationInFrames,
              captions,
              audit,
            }}
          >
            <BeatScene />
          </SceneProvider>
          {seg.audio.file && (
            <Sequence from={seg.audioFrom} name="narration" layout="none">
              <Html5Audio src={staticFile(seg.audio.file)} />
            </Sequence>
          )}
        </Sequence>
      ))}
      {music && track && <Html5Audio src={staticFile(track.file)} loop loopVolumeCurveBehavior="extend" volume={musicVolume} name="music bed" />}
      {(draft || flags.length > 0) && (
        <div
          style={{
            position: "absolute",
            left: "50%",
            transform: "translateX(-50%)",
            top: 12,
            whiteSpace: "nowrap",
            padding: "6px 16px",
            borderRadius: 12,
            background: "rgba(224,51,63,0.9)",
            color: "#fff",
            fontFamily: fonts.body,
            fontWeight: 800,
            fontSize: 22,
            letterSpacing: 1,
          }}
        >
          DRAFT{flags.length ? ` · ${flags.join(" · ")}` : ""}
        </div>
      )}
    </AbsoluteFill>
    </MoodProvider>
    </LayoutProvider>
  );
};
