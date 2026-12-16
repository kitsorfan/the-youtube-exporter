import React from "react";
import type { Actor, CastId, Face, HoldItem } from "../types";
import { C, fonts, GROUND, STROKE } from "../theme";
import { FlagFace } from "./Flags";
import { DEFAULT_FACE, FRONT_DESK_Y, isFront, isSeated, solveFigure, type Pt, SEG } from "./figure";
import { usePalette } from "./palette";

const R = SEG.head;

type Look = {
  hair?: "you" | "side" | "slick" | "tufts" | "cap" | "bun" | "pony" | "spiky" | "beanie" | "headset" | "guard" | "swoosh" | "long" | "curly" | "bob" | "helmet";
  /** Fill for hair styles drawn in a colour (the helmet); the others are drawn in ink. */
  hairColor?: string;
  glasses?: "round" | "rect" | "sun" | "small";
  mustache?: boolean;
  /** Stubble on the jaw. */
  beard?: boolean;
  /** Suit jacket colour (white shirt V and lapels; the tie goes on top). */
  suit?: string;
  /** Uniform tunic colour (no lapels): buttons, or a zip with `zip`. */
  tunic?: string;
  epaulettes?: boolean;
  zip?: boolean;
  bowtie?: string;
  /** Lapel pin colour. */
  pin?: string;
  tie?: string;
  lanyard?: string;
  badge?: string;
  whistle?: boolean;
  star?: boolean;
  bot?: boolean;
  hoodie?: string;
  capColor?: string;
};

export const LOOKS: Record<CastId, Look> = {
  you: { hair: "you", lanyard: C.blue, badge: C.blue },
  greg: { hair: "side", tie: C.red },
  leon: { hair: "slick", glasses: "sun", tie: C.gold },
  owl: { hair: "tufts", glasses: "round", tie: C.navy },
  kevin: { hair: "cap", capColor: C.green, lanyard: C.green, badge: C.green },
  brenda: { hair: "bun", lanyard: C.pink, badge: C.pink },
  priya: { hair: "pony", lanyard: C.orange, badge: C.orange },
  dave: { hair: "spiky", glasses: "rect", mustache: true },
  coach: { hair: "beanie", capColor: C.orange, whistle: true },
  it: { hair: "headset", lanyard: C.grey, badge: C.grey },
  guard: { hair: "guard", capColor: C.navy, star: true },
  bot: { bot: true },
  vp: { hair: "swoosh", tie: C.purple },
  founder: { hair: "slick", hoodie: "#5D6577" },
  extra: { hair: "spiky" },
  extra2: { hair: "long" },
  extra3: { glasses: "small" },
  extra4: { hair: "curly" },
  sam: { hair: "curly", hoodie: "#2E8B7E" },
  parrot: {},
  extra5: { hair: "bob" },
  extra6: { hair: "side", tie: C.grey },
  diplomat: { hair: "side", suit: "#3B4252", tie: C.blue },
  soldier: { hair: "helmet", hairColor: "#5E6A3E", tunic: "#6B7548" },
};

const line = (a: Pt, b: Pt, c?: Pt) => (c ? `M${a[0]},${a[1]} L${b[0]},${b[1]} L${c[0]},${c[1]}` : `M${a[0]},${a[1]} L${b[0]},${b[1]}`);

// ---------------------------------------------------------------- head pieces (local: +x = forward)

const pOn = (deg: number, r = R): Pt => [r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180)];
/** Filled hair cap from angle a1 (back) over the top to a2 (front); `inner` = control point of the lower edge. */
const cap = (a1: number, a2: number, inner: Pt, r = R + 1.5) => {
  const p1 = pOn(a1, r);
  const p2 = pOn(a2, r);
  const large = (a2 - a1 + 360) % 360 > 180 ? 1 : 0;
  return `M${p1[0]},${p1[1]} A${r},${r} 0 ${large} 1 ${p2[0]},${p2[1]} Q${inner[0]},${inner[1]} ${p1[0]},${p1[1]} Z`;
};

const Hair: React.FC<{ look: Look; ink: string; k?: number }> = ({ look, ink, k = 1 }) => {
  const hs = { fill: look.hairColor ?? ink, stroke: ink, strokeWidth: 3 * k, strokeLinejoin: "round" as const };
  switch (look.hair) {
    case "helmet":
      return (
        <g>
          <path d={cap(186, -6, [0, -6], R + 7)} {...hs} />
          <path d="M-36,-6 L36,-6" stroke={ink} strokeWidth={4 * k} strokeLinecap="round" />
        </g>
      );
    case "you":
      return <path d="M-4,-30 C-2,-44 10,-46 12,-38 C13,-33 6,-32 4,-36" fill="none" stroke={ink} strokeWidth={4.5 * k} strokeLinecap="round" />;
    case "side":
      return (
        <g>
          <path d={cap(170, -12, [2, -12])} fill={ink} />
          <path d="M-8,-30 Q-4,-22 4,-18" stroke="#ffffff55" strokeWidth={2.5} fill="none" />
        </g>
      );
    case "slick":
      return (
        <g>
          <path d={cap(175, -8, [-2, -16])} fill={ink} />
          <path d="M-18,-24 Q0,-34 18,-24" stroke="#ffffff66" strokeWidth={3} fill="none" strokeLinecap="round" />
        </g>
      );
    case "tufts":
      return (
        <g fill={ink}>
          <path d={cap(190, -10, [0, -18])} />
          <path d="M-20,-24 L-26,-46 L-8,-30 Z" />
          <path d="M8,-30 L22,-48 L22,-24 Z" />
        </g>
      );
    case "cap":
      return (
        <g>
          <path d={cap(185, -5, [0, -10], R + 3)} fill={look.capColor} stroke={ink} strokeWidth={4 * k} />
          <path d="M-30,-10 L-54,-6 L-52,-1 L-28,-3 Z" fill={look.capColor} stroke={ink} strokeWidth={4 * k} strokeLinejoin="round" />
        </g>
      );
    case "bun":
      return (
        <g fill={ink}>
          <path d={cap(178, -6, [0, -14])} />
          <circle cx={-16} cy={-34} r={11} />
        </g>
      );
    case "pony":
      return (
        <g fill={ink}>
          <path d={cap(182, -10, [2, -14])} />
          <path d="M-26,-16 C-48,-14 -50,16 -40,30 C-36,14 -32,2 -22,-4 Z" />
        </g>
      );
    case "spiky":
      return <path d="M-29,-8 L-30,-26 L-20,-22 L-16,-38 L-6,-28 L2,-40 L8,-28 L18,-36 L20,-22 L29,-20 L28,-8 Q0,-22 -29,-8 Z" fill={ink} />;
    case "beanie":
      return (
        <g stroke={ink} strokeWidth={4} strokeLinejoin="round">
          <path d={cap(188, -8, [0, -4], R + 4)} fill={look.capColor} />
          <rect x={-33} y={-12} width={66} height={10} rx={4} fill={look.capColor} />
          <circle cx={0} cy={-40} r={7} fill={look.capColor} />
        </g>
      );
    case "headset":
      return (
        <g>
          <path d={cap(180, -6, [0, -14])} fill={ink} />
          <path d="M-30,0 A31,31 0 0 1 30,0" transform="translate(0,-4) scale(1.12)" fill="none" stroke={C.grey} strokeWidth={5} />
          <circle cx={-6} cy={2} r={9} fill={C.grey} stroke={ink} strokeWidth={3} />
          <path d="M-2,8 Q8,26 18,20" fill="none" stroke={C.grey} strokeWidth={4} strokeLinecap="round" />
        </g>
      );
    case "guard":
      return (
        <g stroke={ink} strokeWidth={4} strokeLinejoin="round">
          <path d={cap(186, -6, [0, -8], R + 3)} fill={look.capColor} />
          <path d="M14,-14 L48,-10 L46,-4 L12,-6 Z" fill={ink} />
          <circle cx={4} cy={-24} r={5} fill={C.gold} strokeWidth={2} />
        </g>
      );
    case "swoosh":
      return <path d="M-30,-4 C-34,-30 -10,-40 6,-36 C20,-50 34,-44 38,-34 C30,-38 22,-34 22,-26 Q0,-16 -30,-4 Z" fill={ink} />;
    case "long":
      return <path d="M24,-20 C10,-40 -30,-40 -34,-6 C-36,14 -34,30 -24,40 L-10,40 C-22,20 -20,-6 -4,-20 C6,-24 16,-22 24,-20 Z" fill={ink} />;
    case "curly":
      return (
        <g fill={ink}>
          {[-150, -125, -100, -75, -50, -25].map((a) => {
            const [x, y] = pOn(a, R - 2);
            return <circle key={a} cx={x} cy={y} r={9} />;
          })}
          <circle cx={-26} cy={-6} r={8} />
        </g>
      );
    case "bob":
      return <path d={`${cap(195, -12, [2, -16], R + 2)} M-33,-4 L-33,14 L-22,14 L-24,-4 Z`} fill={ink} />;
    default:
      return null;
  }
};

