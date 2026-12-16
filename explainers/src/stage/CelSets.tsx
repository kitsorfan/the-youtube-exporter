import { geoNaturalEarth1, geoPath } from "d3-geo";
import React from "react";
import { COUNTRIES } from "../map/world";
import type { SetId } from "../types";
import { fonts, HEIGHT, WIDTH } from "../theme";

// The "cel" look: painted sets in one-point perspective (thick outlines, flat fills, shading), like a
// cartoon office drawn by hand. World coordinates: (x, y) is where a point would sit on the front
// plane (z = 0) in stage pixels, with the floor at y = 1080 and the ceiling at y = 0; z is depth.
// Stick figures stand at FIG_Z, where the floor projects onto GROUND (y = 836).

export const VP: [number, number] = [960, 430];
export const FIG_Z = 0.6;
const FLOOR = 1080;

type V3 = [number, number, number];
const k = (z: number) => 1 / (1 + z);
export const proj = (x: number, y: number, z: number): [number, number] => [VP[0] + (x - VP[0]) * k(z), VP[1] + (y - VP[1]) * k(z)];
const pts = (vs: V3[]) => vs.map((v) => proj(v[0], v[1], v[2]).map((n) => n.toFixed(1)).join(",")).join(" ");
/** Outline width that thins with distance. */
const swAt = (z: number) => Math.max(1.6, 5.2 * k(z));

export const OUT = "#232836";

// ---------------------------------------------------------------- colour helpers

const hex = (c: string) => {
  const h = c.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};
export const mix = (a: string, b: string, t: number) => {
  const A = hex(a);
  const B = hex(b);
  return `#${A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join("")}`;
};
const darker = (c: string, t = 0.22) => mix(c, "#141826", t);
const lighter = (c: string, t = 0.22) => mix(c, "#ffffff", t);

// ---------------------------------------------------------------- primitives

const Poly: React.FC<{ v: V3[]; fill: string; z?: number; stroke?: string; sw?: number; opacity?: number }> = ({ v, fill, z, stroke = OUT, sw, opacity }) => (
  <polygon points={pts(v)} fill={fill} stroke={stroke} strokeWidth={sw ?? swAt(z ?? Math.min(...v.map((p) => p[2])))} strokeLinejoin="round" opacity={opacity} />
);

const Seg: React.FC<{ a: V3; b: V3; color?: string; sw?: number; opacity?: number }> = ({ a, b, color = OUT, sw, opacity }) => {
  const [x1, y1] = proj(...a);
  const [x2, y2] = proj(...b);
  return <path d={`M${x1.toFixed(1)},${y1.toFixed(1)} L${x2.toFixed(1)},${y2.toFixed(1)}`} stroke={color} strokeWidth={sw ?? swAt(Math.min(a[2], b[2]))} strokeLinecap="round" opacity={opacity} />;
};

type BoxSpec = { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number; c: string; side?: string; top?: string; sw?: number };

/** A box with its visible faces shaded (front = base colour, sides darker, top lighter). */
const Box: React.FC<BoxSpec & { children?: React.ReactNode }> = ({ x0, x1, y0, y1, z0, z1, c, side, top, sw, children }) => {
  const faces: React.ReactNode[] = [];
  const s = sw ?? swAt(z0);
  const sideC = side ?? darker(c, 0.2);
  const topC = top ?? lighter(c, 0.25);
  if (x1 < VP[0]) faces.push(<Poly key="r" v={[[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]]} fill={sideC} sw={s} />);
  if (x0 > VP[0]) faces.push(<Poly key="l" v={[[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]]} fill={sideC} sw={s} />);
  if (y0 > VP[1]) faces.push(<Poly key="t" v={[[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]]} fill={topC} sw={s} />);
  if (y1 < VP[1]) faces.push(<Poly key="b" v={[[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]]} fill={darker(c, 0.3)} sw={s} />);
  faces.push(<Poly key="f" v={[[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]]} fill={c} sw={s} />);
  return (
    <g>
      {faces}
      {children}
    </g>
  );
};

/** Text painted on a plane facing the camera at depth z. */
const WallText: React.FC<{ x: number; y: number; z: number; size: number; text: string; fill: string; font?: string; weight?: number; maxW?: number; rotate?: number }> = ({ x, y, z, size, text, fill, font = fonts.round, weight = 900, maxW, rotate }) => {
  const [sx, sy] = proj(x, y, z);
  const em = font === fonts.marker ? 0.68 : 0.62;
  const fit = maxW ? Math.min(size, maxW / Math.max(1, text.length * em)) : size;
  return (
    <text x={sx} y={sy} textAnchor="middle" dominantBaseline="middle" fontFamily={font} fontWeight={weight} fontSize={fit * k(z)} fill={fill} stroke="none" transform={rotate ? `rotate(${rotate} ${sx} ${sy})` : undefined}>
      {text}
    </text>
  );
};

// ---------------------------------------------------------------- room shell

type RoomColors = { ceil: string; wall: string; side: string; floor: string; floorLine?: string };

/** Ceiling, side walls, floor and back wall of a rectangular room. */
const Room: React.FC<{ x0: number; x1: number; zb: number; c: RoomColors; tiles?: "carpet" | "tiles" | "wood" | "none"; children?: React.ReactNode }> = ({ x0, x1, zb, c, tiles = "carpet", children }) => {
  const fl = c.floorLine ?? darker(c.floor, 0.18);
  const lines: React.ReactNode[] = [];
  if (tiles !== "none") {
    const step = tiles === "wood" ? 120 : tiles === "tiles" ? 260 : 320;
    for (let x = x0 + step; x < x1; x += step) lines.push(<Seg key={`fx${x}`} a={[x, FLOOR, 0]} b={[x, FLOOR, zb]} color={fl} sw={tiles === "wood" ? 2.5 : 3} />);
    if (tiles !== "wood") {
      for (let z = 0.25; z < zb; z = z * 1.45 + 0.18) lines.push(<Seg key={`fz${z}`} a={[x0, FLOOR, z]} b={[x1, FLOOR, z]} color={fl} sw={3} />);
    }
  }
  return (
    <g>
      <Poly v={[[x0, 0, 0], [x1, 0, 0], [x1, 0, zb], [x0, 0, zb]]} fill={c.ceil} sw={4} />
      <Poly v={[[x0, FLOOR, 0], [x1, FLOOR, 0], [x1, FLOOR, zb], [x0, FLOOR, zb]]} fill={c.floor} sw={4} />
      {lines}
      <Poly v={[[x0, 0, 0], [x0, 0, zb], [x0, FLOOR, zb], [x0, FLOOR, 0]]} fill={c.side} sw={4} />
      <Poly v={[[x1, 0, 0], [x1, 0, zb], [x1, FLOOR, zb], [x1, FLOOR, 0]]} fill={c.side} sw={4} />
      <Poly v={[[x0, 0, zb], [x1, 0, zb], [x1, FLOOR, zb], [x0, FLOOR, zb]]} fill={c.wall} />
      {/* skirting board on the back wall */}
      <Poly v={[[x0, FLOOR - 40, zb], [x1, FLOOR - 40, zb], [x1, FLOOR, zb], [x0, FLOOR, zb]]} fill={darker(c.wall, 0.35)} />
      {children}
    </g>
  );
};

