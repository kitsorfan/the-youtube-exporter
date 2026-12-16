import React from "react";
import type { Actor, Face } from "../types";
import { C } from "../theme";
import { PERCH_H, solveParrot } from "./figure";
import { usePalette } from "./palette";

// The parrot (cast id "parrot"): a green parrot in a tiny red tie, drawn in the cel style. Side view
// by default, `!` faces the camera. Local units: feet at (0, 0), +x = forward, y down; see
// solveParrot in figure.ts for the poses.

const GREEN = "#3DBB5A";
const GREEN_D = "#2A9446";
const LIME = "#A9DC52";
const YELLOW = "#F7D23E";
const RED = "#E34B4B";
const BLUE = "#3C6FD8";
const BEAK = "#F1E4C4";
const BEAK_D = "#2B2B31";
const FEET = "#8E93A0";
const TIE = C.red;

/** The bird's eye (side or front), with the face's expression. */
const Eye: React.FC<{ cx: number; cy: number; face: Face; blink: boolean; ink: string; k: number; flip?: boolean }> = ({ cx, cy, face, blink, ink, k, flip }) => {
  const sw = 2.6 * k;
  const d = flip ? -1 : 1;
  if (blink || face === "sleep") return <path d={`M${cx - 7},${cy + 1} Q${cx},${cy + 5} ${cx + 7},${cy + 1}`} fill="none" stroke={ink} strokeWidth={sw * 1.2} strokeLinecap="round" />;
  if (face === "happy" || face === "grin" || face === "wink")
    return <path d={`M${cx - 7},${cy + 2} Q${cx},${cy - 8} ${cx + 7},${cy + 2}`} fill="none" stroke={ink} strokeWidth={sw * 1.3} strokeLinecap="round" />;
  if (face === "dead")
    return <path d={`M${cx - 5},${cy - 5} L${cx + 5},${cy + 5} M${cx + 5},${cy - 5} L${cx - 5},${cy + 5}`} stroke={ink} strokeWidth={sw * 1.2} strokeLinecap="round" />;
  const big = face === "shock";
  const rx = big ? 9 : 7.5;
  const ry = big ? 10 : 8.5;
  const pupil = big ? 2.6 : 4.2;
  const lid = face === "smug" || face === "bored" || face === "tired";
  return (
    <g>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#fff" stroke={ink} strokeWidth={sw} />
      <circle cx={cx + d * 1.6} cy={cy + 0.5} r={pupil} fill={ink} />
      <circle cx={cx + d * 2.8} cy={cy - 1.3} r={1.2} fill="#fff" />
      {lid && <path d={`M${cx - rx},${cy} A${rx},${ry} 0 0 1 ${cx + rx},${cy} Z`} fill={GREEN_D} stroke={ink} strokeWidth={sw} />}
      {face === "angry" && <path d={`M${cx - 9 * d},${cy - 12} L${cx + 9 * d},${cy - 6}`} stroke={ink} strokeWidth={sw * 1.4} strokeLinecap="round" />}
      {(face === "sad" || face === "nervous" || face === "cry") && <path d={`M${cx - 9 * d},${cy - 7} L${cx + 9 * d},${cy - 12}`} stroke={ink} strokeWidth={sw * 1.3} strokeLinecap="round" />}
    </g>
  );
};

/** The bird stand: a pole on a cross foot with a bar on top. */
const Stand: React.FC<{ x: number; ground: number; top: number; s: number; ink: string; sw: number }> = ({ x, ground, top, s, ink, sw }) => (
  <g stroke={ink} strokeWidth={sw} strokeLinejoin="round" strokeLinecap="round">
    <ellipse cx={x} cy={ground} rx={58 * s} ry={9 * s} fill="#0E1220" opacity={0.2} stroke="none" />
    <path d={`M${x - 46 * s},${ground} L${x + 46 * s},${ground}`} stroke={ink} strokeWidth={sw * 1.6} />
    <rect x={x - 6 * s} y={top} width={12 * s} height={ground - top} rx={4 * s} fill="#A97A4E" />
    <rect x={x - 52 * s} y={top - 8 * s} width={104 * s} height={14 * s} rx={7 * s} fill="#C08E5C" />
  </g>
);