const Glasses: React.FC<{ kind: Look["glasses"]; ink: string; k?: number }> = ({ kind, ink, k = 1 }) => {
  if (!kind) return null;
  const sw = 3.5 * k;
  if (kind === "sun")
    return (
      <g fill={ink} stroke={ink} strokeWidth={2}>
        <path d="M-7,-9 L9,-9 Q9,3 1,3 Q-7,3 -7,-9 Z" />
        <path d="M13,-9 L28,-9 Q27,3 20,3 Q13,3 13,-9 Z" />
        <path d="M-7,-8 L-30,-10" fill="none" strokeWidth={3} />
      </g>
    );
  if (kind === "rect")
    return (
      <g fill="none" stroke={ink} strokeWidth={sw}>
        <rect x={-6} y={-10} width={15} height={11} rx={2} />
        <rect x={13} y={-10} width={15} height={11} rx={2} />
        <path d="M9,-6 L13,-6 M-6,-6 L-30,-8" />
      </g>
    );
  const r = kind === "round" ? 10 : 7;
  return (
    <g fill={kind === "round" ? "#ffffffaa" : "none"} stroke={ink} strokeWidth={sw}>
      <circle cx={-4 + (kind === "round" ? 0 : 1)} cy={-4} r={r} />
      <circle cx={18} cy={-4} r={r} />
      <path d={`M${-4 + r},-5 L${18 - r},-5 M${-4 - r},-5 L-30,-8`} />
    </g>
  );
};