/** Fluorescent panels on the ceiling, in rows receding to the back wall. */
const CeilingLights: React.FC<{ cols: [number, number][]; zs: [number, number][]; on?: boolean }> = ({ cols, zs, on = true }) => (
  <g>
    {zs.map(([za, zb2]) =>
      cols.map(([xa, xb]) => (
        <g key={`${za}-${xa}`}>
          <Poly v={[[xa - 16, 0, za - 0.04], [xb + 16, 0, za - 0.04], [xb + 16, 0, zb2 + 0.04], [xa - 16, 0, zb2 + 0.04]]} fill="#3F4757" sw={3} />
          <Poly v={[[xa, 0, za], [xb, 0, za], [xb, 0, zb2], [xa, 0, zb2]]} fill={on ? "#EEF3F8" : "#8E98A8"} sw={2} stroke="#3F4757" />
        </g>
      )),
    )}
  </g>
);

/** A soft pool of light under the ceiling panels. */
const Glow: React.FC<{ x: number; y: number; rx: number; ry: number; o?: number; color?: string }> = ({ x, y, rx, ry, o = 0.18, color = "#FFFFFF" }) => (
  <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={color} opacity={o} style={{ filter: "blur(40px)" }} />
);

/** A window on the back wall (z), with a city view and optional blinds. */
const BackWindow: React.FC<{ x0: number; x1: number; y0: number; y1: number; z: number; night?: boolean; blinds?: boolean }> = ({ x0, x1, y0, y1, z, night, blinds }) => {
  const sky = night ? "#1C2846" : "#BFD6EE";
  const city = night ? "#2B3757" : "#93AECB";
  const n = 6;
  const w = (x1 - x0) / n;
  return (
    <g>
      <Poly v={[[x0 - 18, y0 - 18, z], [x1 + 18, y0 - 18, z], [x1 + 18, y1 + 18, z], [x0 - 18, y1 + 18, z]]} fill="#E3E7EE" />
      <Poly v={[[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]]} fill={sky} />
      {Array.from({ length: n }).map((_, i) => {
        const h = [0.45, 0.7, 0.35, 0.8, 0.55, 0.62][i % 6] * (y1 - y0);
        return <Poly key={i} v={[[x0 + i * w + 6, y1 - h, z], [x0 + (i + 1) * w - 6, y1 - h, z], [x0 + (i + 1) * w - 6, y1, z], [x0 + i * w + 6, y1, z]]} fill={city} stroke={city} sw={1} />;
      })}
      {blinds &&
        Array.from({ length: 7 }).map((_, i) => <Seg key={i} a={[x0, y0 + 14 + i * ((y1 - y0) / 7) * 0.55, z]} b={[x1, y0 + 14 + i * ((y1 - y0) / 7) * 0.55, z]} color="#D9DEE6" sw={3} />)}
      <Seg a={[(x0 + x1) / 2, y0, z]} b={[(x0 + x1) / 2, y1, z]} sw={swAt(z) * 0.8} />
      <Poly v={[[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]]} fill="none" />
    </g>
  );
};

const BackDoor: React.FC<{ x: number; z: number; w?: number; color?: string; label?: string }> = ({ x, z, w = 240, color = "#C7B79A", label }) => (
  <g>
    <Poly v={[[x - w / 2 - 14, 390, z], [x + w / 2 + 14, 390, z], [x + w / 2 + 14, FLOOR, z], [x - w / 2 - 14, FLOOR, z]]} fill="#E3E7EE" />
    <Poly v={[[x - w / 2, 404, z], [x + w / 2, 404, z], [x + w / 2, FLOOR, z], [x - w / 2, FLOOR, z]]} fill={color} />
    <Poly v={[[x - w / 2 + 40, 460, z], [x + w / 2 - 40, 460, z], [x + w / 2 - 40, 620, z], [x - w / 2 + 40, 620, z]]} fill="#C6D6E8" sw={swAt(z) * 0.7} />
    {(() => {
      const [hx, hy] = proj(x + w / 2 - 34, 760, z);
      return <circle cx={hx} cy={hy} r={9 * k(z)} fill={OUT} />;
    })()}
    {label && (
      <g>
        <Poly v={[[x - w / 2 + 30, 650, z], [x + w / 2 - 30, 650, z], [x + w / 2 - 30, 712, z], [x - w / 2 + 30, 712, z]]} fill="#FFFDF5" sw={swAt(z) * 0.6} />
        <WallText x={x} y={682} z={z} size={40} text={label} fill={OUT} font={fonts.body} weight={900} maxW={w - 70} />
      </g>
    )}
  </g>
);

const WallClock: React.FC<{ x: number; y: number; z: number; r?: number }> = ({ x, y, z, r = 70 }) => {
  const [cx, cy] = proj(x, y, z);
  const R = r * k(z);
  return (
    <g>
      <circle cx={cx} cy={cy} r={R} fill="#FBFAF6" stroke={OUT} strokeWidth={swAt(z) * 1.1} />
      <path d={`M${cx},${cy} L${cx},${cy - R * 0.62} M${cx},${cy} L${cx + R * 0.42},${cy + R * 0.12}`} stroke={OUT} strokeWidth={swAt(z) * 0.9} strokeLinecap="round" />
    </g>
  );
};

/** A cork notice board with pinned papers. */
const NoticeBoard: React.FC<{ x0: number; x1: number; y0: number; y1: number; z: number }> = ({ x0, x1, y0, y1, z }) => {
  const w = x1 - x0;
  const h = y1 - y0;
  return (
    <g>
      <Poly v={[[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]]} fill="#C69C6D" />
      {[
        [0.08, 0.12, 0.26, 0.45],
        [0.4, 0.1, 0.26, 0.38],
        [0.7, 0.18, 0.22, 0.42],
        [0.14, 0.55, 0.3, 0.36],
        [0.52, 0.56, 0.24, 0.34],
      ].map(([a, b, c, d], i) => (
        <Poly key={i} v={[[x0 + w * a, y0 + h * b, z], [x0 + w * (a + c), y0 + h * b, z], [x0 + w * (a + c), y0 + h * (b + d), z], [x0 + w * a, y0 + h * (b + d), z]]} fill={i === 2 ? "#FFE58A" : "#FBF8EF"} sw={swAt(z) * 0.6} />
      ))}
    </g>
  );
};

// ---------------------------------------------------------------- furniture in the room

