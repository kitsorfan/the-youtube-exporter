import React from "react";
import { useLayout } from "../lib/layout";
import { useMood } from "../lib/mood";
import { alpha, fonts, mix, T } from "../theme";
import type { SetId } from "../types";

// The data ("terminal") look: the brand background, falling code or a fine data grid, scanlines and a
// short glitch on every cut. Everything is deterministic in the frame number, so stills and renders
// match.

const GLYPHS = "0123456789ABCDEF<>/\\|=+*:;#%$&@?!^~{}[]";

/** Cheap deterministic hash -> [0, 1). */
const rnd = (a: number, b = 0) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Falling columns of glyphs. `t` = absolute seconds (the rain keeps falling across cuts). */
export const CodeRain: React.FC<{ t: number; opacity?: number; cols?: number; size?: number; color?: string }> = ({ t, opacity = 0.5, cols: colsIn, size = 24, color = T.line }) => {
  const { W: WIDTH, H: HEIGHT } = useLayout();
  const cols = colsIn ?? Math.round(WIDTH / 40);
  const colW = WIDTH / cols;
  const rows = Math.ceil(HEIGHT / size) + 2;
  const out: React.ReactNode[] = [];
  for (let c = 0; c < cols; c++) {
    const speed = 5 + rnd(c, 1) * 9; // rows per second
    const trail = 10 + Math.floor(rnd(c, 2) * 16);
    const period = rows + trail + Math.floor(rnd(c, 3) * 20);
    const head = Math.floor((t * speed + rnd(c, 4) * period) % period);
    for (let k = 0; k < trail; k++) {
      const r = head - k;
      if (r < 0 || r >= rows) continue;
      const g = GLYPHS[Math.floor(rnd(c * 31 + r, Math.floor(t * 6 + c)) * GLYPHS.length)];
      const a = k === 0 ? 1 : (1 - k / trail) * 0.75;
      out.push(
        <text key={`${c}-${k}`} x={c * colW + colW / 2} y={r * size} fill={k === 0 ? T.accent : color} opacity={a} fontSize={size * 0.82} textAnchor="middle">
          {g}
        </text>,
      );
    }
  }
  return (
    <g fontFamily={fonts.mono} fontWeight={700} opacity={opacity}>
      {out}
    </g>
  );
};

/** The banner backdrop: a fine grid and three faint data series drifting slowly. */
const DataGrid: React.FC<{ t: number }> = ({ t }) => {
  const { W: WIDTH, H: HEIGHT } = useLayout();
  const series = [0, 1, 2].map((j) => {
    const y0 = ([250, 690, 840][j] * HEIGHT) / 1080;
    const pts = Array.from({ length: Math.ceil(WIDTH / 40) + 1 }, (_, i) => {
      const x = i * 40;
      const y = y0 + Math.sin(i * 0.45 + j * 2 + t * 0.15) * 14 + (rnd(i + j * 50, Math.floor(t * 0.5)) - 0.5) * 10;
      return `${x},${y.toFixed(1)}`;
    });
    return <polyline key={j} points={pts.join(" ")} fill="none" stroke={T.line} strokeWidth={1.6} opacity={0.22} />;
  });
  const grid: React.ReactNode[] = [];
  for (let x = 0; x <= WIDTH; x += 60) grid.push(<path key={`x${x}`} d={`M${x},0 L${x},${HEIGHT}`} stroke={T.grid} strokeWidth={1} />);
  for (let y = 0; y <= HEIGHT; y += 60) grid.push(<path key={`y${y}`} d={`M0,${y} L${WIDTH},${y}`} stroke={T.grid} strokeWidth={1} />);
  return (
    <g>
      {grid}
      {series}
    </g>
  );
};

/** The bright mood's backdrop: five slow glows (green, gold, blue, red, saffron) over a lighter
 * background, the fine grid and the faint data lines on top. */
const AURORA = ["#19B35A", "#FFC83D", "#3D7BFF", "#FF4D5A", "#FF9933"];
export const Aurora: React.FC<{ t: number; w?: number; h?: number; id?: string; strength?: number }> = ({ t, w, h, id = "aur", strength = 1 }) => {
  const L = useLayout();
  const WIDTH = w ?? L.W;
  const HEIGHT = h ?? L.H;
  const big = Math.max(WIDTH, HEIGHT);
  const blobs = AURORA.map((c, i) => ({
    c,
    i,
    cx: WIDTH * (0.12 + 0.76 * ((i * 0.37 + 0.13) % 1)) + Math.sin(t * 0.11 + i * 1.7) * WIDTH * 0.07,
    cy: HEIGHT * (0.15 + 0.7 * ((i * 0.61 + 0.3) % 1)) + Math.cos(t * 0.09 + i * 2.3) * HEIGHT * 0.08,
    r: big * (0.34 + 0.05 * Math.sin(t * 0.07 + i)),
  }));
  return (
    <g>
      <defs>
        <radialGradient id={`${id}Bg`} cx="0.5" cy="0.45" r="0.8">
          <stop offset="0" stopColor={mix(T.bg2, T.blue, 0.12)} />
          <stop offset="1" stopColor={mix(T.bg, T.bg2, 0.12)} />
        </radialGradient>
        {blobs.map((b) => (
          <radialGradient key={b.i} id={`${id}${b.i}`}>
            <stop offset="0" stopColor={b.c} stopOpacity={0.3 * strength} />
            <stop offset="0.5" stopColor={b.c} stopOpacity={0.11 * strength} />
            <stop offset="1" stopColor={b.c} stopOpacity={0} />
          </radialGradient>
        ))}
      </defs>
      <rect x={0} y={0} width={WIDTH} height={HEIGHT} fill={`url(#${id}Bg)`} />
      {blobs.map((b) => (
        <circle key={b.i} cx={b.cx} cy={b.cy} r={b.r} fill={`url(#${id}${b.i})`} />
      ))}
    </g>
  );
};