const FaceMarks: React.FC<{ face: Face; ink: string; blink: boolean; covered: boolean }> = ({ face, ink, blink, covered }) => {
  const sw = 4.2;
  const fo = 7;
  const eL: Pt = [fo - 10, -4];
  const eR: Pt = [fo + 10, -4];
  const dots = (r = 3.8) =>
    blink ? (
      <path d={`M${eL[0] - 4},${eL[1]} L${eL[0] + 4},${eL[1]} M${eR[0] - 4},${eR[1]} L${eR[0] + 4},${eR[1]}`} stroke={ink} strokeWidth={3.2} strokeLinecap="round" />
    ) : (
      <g fill={ink}>
        <circle cx={eL[0]} cy={eL[1]} r={r} />
        <circle cx={eR[0]} cy={eR[1]} r={r} />
      </g>
    );
  const m = (d: string, fill = "none") => <path d={d} fill={fill} stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />;
  const eyes = covered ? null : dots();
  switch (face) {
    case "blank":
      return null;
    case "happy":
      return (
        <g>
          {eyes}
          {m(`M${fo - 11},9 Q${fo},20 ${fo + 11},9`)}
        </g>
      );
    case "grin":
      return (
        <g>
          {covered ? null : (
            <path d={`M${eL[0] - 5},${eL[1] + 2} Q${eL[0]},${eL[1] - 5} ${eL[0] + 5},${eL[1] + 2} M${eR[0] - 5},${eR[1] + 2} Q${eR[0]},${eR[1] - 5} ${eR[0] + 5},${eR[1] + 2}`} fill="none" stroke={ink} strokeWidth={3.5} strokeLinecap="round" />
          )}
          {m(`M${fo - 13},7 Q${fo},26 ${fo + 13},7 Z`, ink)}
        </g>
      );
    case "sad":
      return (
        <g>
          {eyes}
          {m(`M${eL[0] - 6},-13 L${eL[0] + 4},-16 M${eR[0] + 6},-13 L${eR[0] - 4},-16`)}
          {m(`M${fo - 10},17 Q${fo},8 ${fo + 10},17`)}
        </g>
      );
    case "cry":
      return (
        <g>
          {eyes}
          {m(`M${fo - 10},17 Q${fo},8 ${fo + 10},17`)}
          <path d={`M${eL[0]},2 Q${eL[0] - 3},10 ${eL[0]},16 M${eR[0]},2 Q${eR[0] + 3},10 ${eR[0]},16`} stroke={C.blue} strokeWidth={4} fill="none" strokeLinecap="round" />
        </g>
      );
    case "shock":
      return (
        <g>
          {covered ? null : (
            <g>
              <circle cx={eL[0]} cy={eL[1] - 1} r={6.5} fill="#fff" stroke={ink} strokeWidth={3} />
              <circle cx={eR[0]} cy={eR[1] - 1} r={6.5} fill="#fff" stroke={ink} strokeWidth={3} />
              <circle cx={eL[0] + 1} cy={eL[1] - 1} r={2.4} fill={ink} />
              <circle cx={eR[0] + 1} cy={eR[1] - 1} r={2.4} fill={ink} />
            </g>
          )}
          <ellipse cx={fo} cy={15} rx={5.5} ry={7.5} fill={ink} />
        </g>
      );
    case "angry":
      return (
        <g>
          {eyes}
          {m(`M${eL[0] - 7},-15 L${eL[0] + 5},-9 M${eR[0] + 7},-15 L${eR[0] - 5},-9`)}
          {m(`M${fo - 10},15 L${fo + 10},13`)}
        </g>
      );
    case "tired":
      return (
        <g>
          {covered ? null : m(`M${eL[0] - 5},-3 L${eL[0] + 5},-3 M${eR[0] - 5},-3 L${eR[0] + 5},-3`)}
          {covered ? null : (
            <path d={`M${eL[0] - 5},2 Q${eL[0]},6 ${eL[0] + 5},2 M${eR[0] - 5},2 Q${eR[0]},6 ${eR[0] + 5},2`} stroke={ink} strokeWidth={2.2} fill="none" opacity={0.6} />
          )}
          {m(`M${fo - 9},15 Q${fo - 3},12 ${fo + 2},15 Q${fo + 6},17 ${fo + 9},14`)}
        </g>
      );
    case "dead":
      return (
        <g>
          {m(`M${eL[0] - 5},-9 L${eL[0] + 5},1 M${eL[0] + 5},-9 L${eL[0] - 5},1 M${eR[0] - 5},-9 L${eR[0] + 5},1 M${eR[0] + 5},-9 L${eR[0] - 5},1`)}
          {m(`M${fo - 9},15 L${fo + 9},15`)}
        </g>
      );
    case "smug":
      return (
        <g>
          {covered ? null : (
            <g>
              {dots(3.4)}
              {m(`M${eL[0] - 6},-8 L${eL[0] + 5},-7 M${eR[0] - 5},-7 L${eR[0] + 6},-8`)}
            </g>
          )}
          {m(`M${fo - 9},13 Q${fo + 3},16 ${fo + 11},8`)}
        </g>
      );
    case "bored":
      return (
        <g>
          {covered ? null : (
            <g>
              {dots(3.4)}
              {m(`M${eL[0] - 6},-7 L${eL[0] + 5},-7 M${eR[0] - 5},-7 L${eR[0] + 6},-7`)}
            </g>
          )}
          {m(`M${fo - 6},14 L${fo + 8},14`)}
        </g>
      );
    case "nervous":
      return (
        <g>
          {eyes}
          {m(`M${fo - 12},14 q3,-4 6,0 q3,4 6,0 q3,-4 6,0 q3,4 6,0`)}
          <path d="M-22,-16 q-6,9 0,12 q6,-3 0,-12 Z" fill="#7FB2FF" stroke={ink} strokeWidth={2} />
        </g>
      );
    case "sleep":
      return (
        <g>
          {m(`M${eL[0] - 5},-4 Q${eL[0]},1 ${eL[0] + 5},-4 M${eR[0] - 5},-4 Q${eR[0]},1 ${eR[0] + 5},-4`)}
          <ellipse cx={fo} cy={14} rx={3.5} ry={4.5} fill={ink} />
        </g>
      );
    case "wink":
      return (
        <g>
          {covered ? null : (
            <g>
              <circle cx={eL[0]} cy={eL[1]} r={3.8} fill={ink} />
              {m(`M${eR[0] - 5},${eR[1]} Q${eR[0]},${eR[1] - 5} ${eR[0] + 5},${eR[1]}`)}
            </g>
          )}
          {m(`M${fo - 11},9 Q${fo},20 ${fo + 11},9`)}
        </g>
      );
    case "neutral":
    default:
      return (
        <g>
          {eyes}
          {m(`M${fo - 7},14 L${fo + 7},14`)}
        </g>
      );
  }
};

