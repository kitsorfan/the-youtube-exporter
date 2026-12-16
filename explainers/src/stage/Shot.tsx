import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { Actor, Fx, Note, PropItem, SetId, WidgetSide } from "../types";
import { frame2D, parseCamera, project2D } from "../lib/camera";
import { useLayout } from "../lib/layout";
import { type Look, paletteFor } from "../theme";
import { CEL_SETS, CelSetView, NightTint, Vignette } from "./CelSets";
import { headTop, solveFigure } from "./figure";
import { FxLayer } from "./Fx";
import { Bubble, NoteView, Tag } from "./Overlays";
import { PaletteProvider } from "./palette";
import { propLayer, PropView } from "./Props";
import { SetView } from "./Sets";
import { Parrot } from "./Parrot";
import { Stick } from "./Stick";
import { TerminalSetView } from "./TerminalSets";

export type ShotSpec = {
  /** Visual style (episode-wide). */
  look?: Look;
  set: SetId;
  dark: boolean;
  /** "sepia": an archive feel. */
  tone?: "sepia" | "none";
  setText?: string;
  cast: Actor[];
  props: PropItem[];
  notes: Note[];
  fx: Fx[];
  zoom?: "in" | "out" | "none" | "punch";
  /** Camera shot (see src/lib/camera.ts). */
  camera?: string;
};

/** Give actors without an x a position, leaving room for a widget on one side. */
export const layoutCast = (cast: Actor[], widgetSide?: WidgetSide): Actor[] => {
  const free = cast.filter((a) => a.x === undefined);
  if (!free.length) return cast;
  const [lo, hi] = widgetSide === "right" ? [180, 800] : widgetSide === "left" ? [1120, 1740] : widgetSide === "center" ? [140, 1780] : [300, 1620];
  const n = free.length;
  const spacing = Math.min(300, (hi - lo) / Math.max(n, 1));
  const mid = (lo + hi) / 2;
  let k = 0;
  return cast.map((a) => {
    if (a.x !== undefined) return a;
    const x = widgetSide === "center" && n <= 2 ? (k === 0 ? lo : hi) : mid + (k - (n - 1) / 2) * spacing;
    k++;
    return { ...a, x: Math.round(x) };
  });
};

const OVERLAY_FX = new Set<Fx>(["flash", "alarm"]);