/** A run of cubicles on one side of an aisle, with monitors peeking over the partitions. */
const CubicleRun: React.FC<{ x0: number; x1: number; zs: [number, number][]; c?: string; monitors?: boolean }> = ({ x0, x1, zs, c = "#A2ADBD", monitors = true }) => {
  const left = x1 < VP[0];
  const items = [...zs].sort((a, b) => b[0] - a[0]);
  return (
    <g>
      {items.map(([za, zb]) => (
        <g key={za}>
          {monitors && (
            <g>
              <Box x0={left ? x1 - 330 : x0 + 130} x1={left ? x1 - 130 : x0 + 330} y0={545} y1={690} z0={za + 0.22} z1={za + 0.24} c="#2E3546" />
              <Box x0={left ? x0 + 120 : x1 - 300} x1={left ? x0 + 300 : x1 - 120} y0={560} y1={690} z0={za + 0.3} z1={za + 0.32} c="#2E3546" />
            </g>
          )}
          <Box x0={x0} x1={x1} y0={680} y1={FLOOR} z0={za} z1={zb} c={c} top="#D4DAE3" />
          {/* panel seams and a name plate */}
          <Seg a={[left ? x1 - 300 : x0 + 300, 690, za]} b={[left ? x1 - 300 : x0 + 300, FLOOR - 10, za]} color={darker(c, 0.25)} sw={2.5} />
          <Poly v={[[left ? x1 - 200 : x0 + 60, 740, za], [left ? x1 - 60 : x0 + 200, 740, za], [left ? x1 - 60 : x0 + 200, 790, za], [left ? x1 - 200 : x0 + 60, 790, za]]} fill="#E9ECF1" sw={swAt(za) * 0.6} />
        </g>
      ))}
    </g>
  );
};

/** A tall filing cabinet against a wall (front faces the camera). */
const Cabinet: React.FC<{ x0: number; x1: number; z: number; d?: number; y0?: number; c?: string }> = ({ x0, x1, z, d = 0.18, y0 = 470, c = "#8C95A3" }) => {
  const n = 4;
  const h = (FLOOR - y0) / n;
  return (
    <Box x0={x0} x1={x1} y0={y0} y1={FLOOR} z0={z} z1={z + d} c={c}>
      {Array.from({ length: n }).map((_, i) => (
        <g key={i}>
          <Seg a={[x0, y0 + (i + 1) * h, z]} b={[x1, y0 + (i + 1) * h, z]} sw={swAt(z) * 0.7} />
          <Poly v={[[(x0 + x1) / 2 - 50, y0 + i * h + 30, z], [(x0 + x1) / 2 + 50, y0 + i * h + 30, z], [(x0 + x1) / 2 + 50, y0 + i * h + 50, z], [(x0 + x1) / 2 - 50, y0 + i * h + 50, z]]} fill={darker(c, 0.35)} sw={swAt(z) * 0.5} />
        </g>
      ))}
    </Box>
  );
};

/** A desk with a monitor, seen from the front, in the room. */
const DeskUnit: React.FC<{ x: number; z: number; w?: number; screen?: string; chair?: boolean }> = ({ x, z, w = 420, screen = "#DDE7FF", chair = true }) => (
  <g>
    {chair && <Box x0={x - 70} x1={x + 70} y0={720} y1={860} z0={z + 0.12} z1={z + 0.16} c="#4B5466" />}
    <Box x0={x - 110} x1={x + 110} y0={640} y1={790} z0={z + 0.06} z1={z + 0.08} c="#2E3546">
      <Poly v={[[x - 96, 652, z + 0.06], [x + 96, 652, z + 0.06], [x + 96, 776, z + 0.06], [x - 96, 776, z + 0.06]]} fill={screen} sw={1.5} />
    </Box>
    <Box x0={x - w / 2} x1={x + w / 2} y0={840} y1={860} z0={z} z1={z + 0.22} c="#D8CDB4" />
    <Seg a={[x - w / 2 + 20, 860, z]} b={[x - w / 2 + 20, FLOOR, z]} sw={swAt(z) * 1.3} />
    <Seg a={[x + w / 2 - 20, 860, z]} b={[x + w / 2 - 20, FLOOR, z]} sw={swAt(z) * 1.3} />
  </g>
);

const PottedPlant: React.FC<{ x: number; z: number; s?: number }> = ({ x, z, s = 1 }) => {
  const [bx, by] = proj(x, FLOOR, z);
  const q = k(z) * s;
  return (
    <g transform={`translate(${bx},${by}) scale(${q})`} stroke={OUT} strokeWidth={5} strokeLinejoin="round">
      <path d="M0,-150 Q-90,-260 -70,-330 Q-20,-260 0,-150 Z M0,-150 Q70,-280 60,-340 Q30,-250 0,-150 Z M0,-150 Q-10,-300 20,-380 Q30,-260 0,-150 Z M0,-150 Q-120,-180 -130,-230 Q-60,-210 0,-150 Z M0,-150 Q110,-190 120,-240 Q60,-220 0,-150 Z" fill="#4E9B6A" />
      <path d="M-70,-160 L70,-160 L54,0 L-54,0 Z" fill="#B9764C" />
    </g>
  );
};

// ---------------------------------------------------------------- sets

const OFFICE: RoomColors = { ceil: "#5E697B", wall: "#8C99AB", side: "#76839A", floor: "#5D687D" };

const Office: React.FC<{ text?: string; night?: boolean }> = ({ text, night }) => {
  const zb = 2.6;
  return (
    <Room x0={-300} x1={2220} zb={zb} c={OFFICE}>
      <BackWindow x0={1240} x1={1900} y0={330} y1={720} z={zb} night={night} blinds />
      <BackDoor x={560} z={zb} label="EXIT" />
      <NoticeBoard x0={-140} x1={300} y0={420} y1={700} z={zb} />
      <WallClock x={960} y={250} z={zb} r={60} />
      {text && (
        <g>
          <Poly v={[[700, 380, zb], [1220, 380, zb], [1220, 540, zb], [700, 540, zb]]} fill="#FFFDF5" />
          <WallText x={960} y={462} z={zb} size={70} text={text} fill="#C8323C" maxW={500} />
        </g>
      )}
      <Cabinet x0={-300} x1={-60} z={2.2} />
      <Cabinet x0={1980} x1={2220} z={2.2} />
      <CubicleRun x0={-300} x1={600} zs={[[0.95, 1.45], [1.6, 2.1]]} />
      <CubicleRun x0={1320} x1={2220} zs={[[0.95, 1.45], [1.6, 2.1]]} />
      <CeilingLights cols={[[330, 760], [1160, 1590]]} zs={[[0.15, 0.45], [0.75, 1.05], [1.35, 1.65], [1.95, 2.25]]} on={!night} />
      {!night && <Glow x={960} y={560} rx={700} ry={220} o={0.14} />}
    </Room>
  );
};