// The cel face: oval eyes, eyebrows, open mouths with a tongue. `fo` = forward offset of the features
// (7 in profile, 0 facing the camera), `k` = stroke multiplier for close-ups. `mouth` (0..1) opens the
// mouth while the actor speaks a dialogue line, keeping the face's eyes and brows.
const TONGUE = "#D9545A";
export const CelFace: React.FC<{ face: Face; ink: string; blink: boolean; covered: boolean; fo: number; k: number; mouth?: number }> = ({ face, ink, blink, covered, fo, k, mouth = 0 }) => {
  const sw = 3.8 * k;
  const eL: Pt = [fo - 10.5, -3];
  const eR: Pt = [fo + 10.5, -3];
  const m = (d: string, fill = "none", w = sw) => <path d={d} fill={fill} stroke={ink} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />;
  const ovals = (rx = 4.2, ry = 6.3, dy = 0) =>
    blink ? (
      m(`M${eL[0] - 4.5},${eL[1]} L${eL[0] + 4.5},${eL[1]} M${eR[0] - 4.5},${eR[1]} L${eR[0] + 4.5},${eR[1]}`)
    ) : (
      <g fill={ink}>
        <ellipse cx={eL[0]} cy={eL[1] + dy} rx={rx} ry={ry} />
        <ellipse cx={eR[0]} cy={eR[1] + dy} rx={rx} ry={ry} />
      </g>
    );
  /** Half-closed eyes: the lower half of the oval under a lid line. */
  const lids = (lidY = -3) => (
    <g>
      <path d={`M${eL[0] - 4.4},${lidY} A4.4,5.6 0 0 0 ${eL[0] + 4.4},${lidY} Z M${eR[0] - 4.4},${lidY} A4.4,5.6 0 0 0 ${eR[0] + 4.4},${lidY} Z`} fill={ink} />
      {m(`M${eL[0] - 6},${lidY} L${eL[0] + 6},${lidY} M${eR[0] - 6},${lidY} L${eR[0] + 6},${lidY}`)}
    </g>
  );
  /** Eyebrows: t > 0 raises the inner ends (worried), t < 0 lowers them (angry). */
  const brows = (t: number, y = -14) =>
    m(`M${eL[0] - 6},${y + t * 0.4} L${eL[0] + 5},${y - t} M${eR[0] + 6},${y + t * 0.4} L${eR[0] - 5},${y - t}`, "none", sw * 0.95);
  const openMouth = (w: number, h: number, y = 11) => (
    <g>
      <path
        d={`M${fo - w},${y} Q${fo},${y - 3} ${fo + w},${y} Q${fo + w * 0.95},${y + h} ${fo},${y + h + 1} Q${fo - w * 0.95},${y + h} ${fo - w},${y} Z`}
        fill={ink}
        stroke={ink}
        strokeWidth={sw * 0.6}
        strokeLinejoin="round"
      />
      {h > 4 && <ellipse cx={fo} cy={y + h * 0.78} rx={w * 0.55} ry={h * 0.22} fill={TONGUE} />}
    </g>
  );
  const eyes = covered ? null : ovals();
  const hide = (el: React.ReactNode) => (covered ? null : el);
  // [eyes and brows, mouth]
  let upper: React.ReactNode = null;
  let mouthEl: React.ReactNode = null;
  switch (face) {
    case "blank":
      return null;
    case "happy":
      upper = [eyes, hide(brows(1, -15))];
      mouthEl = m(`M${fo - 9},9 Q${fo},19 ${fo + 9},9`);
      break;
    case "grin":
      upper = hide(m(`M${eL[0] - 5},${eL[1] + 1} Q${eL[0]},${eL[1] - 6} ${eL[0] + 5},${eL[1] + 1} M${eR[0] - 5},${eR[1] + 1} Q${eR[0]},${eR[1] - 6} ${eR[0] + 5},${eR[1] + 1}`));
      mouthEl = (
        <g>
          <path d={`M${fo - 12},7 Q${fo},8 ${fo + 12},7 Q${fo + 10},24 ${fo},24 Q${fo - 10},24 ${fo - 12},7 Z`} fill={ink} stroke={ink} strokeWidth={sw * 0.6} strokeLinejoin="round" />
          <ellipse cx={fo} cy={19.5} rx={6} ry={3.2} fill={TONGUE} />
        </g>
      );
      break;
    case "sad":
      upper = [eyes, hide(brows(4))];
      mouthEl = m(`M${fo - 8},16 Q${fo},10 ${fo + 8},16`);
      break;
    case "cry":
      upper = [
        eyes,
        hide(brows(4)),
        <path key="tears" d={`M${eL[0]},4 Q${eL[0] - 3},12 ${eL[0]},18 M${eR[0]},4 Q${eR[0] + 3},12 ${eR[0]},18`} stroke="#4F8BFF" strokeWidth={4 * k} fill="none" strokeLinecap="round" />,
      ];
      mouthEl = openMouth(7, 8, 12);
      break;
    case "shock":
      upper = [hide(ovals(4.8, 7.4, -1)), hide(brows(3, -17))];
      mouthEl = openMouth(8.5, 12, 10);
      break;
    case "angry":
      upper = [eyes, hide(brows(-4, -12))];
      mouthEl = (
        <g>
          <rect x={fo - 9} y={10} width={18} height={8} rx={3} fill="#fff" stroke={ink} strokeWidth={sw * 0.8} />
          {m(`M${fo - 8},14 L${fo + 8},14`, "none", sw * 0.5)}
        </g>
      );
      break;
    case "tired":
      upper = [hide(lids(-2)), hide(m(`M${eL[0] - 4},7 Q${eL[0]},9.5 ${eL[0] + 4},7 M${eR[0] - 4},7 Q${eR[0]},9.5 ${eR[0] + 4},7`, "none", sw * 0.5))];
      mouthEl = m(`M${fo - 8},16 Q${fo - 3},13 ${fo + 1},16 Q${fo + 5},18 ${fo + 8},15`);
      break;
    case "dead":
      upper = m(`M${eL[0] - 5},-8 L${eL[0] + 5},2 M${eL[0] + 5},-8 L${eL[0] - 5},2 M${eR[0] - 5},-8 L${eR[0] + 5},2 M${eR[0] + 5},-8 L${eR[0] - 5},2`);
      mouthEl = openMouth(6, 6, 13);
      break;
    case "smug":
      upper = [hide(lids(-3)), hide(brows(-1.5, -12))];
      mouthEl = m(`M${fo - 8},13 Q${fo + 3},17 ${fo + 10},8`);
      break;
    case "bored":
      upper = hide(lids(-3));
      mouthEl = m(`M${fo - 6},15 L${fo + 7},15`);
      break;
    case "nervous":
      upper = [eyes, hide(brows(4)), <path key="drop" d="M-24,-18 q-6,9 0,12 q6,-3 0,-12 Z" fill="#7FB2FF" stroke={ink} strokeWidth={2 * k} />];
      mouthEl = m(`M${fo - 11},15 q2.75,-4 5.5,0 q2.75,4 5.5,0 q2.75,-4 5.5,0 q2.75,4 5.5,0`);
      break;
    case "sleep":
      upper = m(`M${eL[0] - 5},-2 Q${eL[0]},3 ${eL[0] + 5},-2 M${eR[0] - 5},-2 Q${eR[0]},3 ${eR[0] + 5},-2`);
      mouthEl = <ellipse cx={fo} cy={15} rx={3.5} ry={4.5} fill={ink} />;
      break;
    case "wink":
      upper = hide(
        <g>
          <ellipse cx={eL[0]} cy={eL[1]} rx={4.2} ry={6.3} fill={ink} />
          {m(`M${eR[0] - 5},${eR[1]} Q${eR[0]},${eR[1] - 6} ${eR[0] + 5},${eR[1]}`)}
        </g>,
      );
      mouthEl = m(`M${fo - 9},9 Q${fo},19 ${fo + 9},9`);
      break;
    case "neutral":
    default:
      upper = [eyes, hide(brows(0.5, -15))];
      mouthEl = m(`M${fo - 6},14 L${fo + 6},14`);
  }
  // talking: the mouth opens and closes with the syllables (wider for happy faces)
  const talking = mouth > 0.08 && face !== "sleep" && face !== "dead";
  const wide = face === "happy" || face === "grin" || face === "wink";
  const body = talking ? openMouth(wide ? 9.5 : 7.5, 2 + 11 * mouth, wide ? 9 : 11) : mouthEl;
  return (
    <g>
      {Array.isArray(upper) ? upper.map((u, i) => <React.Fragment key={i}>{u}</React.Fragment>) : upper}
      {body}
    </g>
  );
};

const BotHead: React.FC<{ face: Face; ink: string; fill: string }> = ({ face, ink, fill }) => {
  const glow = "#38D9E0";
  const eye = (cx: number) => {
    if (face === "happy" || face === "grin") return <path key={cx} d={`M${cx - 7},-2 L${cx},-9 L${cx + 7},-2`} stroke={glow} strokeWidth={5} fill="none" strokeLinecap="round" />;
    if (face === "dead") return <path key={cx} d={`M${cx - 6},-11 L${cx + 6},1 M${cx + 6},-11 L${cx - 6},1`} stroke={C.red} strokeWidth={5} strokeLinecap="round" />;
    if (face === "shock") return <circle key={cx} cx={cx} cy={-5} r={8} fill="none" stroke={glow} strokeWidth={4.5} />;
    if (face === "angry" || face === "smug") return <rect key={cx} x={cx - 8} y={-8} width={16} height={6} rx={3} fill={face === "angry" ? C.red : glow} />;
    return <rect key={cx} x={cx - 6} y={-12} width={12} height={14} rx={4} fill={glow} />;
  };
  return (
    <g>
      <path d="M0,-34 L0,-48" stroke={ink} strokeWidth={4} />
      <circle cx={0} cy={-51} r={6} fill={C.red} stroke={ink} strokeWidth={3} />
      <rect x={-34} y={-34} width={68} height={60} rx={14} fill={fill} stroke={ink} strokeWidth={STROKE * 0.6} />
      <rect x={-24} y={-24} width={50} height={36} rx={9} fill="#1D2330" />
      {eye(-6)}
      {eye(14)}
      <path d="M-8,18 L14,18" stroke={ink} strokeWidth={3.5} strokeLinecap="round" />
    </g>
  );
};