export const Shot: React.FC<{
  shot: ShotSpec;
  /** Frames since the beat started. */
  frame: number;
  /** Beat length in frames (for walking and camera moves). */
  duration: number;
  /** Absolute time in seconds (idle motion keeps going across cuts). */
  t: number;
  zoomDir: "in" | "out" | "none" | "punch";
  /** Drawn under the stage instead of the set (a map with the cast in front). */
  underlay?: React.ReactNode;
  children?: React.ReactNode;
}> = ({ shot, frame, duration, t, zoomDir, underlay, children }) => {
  const cel = shot.look === "cel";
  const { W: WIDTH, H: HEIGHT } = useLayout();
  const pal = paletteFor(shot.look, shot.dark);
  const progress = Math.min(1, frame / Math.max(1, duration * 0.85));
  const cast = shot.cast;
  const heads = cast.map((a) => headTop(solveFigure(a, t, progress)));
  const focus: [number, number] = heads.length
    ? [heads.reduce((s, h) => s + h[0], 0) / heads.length, Math.min(700, heads.reduce((s, h) => s + h[1], 0) / heads.length + 80)]
    : [WIDTH / 2, HEIGHT / 2];
  const k = Math.min(1, frame / Math.max(30, duration));
  // a camera shot zooms onto its subject; overlays that belong to a figure (bubbles, tags) follow it
  const fr = shot.camera ? frame2D(parseCamera(shot.camera), cast, t, progress, Math.min(1, frame / Math.max(1, duration))) : null;
  const camMode = Boolean(fr);
  const anchorOf = (i: number) => (fr ? project2D(fr, headTop(solveFigure(cast[i], t, progress))) : null);
  const zoom = camMode && zoomDir !== "punch" ? 1 :
    zoomDir === "in"
      ? 1 + 0.045 * k
      : zoomDir === "out"
        ? 1.045 - 0.045 * k
        : zoomDir === "punch"
          ? interpolate(frame, [0, 9], [1.14, 1.02], { extrapolateRight: "clamp" }) + 0.02 * k
          : 1;
  const shake = shot.fx.includes("shake") ? [Math.sin(frame * 2.3) * 7, Math.cos(frame * 1.9) * 5] : [0, 0];
  const back = shot.props.filter((p) => propLayer(p) === "back");
  const front = shot.props.filter((p) => propLayer(p) === "front");
  const fx = shot.fx.filter((f) => !OVERLAY_FX.has(f));
  const overlayFx = shot.fx.filter((f) => OVERLAY_FX.has(f));
  return (
    <PaletteProvider value={pal}>
      <AbsoluteFill style={{ background: pal.bg, overflow: "hidden" }}>
        <AbsoluteFill
          style={{
            ...(fr
              ? { transform: `translate(${shake[0] + fr.at[0] - fr.c[0] * fr.zoom * zoom}px,${shake[1] + fr.at[1] - fr.c[1] * fr.zoom * zoom}px) scale(${fr.zoom * zoom})`, transformOrigin: "0 0" }
              : { transform: `translate(${shake[0]}px,${shake[1]}px) scale(${zoom})`, transformOrigin: `${focus[0]}px ${focus[1]}px` }),
            filter: shot.tone === "sepia" ? "sepia(0.85) saturate(0.85) contrast(1.04)" : undefined,
          }}
        >
          {underlay}
          <svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} style={{ position: "absolute", inset: 0 }}>
            {shot.look === "terminal" ? (
              <TerminalSetView set={shot.set} t={t} text={shot.setText} />
            ) : shot.set === "none" ? null : cel ? (
              <g>
                <CelSetView set={shot.set} text={shot.setText} night={shot.dark} frame={frame} />
                {!CEL_SETS.has(shot.set) && <SetView set={shot.set} text={shot.setText} />}
                {shot.dark && <NightTint />}
                <Vignette />
              </g>
            ) : (
              <SetView set={shot.set} text={shot.setText} />
            )}
            {back.map((p, i) => (
              <PropView key={`b${i}`} p={p} frame={frame} />
            ))}
            {cast.map((a, i) =>
              a.who === "parrot" ? <Parrot key={`a${i}`} actor={a} t={t} progress={progress} frame={frame} /> : <Stick key={`a${i}`} actor={a} t={t} progress={progress} frame={frame} />,
            )}
            {front.map((p, i) => (
              <PropView key={`f${i}`} p={p} frame={frame} />
            ))}
            <FxLayer fx={fx} frame={frame} cast={cast} t={t} progress={progress} />
            {!camMode && cast.map((a, i) => <Tag key={`t${i}`} actor={a} frame={frame} t={t} progress={progress} />)}
            {!camMode && shot.notes.map((n, i) => <NoteView key={`n${i}`} note={n} frame={frame} index={i} />)}
          </svg>
          {!camMode && cast.map((a, i) => <Bubble key={`s${i}`} actor={a} frame={frame} t={t} progress={progress} index={i} />)}
        </AbsoluteFill>
        {camMode && (
          <>
            <svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} style={{ position: "absolute", inset: 0 }}>
              {cast.map((a, i) => {
                const at = anchorOf(i);
                return at ? <Tag key={`t${i}`} actor={a} frame={frame} t={t} progress={progress} anchor={at} /> : null;
              })}
              {shot.notes.map((n, i) => (
                <NoteView key={`n${i}`} note={n} frame={frame} index={i} />
              ))}
            </svg>
            {cast.map((a, i) => {
              const at = anchorOf(i);
              return at ? <Bubble key={`s${i}`} actor={a} frame={frame} t={t} progress={progress} index={i} anchor={at} /> : null;
            })}
          </>
        )}
        {children}
        {overlayFx.length > 0 && (
          <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0 }}>
            <FxLayer fx={overlayFx} frame={frame} cast={cast} t={t} progress={progress} />
          </svg>
        )}
      </AbsoluteFill>
    </PaletteProvider>
  );
};