const Cubicles: React.FC<{ text?: string; night?: boolean }> = ({ text, night }) => {
  const zb = 2.0;
  const z = 1.0;
  return (
    <Room x0={-400} x1={2320} zb={zb} c={OFFICE}>
      <BackWindow x0={-150} x1={700} y0={300} y1={700} z={zb} night={night} blinds />
      <BackWindow x0={1220} x1={2070} y0={300} y1={700} z={zb} night={night} blinds />
      <WallClock x={960} y={330} z={zb} r={64} />
      {text && <WallText x={960} y={520} z={zb} size={70} text={text} fill="#FFFDF5" maxW={500} />}
      <CeilingLights cols={[[200, 700], [1220, 1720]]} zs={[[0.15, 0.4], [0.7, 0.95], [1.3, 1.55]]} on={!night} />
      {[-400, 120, 640, 1160, 1680].map((x, i) => (
        <g key={x}>
          <Box x0={x + 120} x1={x + 360} y0={560} y1={700} z0={z + 0.2} z1={z + 0.22} c="#2E3546">
            <Poly v={[[x + 134, 572, z + 0.2], [x + 346, 572, z + 0.2], [x + 346, 690, z + 0.2], [x + 134, 690, z + 0.2]]} fill={i % 2 ? "#CFE0FF" : "#DDE7FF"} sw={1.5} />
          </Box>
        </g>
      ))}
      <Box x0={-400} x1={2320} y0={660} y1={FLOOR} z0={z} z1={z + 0.06} c="#A2ADBD" top="#D4DAE3" />
      {[120, 640, 1160, 1680].map((x) => (
        <Seg key={x} a={[x, 668, z]} b={[x, FLOOR - 6, z]} color={darker("#A2ADBD", 0.3)} sw={3.5} />
      ))}
      {[380, 900, 1420].map((x, i) => (
        <g key={x}>
          <Poly v={[[x - 70, 730, z], [x + 70, 730, z], [x + 70, 820, z], [x - 70, 820, z]]} fill={["#FFE58A", "#FBF8EF", "#BFE3C9"][i]} sw={2} />
        </g>
      ))}
      {!night && <Glow x={960} y={520} rx={760} ry={200} o={0.12} />}
    </Room>
  );
};

const OpenOffice: React.FC<{ text?: string; night?: boolean }> = ({ text, night }) => {
  const zb = 3.0;
  const rows = [2.4, 1.85, 1.35, 0.95];
  return (
    <Room x0={-300} x1={2220} zb={zb} c={OFFICE}>
      <BackWindow x0={-200} x1={760} y0={300} y1={760} z={zb} night={night} />
      <BackWindow x0={1160} x1={2120} y0={300} y1={760} z={zb} night={night} />
      {text && <WallText x={960} y={420} z={zb} size={90} text={text} fill="#FFFDF5" maxW={360} />}
      <CeilingLights cols={[[200, 620], [1300, 1720]]} zs={[[0.15, 0.45], [0.8, 1.1], [1.45, 1.75], [2.1, 2.4]]} on={!night} />
      {rows.map((z) => (
        <g key={z}>
          {[-60, 380, 1540, 1980].map((x) => (
            <DeskUnit key={x} x={x} z={z} screen={(x + z * 10) % 3 > 1 ? "#CFE0FF" : "#DDE7FF"} />
          ))}
        </g>
      ))}
      {!night && <Glow x={960} y={560} rx={700} ry={220} o={0.12} />}
    </Room>
  );
};

const Meeting: React.FC<{ text?: string; night?: boolean }> = ({ text, night }) => {
  const zb = 1.55;
  return (
    <Room x0={-200} x1={2120} zb={zb} c={{ ceil: "#5B6577", wall: "#9AA6B6", side: "#808DA2", floor: "#565F72" }}>
      {/* the big screen */}
      <Poly v={[[470, 160, zb], [1450, 160, zb], [1450, 720, zb], [470, 720, zb]]} fill="#232836" />
      <Poly v={[[500, 190, zb], [1420, 190, zb], [1420, 690, zb], [500, 690, zb]]} fill={night ? "#3A4A6E" : "#F4F7FF"} sw={2} />
      {text && <WallText x={960} y={440} z={zb} size={200} text={text} fill={night ? "#E8EEFF" : "#1F4FCC"} maxW={860} />}
      {/* glass wall with blinds on the right, a whiteboard on the left */}
      <Poly v={[[2120, 120, 0.35], [2120, 120, 1.3], [2120, 900, 1.3], [2120, 900, 0.35]]} fill="#B9CCE0" />
      {Array.from({ length: 6 }).map((_, i) => (
        <Seg key={i} a={[2120, 160 + i * 60, 0.35]} b={[2120, 160 + i * 60, 1.3]} color="#E3E9F2" sw={3} />
      ))}
      <Poly v={[[-200, 260, 0.45], [-200, 260, 1.2], [-200, 760, 1.2], [-200, 760, 0.45]]} fill="#FBFBF8" />
      <Seg a={[-200, 420, 0.6]} b={[-200, 380, 0.9]} color="#2F6BFF" sw={6} />
      <Seg a={[-200, 520, 0.6]} b={[-200, 500, 1.0]} color="#E5484D" sw={6} />
      {/* the table and chairs, behind the people */}
      {[1.45, 1.1].map((z) => (
        <g key={z}>
          <Box x0={430} x1={560} y0={760} y1={940} z0={z} z1={z + 0.08} c="#424B5E" />
          <Box x0={1360} x1={1490} y0={760} y1={940} z0={z} z1={z + 0.08} c="#424B5E" />
        </g>
      ))}
      <Box x0={560} x1={1360} y0={830} y1={860} z0={0.95} z1={1.5} c="#8A6448" top="#A9805F" />
      <Seg a={[620, 860, 0.97]} b={[620, FLOOR, 0.97]} sw={5} />
      <Seg a={[1300, 860, 0.97]} b={[1300, FLOOR, 0.97]} sw={5} />
      <CeilingLights cols={[[560, 1360]]} zs={[[0.2, 0.45], [0.8, 1.05]]} on={!night} />
      {!night && <Glow x={960} y={520} rx={600} ry={200} o={0.12} />}
    </Room>
  );
};