// ---------------------------------------------------------------- held items (stage coords, upright)

const Held: React.FC<{ item: HoldItem; at: Pt; s: number; ink: string; fill: string; text?: string; f: number; k?: number }> = ({ item, at, s, ink, fill, text, f, k = 1 }) => {
  const sw = 4.5 * k;
  const T = (body: React.ReactNode) => <g transform={`translate(${at[0]},${at[1]}) scale(${s})`}>{body}</g>;
  switch (item) {
    case "mug":
      return T(
        <g stroke={ink} strokeWidth={sw} strokeLinejoin="round">
          <path d="M-12,-22 L12,-22 L10,8 L-10,8 Z" fill={fill} />
          <path d="M12,-15 Q24,-14 22,-4 Q20,4 11,2" fill="none" />
          <path d="M-4,-30 q-4,-6 0,-12 M5,-30 q-4,-6 0,-12" fill="none" strokeWidth={3} opacity={0.5} />
        </g>,
      );
    case "phone":
      return T(<rect x={-10} y={-34} width={22} height={40} rx={5} fill="#1D2330" stroke={ink} strokeWidth={3.5} />);
    case "briefcase":
      return T(
        <g stroke={ink} strokeWidth={sw} strokeLinejoin="round">
          <path d="M-12,4 L-12,-4 Q-12,-8 -8,-8 L8,-8 Q12,-8 12,-4 L12,4" fill="none" />
          <rect x={-34} y={4} width={68} height={48} rx={6} fill="#8A5A3B" />
          <path d="M-34,24 L34,24" />
        </g>,
      );
    case "clipboard":
      return T(
        <g stroke={ink} strokeWidth={sw} strokeLinejoin="round">
          <rect x={-26} y={-44} width={52} height={68} rx={5} fill="#B07B4F" />
          <rect x={-20} y={-34} width={40} height={52} fill="#fff" strokeWidth={2.5} />
          <rect x={-10} y={-50} width={20} height={10} rx={3} fill={C.grey} strokeWidth={3} />
          <path d="M-14,-22 L14,-22 M-14,-12 L14,-12 M-14,-2 L8,-2" strokeWidth={2.5} />
        </g>,
      );
    case "box":
      return T(
        <g stroke={ink} strokeWidth={sw} strokeLinejoin="round">
          <path d="M-40,-48 L-30,-70 L-6,-64 Z" fill={C.green} />
          <circle cx={18} cy={-58} r={12} fill="#fff" />
          <rect x={10} y={-80} width={22} height={20} fill="#fff" />
          <rect x={-52} y={-50} width={104} height={70} fill="#C9935E" />
          <path d="M-52,-50 L-40,-62 L64,-62 L52,-50" fill="#B37E4C" />
          {text && (
            <text x={0} y={-6} textAnchor="middle" fontFamily={fonts.marker} fontSize={18} fill={ink} stroke="none">
              {text}
            </text>
          )}
        </g>,
      );
    case "paper":
      return T(
        <g stroke={ink} strokeWidth={3.5}>
          <rect x={-22} y={-60} width={44} height={58} fill="#fff" rx={2} />
          <path d="M-14,-48 L14,-48 M-14,-38 L14,-38 M-14,-28 L6,-28" strokeWidth={2.5} />
        </g>,
      );
    case "laptop":
      return T(
        <g stroke={ink} strokeWidth={sw} strokeLinejoin="round">
          <rect x={-40} y={-56} width={80} height={52} rx={5} fill="#5D6577" />
          <circle cx={0} cy={-30} r={6} fill="#fff" stroke="none" />
          <rect x={-46} y={-6} width={92} height={8} rx={3} fill={fill} />
        </g>,
      );
    case "pizza":
      return T(
        <g stroke={ink} strokeWidth={sw} strokeLinejoin="round">
          <rect x={-56} y={-14} width={112} height={18} fill="#E0C49A" />
          <path d="M-50,-14 L0,-30 L50,-14 Z" fill="#F2B33D" />
          <circle cx={-14} cy={-19} r={4} fill={C.red} strokeWidth={2} />
          <circle cx={16} cy={-20} r={4} fill={C.red} strokeWidth={2} />
        </g>,
      );
    case "badge":
      return T(
        <g stroke={ink} strokeWidth={3.5}>
          <rect x={-14} y={-38} width={28} height={36} rx={4} fill={C.blue} />
          <rect x={-8} y={-30} width={16} height={12} rx={2} fill="#fff" strokeWidth={2} />
        </g>,
      );
    case "mic":
      return T(
        <g stroke={ink} strokeWidth={sw}>
          <path d="M0,0 L0,28" strokeWidth={7} />
          <circle cx={0} cy={-8} r={11} fill={C.grey} />
        </g>,
      );
    case "sticky":
      return T(<rect x={-22} y={-46} width={44} height={44} fill={C.yellow} stroke={ink} strokeWidth={3} transform="rotate(-6)" />);
    case "sign":
      return T(
        <g stroke={ink} strokeWidth={sw}>
          <path d="M0,40 L0,-70" strokeWidth={6} />
          <rect x={-92} y={-150} width={184} height={86} rx={6} fill="#fff" />
          <text x={0} y={-96} textAnchor="middle" fontFamily={fonts.marker} fontSize={text && text.length > 10 ? 22 : 30} fill={ink} stroke="none">
            {text ?? ""}
          </text>
        </g>,
      );
    case "bagel":
      return T(
        <g stroke={ink} strokeWidth={3.5}>
          <ellipse cx={0} cy={-10} rx={22} ry={13} fill="#D9A15B" />
          <ellipse cx={0} cy={-12} rx={6} ry={3} fill={fill} />
        </g>,
      );
    case "trophy":
      return T(
        <g stroke={ink} strokeWidth={sw} strokeLinejoin="round">
          <path d="M-22,-70 L22,-70 Q22,-36 0,-30 Q-22,-36 -22,-70 Z" fill={C.gold} />
          <path d="M-22,-62 Q-36,-62 -32,-48 Q-28,-40 -18,-40 M22,-62 Q36,-62 32,-48 Q28,-40 18,-40" fill="none" />
          <path d="M0,-30 L0,-14" />
          <rect x={-18} y={-14} width={36} height={12} fill={C.gold} />
        </g>,
      );
    case "suitcase":
      return T(
        <g stroke={ink} strokeWidth={sw} strokeLinejoin="round">
          <path d={`M0,0 L${-f * 4},40`} />
          <rect x={-30 - f * 6} y={40} width={60} height={80} rx={8} fill={C.blue} />
          <circle cx={-18 - f * 6} cy={124} r={6} fill={ink} />
          <circle cx={18 - f * 6} cy={124} r={6} fill={ink} />
        </g>,
      );
    case "stapler":
      return T(
        <g stroke={ink} strokeWidth={sw} strokeLinejoin="round">
          <path d="M-30,-6 L30,-6 L30,4 L-30,4 Z" fill="#3B4253" />
          <path d="M-30,-8 Q-28,-24 -6,-26 L30,-22 L30,-10 L-30,-8 Z" fill={C.red} />
        </g>,
      );
    case "tablet":
      return T(
        <g stroke={ink} strokeWidth={sw} strokeLinejoin="round">
          <rect x={-40} y={-62} width={80} height={60} rx={7} fill="#1D2330" />
          <rect x={-33} y={-55} width={66} height={46} rx={3} fill="#CFE0FF" strokeWidth={sw * 0.4} />
        </g>,
      );
    case "ticket":
      return T(
        <g stroke={ink} strokeWidth={sw * 0.8} strokeLinejoin="round">
          <path d="M-30,-54 L30,-54 L30,-38 Q23,-31 30,-24 L30,-6 L-30,-6 L-30,-24 Q-23,-31 -30,-38 Z" fill="#FFF1B8" />
          <text x={0} y={-29} textAnchor="middle" dominantBaseline="middle" fontFamily={fonts.mono} fontWeight={700} fontSize={14} fill={ink} stroke="none">
            {text ? (text.startsWith("#") ? text : `#${text}`) : "#4012"}
          </text>
        </g>,
      );
    case "flag":
      // a small hand flag; holdText is the country code (us, cn, ru, ua, eu, ...)
      return T(
        <g>
          <path d="M0,20 L0,-120" stroke={ink} strokeWidth={sw} strokeLinecap="round" />
          <g transform={`translate(2,-120) skewY(${Math.sin(f * 0.5) * 2})`}>
            <FlagFace code={text ?? "white"} w={84} h={56} />
            <rect width={84} height={56} fill="none" stroke={ink} strokeWidth={sw * 0.7} />
          </g>
        </g>,
      );
    case "newspaper":
      return T(
        <g stroke={ink} strokeWidth={sw * 0.8} strokeLinejoin="round">
          <rect x={-46} y={-118} width={92} height={116} rx={3} fill="#F4F1E8" />
          <rect x={-38} y={-108} width={76} height={20} fill={ink} strokeWidth={0} />
          <text x={0} y={-98} textAnchor="middle" dominantBaseline="middle" fontFamily={fonts.display} fontSize={14} fill="#fff" stroke="none">
            {(text ?? "THE NEWS").toUpperCase()}
          </text>
          <path d="M-36,-76 L36,-76 M-36,-64 L36,-64 M-36,-52 L4,-52 M-36,-40 L36,-40 M-36,-28 L36,-28 M-36,-16 L10,-16" strokeWidth={2.5} />
        </g>,
      );
    case "umbrella":
      return T(
        <g stroke={ink} strokeWidth={sw} strokeLinejoin="round">
          <path d="M0,10 L0,-120" />
          <path d="M-80,-110 Q0,-190 80,-110 Q60,-122 40,-110 Q20,-124 0,-110 Q-20,-124 -40,-110 Q-60,-122 -80,-110 Z" fill={C.red} />
        </g>,
      );
    default:
      return null;
  }
};

