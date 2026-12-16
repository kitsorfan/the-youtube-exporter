import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import { useLayout } from "../lib/layout";
import { useBeatStarts, useSceneCtx } from "../lib/sceneContext";
import { hasDialogue, mouthAt } from "../lib/talk";
import { alpha, T } from "../theme";
import { Shot } from "../stage/Shot";
import { GlitchCut, glitchFilter, ScreenFx } from "../stage/TerminalSets";
import { MapView } from "../widgets/MapWidget";
import { WidgetView } from "../widgets/Widgets";
import { MediaLayer } from "./Media";
import { SfxLayer } from "./Sfx";
import { Captions } from "./Captions";
import { DayCard, DayChip, StatsHud } from "./Hud";

const NO_FROST = new Set(["title", "endcard", "map"]);

const Frost: React.FC<{ bt: number; dark?: boolean }> = ({ bt, dark }) => (
  <div style={{ position: "absolute", inset: 0, background: dark ? alpha(T.bg, 0.72) : "rgba(238,234,224,0.66)", backdropFilter: "blur(8px)", opacity: Math.min(1, (bt + 2) / 5) }} />
);

/** One scene = a run of beats (hard cuts on cue words), with the day card, HUD and captions on top. */
export const BeatScene: React.FC = () => {
  const ctx = useSceneCtx();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const L = useLayout();
  const starts = useBeatStarts();
  const { resolved, segment, durationInFrames } = ctx;
  const beats = resolved.beats;

  let bi = 0;
  for (let i = 0; i < starts.length; i++) if (frame >= starts[i]) bi = i;
  const beat = beats[bi];
  const start = starts[bi];
  const end = bi + 1 < starts.length ? starts[bi + 1] : durationInFrames;
  const bt = frame - start;
  const bd = end - start;
  const day = segment.scene.day;
  const showCard = Boolean(day) && frame < starts[0];
  const absoluteSec = (segment.from + frame) / fps;
  // the cut glitch runs on the day card's own clock while it shows (bt is held at 0 until the first beat)
  const cutT = showCard ? frame : Math.max(0, bt);
  // Widgets cover the HUD corners: hide the day chip / stats under them.
  const side = beat.widget ? (beat.widget.side ?? "center") : beat.media ? (beat.media.side ?? "center") : null;
  const under = beat.widget?.kind === "map" && beat.widget.under ? beat.widget : null;
  // A clip plays on the beat's own clock (a Sequence from the beat's start), so `from` is where the beat
  // starts in the file; otherwise a clip on a later beat would run on the scene's clock and freeze on
  // its last frame. The first beat keeps the scene's clock, so a picture shows under a day card before
  // the first cue.
  const mediaOrigin = bi === 0 ? 0 : start;
  // a soundbite's own clip plays in sync with the scene's sound (cut from the same file at bite.from)
  const bite = segment.scene.bite;
  const media = beat.media && bite && beat.media.src === bite.src && beat.media.from === undefined ? { ...beat.media, from: Math.max(0, bite.from + (mediaOrigin - ctx.audioFrom) / fps) } : beat.media;
  const terminal = ctx.episode.look === "terminal";
  const cel = ctx.episode.look === "cel" || terminal;
  // cel: the painted set is busy, so full-width widgets sit on frosted glass (the set stays visible, blurred)
  const frosted = cel && !terminal && beat.widget && (side === "center" || side === "top") && !NO_FROST.has(beat.widget.kind);
  // dialogue: whoever is speaking moves their mouth
  const tAudio = (frame - ctx.audioFrom) / fps;
  const shot = hasDialogue(ctx.words) ? { ...beat.shot, cast: beat.shot.cast.map((a) => ({ ...a, mouth: mouthAt(ctx.words, a.who, tAudio) })) } : beat.shot;

  return (
    <AbsoluteFill style={terminal ? { background: T.bg, filter: glitchFilter(cutT) } : undefined}>
      <Shot shot={shot} frame={Math.max(0, bt)} duration={bd} t={absoluteSec} zoomDir={beat.zoom} underlay={under ? <MapView w={under} bt={Math.max(0, bt)} bd={bd} /> : undefined}>
        {media && (
          <Sequence key={`m${bi}`} from={mediaOrigin} layout="none" name="media">
            <MediaLayer media={media} bt={Math.max(0, bt)} bd={bd} />
          </Sequence>
        )}
        {frosted && <Frost key={`fr${bi}`} bt={Math.max(0, bt)} dark={terminal} />}
        {beat.widget && <WidgetView key={bi} widget={beat.widget} bt={Math.max(0, bt)} bd={bd} />}
      </Shot>
      {!showCard && resolved.showHud && resolved.day && !(side && side !== "right") && <DayChip day={resolved.day} />}
      {!showCard && resolved.showHud && !(side && side !== "left") && <StatsHud hud={beat.hud} prev={beat.prevHud} changed={beat.changed} bt={Math.max(0, bt)} terminal={terminal} />}
      {showCard && day && <DayCard day={day} frame={frame} duration={starts[0]} cel={cel} terminal={terminal} />}
      {terminal && <ScreenFx frame={frame} />}
      {terminal && <SfxLayer beats={beats} starts={starts} duration={durationInFrames} fps={fps} sceneIndex={segment.index} auto={ctx.episode.sfxAuto === true} />}
      {terminal && <GlitchCut bt={cutT} seed={bi * 7 + segment.scene.id.length} />}
      {ctx.captions && (
        <Captions
          words={ctx.words}
          audioFrom={ctx.audioFrom}
          cx={L.captions.cx}
          maxWidth={L.captions.maxWidth}
          fontSize={L.captions.fontSize}
          top={L.captions.top}
          audit={ctx.audit ? { sceneId: segment.scene.id } : null}
          terminal={terminal}
        />
      )}
    </AbsoluteFill>
  );
};