const Hallway: React.FC<{ text?: string; night?: boolean }> = ({ text, night }) => {
  const zb = 4.2;
  const x0 = -260;
  const x1 = 2180;
  const doors: [number, number, boolean][] = [
    [0.75, 1.15, true],
    [1.6, 1.95, false],
    [2.4, 2.7, true],
    [3.1, 3.35, false],
  ];
  return (
    <Room x0={x0} x1={x1} zb={zb} c={{ ceil: "#5E687A", wall: "#97A3B4", side: "#8693A7", floor: "#6A6F7C" }} tiles="tiles">
      <BackWindow x0={600} x1={1320} y0={300} y1={780} z={zb} night={night} />
      {doors.map(([za, zb2, leftSide], i) => {
        const x = leftSide ? x0 : x1;
        return (
          <g key={i}>
            <Poly v={[[x, 380, za - 0.03], [x, 380, zb2 + 0.03], [x, FLOOR, zb2 + 0.03], [x, FLOOR, za - 0.03]]} fill="#E3E7EE" />
            <Poly v={[[x, 400, za], [x, 400, zb2], [x, FLOOR, zb2], [x, FLOOR, za]]} fill="#C7B79A" />
            <Poly v={[[x, 470, za + (zb2 - za) * 0.25], [x, 470, za + (zb2 - za) * 0.75], [x, 560, za + (zb2 - za) * 0.75], [x, 560, za + (zb2 - za) * 0.25]]} fill="#FFFDF5" sw={2} />
          </g>
        );
      })}
      <CeilingLights cols={[[700, 1220]]} zs={[[0.2, 0.5], [0.9, 1.2], [1.6, 1.9], [2.4, 2.7], [3.2, 3.5]]} on={!night} />
      {text && (
        // a sign hanging from the ceiling, facing the camera
        <g>
          <Seg a={[760, 0, 1.4]} b={[760, 150, 1.4]} sw={3} />
          <Seg a={[1160, 0, 1.4]} b={[1160, 150, 1.4]} sw={3} />
          <Poly v={[[560, 150, 1.4], [1360, 150, 1.4], [1360, 330, 1.4], [560, 330, 1.4]]} fill="#FFFDF5" />
          <WallText x={960} y={240} z={1.4} size={110} text={text} fill="#C8323C" maxW={740} />
        </g>
      )}
      {!night && <Glow x={960} y={600} rx={500} ry={200} o={0.12} />}
    </Room>
  );
};

const Lobby: React.FC<{ text?: string; night?: boolean }> = ({ text, night }) => {
  const zb = 1.9;
  return (
    <Room x0={-300} x1={2220} zb={zb} c={{ ceil: "#5D6678", wall: "#A7B1BF", side: "#8C98AB", floor: "#7B8496" }} tiles="tiles">
      <Poly v={[[460, 170, zb], [1460, 170, zb], [1460, 470, zb], [460, 470, zb]]} fill="#2F3A52" />
      <WallText x={960} y={322} z={zb} size={230} text={text === undefined ? "HQ" : text} fill="#F2E3B3" maxW={900} />
      <BackWindow x0={-240} x1={300} y0={260} y1={900} z={zb} night={night} />
      <BackWindow x0={1620} x1={2160} y0={260} y1={900} z={zb} night={night} />
      <PottedPlant x={420} z={1.7} />
      <PottedPlant x={1500} z={1.7} />
      <Box x0={600} x1={1320} y0={760} y1={FLOOR} z0={1.15} z1={1.5} c="#C9B48E" top="#E6D7B6" />
      <Poly v={[[620, 800, 1.15], [1300, 800, 1.15], [1300, 830, 1.15], [620, 830, 1.15]]} fill="#8E7A58" sw={2} />
      {[-120, 2040].map((x) => (
        <g key={x}>
          <Box x0={x - 40} x1={x + 40} y0={780} y1={FLOOR} z0={0.9} z1={1.05} c="#5E6779" />
        </g>
      ))}
      <CeilingLights cols={[[200, 600], [1320, 1720]]} zs={[[0.2, 0.5], [0.9, 1.2], [1.5, 1.75]]} on={!night} />
      {!night && <Glow x={960} y={600} rx={700} ry={220} o={0.14} />}
    </Room>
  );
};

const Kitchen: React.FC<{ text?: string; night?: boolean }> = ({ text, night }) => {
  const zb = 1.5;
  return (
    <Room x0={-300} x1={2220} zb={zb} c={{ ceil: "#606A7A", wall: "#B9C3C9", side: "#9AA6B0", floor: "#7C8590" }} tiles="tiles">
      {/* tiled splashback */}
      <Poly v={[[-300, 560, zb], [1500, 560, zb], [1500, 780, zb], [-300, 780, zb]]} fill="#E2E8EC" />
      {Array.from({ length: 12 }).map((_, i) => (
        <Seg key={i} a={[-300 + i * 150, 560, zb]} b={[-300 + i * 150, 780, zb]} color="#C3CCD3" sw={1.5} />
      ))}
      {/* upper cabinets */}
      {[-300, 150, 600, 1050].map((x) => (
        <Box key={x} x0={x} x1={x + 450} y0={260} y1={500} z0={zb - 0.12} z1={zb} c="#7C93A8" />
      ))}
      {/* counter */}
      <Box x0={-300} x1={1500} y0={780} y1={FLOOR} z0={zb - 0.2} z1={zb} c="#7C93A8" top="#E8E2D2" />
      {[150, 600, 1050].map((x) => (
        <Seg key={x} a={[x, 800, zb - 0.2]} b={[x, FLOOR - 10, zb - 0.2]} sw={3} />
      ))}
      {/* the fridge */}
      <Box x0={1560} x1={1960} y0={300} y1={FLOOR} z0={zb - 0.25} z1={zb} c="#DDE2E8">
        <Seg a={[1560, 560, zb - 0.25]} b={[1960, 560, zb - 0.25]} sw={3} />
        <Seg a={[1900, 380, zb - 0.25]} b={[1900, 500, zb - 0.25]} sw={6} />
        <Seg a={[1900, 620, zb - 0.25]} b={[1900, 780, zb - 0.25]} sw={6} />
      </Box>
      {/* microwave + kettle on the counter */}
      <Box x0={200} x1={480} y0={640} y1={780} z0={zb - 0.16} z1={zb - 0.02} c="#3B4253">
        <Poly v={[[220, 660, zb - 0.16], [400, 660, zb - 0.16], [400, 760, zb - 0.16], [220, 760, zb - 0.16]]} fill="#596276" sw={2} />
      </Box>
      {text && (
        <g>
          <Poly v={[[700, 600, zb], [1300, 600, zb], [1300, 740, zb], [700, 740, zb]]} fill="#FFFDF5" />
          <WallText x={1000} y={670} z={zb} size={64} text={text} fill="#C8323C" maxW={560} />
        </g>
      )}
      <CeilingLights cols={[[360, 860], [1060, 1560]]} zs={[[0.2, 0.5], [0.85, 1.15]]} on={!night} />
      {!night && <Glow x={960} y={520} rx={700} ry={220} o={0.14} />}
    </Room>
  );
};