const TWO_HANDED = new Set<HoldItem>(["box", "laptop", "pizza", "paper", "sign"]);

// ---------------------------------------------------------------- furniture attached to an actor

export const Chair: React.FC<{ hip: Pt; f: number; s: number; ground: number; ink: string; fill: string }> = ({ hip, f, s, ground, ink, fill }) => {
  const seatY = hip[1] + 10 * s;
  const back = hip[0] - f * 34 * s;
  return (
    <g stroke={ink} strokeWidth={6 * s} strokeLinecap="round" strokeLinejoin="round" fill={fill}>
      <path d={`M${hip[0]},${seatY + 8 * s} L${hip[0]},${ground - 22 * s}`} />
      <path d={`M${hip[0] - 40 * s},${ground - 20 * s} L${hip[0] + 40 * s},${ground - 20 * s}`} />
      <circle cx={hip[0] - 40 * s} cy={ground - 9 * s} r={8 * s} fill={ink} />
      <circle cx={hip[0] + 40 * s} cy={ground - 9 * s} r={8 * s} fill={ink} />
      <rect x={hip[0] - 44 * s} y={seatY} width={92 * s} height={14 * s} rx={6 * s} />
      <path d={`M${back},${seatY} L${back - f * 8 * s},${seatY - 40 * s}`} />
      <rect x={Math.min(back - f * 20 * s, back + f * 4 * s)} y={seatY - 124 * s} width={16 * s} height={90 * s} rx={7 * s} transform={`rotate(${-f * 8}, ${back}, ${seatY - 80 * s})`} />
    </g>
  );
};

/** A wooden armchair with a red seat (1940s rooms, palaces). */
export const ArmChair: React.FC<{ hip: Pt; f: number; s: number; ground: number; ink: string }> = ({ hip, f, s, ground, ink }) => {
  const seatY = hip[1] + 10 * s;
  const back = hip[0] - f * 38 * s;
  const front = hip[0] + f * 44 * s;
  const wood = "#6B4A32";
  return (
    <g stroke={ink} strokeWidth={5 * s} strokeLinecap="round" strokeLinejoin="round">
      <path d={`M${back},${seatY} L${back},${ground} M${front},${seatY} L${front},${ground}`} stroke={wood} strokeWidth={10 * s} />
      <path d={`M${back},${seatY} L${back},${ground} M${front},${seatY} L${front},${ground}`} fill="none" strokeWidth={2.5 * s} />
      <path d={`M${back - f * 4 * s},${seatY + 4 * s} L${back - f * 10 * s},${seatY - 120 * s} Q${back + f * 10 * s},${seatY - 140 * s} ${back + f * 22 * s},${seatY - 116 * s} L${back + f * 12 * s},${seatY}`} fill={wood} />
      <path d={`M${back - f * 2 * s},${seatY - 30 * s} L${back - f * 6 * s},${seatY - 104 * s} L${back + f * 12 * s},${seatY - 106 * s} L${back + f * 8 * s},${seatY - 30 * s} Z`} fill="#9C3B3B" strokeWidth={3 * s} />
      <rect x={Math.min(back, front) - 6 * s} y={seatY} width={Math.abs(front - back) + 12 * s} height={16 * s} rx={6 * s} fill="#9C3B3B" />
    </g>
  );
};

export const DESK_TOP = 120;