export const TERMINAL_SETS = new Set<SetId>(["grid", "void", "none", "aurora"]);

/** Background for the terminal look. Any non-terminal set id falls back to "void". */
export const TerminalSetView: React.FC<{ set: SetId; t: number; text?: string }> = ({ set, t, text }) => {
  const { W: WIDTH, H: HEIGHT } = useLayout();
  if (set === "none") return null;
  if (set === "aurora")
    return (
      <g>
        <Aurora t={t} />
        <g opacity={0.75}>
          <DataGrid t={t} />
        </g>
      </g>
    );
  return (
    <g>
      <defs>
        <radialGradient id="termBg" cx="0.68" cy="0.55" r="0.85">
          <stop offset="0" stopColor={T.bg2} />
          <stop offset="1" stopColor={mix(T.bg, "#000000", 0.3)} />
        </radialGradient>
      </defs>
      <rect x={0} y={0} width={WIDTH} height={HEIGHT} fill="url(#termBg)" />
      {set === "grid" ? <DataGrid t={t} /> : <CodeRain t={t} opacity={0.38} />}
      {text && (
        <text x={WIDTH / 2} y={(560 * HEIGHT) / 1080} textAnchor="middle" fontFamily={fonts.mono} fontWeight={700} fontSize={64} fill={T.muted} opacity={0.9} style={{ letterSpacing: 8 }}>
          {text}
        </text>
      )}
    </g>
  );
};

/** Scanlines, a vignette and a faint flicker over the whole frame. */
export const ScreenFx: React.FC<{ frame: number }> = ({ frame }) => {
  const flicker = 0.92 + 0.08 * rnd(Math.floor(frame / 2), 9);
  // the bright mood keeps a trace of the monitor (fainter scanlines, a light vignette)
  const bright = useMood() === "bright";
  const line = bright ? 0.07 : 0.16;
  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <div style={{ position: "absolute", inset: 0, background: `repeating-linear-gradient(0deg, rgba(0,0,0,${line}) 0px, rgba(0,0,0,${line}) 1px, transparent 1px, transparent 3px)`, opacity: flicker }} />
      <div style={{ position: "absolute", inset: 0, background: `radial-gradient(ellipse at 50% 45%, transparent ${bright ? 62 : 55}%, rgba(0,0,0,${bright ? 0.38 : 0.65}) 100%)` }} />
    </div>
  );
};

/** The first frames of every beat: colour fringing, shifted slices and a bright scan line. */
export const GlitchCut: React.FC<{ bt: number; seed: number }> = ({ bt, seed }) => {
  const { W: WIDTH, H: HEIGHT } = useLayout();
  if (bt > 6) return null;
  const k = 1 - bt / 7;
  const bars = Array.from({ length: 6 }, (_, i) => ({
    y: rnd(seed + i, bt) * HEIGHT,
    h: 6 + rnd(seed + i, 3) * 46,
    dx: (rnd(seed + i, 7) - 0.5) * 140 * k,
    c: i % 2 ? alpha(T.accent, 0.3) : alpha(T.blue, 0.3),
  }));
  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none", mixBlendMode: "screen" }}>
      {bars.map((b, i) => (
        <div key={i} style={{ position: "absolute", left: b.dx, top: b.y, width: WIDTH, height: b.h, background: b.c, opacity: k }} />
      ))}
      <div style={{ position: "absolute", left: 0, top: (bt / 6) * HEIGHT, width: WIDTH, height: 3, background: T.white, opacity: 0.6 * k }} />
    </div>
  );
};

/** CSS filter for the RGB split during the glitch. */
export const glitchFilter = (bt: number) => {
  if (bt > 4) return undefined;
  const d = (5 - bt) * 2;
  return `drop-shadow(${d}px 0 0 rgba(255,90,95,0.55)) drop-shadow(${-d}px 0 0 rgba(95,168,255,0.55))`;
};