/** An office chair whose back top is the perch (`+chair`). */
const PerchChair: React.FC<{ x: number; ground: number; s: number; f: number; front: boolean; ink: string; fill: string; sw: number }> = ({ x, ground, s, f, front, ink, fill, sw }) => {
  const top = ground - PERCH_H.chair * s;
  const seat = ground - 95 * s;
  const S = { stroke: ink, strokeWidth: sw, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  const sx = front ? x : x + f * 48 * s;
  return (
    <g>
      <ellipse cx={sx} cy={ground} rx={70 * s} ry={9 * s} fill="#0E1220" opacity={0.2} />
      <path d={`M${sx},${seat + 8 * s} L${sx},${ground - 16 * s} M${sx - 50 * s},${ground - 10 * s} L${sx + 50 * s},${ground - 10 * s}`} fill="none" {...S} />
      <circle cx={sx - 50 * s} cy={ground - 6 * s} r={6 * s} fill={ink} />
      <circle cx={sx + 50 * s} cy={ground - 6 * s} r={6 * s} fill={ink} />
      {front ? (
        <rect x={x - 52 * s} y={top} width={104 * s} height={seat - top + 6 * s} rx={16 * s} fill={fill} {...S} />
      ) : (
        <>
          <rect x={Math.min(x, x + f * 100 * s) - 4 * s} y={seat - 6 * s} width={104 * s} height={16 * s} rx={7 * s} fill={fill} {...S} />
          <rect x={x - 11 * s} y={top} width={22 * s} height={seat - top + 6 * s} rx={9 * s} fill={fill} {...S} />
        </>
      )}
    </g>
  );
};

export const Parrot: React.FC<{ actor: Actor; t: number; progress: number; frame: number }> = ({ actor, t, progress, frame }) => {
  const pal = usePalette();
  const ink = pal.ink;
  const p = solveParrot(actor, t, progress);
  const face: Face = actor.face ?? (actor.pose === "panic" ? "shock" : "neutral");
  const mouth = Math.max(0, Math.min(1, actor.mouth ?? 0));
  const blink = (frame + 41) % 96 < 3;
  const k = Math.pow(p.s, -0.5);
  const sw = 4.2 * k;
  const S = { stroke: ink, strokeWidth: sw, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  const crest = face === "shock" || actor.pose === "panic";
  const lower = 6 + 30 * mouth; // lower beak opening (deg)

  const stand = actor.furniture === "perch" && !p.flying && (
    <Stand x={p.x} ground={p.ground} top={p.ground - PERCH_H.perch * p.s} s={p.s} ink={ink} sw={3.6 * p.s * k} />
  );
  const chair = actor.furniture === "chair" && !p.flying && (
    <PerchChair x={p.x} ground={p.ground} s={p.s} f={p.f} front={p.front} ink={ink} fill={pal.fillShade} sw={3.6 * p.s * k} />
  );
  const shadow = !actor.furniture && !p.flying && <ellipse cx={p.x} cy={p.ground} rx={34 * p.s} ry={7 * p.s} fill="#0E1220" opacity={0.22} />;
  const flyShadow = p.flying && <ellipse cx={p.x} cy={p.ground} rx={30 * p.s} ry={6 * p.s} fill="#0E1220" opacity={0.12} />;

  if (p.front) {
    const wing = (side: 1 | -1, ang: number) => (
      <g transform={`translate(${side * 22},-80) rotate(${-side * ang})`}>
        <path d={`M0,0 Q${side * 18},22 ${side * 8},72 Q${side * -2},48 ${side * -6},12 Z`} fill={GREEN_D} {...S} />
        <path d={`M${side * 12},48 Q${side * 14},62 ${side * 8},72 Q${side * 4},60 ${side * 3},50 Z`} fill={BLUE} {...S} strokeWidth={sw * 0.7} />
        <ellipse cx={side * 3} cy={14} rx={6} ry={8} fill={RED} />
      </g>
    );
    return (
      <g>
        {stand}
        {chair}
        {shadow}
        {flyShadow}
        <g transform={`translate(${p.x},${p.y}) scale(${p.s})`}>
          {/* tail tips below the body */}
          <path d="M-9,-8 L-14,40 L-4,36 Z M9,-8 L14,40 L4,36 Z" fill={BLUE} {...S} strokeWidth={sw * 0.8} />
          <path d="M-5,-8 L0,46 L5,-8 Z" fill={RED} {...S} strokeWidth={sw * 0.8} />
          {wing(-1, p.wingFar)}
          {wing(1, p.wingNear)}
          <ellipse cx={0} cy={-48} rx={30} ry={44} fill={GREEN} {...S} />
          <ellipse cx={0} cy={-40} rx={17} ry={30} fill={LIME} />
          {/* feet */}
          <path d="M-14,-4 q-4,6 2,8 M-6,-4 q-2,6 3,8 M6,-4 q2,6 -3,8 M14,-4 q4,6 -2,8" fill="none" stroke={FEET} strokeWidth={sw * 1.3} />
          {/* tie */}
          <g {...S} strokeWidth={sw * 0.7}>
            <path d="M-5,-80 L5,-80 L3,-72 L-3,-72 Z" fill={TIE} />
            <path d="M-3,-72 L3,-72 L7,-46 L0,-38 L-7,-46 Z" fill={TIE} />
          </g>
          <g transform={`rotate(${p.bob * 0.6} 0 -84)`}>
            <circle cx={0} cy={-104} r={25} fill={GREEN} {...S} />
            <path d="M-21,-117 Q0,-136 21,-117 Q0,-124 -21,-117 Z" fill={YELLOW} />
            {crest && <path d="M-6,-127 L-10,-146 L-1,-129 L2,-150 L5,-128 L12,-144 L8,-126" fill={YELLOW} {...S} strokeWidth={sw * 0.7} />}
            <Eye cx={-11} cy={-106} face={face} blink={blink} ink={ink} k={k} flip />
            <Eye cx={11} cy={-106} face={face} blink={blink} ink={ink} k={k} />
            {/* beak: the dark lower half shows when it opens */}
            <ellipse cx={0} cy={-88 + 4 * mouth} rx={6.5} ry={2 + 8 * mouth} fill={BEAK_D} {...S} strokeWidth={sw * 0.7} />
            <path d="M-9,-101 Q0,-105 9,-101 Q8,-88 0,-82 Q-8,-88 -9,-101 Z" fill={BEAK} {...S} />
          </g>
        </g>
      </g>
    );
  }

  // side view (drawn facing right, mirrored by f)
  const nearWing = (
    <g transform={`rotate(${p.wingNear} -9 -80)`}>
      <path d="M-9,-80 Q-34,-62 -28,-6 Q-12,-28 2,-46 Q0,-66 -9,-80 Z" fill={GREEN_D} {...S} />
      <path d="M-27,-30 Q-31,-14 -28,-6 Q-20,-14 -15,-24 Z" fill={BLUE} {...S} strokeWidth={sw * 0.7} />
      <ellipse cx={-10} cy={-66} rx={7} ry={9} fill={RED} />
    </g>
  );
  const farWing = p.wingFar ? (
    <g transform={`rotate(${p.wingFar} -2 -82)`}>
      <path d="M-2,-82 Q-26,-64 -20,-8 Q-6,-30 8,-48 Q6,-68 -2,-82 Z" fill={GREEN_D} {...S} opacity={0.95} />
    </g>
  ) : null;
  return (
    <g>
      {stand}
      {chair}
      {shadow}
      {flyShadow}
      <g transform={`translate(${p.x},${p.y}) rotate(${p.f * p.tilt}) scale(${p.f * p.s},${p.s})`}>
        {farWing}
        {/* tail */}
        <g {...S} strokeWidth={sw * 0.8}>
          <path d="M-14,-24 Q-26,10 -40,52 Q-30,50 -24,44 Q-16,10 -6,-20 Z" fill={GREEN} />
          <path d="M-12,-20 Q-20,12 -30,56 Q-22,54 -18,48 Q-10,14 -4,-18 Z" fill={BLUE} />
          <path d="M-8,-18 Q-12,16 -18,52 Q-12,50 -10,44 Q-4,14 0,-16 Z" fill={RED} />
        </g>
        <ellipse cx={-4} cy={-50} rx={28} ry={44} transform="rotate(-16 -4 -50)" fill={GREEN} {...S} />
        <ellipse cx={8} cy={-44} rx={14} ry={30} transform="rotate(-16 8 -44)" fill={LIME} />
        {/* feet gripping the perch */}
        <path d="M-6,-6 q8,2 6,9 M4,-6 q8,2 6,9" fill="none" stroke={FEET} strokeWidth={sw * 1.4} />
        {/* tie */}
        <g {...S} strokeWidth={sw * 0.7}>
          <path d="M14,-80 L24,-78 L21,-70 L15,-71 Z" fill={TIE} />
          <path d="M15,-71 L21,-70 L22,-44 L15,-38 L10,-46 Z" fill={TIE} />
        </g>
        {nearWing}
        <g transform={`rotate(${-p.bob} 4 -84) translate(${Math.max(0, p.bob) * 0.4},0)`}>
          <circle cx={12} cy={-104} r={24} fill={GREEN} {...S} />
          <path d="M-6,-122 Q14,-136 33,-114 Q16,-120 -6,-122 Z" fill={YELLOW} />
          {crest && <path d="M-2,-124 L-14,-142 L2,-128 L0,-150 L8,-128 L14,-146 L12,-126" fill={YELLOW} {...S} strokeWidth={sw * 0.7} />}
          <Eye cx={18} cy={-108} face={face} blink={blink} ink={ink} k={k} />
          {/* beak: the lower half hinges open while it talks */}
          <g transform={`rotate(${lower} 31 -97)`}>
            <path d="M30,-98 Q41,-97 41,-90 Q36,-85 30,-90 Z" fill={BEAK_D} {...S} strokeWidth={sw * 0.8} />
          </g>
          <g transform={`rotate(${-6 * mouth} 30 -104)`}>
            <path d="M29,-113 Q49,-116 50,-96 Q48,-87 42,-89 Q43,-99 29,-98 Z" fill={BEAK} {...S} />
          </g>
          {face === "nervous" && <path d="M-6,-130 q-6,9 0,12 q6,-3 0,-12 Z" fill="#7FB2FF" stroke={ink} strokeWidth={2 * k} />}
        </g>
      </g>
    </g>
  );
};