export const Desk: React.FC<{ x0: number; x1: number; ground: number; s: number; ink: string; fill: string; laptopAt?: number; f?: number; mugAt?: number }> = ({ x0, x1, ground, s, ink, fill, laptopAt, f = 1, mugAt }) => {
  const top = ground - DESK_TOP * s;
  const a = Math.min(x0, x1);
  const b = Math.max(x0, x1);
  return (
    <g stroke={ink} strokeWidth={6 * s} strokeLinejoin="round" strokeLinecap="round">
      {laptopAt !== undefined && (
        <g>
          <path d={`M${laptopAt - f * 40 * s},${top - 4 * s} L${laptopAt + f * 30 * s},${top - 4 * s}`} strokeWidth={8 * s} />
          <path d={`M${laptopAt + f * 30 * s},${top - 6 * s} L${laptopAt + f * 12 * s},${top - 80 * s}`} strokeWidth={9 * s} stroke="#5D6577" />
          <path d={`M${laptopAt + f * 30 * s},${top - 6 * s} L${laptopAt + f * 12 * s},${top - 80 * s}`} strokeWidth={3 * s} stroke={ink} />
        </g>
      )}
      {mugAt !== undefined && (
        <g strokeWidth={4 * s}>
          <path d={`M${mugAt - 11 * s},${top - 30 * s} L${mugAt + 11 * s},${top - 30 * s} L${mugAt + 9 * s},${top - 3 * s} L${mugAt - 9 * s},${top - 3 * s} Z`} fill={fill} />
          <path d={`M${mugAt + 11 * s},${top - 24 * s} q10,2 8,10 q-2,6 -9,5`} fill="none" />
        </g>
      )}
      <path d={`M${a + 14 * s},${top} L${a + 14 * s},${ground}`} />
      <path d={`M${b - 14 * s},${top} L${b - 14 * s},${ground}`} />
      <rect x={a} y={top} width={b - a} height={16 * s} rx={4 * s} fill={fill} />
      <rect x={b - 90 * s} y={top + 16 * s} width={76 * s} height={56 * s} fill={fill} />
      <path d={`M${b - 76 * s},${top + 44 * s} L${b - 28 * s},${top + 44 * s}`} strokeWidth={4 * s} />
    </g>
  );
};

/** A desk seen from the front (the actor sits behind it, facing the camera). `top` = back edge of the
 * desk top in stage y; the desk runs down past the bottom of the frame. */
export const FrontDesk: React.FC<{ x: number; top: number; w: number; s: number; ink: string; sw: number; tone?: string }> = ({ x, top, w, s, ink, sw, tone = "#ECE4D1" }) => {
  const depth = 74 * s;
  const lip = 16 * s;
  const a = x - w / 2;
  const b = x + w / 2;
  const flare = 26 * s;
  return (
    <g stroke={ink} strokeWidth={sw} strokeLinejoin="round">
      <path d={`M${a},${top} L${b},${top} L${b + flare},${top + depth} L${a - flare},${top + depth} Z`} fill={tone} />
      <path d={`M${a + 30 * s},${top + depth * 0.45} L${b - 30 * s},${top + depth * 0.45}`} stroke="#FFFFFF" strokeOpacity={0.5} strokeWidth={sw * 0.8} strokeLinecap="round" />
      <path d={`M${a - flare},${top + depth} L${b + flare},${top + depth} L${b + flare},${top + depth + lip} L${a - flare},${top + depth + lip} Z`} fill="#CFC3A8" />
      <path d={`M${a - flare + 10 * s},${top + depth + lip} L${b + flare - 10 * s},${top + depth + lip} L${b + flare - 10 * s},${top + depth + lip + 400} L${a - flare + 10 * s},${top + depth + lip + 400} Z`} fill="#B9AC90" />
    </g>
  );
};

/** The back of an office chair behind a front-facing seated actor. */
const FrontChairBack: React.FC<{ x: number; y0: number; y1: number; s: number; ink: string; sw: number }> = ({ x, y0, y1, s, ink, sw }) => (
  <rect x={x - 82 * s} y={y0} width={164 * s} height={Math.max(10, y1 - y0)} rx={34 * s} fill="#E4DAC4" stroke={ink} strokeWidth={sw} />
);

// ---------------------------------------------------------------- the figure

