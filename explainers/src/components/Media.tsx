import React from "react";
import { Img, interpolate, OffthreadVideo, spring, staticFile } from "remotion";
import { useLayout } from "../lib/layout";
import { useMood } from "../lib/mood";
import { mediaCredits as CREDITS } from "../lib/registry";
import { usePalette } from "../stage/palette";
import { alpha, fonts, LABELS, T } from "../theme";
import type { Media } from "../types";

// B-roll: photos and clips with a known free license (public domain, CC0, CC BY). Every file must
// have an entry in its channel's media.json (tools/fetch_commons.py writes it); `npm run episode:check`
// blocks a publish render otherwise, and the description lists every credit automatically. The credit
// is also always on screen while the picture is.

export type { MediaCredit } from "../lib/registry";

const INK = "#121826";
const CREAM = "#FFF6DE";
const isVideo = (src: string) => /\.(mp4|webm|mov|m4v)$/i.test(src);

export const creditLine = (src: string) => {
  const c = CREDITS[src];
  if (!c) return `${src}: NO LICENSE ENTRY`;
  const kind = c.kind ?? (isVideo(src) ? "video" : "photo");
  return `${kind[0].toUpperCase()}${kind.slice(1)}: ${c.credit} · ${c.license}`;
};

const GREEN_TINT = "grayscale(1) sepia(0.35) hue-rotate(180deg) saturate(1.4) brightness(0.88) contrast(1.12)";