const ServerRoom: React.FC<{ frame: number }> = ({ frame }) => {
  const zb = 3.4;
  const racks: React.ReactNode[] = [];
  const zs = [2.7, 2.2, 1.7, 1.2, 0.8];
  for (const z of zs) {
    for (const left of [true, false]) {
      const x0 = left ? -100 : 1500;
      const x1 = left ? 420 : 2020;
      racks.push(
        <Box key={`${z}-${left}`} x0={x0} x1={x1} y0={180} y1={FLOOR} z0={z} z1={z + 0.4} c="#2B3243" side="#353D51">
          {Array.from({ length: 9 }).map((_, i) => {
            const on = Math.floor(frame / 6 + i * 1.7 + z * 5) % 3 !== 0;
            const xa = left ? x1 : x0;
            const [lx, ly] = proj(xa, 240 + i * 90, z + 0.08 + (i % 3) * 0.08);
            return <circle key={i} cx={lx} cy={ly} r={7 * k(z)} fill={on ? (i % 4 === 0 ? "#F2B33D" : "#3BD67E") : "#1B2030"} />;
          })}
        </Box>,
      );
    }
  }
  return (
    <Room x0={-100} x1={2020} zb={zb} c={{ ceil: "#2B3242", wall: "#3E4A63", side: "#333C50", floor: "#3A4255" }} tiles="tiles">
      {racks}
      <CeilingLights cols={[[700, 1220]]} zs={[[0.2, 0.5], [0.9, 1.2], [1.6, 1.9], [2.3, 2.6]]} />
      <Glow x={960} y={560} rx={500} ry={220} o={0.16} color="#7FB8FF" />
    </Room>
  );
};

const Home: React.FC<{ text?: string; night?: boolean; bedroom?: boolean }> = ({ night, bedroom }) => {
  const zb = 1.4;
  const wall = bedroom ? "#A9B6C9" : "#D2C3AD";
  return (
    <Room x0={-200} x1={2120} zb={zb} c={{ ceil: mix(wall, "#000000", 0.18), wall, side: mix(wall, "#000000", 0.12), floor: "#9C7656" }} tiles="wood">
      <BackWindow x0={bedroom ? 1080 : 1180} x1={bedroom ? 1720 : 1820} y0={260} y1={680} z={zb} night={night} />
      {/* curtains */}
      {[bedroom ? 1020 : 1120, bedroom ? 1730 : 1830].map((x) => (
        <Poly key={x} v={[[x, 220, zb], [x + 90, 220, zb], [x + 80, 760, zb], [x - 10, 760, zb]]} fill={bedroom ? "#5C6FA8" : "#B5543F"} />
      ))}
      <Poly v={[[240, 300, zb], [560, 300, zb], [560, 540, zb], [240, 540, zb]]} fill="#E8DCC2" />
      <Poly v={[[270, 330, zb], [530, 330, zb], [530, 510, zb], [270, 510, zb]]} fill={bedroom ? "#8FB0D6" : "#7FAE8C"} sw={2} />
      <Box x0={-120} x1={360} y0={700} y1={FLOOR} z0={zb - 0.2} z1={zb} c="#8A6448" top="#A9805F" />
      {!night && <Glow x={1400} y={600} rx={500} ry={260} o={0.18} color="#FFF4D6" />}
    </Room>
  );
};

const Street: React.FC<{ night?: boolean }> = ({ night }) => {
  const sky = night ? ["#141B30", "#2A3556"] : ["#9DBBE0", "#DDE8F3"];
  const blocks: [number, number, number, number, string][] = [
    [-200, 260, 260, 2.4, "#8E9AB0"],
    [280, 560, 120, 2.4, "#A3AEC2"],
    [600, 880, 40, 2.4, "#7F8BA2"],
    [920, 1240, 180, 2.4, "#98A4B8"],
    [1280, 1600, 80, 2.4, "#8792A8"],
    [1640, 2120, 220, 2.4, "#A0ABBF"],
    [-260, 300, 520, 1.3, "#B6BFCD"],
    [1640, 2180, 460, 1.3, "#AEB7C6"],
  ];
  return (
    <g>
      <defs>
        <linearGradient id="celSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky[0]} />
          <stop offset="1" stopColor={sky[1]} />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={WIDTH} height={HEIGHT} fill="url(#celSky)" />
      {/* pavement, road, kerb */}
      <Poly v={[[-3000, FLOOR, 0], [5000, FLOOR, 0], [5000, FLOOR, 4], [-3000, FLOOR, 4]]} fill={night ? "#3A4152" : "#A3A9B4"} sw={3} />
      <Poly v={[[-3000, FLOOR, 1.25], [5000, FLOOR, 1.25], [5000, FLOOR, 2.0], [-3000, FLOOR, 2.0]]} fill={night ? "#262B38" : "#5A6070"} sw={3} />
      {Array.from({ length: 9 }).map((_, i) => (
        <Seg key={i} a={[-1200 + i * 520, FLOOR, 1.6]} b={[-1000 + i * 520, FLOOR, 1.6]} color="#F2E3B3" sw={5} />
      ))}
      {blocks.map(([x0, x1, top, z, c], i) => (
        <Box key={i} x0={x0} x1={x1} y0={top} y1={FLOOR} z0={z} z1={z + 0.3} c={night ? mix(c, "#101528", 0.55) : c}>
          {Array.from({ length: 5 }).map((_, r) =>
            Array.from({ length: 3 }).map((__, cI) => {
              const w = (x1 - x0) / 3;
              const wx = x0 + cI * w + w * 0.22;
              const wy = top + 60 + r * 110;
              if (wy > FLOOR - 220) return null;
              const lit = night ? (r * 3 + cI + i) % 3 !== 0 : false;
              return <Poly key={`${r}-${cI}`} v={[[wx, wy, z], [wx + w * 0.56, wy, z], [wx + w * 0.56, wy + 64, z], [wx, wy + 64, z]]} fill={lit ? "#FFD97A" : night ? "#2A3350" : "#D6E4F2"} sw={swAt(z) * 0.6} />;
            }),
          )}
        </Box>
      ))}
    </g>
  );
};
// ---------------------------------------------------------------- world-affairs sets