export const Stick: React.FC<{ actor: Actor; t: number; progress: number; frame: number }> = ({ actor, t, progress, frame }) => {
  const pal = usePalette();
  const ink = pal.ink;
  const cel = Boolean(pal.cel);
  const front = isFront(actor);
  const deskFront = actor.furniture === "front";
  const pose = actor.pose ?? (deskFront ? "rest" : "stand");
  const fig = solveFigure(actor.pose ? actor : { ...actor, pose }, t, progress);
  const look = LOOKS[actor.who] ?? {};
  const face: Face = actor.face ?? DEFAULT_FACE[pose] ?? "neutral";
  const s = fig.scale;
  // cel: line weight grows slower than the figure, so close-ups keep cartoon-thin outlines.
  // `k` multiplies strokes drawn inside groups that are already scaled by s.
  const k = cel ? Math.pow(s, -0.55) : 1;
  const sw = STROKE * s * k;
  const f = fig.f;
  const ground = deskFront ? (actor.y ?? FRONT_DESK_Y) : (actor.y ?? GROUND);
  const seated = isSeated(pose);
  // blink every ~3.6 s for 3 frames, phase per actor
  const blinkPhase = Math.floor((actor.x ?? 0) * 0.37 + actor.who.length * 13) % 108;
  const blink = (frame + blinkPhase) % 108 < 3;

  const limb = (a: Pt, b: Pt, c: Pt) => <path d={line(a, b, c)} fill="none" stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />;

  const furniture = actor.furniture;
  const deskX0 = fig.hip[0] + f * 62 * s;
  const deskX1 = fig.hip[0] + f * 330 * s;
  const coveredByHand = pose === "facepalm";

  const held = actor.hold;
  const heldAt: Pt | null = held
    ? TWO_HANDED.has(held)
      ? [(fig.hands[0][0] + fig.hands[1][0]) / 2, (fig.hands[0][1] + fig.hands[1][1]) / 2]
      : fig.hands[1]
    : null;

  const backArm = limb(fig.shoulder, fig.elbows[0], fig.hands[0]);
  const lying = pose === "lie" || pose === "sleep" || pose === "sitFloor";
  return (
    <g>
      {cel && !deskFront && <ellipse cx={fig.hip[0]} cy={ground} rx={(lying ? 120 : 58) * s} ry={11 * s} fill="#0E1220" opacity={0.22} />}
      {deskFront && <FrontChairBack x={fig.hip[0]} y0={fig.shoulder[1] - 6 * s} y1={ground + 40 * s} s={s} ink={ink} sw={sw * 0.75} />}
      {(furniture === "chair" || (furniture === "desk" && seated)) && <Chair hip={fig.hip} f={f} s={s} ground={ground} ink={ink} fill={pal.fillShade} />}
      {furniture === "armchair" && <ArmChair hip={fig.hip} f={f} s={s} ground={ground} ink={ink} />}
      {!deskFront && backArm}
      {!deskFront && limb(fig.hip, fig.knees[0], fig.feet[0])}
      <path d={line(fig.hip, fig.neck)} stroke={ink} strokeWidth={sw} strokeLinecap="round" />
      {!deskFront && limb(fig.hip, fig.knees[1], fig.feet[1])}
      {/* torso accessories */}
      <g transform={`translate(${fig.neck[0]},${fig.neck[1]}) rotate(${f * fig.lean}) scale(${f * s},${s})`}>
        {look.hoodie && (
          <g stroke={ink} strokeLinejoin="round">
            <ellipse cx={0} cy={-12} rx={30} ry={22} fill={look.hoodie} strokeWidth={4 * k} />
            <rect x={-18} y={-4} width={36} height={104} rx={14} fill={look.hoodie} strokeWidth={4 * k} />
            <path d="M-13,64 L13,64 L16,84 L-16,84 Z" fill="none" strokeWidth={3 * k} />
            <path d="M-6,4 L-7,30 M6,4 L7,30" stroke="#fff" strokeWidth={3 * k} strokeLinecap="round" />
          </g>
        )}
        {(look.suit || look.tunic) && (
          <g stroke={ink} strokeWidth={4 * k} strokeLinejoin="round">
            <path d="M-23,-3 Q0,-9 23,-3 L25,98 Q0,104 -25,98 Z" fill={look.suit ?? look.tunic} />
            {look.suit && <path d="M-8,-3 L8,-3 L0,34 Z" fill="#F4F2EC" strokeWidth={2.5 * k} />}
            {look.suit && <path d="M-9,-3 L-1,42 M9,-3 L1,42" fill="none" strokeWidth={2.5 * k} />}
            {look.tunic && !look.zip && [14, 34, 54, 74].map((yy) => <circle key={yy} cx={0} cy={yy} r={3} fill={C.gold} strokeWidth={1.5 * k} />)}
            {look.tunic && look.zip && <path d="M0,-4 L0,96" fill="none" strokeWidth={2.5 * k} />}
            {look.tunic && <path d="M-6,-5 Q0,4 6,-5" fill="none" strokeWidth={3 * k} />}
            {look.epaulettes && (
              <g fill={C.gold} strokeWidth={2 * k}>
                <rect x={-24} y={-6} width={14} height={7} rx={2} />
                <rect x={10} y={-6} width={14} height={7} rx={2} />
              </g>
            )}
            {look.pin && <circle cx={front ? -14 : -13} cy={14} r={3.2} fill={look.pin} strokeWidth={1.5 * k} />}
          </g>
        )}
        {look.bowtie && (
          <g stroke={ink} strokeWidth={2.5 * k} strokeLinejoin="round" fill={look.bowtie}>
            <path d="M0,4 L-12,-3 L-12,11 Z M0,4 L12,-3 L12,11 Z" />
            <circle cx={0} cy={4} r={3} />
          </g>
        )}
        {look.lanyard && (
          <g>
            <path d={front ? "M-11,2 L0,44 L11,2" : "M-8,2 L2,44 L12,2"} fill="none" stroke={look.lanyard} strokeWidth={4 * (cel ? Math.max(k, 0.8) : 1)} strokeLinejoin="round" />
            <rect x={front ? -11 : -9} y={42} width={22} height={28} rx={4} fill={look.badge ?? look.lanyard} stroke={ink} strokeWidth={3.5 * k} />
            <rect x={front ? -6 : -4} y={48} width={12} height={8} rx={2} fill="#fff" />
          </g>
        )}
        {look.tie && (
          <g stroke={ink} strokeWidth={3 * k} strokeLinejoin="round">
            <path d="M-4,4 L6,4 L4,12 L-2,12 Z" fill={look.tie} />
            <path d="M-2,12 L4,12 L10,50 L1,60 L-8,50 Z" fill={look.tie} />
          </g>
        )}
        {look.whistle && (
          <g>
            <path d="M-8,2 L0,36 L10,2" fill="none" stroke={C.grey} strokeWidth={3} />
            <rect x={-6} y={34} width={16} height={10} rx={4} fill={C.grey} stroke={ink} strokeWidth={3} />
          </g>
        )}
        {look.star && <path d="M2,30 l4,9 l10,1 l-8,6 l3,10 l-9,-6 l-9,6 l3,-10 l-8,-6 l10,-1 Z" fill={C.gold} stroke={ink} strokeWidth={2.5} />}
      </g>
      {/* head */}
      <g transform={`translate(${fig.head[0]},${fig.head[1]}) rotate(${f * fig.headAngle}) scale(${f * s},${s})`}>
        {look.bot ? (
          <BotHead face={face} ink={ink} fill={pal.fillShade} />
        ) : (
          <g>
            {look.hair === "long" || look.hair === "pony" ? <Hair look={look} ink={ink} k={k} /> : null}
            <circle cx={0} cy={0} r={R} fill={cel ? C.skin : pal.dark ? pal.fill : C.skin} stroke={ink} strokeWidth={STROKE * 0.75 * k} />
            {look.beard && <path d={front ? "M28,12 A31,31 0 0 1 -28,12 Q0,5 28,12 Z" : "M30.5,-5 A31,31 0 0 1 -15.5,26.8 Q-6,12 8,8 Q20,4 30.5,-5 Z"} fill={look.hairColor ?? ink} opacity={0.2} />}
            {cel ? <CelFace face={face} ink={ink} blink={blink} covered={coveredByHand} fo={front ? 0 : 7} k={k} mouth={actor.mouth} /> : <FaceMarks face={face} ink={ink} blink={blink} covered={coveredByHand} />}
            {look.mustache && <path d={front ? "M-7,8 Q0,4 7,8 Q0,12 -7,8 Z" : "M3,8 Q10,4 17,8 Q10,12 3,8 Z"} fill={ink} />}
            {front && look.glasses ? (
              <g transform="translate(-7,0)">
                <Glasses kind={look.glasses} ink={ink} k={k} />
              </g>
            ) : (
              <Glasses kind={look.glasses} ink={ink} k={k} />
            )}
            {look.hair !== "long" && look.hair !== "pony" ? <Hair look={look} ink={ink} k={k} /> : <path d={cap(184, -14, [4, -12])} fill={ink} />}
          </g>
        )}
      </g>
      {deskFront && <FrontDesk x={fig.hip[0]} top={ground} w={560 * s} s={s} ink={ink} sw={sw * 0.8} />}
      {deskFront && backArm}
      {limb(fig.shoulder, fig.elbows[1], fig.hands[1])}
      {held && heldAt && <Held item={held} at={heldAt} s={s} ink={ink} fill={pal.fill} text={actor.holdText} f={f} k={k} />}
      {furniture === "desk" && (
        <Desk x0={deskX0} x1={deskX1} ground={ground} s={s} ink={ink} fill={pal.fill} laptopAt={seated ? fig.hip[0] + f * 118 * s : undefined} f={f} mugAt={fig.hip[0] + f * 270 * s} />
      )}
    </g>
  );
};