const Picture: React.FC<{ media: Media; bt: number; bd: number; terminal: boolean }> = ({ media, bt, bd, terminal }) => {
  const k = interpolate(bt, [0, Math.max(30, bd)], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const move = media.move ?? "in";
  const z = Math.max(1, media.zoom ?? 1);
  const scale = (move === "in" ? 1.02 + 0.07 * k : move === "out" ? 1.09 - 0.07 * k : move === "none" ? 1 : 1.08) * z;
  const dx = move === "left" ? 2.5 - 5 * k : move === "right" ? -2.5 + 5 * k : 0;
  // `zoom` scales around `focus` and then moves that point toward the middle of the frame, as far as the
  // picture still covers the frame (assuming it just covers it, which is the tight case of object-fit: cover)
  const [fx, fy] = (media.focus ?? "50% 50%").split(/\s+/).map((v) => (/%$/.test(v) ? parseFloat(v) / 100 : 0.5));
  const toMiddle = (p: number) => (z > 1 ? Math.min(p * (z - 1), Math.max((1 - p) * (1 - z), 0.5 - p)) * 100 : 0);
  // the bright mood shows pictures in their own colours unless the beat asks for the tint
  const bright = useMood() === "bright";
  const tint = terminal ? (media.tint ?? (bright ? "none" : "green")) === "green" : false;
  const style: React.CSSProperties = {
    position: "absolute",
    inset: 0,
    width: "100%",
    height: "100%",
    objectFit: "cover",
    objectPosition: media.focus ?? "50% 50%",
    transformOrigin: media.focus ?? "50% 50%",
    transform: `translate(${toMiddle(fx)}%, ${toMiddle(fy ?? 0.5)}%) scale(${scale}) translateX(${dx}%)`,
    filter: tint ? GREEN_TINT : media.sepia ? "sepia(0.75) contrast(1.05) brightness(0.98)" : terminal ? (bright ? "saturate(1.05) contrast(1.04)" : "saturate(0.75) brightness(0.9) contrast(1.08)") : undefined,
  };
  return isVideo(media.src) ? (
    <OffthreadVideo src={staticFile(media.src)} muted trimBefore={Math.round((media.from ?? 0) * 30)} style={style} />
  ) : (
    <Img src={staticFile(media.src)} style={style} />
  );
};

const Caption: React.FC<{ text: string; p: number; style?: React.CSSProperties }> = ({ text, p, style }) => (
  <div
    style={{
      position: "absolute",
      fontFamily: fonts.round,
      fontWeight: 900,
      fontSize: 40,
      letterSpacing: 2,
      color: CREAM,
      background: INK,
      border: `5px solid ${CREAM}`,
      borderRadius: 14,
      padding: "2px 22px 6px",
      transform: `translateX(${(1 - p) * -40}px)`,
      opacity: Math.min(1, p * 2),
      ...style,
    }}
  >
    {text.toUpperCase()}
  </div>
);

const Credit: React.FC<{ src: string; style?: React.CSSProperties }> = ({ src, style }) => (
  <div style={{ position: "absolute", fontFamily: fonts.body, fontWeight: 600, fontSize: 19, color: "#fff", textShadow: "0 1px 3px rgba(0,0,0,0.9)", opacity: 0.85, ...style }}>{creditLine(src)}</div>
);

const tc = (bt: number, from = 0) => {
  const f = Math.floor(from * 30) + bt;
  const s = Math.floor(f / 30);
  return `${String(Math.floor(s / 3600)).padStart(2, "0")}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}:${String(f % 30).padStart(2, "0")}`;
};

/** The data look: the picture as a monitored feed, with a header line, REC dot and timecode. */
const Feed: React.FC<{ media: Media; bt: number; bd: number }> = ({ media, bt, bd }) => {
  const L = useLayout();
  // a vertical Short always shows the picture full-bleed (an inset would be too small on a phone)
  const side = L.vertical ? "center" : (media.side ?? "center");
  const box: React.CSSProperties = side === "center" ? { left: 0, top: 0, width: L.W, height: L.H } : { left: side === "left" ? 70 : 900, top: 120, width: 950, height: 600 };
  const p = spring({ frame: bt, fps: 30, config: { stiffness: 200, damping: 20 } });
  const full = side === "center";
  const V = L.vertical;
  const hx = V ? L.head.x : 56;
  const hy = V ? L.head.y : 40;
  const label = media.label ?? (isVideo(media.src) ? LABELS.feed : LABELS.image);
  const bright = useMood() === "bright";
  return (
    <div style={{ position: "absolute", ...box, background: "#000", overflow: "hidden", border: full ? undefined : `1.5px solid ${T.line}`, boxShadow: full ? undefined : "0 20px 60px rgba(0,0,0,0.5)", opacity: Math.min(1, p * 2) }}>
      <Picture media={media} bt={bt} bd={bd} terminal />
      {media.dim ? <div style={{ position: "absolute", inset: 0, background: alpha(T.bg, Math.min(0.9, media.dim)) }} /> : null}
      <div style={{ position: "absolute", inset: 0, background: `repeating-linear-gradient(0deg, rgba(0,0,0,${bright ? 0.12 : 0.3}) 0 1px, transparent 1px 3px)` }} />
      <div style={{ position: "absolute", inset: 0, background: `radial-gradient(ellipse at 50% 50%, transparent ${bright ? 58 : 50}%, rgba(0,0,0,${bright ? 0.45 : 0.7}) 100%)` }} />
      {full && <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: V ? 900 : 320, background: `linear-gradient(transparent, rgba(0,0,0,${V ? 0.8 : 0.7}))` }} />}
      {V && <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 420, background: "linear-gradient(rgba(0,0,0,0.55), transparent)" }} />}
      <div style={{ position: "absolute", left: full ? hx : 18, top: full ? hy : 14, display: "flex", alignItems: "center", gap: 14, fontFamily: fonts.mono, fontWeight: 700, fontSize: full ? 28 : 20, letterSpacing: 3, color: T.accent, textShadow: "0 0 8px #000" }}>
        <span style={{ width: full ? 16 : 11, height: full ? 16 : 11, borderRadius: "50%", background: T.red, opacity: Math.floor(bt / 15) % 2 ? 0.25 : 1 }} />
        {label.toUpperCase()}
      </div>
      <div style={{ position: "absolute", right: full ? hx : 18, top: full ? hy : 14, fontFamily: fonts.mono, fontWeight: 700, fontSize: full ? 28 : 20, color: T.accent, textShadow: "0 0 8px #000" }}>{tc(bt, media.from)}</div>
      {media.caption && (
        <div style={{ position: "absolute", left: full ? hx : 18, top: full ? hy + 44 : 44, maxWidth: L.W - 2 * hx, boxSizing: "border-box", fontFamily: fonts.mono, fontWeight: 700, fontSize: full ? 40 : 28, letterSpacing: 3, color: T.white, background: "rgba(0,0,0,0.65)", borderLeft: `5px solid ${T.accent}`, padding: "4px 16px", opacity: interpolate(bt, [6, 12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
          {media.caption.toUpperCase().slice(0, Math.max(0, Math.floor((bt - 6) * 1.6)))}
        </div>
      )}
      <Credit src={media.src} style={V ? { left: hx, top: hy + (media.caption ? 122 : 48), fontSize: 20, maxWidth: L.W - 2 * hx } : full ? { right: 56, top: 80, fontSize: 18 } : { right: 14, bottom: 10, fontSize: 15 }} />
    </div>
  );
};

export const MediaLayer: React.FC<{ media: Media; bt: number; bd: number }> = ({ media, bt, bd }) => {
  const terminal = Boolean(usePalette().terminal);
  if (terminal) return <Feed media={media} bt={bt} bd={bd} />;
  const side = media.side ?? "center";
  const p = spring({ frame: bt, fps: 30, config: { stiffness: 200, damping: 18, mass: 0.7 } });
  const cp = bt < 8 ? 0 : spring({ frame: bt - 8, fps: 30, config: { stiffness: 200, damping: 16, mass: 0.7 } });
  if (side === "center") {
    return (
      <div style={{ position: "absolute", inset: 0, background: "#000", overflow: "hidden" }}>
        <Picture media={media} bt={bt} bd={bd} terminal={false} />
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 300, background: "linear-gradient(transparent, rgba(0,0,0,0.55))" }} />
        {media.caption && <Caption text={media.caption} p={cp} style={{ left: 48, top: 40 }} />}
        <Credit src={media.src} style={{ right: 26, top: 18 }} />
      </div>
    );
  }
  const left = side === "left" ? 70 : 900;
  return (
    <div style={{ position: "absolute", left, top: 100, width: 950, height: 600, transform: `rotate(${side === "left" ? -1.2 : 1.2}deg) scale(${0.85 + 0.15 * p})`, opacity: Math.min(1, p * 2) }}>
      <div style={{ position: "absolute", inset: 0, border: `8px solid ${CREAM}`, outline: `6px solid ${INK}`, borderRadius: 18, overflow: "hidden", boxShadow: `0 16px 0 ${INK}`, background: "#000" }}>
        <Picture media={media} bt={bt} bd={bd} terminal={false} />
        <Credit src={media.src} style={{ right: 14, bottom: 10, fontSize: 17 }} />
      </div>
      {media.caption && <Caption text={media.caption} p={cp} style={{ left: 24, top: -30 }} />}
    </div>
  );
};