/** A summit hall: deep blue walls, a red carpet, a lit backdrop panel with `setText` ("SUMMIT 2030"). */
const Summit: React.FC<{ text?: string; night?: boolean }> = ({ text, night }) => {
  const zb = 2.0;
  return (
    <Room x0={-300} x1={2220} zb={zb} c={{ ceil: "#2C3346", wall: "#2E3B5C", side: "#26314D", floor: "#6B2A33", floorLine: "#5A2029" }} tiles="carpet">
      {/* wood panelling on the lower back wall */}
      <Poly v={[[-300, 720, zb], [2220, 720, zb], [2220, FLOOR - 40, zb], [-300, FLOOR - 40, zb]]} fill="#7A5638" />
      {[-60, 300, 660, 1020, 1380, 1740, 2100].map((x) => (
        <Seg key={x} a={[x, 730, zb]} b={[x, FLOOR - 50, zb]} color="#5E4029" sw={3} />
      ))}
      {/* the backdrop panel */}
      <Poly v={[[420, 150, zb], [1500, 150, zb], [1500, 640, zb], [420, 640, zb]]} fill="#1C2740" />
      <Poly v={[[440, 170, zb], [1480, 170, zb], [1480, 620, zb], [440, 620, zb]]} fill="#3557A0" sw={2} />
      <Poly v={[[440, 520, zb], [1480, 520, zb], [1480, 620, zb], [440, 620, zb]]} fill="#24366A" sw={2} />
      {/* an abstract globe emblem (no real logo) */}
      {(() => {
        const [cx, cy] = proj(960, 335, zb);
        const r = 120 * k(zb);
        return (
          <g fill="none" stroke="#F2C35B" strokeWidth={5 * k(zb)}>
            <circle cx={cx} cy={cy} r={r} />
            <ellipse cx={cx} cy={cy} rx={r * 0.45} ry={r} />
            <path d={`M${cx - r},${cy} L${cx + r},${cy} M${cx - r * 0.86},${cy - r * 0.5} L${cx + r * 0.86},${cy - r * 0.5} M${cx - r * 0.86},${cy + r * 0.5} L${cx + r * 0.86},${cy + r * 0.5}`} />
          </g>
        );
      })()}
      {text && <WallText x={960} y={572} z={zb} size={84} text={text} fill="#FFF6DE" maxW={980} />}
      <PottedPlant x={160} z={1.7} />
      <PottedPlant x={1760} z={1.7} />
      <CeilingLights cols={[[300, 700], [1220, 1620]]} zs={[[0.2, 0.45], [0.8, 1.05], [1.4, 1.65]]} on={!night} />
      <Glow x={960} y={420} rx={620} ry={260} o={0.16} color="#9FC0FF" />
    </Room>
  );
};

/** The white stone courtyard of a seaside palace, arched windows, a pale sky (a historic conference). */
const Palace: React.FC<{ night?: boolean }> = ({ night }) => {
  const zb = 1.6;
  const arch = (cx: number, w: number, y0: number, y1: number, z: number) => {
    const r = w / 2;
    const pts: [number, number, number][] = [[cx - r, y1, z]];
    for (let i = 0; i <= 16; i++) {
      const a = Math.PI + (i / 16) * Math.PI;
      pts.push([cx + Math.cos(a) * r, y0 + r + Math.sin(a) * r, z]);
    }
    pts.push([cx + r, y1, z]);
    return pts;
  };
  return (
    <g>
      <defs>
        <linearGradient id="palaceSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={night ? "#1C2440" : "#AFC8DE"} />
          <stop offset="1" stopColor={night ? "#2A3556" : "#E6EEF2"} />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={WIDTH} height={HEIGHT} fill="url(#palaceSky)" />
      {/* stone floor */}
      <Poly v={[[-2000, FLOOR, 0], [4000, FLOOR, 0], [4000, FLOOR, zb], [-2000, FLOOR, zb]]} fill="#B9AF98" sw={3} />
      {[0.3, 0.6, 0.95, 1.3].map((z) => (
        <Seg key={z} a={[-2000, FLOOR, z]} b={[4000, FLOOR, z]} color="#A39880" sw={2.5} />
      ))}
      {/* the facade */}
      <Poly v={[[-400, 80, zb], [2320, 80, zb], [2320, FLOOR, zb], [-400, FLOOR, zb]]} fill="#ECE5D3" />
      <Poly v={[[-400, 80, zb], [2320, 80, zb], [2320, 140, zb], [-400, 140, zb]]} fill="#D9D0BA" />
      {[60, 520, 980, 1440, 1900].map((cx) => (
        <g key={cx}>
          <Poly v={arch(cx, 300, 260, 860, zb)} fill="#D9D0BA" />
          <Poly v={arch(cx, 250, 285, 860, zb)} fill={night ? "#26304A" : "#55677C"} />
          <Seg a={[cx, 300, zb]} b={[cx, 860, zb]} color="#ECE5D3" sw={4} />
          <Seg a={[cx - 125, 560, zb]} b={[cx + 125, 560, zb]} color="#ECE5D3" sw={4} />
        </g>
      ))}
      {[290, 750, 1210, 1670].map((x) => (
        <Box key={x} x0={x - 40} x1={x + 40} y0={140} y1={FLOOR} z0={zb - 0.08} z1={zb} c="#E2DAC6" />
      ))}
      {/* low steps in front of the facade */}
      <Box x0={-400} x1={2320} y0={FLOOR - 40} y1={FLOOR} z0={zb - 0.2} z1={zb} c="#CFC6B0" top="#E2DAC6" />
      {!night && <Glow x={960} y={500} rx={800} ry={300} o={0.18} color="#FFF4D6" />}
    </g>
  );
};

/** The channel's monitor room: a wall of screens around the live world map, consoles in front. */
let monitorMap: { d: string[]; key: string } | null = null;
const monitorPaths = (x0: number, y0: number, x1: number, y1: number) => {
  const key = `${x0},${y0},${x1},${y1}`;
  if (monitorMap && monitorMap.key === key) return monitorMap.d;
  const projection = geoNaturalEarth1().fitExtent(
    [
      [x0, y0],
      [x1, y1],
    ],
    { type: "Sphere" },
  );
  const path = geoPath(projection);
  monitorMap = { key, d: COUNTRIES.map((c) => path(c) ?? "") };
  return monitorMap.d;
};

const Monitor: React.FC<{ text?: string; frame: number }> = ({ text, frame }) => {
  const zb = 1.8;
  const [sx0, sy0] = proj(470, 140, zb);
  const [sx1, sy1] = proj(1450, 650, zb);
  const paths = monitorPaths(sx0 + 14, sy0 + 14, sx1 - 14, sy1 - (text ? 60 : 14));
  const blink = (i: number) => 0.45 + 0.55 * Math.abs(Math.sin(frame / 14 + i));
  const sideScreen = (x0: number, x1: number, y0: number, y1: number, kind: number) => (
    <g>
      <Poly v={[[x0, y0, zb], [x1, y0, zb], [x1, y1, zb], [x0, y1, zb]]} fill="#0E1626" />
      <Poly v={[[x0 + 14, y0 + 14, zb], [x1 - 14, y0 + 14, zb], [x1 - 14, y1 - 14, zb], [x0 + 14, y1 - 14, zb]]} fill="#12233D" sw={1.5} />
      {kind === 0
        ? (() => {
            const pts = Array.from({ length: 9 }, (_, i) => proj(x0 + 30 + (i * (x1 - x0 - 60)) / 8, y1 - 50 - Math.abs(Math.sin(i * 1.7 + 1)) * (y1 - y0 - 110), zb));
            return <path d={`M${pts.map((q) => q.join(",")).join(" L")}`} fill="none" stroke="#3BD67E" strokeWidth={4 * k(zb)} />;
          })()
        : [0, 1, 2, 3].map((i) => {
            const bh = (0.3 + 0.6 * Math.abs(Math.sin(i * 2.1 + 0.4))) * (y1 - y0 - 80);
            return <Poly key={i} v={[[x0 + 40 + i * 70, y1 - 30 - bh, zb], [x0 + 85 + i * 70, y1 - 30 - bh, zb], [x0 + 85 + i * 70, y1 - 30, zb], [x0 + 40 + i * 70, y1 - 30, zb]]} fill={i === 3 ? "#E5484D" : "#3F72E8"} sw={1} />;
          })}
    </g>
  );
  return (
    <Room x0={-200} x1={2120} zb={zb} c={{ ceil: "#151B29", wall: "#1E2840", side: "#192236", floor: "#2A3142", floorLine: "#232A39" }} tiles="tiles">
      {/* the main screen with the map */}
      <Poly v={[[450, 120, zb], [1470, 120, zb], [1470, 670, zb], [450, 670, zb]]} fill="#0B111D" />
      <rect x={sx0 + 6} y={sy0 + 6} width={sx1 - sx0 - 12} height={sy1 - sy0 - 12} fill="#0F2440" />
      <g>
        {paths.map((d, i) => (
          <path key={i} d={d} fill="#2F5C93" stroke="#7FC4FF" strokeWidth={0.8} opacity={0.95} />
        ))}
      </g>
      {/* pulsing dots: Washington, Moscow, Beijing, Kyiv */}
      {(() => {
        const projection = geoNaturalEarth1().fitExtent(
          [
            [sx0 + 14, sy0 + 14],
            [sx1 - 14, sy1 - (text ? 60 : 14)],
          ],
          { type: "Sphere" },
        );
        return (
          [
            [-77, 38.9],
            [37.6, 55.75],
            [116.4, 39.9],
            [30.5, 50.45],
          ] as [number, number][]
        ).map((ll, i) => {
          const q = projection(ll) ?? [0, 0];
          return <circle key={i} cx={q[0]} cy={q[1]} r={7 * blink(i)} fill="#FF5A5F" opacity={blink(i)} />;
        });
      })()}
      {text && (
        <g>
          <rect x={sx0 + 6} y={sy1 - 58} width={sx1 - sx0 - 12} height={52} fill="#C8323C" />
          <text x={(sx0 + sx1) / 2} y={sy1 - 31} textAnchor="middle" dominantBaseline="middle" fontFamily={fonts.round} fontWeight={900} fontSize={30} fill="#FFF6DE">
            {text}
          </text>
        </g>
      )}
      {sideScreen(-150, 360, 160, 470, 0)}
      {sideScreen(-150, 360, 500, 760, 1)}
      {sideScreen(1560, 2070, 160, 470, 1)}
      {sideScreen(1560, 2070, 500, 760, 0)}
      {/* consoles */}
      {[[-200, 700], [1220, 2120]].map(([a, b]) => (
        <Box key={a} x0={a} x1={b} y0={880} y1={FLOOR} z0={1.0} z1={1.25} c="#2B3346" top="#3A4560">
          {[0, 1, 2].map((i) => (
            <Poly key={i} v={[[a + 80 + i * 280, 900, 1.0], [a + 280 + i * 280, 900, 1.0], [a + 280 + i * 280, 980, 1.0], [a + 80 + i * 280, 980, 1.0]]} fill="#12233D" sw={1.5} />
          ))}
        </Box>
      ))}
      <CeilingLights cols={[[560, 1360]]} zs={[[0.2, 0.4], [0.8, 1.0]]} on={false} />
      <Glow x={960} y={420} rx={700} ry={280} o={0.2} color="#5FA8FF" />
    </Room>
  );
};

const GROUND_Y = 836;

/** Plain painted backdrop (behind widgets, title cards, abstract beats). */
const Backdrop: React.FC<{ night?: boolean }> = ({ night }) => (
  <g>
    <defs>
      <radialGradient id="celBack" cx="0.5" cy="0.42" r="0.75">
        <stop offset="0" stopColor={night ? "#3A4560" : "#A3AFC0"} />
        <stop offset="1" stopColor={night ? "#1C2233" : "#6E7B91"} />
      </radialGradient>
    </defs>
    <rect x={0} y={0} width={WIDTH} height={HEIGHT} fill="url(#celBack)" />
    <rect x={0} y={GROUND_Y} width={WIDTH} height={HEIGHT - GROUND_Y} fill={night ? "#262D40" : "#5F6A7F"} />
    <path d={`M0,${GROUND_Y} L${WIDTH},${GROUND_Y}`} stroke={OUT} strokeWidth={5} />
  </g>
);

export const CEL_SETS = new Set<SetId>(["blank", "office", "cubicles", "openOffice", "meeting", "hallway", "lobby", "cafeteria", "serverRoom", "home", "bedroom", "street", "summit", "palace", "monitor", "none"]);

export const CelSetView: React.FC<{ set: SetId; text?: string; night: boolean; frame: number }> = ({ set, text, night, frame }) => {
  switch (set) {
    case "office":
      return <Office text={text} night={night} />;
    case "cubicles":
      return <Cubicles text={text} night={night} />;
    case "openOffice":
      return <OpenOffice text={text} night={night} />;
    case "meeting":
      return <Meeting text={text} night={night} />;
    case "hallway":
      return <Hallway text={text} night={night} />;
    case "lobby":
      return <Lobby text={text} night={night} />;
    case "cafeteria":
      return <Kitchen text={text} night={night} />;
    case "serverRoom":
      return <ServerRoom frame={frame} />;
    case "home":
      return <Home night={night} />;
    case "bedroom":
      return <Home night={night} bedroom />;
    case "street":
      return <Street night={night} />;
    case "summit":
      return <Summit text={text} night={night} />;
    case "palace":
      return <Palace night={night} />;
    case "monitor":
      return <Monitor text={text} frame={frame} />;
    case "none":
      return null;
    default:
      return <Backdrop night={night} />;
  }
};

/** Darkens the edges of the set so the middle of the frame (and the cast) reads first. */
export const Vignette: React.FC = () => (
  <g pointerEvents="none">
    <defs>
      <radialGradient id="celVignette" cx="0.5" cy="0.48" r="0.72">
        <stop offset="0.55" stopColor="#0E1220" stopOpacity={0} />
        <stop offset="1" stopColor="#0E1220" stopOpacity={0.5} />
      </radialGradient>
    </defs>
    <rect x={0} y={0} width={WIDTH} height={HEIGHT} fill="url(#celVignette)" />
  </g>
);

/** Night: a blue tint over the set only (the cast stays lit). */
export const NightTint: React.FC = () => <rect x={0} y={0} width={WIDTH} height={HEIGHT} fill="#0B1230" opacity={0.5} pointerEvents="none" />;
