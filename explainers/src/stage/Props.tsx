import React from "react";
import type { PropItem, PropKind } from "../types";
import { C, fonts, GROUND, type Palette, toneColor } from "../theme";
import { FRONT_DESK_Y } from "./figure";
import { FlagOnPole } from "./Flags";
import { Chair, Desk, FrontDesk } from "./Stick";
import { usePalette } from "./palette";

// Props are drawn around an anchor: bottom-center on the floor (x, y = GROUND by default), or the
// center for wall-mounted things (clock, poster, screen, window, sticky, exit) with a default height.

const WALL_Y: Partial<Record<PropKind, number>> = {
  clock: 250,
  poster: 400,
  screen: 360,
  window: 360,
  sticky: 380,
  exit: 170,
  chandelier: 60,
  badge: 470,
  rope: 520,
  queueSign: 250,
  frontDesk: FRONT_DESK_Y,
  chip: 420,
};

export const BACK_LAYER = new Set<PropKind>([
  "door",
  "whiteboard",
  "screen",
  "clock",
  "poster",
  "building",
  "tree",
  "palm",
  "elevator",
  "exit",
  "stairs",
  "server",
  "house",
  "chandelier",
  "window",
  "sticky",
  "printer",
  "cooler",
  "coffeeMachine",
  "lamp",
  "couch",
  "bed",
  "beanbag",
  "chair",
  "helicopter",
  "plant",
  "rope",
  "umbrella",
  "speaker",
  "rug",
  "cabinet",
  "queueSign",
  "fridge",
  "ticketMachine",
  "flag",
  "tv",
  "tanker",
  "gasPump",
  "pylon",
  "warhead",
  "globe",
]);

// Binder spines and folder colours for the stacks (dark grey, mid grey, beige, like an archive).
const BINDERS = ["#4A4F5A", "#8E949E", "#D9C69A", "#5E6470", "#A9AFB8", "#E9E1CC", "#6C727D"];
const FOLDERS = ["#F4EEDF", "#E3CF9F", "#FBF8EF", "#D9C08A", "#F1EADB"];

const lines = (text: string | undefined) => (text ?? "").split("\\n").join("\n").split("\n");

const Txt: React.FC<{ x: number; y: number; size: number; text: string; font?: string; fill: string; anchor?: "middle" | "start" | "end"; weight?: number; maxW?: number; lh?: number }> = ({
  x,
  y,
  size,
  text,
  font = fonts.marker,
  fill,
  anchor = "middle",
  weight = 400,
  maxW,
  lh = 1.15,
}) => {
  const ls = lines(text);
  // crude fit: shrink long lines
  const longest = Math.max(...ls.map((l) => l.length), 1);
  // average advance per character (em) by font, so long lines shrink before they overflow
  const em = font === fonts.marker ? 0.7 : font === fonts.display ? 0.5 : font === fonts.mono ? 0.62 : 0.6;
  const fit = maxW ? Math.min(size, maxW / (longest * em)) : size;
  const y0 = y - ((ls.length - 1) * fit * lh) / 2;
  return (
    <text x={x} y={y0} textAnchor={anchor} fontFamily={font} fontSize={fit} fontWeight={weight} fill={fill} stroke="none" dominantBaseline="middle">
      {ls.map((l, i) => (
        <tspan key={i} x={x} dy={i === 0 ? 0 : fit * lh}>
          {l}
        </tspan>
      ))}
    </text>
  );
};

const clockHands = (text?: string) => {
  const m = (text ?? "9:00").match(/(\d{1,2}):(\d{2})/);
  const h = m ? Number(m[1]) % 12 : 9;
  const min = m ? Number(m[2]) : 0;
  return { ha: (h + min / 60) * 30, ma: min * 6 };
};

const Prop: React.FC<{ p: PropItem; pal: Palette; frame: number }> = ({ p, pal, frame }) => {
  const ink = pal.ink;
  const fill = pal.fill;
  const shade = pal.fillShade;
  const s = p.scale ?? 1;
  const x = p.x ?? 960;
  const y = p.y ?? WALL_Y[p.kind] ?? GROUND;
  const sw = 6;
  const tone = p.tone ? toneColor(p.tone) : undefined;
  const G = (body: React.ReactNode) => (
    <g transform={`translate(${x},${y}) scale(${p.flip ? -s : s},${s})`} stroke={ink} strokeWidth={sw} strokeLinejoin="round" strokeLinecap="round">
      {body}
    </g>
  );
  const t = frame / 30;

  switch (p.kind) {
    case "desk": {
      const w = p.w ?? 300;
      return <Desk x0={x - (w / 2) * s} x1={x + (w / 2) * s} ground={y} s={s} ink={ink} fill={fill} laptopAt={p.variant === "bare" ? undefined : x - w * 0.15 * s} mugAt={p.variant === "bare" ? undefined : x + w * 0.22 * s} f={p.flip ? -1 : 1} />;
    }
    case "chair":
      return <Chair hip={[x, y - 81 * s]} f={p.flip ? -1 : 1} s={s} ground={y} ink={ink} fill={shade} />;
    case "laptop":
      return G(
        <g>
          <rect x={-60} y={-92} width={120} height={84} rx={7} fill="#2A3040" />
          <rect x={-52} y={-84} width={104} height={68} rx={3} fill={tone ?? "#DDE7FF"} strokeWidth={2} />
          {p.text && <Txt x={0} y={-50} size={18} text={p.text} font={fonts.body} weight={800} fill="#1D2330" maxW={96} />}
          <path d="M-74,-6 L74,-6 L66,4 L-66,4 Z" fill={shade} />
        </g>,
      );
    case "monitor":
      return G(
        <g>
          <path d="M0,-30 L0,-6 M-34,-4 L34,-4" strokeWidth={8} />
          <rect x={-110} y={-176} width={220} height={146} rx={8} fill="#2A3040" />
          <rect x={-100} y={-166} width={200} height={124} rx={3} fill={tone ?? "#DDE7FF"} strokeWidth={2} />
          {p.text && <Txt x={0} y={-104} size={26} text={p.text} font={fonts.body} weight={800} fill="#1D2330" maxW={180} />}
        </g>,
      );
    case "mug":
      return G(
        <g strokeWidth={4.5}>
          <path d="M-14,-36 L14,-36 L12,0 L-12,0 Z" fill={tone ?? fill} />
          <path d="M14,-28 q14,2 12,14 q-2,8 -13,6" fill="none" />
          <path d={`M-4,-46 q-5,-8 0,-16 M6,-46 q-5,-8 0,-16`} fill="none" strokeWidth={3} opacity={0.5} />
          {p.text && <Txt x={0} y={-18} size={12} text={p.text} font={fonts.body} weight={800} fill={ink} />}
        </g>,
      );
    case "papers": {
      const n = p.count ?? 8;
      return G(
        <g strokeWidth={3.5}>
          {Array.from({ length: n }).map((_, i) => (
            <rect key={i} x={-60 + ((i * 37) % 9) - 4} y={-(i + 1) * 9} width={120} height={9} fill={i % 2 ? fill : shade} />
          ))}
          {p.text && <Txt x={0} y={-n * 9 - 26} size={30} text={p.text} fill={C.red} />}
        </g>,
      );
    }
    case "plant": {
      const dead = p.variant === "dead";
      const leaf = dead ? "#A88B5A" : C.green;
      return G(
        <g>
          {dead ? (
            <g fill={leaf} strokeWidth={4}>
              <path d="M0,-60 Q-10,-90 -40,-70 Q-20,-64 0,-60 Z" />
              <path d="M0,-60 Q14,-86 44,-62 Q22,-58 0,-60 Z" />
              <path d="M0,-60 L2,-96 Q-2,-100 -10,-84" fill="none" />
            </g>
          ) : (
            <g fill={leaf} strokeWidth={4}>
              <path d="M0,-60 Q-50,-110 -46,-150 Q-10,-120 0,-60 Z" />
              <path d="M0,-60 Q40,-120 50,-140 Q20,-90 0,-60 Z" />
              <path d="M0,-60 Q-4,-140 10,-180 Q16,-120 0,-60 Z" />
              <path d="M0,-60 Q-70,-80 -72,-100 Q-30,-96 0,-60 Z" />
            </g>
          )}
          <path d="M-36,-64 L36,-64 L28,0 L-28,0 Z" fill={tone ?? C.orange} />
        </g>,
      );
    }
    case "door": {
      const open = p.variant === "open";
      return G(
        <g>
          <rect x={-74} y={-270} width={148} height={270} fill={pal.dark ? "#0B0C10" : shade} />
          {open ? (
            <path d="M-74,-270 L-30,-252 L-30,18 L-74,0 Z" fill={fill} />
          ) : (
            <g>
              <rect x={-66} y={-262} width={132} height={262} fill={tone ?? fill} />
              <circle cx={44} cy={-130} r={7} fill={ink} />
            </g>
          )}
          {p.text && (
            <g>
              <rect x={-58} y={-238} width={116} height={42} rx={4} fill={C.paper} strokeWidth={3} />
              <Txt x={0} y={-217} size={22} text={p.text} font={fonts.body} weight={800} fill={ink} maxW={104} />
            </g>
          )}
        </g>,
      );
    }
    case "gate": {
      const ok = p.tone === "good" || p.tone === "green";
      const blinkOn = Math.floor(t * 3) % 2 === 0;
      return G(
        <g>
          <rect x={-30} y={-170} width={60} height={170} rx={6} fill={shade} />
          <rect x={-22} y={-150} width={44} height={36} rx={4} fill="#1D2330" strokeWidth={3} />
          <circle cx={0} cy={-132} r={10} fill={ok ? C.green : blinkOn ? C.red : "#5a1d1f"} stroke="none" />
          <path d="M30,-110 L120,-110" strokeWidth={10} stroke={ok ? C.green : C.red} />
          {p.text && (
            <g>
              <rect x={-90} y={-236} width={180} height={44} rx={8} fill={ok ? C.green : C.red} strokeWidth={4} />
              <Txt x={0} y={-214} size={24} text={p.text} font={fonts.body} weight={900} fill="#fff" maxW={168} />
            </g>
          )}
        </g>,
      );
    }
    case "whiteboard":
      return G(
        <g>
          <path d="M-120,0 L-100,-60 M120,0 L100,-60" />
          <rect x={-170} y={-300} width={340} height={230} rx={6} fill="#fff" />
          <path d="M-150,-70 L150,-70" strokeWidth={8} />
          {p.text && <Txt x={0} y={-186} size={30} text={p.text} fill={tone ?? C.blue} maxW={300} />}
        </g>,
      );
    case "screen":
      return G(
        <g>
          <rect x={-230} y={-140} width={460} height={270} rx={8} fill="#2A3040" />
          <rect x={-216} y={-126} width={432} height={242} rx={3} fill="#F4F7FF" strokeWidth={2} />
          {p.variant === "chart" && <path d="M-180,80 L-100,40 L-30,60 L40,-10 L110,10 L180,-80" fill="none" stroke={tone ?? C.green} strokeWidth={8} />}
          {p.variant === "down" && <path d="M-180,-80 L-100,-40 L-30,-60 L40,10 L110,-10 L180,80" fill="none" stroke={tone ?? C.red} strokeWidth={8} />}
          {p.text && <Txt x={0} y={p.variant ? -86 : 0} size={p.variant ? 30 : 40} text={p.text} font={fonts.body} weight={900} fill="#1D2330" maxW={400} />}
        </g>,
      );
    case "printer":
      return G(
        <g>
          <rect x={-90} y={-170} width={180} height={170} rx={8} fill={shade} />
          <rect x={-70} y={-196} width={140} height={30} fill="#fff" strokeWidth={4} />
          <rect x={-70} y={-110} width={140} height={14} fill={ink} strokeWidth={2} />
          <rect x={20} y={-160} width={56} height={26} rx={3} fill="#1D2330" strokeWidth={3} />
          <circle cx={-60} cy={-146} r={6} fill={Math.floor(t * 2) % 2 ? C.red : "#5a1d1f"} stroke="none" />
          {p.text && <Txt x={48} y={-147} size={13} text={p.text} font={fonts.mono} weight={700} fill={C.red} />}
        </g>,
      );
    case "cooler":
      return G(
        <g>
          <rect x={-46} y={-170} width={92} height={170} rx={6} fill={fill} />
          <path d="M-36,-170 Q-40,-250 0,-252 Q40,-250 36,-170 Z" fill="#BFE0FF" />
          <rect x={-18} y={-130} width={36} height={14} rx={3} fill={C.blue} strokeWidth={3} />
        </g>,
      );
    case "clock": {
      const { ha, ma } = clockHands(p.text);
      return G(
        <g>
          <circle r={56} fill="#fff" strokeWidth={7} />
          {[0, 90, 180, 270].map((a) => (
            <path key={a} d="M0,-46 L0,-38" transform={`rotate(${a})`} strokeWidth={4} />
          ))}
          <path d="M0,0 L0,-28" transform={`rotate(${ha})`} strokeWidth={7} />
          <path d="M0,0 L0,-42" transform={`rotate(${ma})`} strokeWidth={4.5} />
          <circle r={5} fill={ink} />
        </g>,
      );
    }
    case "pizza": {
      const slices = p.count ?? 1;
      return G(
        <g>
          <path d="M-90,-10 L90,-10 L90,0 L-90,0 Z" fill="#E0C49A" />
          <path d="M-90,-10 L-90,-90 L90,-90" fill="#E0C49A" strokeWidth={4} />
          <ellipse cx={0} cy={-18} rx={78} ry={14} fill="#F7E3BF" strokeWidth={3} />
          {Array.from({ length: slices }).map((_, i) => (
            <path key={i} d={`M${-20 + i * 26},-18 l30,-6 l-6,12 Z`} fill={C.gold} strokeWidth={3} />
          ))}
          {p.text && <Txt x={0} y={-56} size={22} text={p.text} fill={C.red} />}
        </g>,
      );
    }
    case "box":
      return G(
        <g>
          <path d="M-40,-96 L-30,-120 L-6,-112 Z" fill={C.green} />
          <rect x={6} y={-128} width={30} height={34} fill="#fff" strokeWidth={4} />
          <rect x={-70} y={-96} width={140} height={96} fill="#C9935E" />
          <path d="M-70,-96 L-56,-112 L84,-112 L70,-96" fill="#B37E4C" />
          {p.text && <Txt x={0} y={-48} size={24} text={p.text} fill={ink} maxW={130} />}
        </g>,
      );
    case "briefcase":
      return G(
        <g>
          <path d="M-16,-62 L-16,-72 Q-16,-78 -10,-78 L10,-78 Q16,-78 16,-72 L16,-62" fill="none" />
          <rect x={-50} y={-62} width={100} height={62} rx={8} fill="#8A5A3B" />
        </g>,
      );
    case "trophy":
      return G(
        <g>
          <path d="M-36,-150 L36,-150 Q36,-92 0,-84 Q-36,-92 -36,-150 Z" fill={C.gold} />
          <path d="M-36,-138 Q-58,-138 -52,-114 Q-46,-102 -30,-102 M36,-138 Q58,-138 52,-114 Q46,-102 30,-102" fill="none" />
          <path d="M0,-84 L0,-56" />
          <rect x={-44} y={-56} width={88} height={56} fill="#6B4A2F" />
          {p.text && <Txt x={0} y={-28} size={14} text={p.text} font={fonts.body} weight={800} fill={C.gold} maxW={80} />}
        </g>,
      );
    case "poster": {
      const bg = tone ?? C.navy;
      return G(
        <g>
          <rect x={-120} y={-150} width={240} height={300} fill="#111" strokeWidth={4} />
          <rect x={-108} y={-138} width={216} height={276} fill={bg} strokeWidth={0} />
          <path d="M-60,40 L-20,-20 L10,20 L40,-30 L80,40 Z" fill="#ffffff33" stroke="none" />
          <Txt x={0} y={78} size={34} text={(p.text ?? "TEAMWORK").toUpperCase()} font={fonts.display} fill="#fff" maxW={200} />
          {p.variant && <Txt x={0} y={114} size={14} text={p.variant} font={fonts.body} weight={600} fill="#ffffffcc" maxW={200} />}
        </g>,
      );
    }
    case "building":
      return G(
        <g>
          <rect x={-180} y={-640} width={360} height={640} fill={fill} />
          {Array.from({ length: 9 }).map((_, r) =>
            Array.from({ length: 5 }).map((__, c) => (
              <rect key={`${r}-${c}`} x={-150 + c * 62} y={-560 + r * 58} width={42} height={36} fill={pal.dark ? ((r * 5 + c) % 3 ? C.yellow : "#1D2330") : "#CFE0FF"} strokeWidth={3} />
            )),
          )}
          <rect x={-50} y={-90} width={100} height={90} fill={shade} />
          <rect x={-150} y={-626} width={300} height={56} fill={C.blue} strokeWidth={4} />
          <Txt x={0} y={-598} size={34} text={p.text ?? "HQ"} font={fonts.display} fill="#fff" maxW={280} />
        </g>,
      );
    case "car": {
      const col = tone ?? C.red;
      // variant "driver" (or a face name: tired, angry, shock, happy) draws a stick driver in the window
      const face = p.variant === "driver" ? "tired" : p.variant;
      const eyes = face === "shock" ? <g fill="#fff" stroke={ink} strokeWidth={2.5}><circle cx={40} cy={-106} r={4.5} /><circle cx={54} cy={-106} r={4.5} /></g> : <g fill={ink}><circle cx={40} cy={-106} r={3} /><circle cx={54} cy={-106} r={3} /></g>;
      const mouth = face === "happy" ? "M38,-96 Q47,-89 56,-96" : face === "angry" ? "M39,-94 L56,-97" : face === "shock" ? "" : "M40,-95 L55,-95";
      return G(
        <g>
          <path d="M-150,-30 L-150,-70 Q-146,-84 -120,-86 L-80,-88 L-40,-130 L60,-130 L100,-88 L140,-84 Q152,-80 152,-60 L152,-30 Z" fill={col} />
          <path d="M-30,-120 L-64,-90 L-6,-90 L-6,-120 Z M6,-120 L6,-90 L84,-90 L56,-120 Z" fill="#CFE0FF" strokeWidth={4} />
          {face && (
            <g strokeWidth={4}>
              <circle cx={44} cy={-104} r={16} fill={pal.dark ? pal.fill : "#fff"} />
              {eyes}
              {mouth ? <path d={mouth} fill="none" strokeWidth={3} /> : <ellipse cx={47} cy={-95} rx={3} ry={4} fill={ink} strokeWidth={0} />}
              {face === "angry" && <path d="M35,-116 L44,-111 M59,-116 L50,-111" strokeWidth={3} />}
              <path d="M6,-120 L6,-90 L84,-90 L56,-120 Z" fill="none" strokeWidth={4} />
            </g>
          )}
          <circle cx={-90} cy={-28} r={28} fill={ink} />
          <circle cx={90} cy={-28} r={28} fill={ink} />
          <circle cx={-90} cy={-28} r={10} fill={C.grey} strokeWidth={0} />
          <circle cx={90} cy={-28} r={10} fill={C.grey} strokeWidth={0} />
        </g>,
      );
    }
    case "bus":
      return G(
        <g>
          <rect x={-280} y={-230} width={560} height={196} rx={22} fill={tone ?? C.yellow} />
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x={-250 + i * 96} y={-206} width={74} height={60} rx={6} fill="#CFE0FF" strokeWidth={4} />
          ))}
          {/* variant "passengers": a stick head in every window (tired faces, one asleep) */}
          {p.variant === "passengers" &&
            [0, 1, 2, 3, 4].map((i) => (
              <g key={`h${i}`} strokeWidth={3}>
                <circle cx={-213 + i * 96} cy={-170} r={17} fill="#fff" />
                {i === 2 ? (
                  <path d={`M${-221 + i * 96},-173 q4,4 8,0 M${-209 + i * 96},-173 q4,4 8,0`} fill="none" />
                ) : (
                  <g fill={ink} stroke="none">
                    <circle cx={-219 + i * 96} cy={-173} r={2.6} />
                    <circle cx={-207 + i * 96} cy={-173} r={2.6} />
                  </g>
                )}
                <path d={`M${-219 + i * 96},-162 L${-207 + i * 96},-162`} />
                <rect x={-250 + i * 96} y={-206} width={74} height={60} rx={6} fill="none" strokeWidth={4} />
              </g>
            ))}
          <circle cx={-170} cy={-30} r={34} fill={ink} />
          <circle cx={170} cy={-30} r={34} fill={ink} />
          {p.text && <Txt x={0} y={-100} size={34} text={p.text} font={fonts.display} fill={ink} maxW={480} />}
        </g>,
      );
    case "tree":
      return p.variant === "round"
        ? G(
            <g>
              <path d="M0,0 L0,-120" strokeWidth={14} stroke="#7A5233" />
              <circle cx={0} cy={-190} r={90} fill={C.green} />
            </g>,
          )
        : G(
            <g>
              <path d="M0,0 L0,-60" strokeWidth={14} stroke="#7A5233" />
              <path d="M0,-330 L-90,-160 L-50,-160 L-110,-60 L110,-60 L50,-160 L90,-160 Z" fill={pal.dark ? "#1F4D37" : "#3E8E5C"} />
            </g>,
          );
    case "bed":
      return G(
        <g>
          <rect x={-200} y={-90} width={400} height={60} rx={8} fill={fill} />
          <path d="M-200,-30 L-200,0 M200,-30 L200,0" strokeWidth={8} />
          <rect x={-206} y={-180} width={24} height={150} rx={6} fill={shade} />
          <rect x={-180} y={-118} width={90} height={34} rx={14} fill="#fff" />
          <path d="M-90,-90 Q-60,-130 40,-120 Q140,-128 196,-96 L196,-80 L-90,-80 Z" fill={C.blue} />
        </g>,
      );
    case "alarm": {
      const shake = p.variant === "ring" ? 4 * Math.sin(t * 60) : 0;
      return (
        <g transform={`translate(${shake},0)`}>
          {G(
            <g>
              <rect x={-70} y={-80} width={140} height={80} rx={14} fill={shade} />
              <rect x={-58} y={-68} width={116} height={52} rx={6} fill="#14161C" strokeWidth={3} />
              <Txt x={0} y={-42} size={34} text={p.text ?? "5:40"} font={fonts.mono} weight={700} fill={C.red} />
              {p.variant === "ring" && <path d="M-90,-90 L-110,-110 M90,-90 L110,-110 M0,-96 L0,-122" stroke={C.red} strokeWidth={6} />}
            </g>,
          )}
        </g>
      );
    }
    case "phone":
      return G(
        <g>
          <rect x={-70} y={-280} width={140} height={280} rx={20} fill="#1D2330" />
          <rect x={-60} y={-262} width={120} height={244} rx={8} fill="#F4F7FF" strokeWidth={2} />
          {p.text && <Txt x={0} y={-140} size={20} text={p.text} font={fonts.body} weight={800} fill="#1D2330" maxW={110} />}
        </g>,
      );
    case "server": {
      const hot = p.variant === "hot";
      return G(
        <g>
          <rect x={-80} y={-340} width={160} height={340} rx={6} fill="#2A3040" />
          {Array.from({ length: 8 }).map((_, i) => (
            <g key={i}>
              <rect x={-66} y={-326 + i * 40} width={132} height={30} rx={3} fill="#3A4256" strokeWidth={3} />
              <circle cx={-48} cy={-311 + i * 40} r={5} fill={Math.floor(t * 6 + i * 1.7) % 3 ? (hot ? C.red : C.green) : "#222"} stroke="none" />
              <circle cx={-32} cy={-311 + i * 40} r={5} fill={Math.floor(t * 4 + i) % 2 ? C.yellow : "#222"} stroke="none" />
            </g>
          ))}
        </g>,
      );
    }
    case "fire": {
      const w = Math.sin(t * 9) * 6;
      const w2 = Math.cos(t * 7) * 6;
      return G(
        <g strokeWidth={4}>
          <path d={`M-60,0 Q-80,-60 -40,-100 Q-36,-60 -16,-60 Q-30,-120 ${10 + w},-170 Q10,-110 30,-90 Q40,-120 ${50 + w2},-130 Q90,-60 60,0 Z`} fill={C.orange} />
          <path d={`M-30,0 Q-40,-40 -16,-60 Q-6,-30 6,-34 Q0,-70 ${20 + w2},-96 Q40,-50 34,0 Z`} fill={C.yellow} />
        </g>,
      );
    }
    case "beanbag":
      return G(<path d="M-110,0 Q-130,-80 -60,-110 Q0,-130 50,-104 Q120,-80 110,0 Z" fill={tone ?? C.purple} />);
    case "pingpong":
      return G(
        <g>
          <rect x={-200} y={-110} width={400} height={18} fill={C.green} />
          <path d="M0,-110 L0,-140" strokeWidth={4} />
          <path d="M-170,-92 L-170,0 M170,-92 L170,0" strokeWidth={8} />
        </g>,
      );
    case "table": {
      const w = p.w ?? 700;
      return G(
        <g>
          <path d={`M${-w / 2 + 40},-96 L${-w / 2 + 40},0 M${w / 2 - 40},-96 L${w / 2 - 40},0`} strokeWidth={10} />
          <rect x={-w / 2} y={-118} width={w} height={24} rx={6} fill={tone ?? "#8A5A3B"} />
        </g>,
      );
    }
    case "podium":
      return G(
        <g>
          <path d="M-70,-190 L70,-190 L56,0 L-56,0 Z" fill={fill} />
          <rect x={-86} y={-206} width={172} height={22} rx={4} fill={shade} />
          <path d="M30,-206 L50,-250" strokeWidth={4} />
          <circle cx={52} cy={-256} r={7} fill={ink} />
          {p.text && <Txt x={0} y={-110} size={24} text={p.text} font={fonts.display} fill={C.blue} maxW={110} />}
        </g>,
      );
    case "stairs": {
      const n = p.count ?? 6;
      let d = "M0,0";
      for (let i = 0; i < n; i++) d += ` l0,-56 l90,0`;
      return G(
        <g>
          <path d={`${d} L${n * 90},0 Z`} fill={shade} />
          <path d={`M10,-120 ${Array.from({ length: n }).map((_, i) => `L${i * 90 + 60},${-(i + 1) * 56 - 110}`).join(" ")}`} fill="none" strokeWidth={6} />
        </g>,
      );
    }
    case "helicopter": {
      const r = Math.sin(t * 40) * 200;
      return G(
        <g>
          <path d={`M${-r},-176 L${r},-176`} strokeWidth={8} />
          <path d="M0,-176 L0,-150" strokeWidth={8} />
          <path d="M-110,-40 Q-140,-100 -80,-148 L60,-148 Q120,-140 130,-80 Q130,-40 80,-40 Z" fill={C.navy} />
          <path d="M-70,-136 L-40,-136 Q-20,-110 -24,-80 L-90,-80 Q-100,-110 -70,-136 Z" fill="#CFE0FF" strokeWidth={4} />
          <path d="M120,-110 L300,-120 L300,-100 L126,-80" fill={C.navy} />
          <path d="M300,-150 L300,-80" strokeWidth={6} />
          <path d="M-90,-40 L-110,0 M60,-40 L80,0 M-150,0 L130,0" strokeWidth={6} />
          {p.text && <Txt x={0} y={-104} size={26} text={p.text} font={fonts.display} fill={C.gold} />}
        </g>,
      );
    }
    case "sticky": {
      const col = tone ?? C.yellow;
      return G(
        <g transform={`rotate(${((x * 7) % 9) - 4})`}>
          <rect x={-70} y={-70} width={140} height={140} fill={col} strokeWidth={3} />
          {p.text && <Txt x={0} y={0} size={24} text={p.text} fill="#1D1D22" maxW={124} />}
        </g>,
      );
    }
    case "money":
      return G(
        <g>
          <path d="M-60,0 Q-90,-70 -30,-110 L-40,-130 L40,-130 L30,-110 Q90,-70 60,0 Z" fill="#9BCB6B" />
          <Txt x={0} y={-56} size={56} text={p.text ?? "$"} font={fonts.display} fill={C.greenDeep} />
        </g>,
      );
    case "bagels": {
      const n = p.count ?? 3;
      return G(
        <g>
          <ellipse cx={0} cy={-8} rx={110} ry={16} fill={fill} />
          {Array.from({ length: n }).map((_, i) => (
            <g key={i} strokeWidth={4}>
              <ellipse cx={-60 + i * 40} cy={-24 - (i % 2) * 10} rx={26} ry={14} fill="#D9A15B" />
              <ellipse cx={-60 + i * 40} cy={-26 - (i % 2) * 10} rx={7} ry={3} fill={fill} />
            </g>
          ))}
          {p.text && <Txt x={0} y={-76} size={26} text={p.text} fill={C.red} />}
        </g>,
      );
    }
    case "elevator":
      return G(
        <g>
          <rect x={-120} y={-330} width={240} height={330} fill={shade} />
          <rect x={-106} y={-300} width={104} height={300} fill={fill} />
          <rect x={2} y={-300} width={104} height={300} fill={fill} />
          <rect x={-40} y={-366} width={80} height={30} rx={4} fill="#14161C" strokeWidth={3} />
          <Txt x={0} y={-351} size={20} text={p.text ?? "4"} font={fonts.mono} weight={700} fill={C.red} />
        </g>,
      );
    case "couch":
      return G(
        <g>
          <rect x={-200} y={-150} width={400} height={80} rx={20} fill={tone ?? C.blue} />
          <rect x={-220} y={-100} width={440} height={70} rx={18} fill={tone ?? C.blue} />
          <path d="M-190,-30 L-190,0 M190,-30 L190,0" strokeWidth={8} />
        </g>,
      );
    case "umbrella":
      return G(
        <g>
          <path d="M0,0 L-20,-260" strokeWidth={8} />
          <path d="M-200,-230 Q-30,-370 170,-270 Q130,-262 100,-240 Q60,-262 20,-244 Q-30,-262 -80,-238 Q-130,-252 -200,-230 Z" fill={tone ?? C.red} />
        </g>,
      );
    case "palm":
      return G(
        <g>
          <path d="M0,0 Q-20,-150 30,-300" strokeWidth={18} stroke="#8A5A3B" fill="none" />
          <g fill={C.green} strokeWidth={4}>
            <path d="M30,-300 Q-60,-360 -130,-300 Q-60,-320 30,-300 Z" />
            <path d="M30,-300 Q120,-370 190,-300 Q120,-320 30,-300 Z" />
            <path d="M30,-300 Q-10,-400 -60,-410 Q0,-360 30,-300 Z" />
            <path d="M30,-300 Q90,-260 130,-200 Q70,-250 30,-300 Z" />
          </g>
        </g>,
      );
    case "suitcase":
      return G(
        <g>
          <path d="M-20,-150 L-20,-190 L20,-190 L20,-150" fill="none" />
          <rect x={-60} y={-150} width={120} height={140} rx={12} fill={tone ?? C.blue} />
          <circle cx={-36} cy={-6} r={8} fill={ink} />
          <circle cx={36} cy={-6} r={8} fill={ink} />
        </g>,
      );
    case "coffeeMachine":
      return G(
        <g>
          <rect x={-70} y={-220} width={140} height={220} rx={10} fill={shade} />
          <rect x={-50} y={-200} width={100} height={50} rx={4} fill="#14161C" strokeWidth={3} />
          {p.text && <Txt x={0} y={-175} size={14} text={p.text} font={fonts.mono} weight={700} fill={C.red} maxW={90} />}
          <rect x={-30} y={-130} width={60} height={20} fill={ink} />
          <path d="M-18,-60 L18,-60 L14,-20 L-14,-20 Z" fill="#fff" strokeWidth={4} />
        </g>,
      );
    case "trash":
      return G(
        <g>
          <path d="M-46,-110 L46,-110 L38,0 L-38,0 Z" fill={shade} />
          <path d="M-20,-90 L-16,-16 M0,-90 L0,-16 M20,-90 L16,-16" strokeWidth={4} />
          {p.variant === "fire" && (
            <path d={`M-40,-110 Q-50,-160 -20,-190 Q-10,-150 0,-150 Q-6,-200 ${20 + Math.sin(t * 8) * 6},-230 Q30,-170 40,-110 Z`} fill={C.orange} strokeWidth={4} />
          )}
        </g>,
      );
    case "house":
      return G(
        <g>
          <rect x={-200} y={-200} width={400} height={200} fill={fill} />
          <path d="M-240,-200 L0,-340 L240,-200 Z" fill={C.red} />
          <rect x={-150} y={-160} width={100} height={70} fill="#CFE0FF" strokeWidth={4} />
          <rect x={50} y={-160} width={100} height={70} fill="#CFE0FF" strokeWidth={4} />
          <rect x={-40} y={-110} width={80} height={110} fill={shade} />
        </g>,
      );
    case "raft": {
      const sink = p.variant === "sinking";
      return G(
        <g transform={sink ? "rotate(-14) translate(0,30)" : undefined}>
          {[-150, -90, -30, 30, 90, 150].map((dx) => (
            <rect key={dx} x={dx - 30} y={-40} width={60} height={40} rx={18} fill="#9C6B43" />
          ))}
          <path d="M-170,-24 L170,-24" strokeWidth={4} />
        </g>,
      );
    }
    case "campfire": {
      const w = Math.sin(t * 9) * 5;
      return G(
        <g>
          <path d="M-70,0 L60,-30 M-60,-30 L70,0" strokeWidth={14} stroke="#7A5233" />
          <path d={`M-40,-20 Q-50,-80 -10,-100 Q-6,-70 6,-70 Q0,-110 ${20 + w},-140 Q50,-80 40,-20 Z`} fill={C.orange} strokeWidth={4} />
        </g>,
      );
    }
    case "sign":
      return G(
        <g>
          <path d="M-60,0 L-60,-150 M60,0 L60,-150" strokeWidth={8} />
          <rect x={-140} y={-260} width={280} height={130} rx={8} fill={tone ?? C.paper} />
          <Txt x={0} y={-195} size={30} text={p.text ?? ""} font={fonts.display} fill={tone ? "#fff" : ink} maxW={250} />
        </g>,
      );
    case "cake":
      return G(
        <g>
          <rect x={-90} y={-80} width={180} height={80} rx={8} fill="#F7C6D9" />
          <path d="M-90,-60 Q-60,-44 -30,-60 Q0,-44 30,-60 Q60,-44 90,-60" fill="none" strokeWidth={4} />
          {[-40, 0, 40].map((cx) => (
            <g key={cx}>
              <path d={`M${cx},-80 L${cx},-112`} strokeWidth={6} stroke={C.blue} />
              <path d={`M${cx},-118 q-6,-10 0,-18 q6,8 0,18 Z`} fill={C.yellow} strokeWidth={2} />
            </g>
          ))}
          {p.text && <Txt x={0} y={-30} size={20} text={p.text} fill={ink} maxW={160} />}
        </g>,
      );
    case "window": {
      const night = p.variant === "night" || pal.dark;
      return G(
        <g>
          <rect x={-150} y={-110} width={300} height={220} fill={night ? "#0B1430" : "#D8E8FF"} />
          <path d="M-150,40 L-110,40 L-110,-10 L-60,-10 L-60,30 L-20,30 L-20,-40 L30,-40 L30,10 L80,10 L80,-20 L120,-20 L120,40 L150,40 L150,110 L-150,110 Z" fill={night ? "#1D2848" : "#B4C9E6"} strokeWidth={0} />
          {night && <circle cx={90} cy={-60} r={22} fill="#FFF3C4" strokeWidth={0} />}
          <path d="M0,-110 L0,110 M-150,0 L150,0" strokeWidth={5} />
          <rect x={-150} y={-110} width={300} height={220} fill="none" />
        </g>,
      );
    }
    case "exit":
      return G(
        <g>
          <rect x={-70} y={-28} width={140} height={56} rx={6} fill={C.green} />
          <Txt x={0} y={1} size={36} text="EXIT" font={fonts.display} fill="#fff" />
        </g>,
      );
    case "rope":
      return G(<path d="M-260,0 Q0,90 260,0" fill="none" strokeWidth={8} stroke="#B48A55" />);
    case "lamp":
      return G(
        <g>
          <path d="M0,0 L0,-260 M-40,0 L40,0" strokeWidth={8} />
          <path d="M-50,-260 L50,-260 L30,-330 L-30,-330 Z" fill={C.yellow} />
        </g>,
      );
    case "badge":
      return G(
        <g>
          <path d="M-60,-220 L0,-160 L60,-220" fill="none" stroke={C.blue} strokeWidth={12} />
          <rect x={-130} y={-170} width={260} height={340} rx={18} fill="#fff" strokeWidth={7} />
          <rect x={-130} y={-170} width={260} height={70} rx={18} fill={C.blue} strokeWidth={7} />
          <Txt x={0} y={-134} size={34} text="STAFF ID" font={fonts.display} fill="#fff" />
          <circle cx={0} cy={-20} r={52} fill={shade} strokeWidth={5} />
          <circle cx={-14} cy={-26} r={5} fill={ink} />
          <circle cx={14} cy={-26} r={5} fill={ink} />
          <path d="M-14,0 L14,0" strokeWidth={5} />
          <Txt x={0} y={80} size={30} text={p.text ?? "ANT #4471"} font={fonts.body} weight={900} fill={ink} maxW={220} />
          <rect x={-100} y={112} width={200} height={34} rx={6} fill={p.variant === "denied" ? C.red : C.green} strokeWidth={4} />
          <Txt x={0} y={129} size={20} text={p.variant === "denied" ? "EXPIRED: 2020" : "ACTIVE"} font={fonts.body} weight={900} fill="#fff" />
        </g>,
      );
    case "chandelier":
      return G(
        <g>
          <path d="M0,-60 L0,20" strokeWidth={4} />
          <path d="M-120,30 Q0,90 120,30" fill="none" strokeWidth={6} />
          {[-120, -60, 0, 60, 120].map((cx) => (
            <circle key={cx} cx={cx} cy={cx === 0 ? 60 : Math.abs(cx) === 60 ? 52 : 30} r={10} fill={C.yellow} strokeWidth={3} />
          ))}
        </g>,
      );
    case "speaker":
      return G(
        <g>
          <path d="M0,0 L0,-220" strokeWidth={8} />
          <path d="M-10,-240 L40,-270 L40,-180 L-10,-210 Z" fill={C.grey} />
          <path d="M60,-250 q16,25 0,50 M78,-262 q26,37 0,74" fill="none" strokeWidth={5} />
        </g>,
      );
    case "rug":
      return G(
        <g>
          <ellipse cx={0} cy={-6} rx={260} ry={26} fill={tone ?? C.red} />
          <ellipse cx={0} cy={-6} rx={200} ry={17} fill="none" stroke={C.gold} strokeWidth={5} strokeDasharray="14 10" />
        </g>,
      );
    case "binders": {
      // a leaning tower of binders, spines to the camera (ring holes, label slots)
      const n = p.count ?? 9;
      let yy = 0;
      const rows = Array.from({ length: n }).map((_, i) => {
        const h = 34 + ((i * 7) % 3) * 8;
        const w = 230 - ((i * 13) % 4) * 10;
        const dx = Math.sin(i * 2.1 + x * 0.01) * 12;
        yy -= h;
        const c = BINDERS[(i + Math.round(x / 97)) % BINDERS.length];
        const label = (i + Math.round(x / 50)) % 3 !== 0;
        return (
          <g key={i} transform={`translate(${dx},${yy}) rotate(${Math.sin(i * 1.7 + x) * 1.6})`}>
            <rect x={-w / 2} y={0} width={w} height={h} rx={5} fill={c} />
            <path d={`M${-w / 2 + 8},${h - 6} L${w / 2 - 8},${h - 6}`} stroke="#000" strokeOpacity={0.18} strokeWidth={4} />
            {label && <rect x={-w / 2 + 70} y={h * 0.25} width={w * 0.45} height={h * 0.5} rx={3} fill="#F6F2E7" strokeWidth={3} />}
            <circle cx={-w / 2 + 34} cy={h / 2} r={Math.min(9, h * 0.22)} fill={c === "#E9E1CC" ? "#C9BFA8" : "#E9E6DE"} strokeWidth={3} />
          </g>
        );
      });
      return G(<g strokeWidth={4.5}>{rows}</g>);
    }
    case "paperStack": {
      // a messy stack of paper and folders; the top sheet has lines on it
      const n = p.count ?? 12;
      let yy = 0;
      const rows = Array.from({ length: n }).map((_, i) => {
        const folder = (i * 5 + Math.round(x / 70)) % 3 === 0;
        const h = folder ? 20 : 12;
        const w = 250 - ((i * 11) % 5) * 8;
        const dx = Math.sin(i * 1.3 + x * 0.02) * 14;
        yy -= h;
        const c = folder ? FOLDERS[(i + 1) % 2 === 0 ? 1 : 3] : FOLDERS[i % 2 === 0 ? 0 : 2];
        return (
          <g key={i} transform={`translate(${dx},${yy}) rotate(${Math.sin(i * 2.3 + x) * 2.2})`}>
            {folder && <path d={`M${w / 2 - 70},0 L${w / 2 - 60},-9 L${w / 2 - 20},-9 L${w / 2 - 12},0 Z`} fill={c} strokeWidth={3} />}
            <rect x={-w / 2} y={0} width={w} height={h} rx={2} fill={c} />
            {!folder && i % 4 === 1 && <path d={`M${-w / 2 - 18},${h / 2} L${-w / 2 + 6},${h / 2}`} strokeWidth={10} stroke="#FBF8EF" />}
          </g>
        );
      });
      return G(
        <g strokeWidth={3.5}>
          {rows}
          <g transform={`translate(${Math.sin(n * 1.3 + x * 0.02) * 10},${yy})`}>
            <path d="M-100,-4 L96,-12 L104,-2 L-92,6 Z" fill="#FFFDF7" />
            <path d="M-70,-4 L60,-9 M-66,0 L30,-4" strokeWidth={2.5} opacity={0.6} />
          </g>
          {p.text && <Txt x={0} y={yy - 50} size={34} text={p.text} fill={C.red} />}
        </g>,
      );
    }
    case "cabinet": {
      const drawers = p.count ?? 4;
      const h = 380;
      const dh = h / drawers;
      return G(
        <g>
          <rect x={-90} y={-h} width={180} height={h} rx={6} fill={tone ?? "#8C95A3"} />
          <path d={`M90,${-h + 6} L106,${-h + 18} L106,-8 L90,0`} fill="#6E7685" />
          {Array.from({ length: drawers }).map((_, i) => (
            <g key={i}>
              <rect x={-76} y={-h + i * dh + 10} width={152} height={dh - 18} rx={4} fill={tone ? tone : "#9AA3B0"} strokeWidth={4} />
              <rect x={-30} y={-h + i * dh + 22} width={60} height={14} rx={3} fill="#F4F1E8" strokeWidth={3} />
              <path d={`M-22,${-h + i * dh + dh * 0.62} L22,${-h + i * dh + dh * 0.62}`} strokeWidth={7} />
            </g>
          ))}
          {p.text && <Txt x={0} y={-h - 30} size={30} text={p.text} fill={C.red} />}
        </g>,
      );
    }
    case "frontDesk": {
      const w = p.w ?? 1100;
      return <FrontDesk x={x} top={y} w={w * s} s={s * 1.6} ink={ink} sw={7} tone={tone} />;
    }
    case "ticketMachine": {
      const out = 10 + ((Math.floor(t * 2) % 3) * 6);
      return G(
        <g>
          <path d="M0,0 L0,-230 M-60,0 L60,0" strokeWidth={12} />
          <path d={`M-14,-262 L14,-262 L14,${-262 + out + 30} L-14,${-262 + out + 30} Z`} fill="#FFF1B8" strokeWidth={4} />
          <rect x={-70} y={-360} width={140} height={110} rx={30} fill={tone ?? C.red} />
          <rect x={-46} y={-336} width={92} height={36} rx={8} fill="#FFFDF5" strokeWidth={4} />
          <Txt x={0} y={-318} size={18} text={p.text ?? "TAKE A\nNUMBER"} font={fonts.body} weight={900} fill={ink} lh={1} maxW={84} />
          <rect x={-26} y={-268} width={52} height={12} rx={4} fill="#1D2330" strokeWidth={3} />
        </g>,
      );
    }
    case "queueSign": {
      const blinkOn = Math.floor(t * 1.5) % 2 === 0;
      return G(
        <g>
          <rect x={-200} y={-90} width={400} height={180} rx={14} fill="#1D2330" />
          <rect x={-180} y={-74} width={360} height={46} rx={6} fill="#2B3448" strokeWidth={3} />
          <Txt x={0} y={-50} size={30} text={p.variant ?? "NOW SERVING"} font={fonts.body} weight={900} fill="#FFFFFF" maxW={330} />
          <Txt x={0} y={30} size={84} text={p.text ?? "0047"} font={fonts.mono} weight={700} fill={blinkOn ? "#FF4B4B" : "#C23737"} maxW={340} />
        </g>,
      );
    }
    case "fridge":
      return G(
        <g>
          <rect x={-110} y={-430} width={220} height={430} rx={14} fill="#E8ECF1" />
          <path d="M-110,-270 L110,-270" />
          <path d="M84,-400 L84,-310 M84,-240 L84,-140" strokeWidth={10} />
          {p.text && (
            <g transform="rotate(-3)">
              <rect x={-86} y={-230} width={150} height={110} fill="#FFFDF5" strokeWidth={3.5} />
              <rect x={-20} y={-240} width={34} height={16} fill="#E5D9B6" strokeWidth={0} opacity={0.8} />
              <Txt x={-11} y={-175} size={24} text={p.text} fill={C.red} maxW={136} />
            </g>
          )}
        </g>,
      );
    case "flag":
      return <FlagOnPole code={p.variant ?? "white"} x={x} y={y} s={s} ink={ink} t={t} />;
    case "deskFlag":
      return (
        <g>
          <path d={`M${x - 26 * s},${y} L${x + 26 * s},${y} L${x + 18 * s},${y - 12 * s} L${x - 18 * s},${y - 12 * s} Z`} fill="#8A8F9C" stroke={ink} strokeWidth={3 * s} strokeLinejoin="round" />
          <FlagOnPole code={p.variant ?? "white"} x={x} y={y - 10 * s} s={s} ink={ink} t={t} pole={110} small />
        </g>
      );
    case "tv":
      return G(
        <g>
          <path d="M-70,0 L-30,-70 M70,0 L30,-70" strokeWidth={9} />
          <rect x={-270} y={-400} width={540} height={340} rx={18} fill="#1D2330" />
          <rect x={-248} y={-380} width={496} height={300} rx={6} fill={tone ?? "#2B4A7E"} strokeWidth={2} />
          <circle cx={-120} cy={-270} r={70} fill="#3F72E8" strokeWidth={3} />
          <path d="M-160,-300 q20,-16 40,-6 q14,10 30,0 M-170,-250 q30,10 50,-4 q20,-10 40,6" fill="none" stroke="#C9CFD8" strokeWidth={10} />
          {[0, 1, 2].map((i) => (
            <rect key={i} x={10} y={-330 + i * 40} width={200 - i * 50} height={20} rx={6} fill="#C9CFD8" strokeWidth={0} />
          ))}
          <rect x={-248} y={-170} width={496} height={62} fill={C.red} strokeWidth={0} />
          <rect x={-248} y={-170} width={110} height={62} fill="#1D2330" strokeWidth={0} />
          <Txt x={-193} y={-139} size={22} text="LIVE" font={fonts.body} weight={900} fill="#fff" maxW={90} />
          <Txt x={60} y={-139} size={30} text={p.text ?? "BREAKING NEWS"} font={fonts.body} weight={900} fill="#fff" maxW={360} />
        </g>,
      );
    case "tanker": {
      const wv = Math.sin(t * 1.6) * 4;
      return G(
        <g>
          <g transform={`translate(0,${wv}) rotate(${Math.sin(t * 1.1) * 0.8})`}>
            <path d="M-470,-70 L470,-70 L420,40 L-430,40 Z" fill={tone ?? "#8C2F2F"} />
            <path d="M-470,-70 L470,-70 L462,-52 L-466,-52 Z" fill="#2B2F3A" strokeWidth={3} />
            <path d="M-380,-86 L200,-86" strokeWidth={6} />
            {[-320, -200, -80, 40, 160].map((px) => (
              <rect key={px} x={px} y={-104} width={60} height={20} rx={4} fill="#D9DCE2" strokeWidth={3} />
            ))}
            <rect x={250} y={-230} width={150} height={160} rx={6} fill="#F1EEE6" />
            {[0, 1, 2].map((i) => (
              <rect key={i} x={266 + i * 42} y={-205} width={28} height={24} rx={3} fill="#2B4A7E" strokeWidth={2} />
            ))}
            <rect x={330} y={-300} width={46} height={74} fill="#2B2F3A" />
            <rect x={330} y={-300} width={46} height={18} fill={C.red} strokeWidth={3} />
            {p.text && <Txt x={-40} y={-10} size={44} text={p.text} font={fonts.display} fill="#fff" maxW={600} />}
          </g>
          <path
            d={`M-700,20 ${Array.from({ length: 15 }, (_, i) => `Q${-650 + i * 100},${0 + Math.sin(t * 2 + i) * 6} ${-600 + i * 100},20`).join(" ")} L800,120 L-700,120 Z`}
            fill="#3B6EA8"
            strokeWidth={4}
          />
        </g>,
      );
    }
    case "barrel":
      return G(
        <g>
          <rect x={-55} y={-160} width={110} height={160} rx={12} fill={tone ?? "#2F5DA8"} />
          <path d="M-55,-110 L55,-110 M-55,-50 L55,-50" strokeWidth={5} />
          <ellipse cx={0} cy={-160} rx={55} ry={12} fill={tone ?? "#4A78C4"} strokeWidth={5} />
          <Txt x={0} y={-80} size={34} text={p.text ?? "OIL"} font={fonts.display} fill="#fff" maxW={90} />
        </g>,
      );
    case "chip":
      return G(
        <g>
          {Array.from({ length: 6 }).map((_, i) => (
            <g key={i} strokeWidth={5}>
              <path d={`M${-75 + i * 30},-120 L${-75 + i * 30},-100 M${-75 + i * 30},100 L${-75 + i * 30},120 M-120,${-75 + i * 30} L-100,${-75 + i * 30} M100,${-75 + i * 30} L120,${-75 + i * 30}`} />
            </g>
          ))}
          <rect x={-100} y={-100} width={200} height={200} rx={16} fill="#2B2F3A" />
          <rect x={-56} y={-56} width={112} height={112} rx={8} fill={tone ?? "#E8B923"} strokeWidth={4} />
          <path d="M-36,-20 L36,-20 M-36,0 L36,0 M-36,20 L36,20 M-20,-36 L-20,36 M0,-36 L0,36 M20,-36 L20,36" stroke="#8A6A10" strokeWidth={3} />
          {p.text && <Txt x={0} y={150} size={36} text={p.text} font={fonts.display} fill={ink} maxW={300} />}
        </g>,
      );
    case "warhead":
      return G(
        <g>
          <path d="M-46,-60 L-90,0 L-46,-10 Z M46,-60 L90,0 L46,-10 Z" fill="#8A8F9C" />
          <rect x={-46} y={-360} width={92} height={350} rx={6} fill="#E8EAEE" />
          <path d="M-46,-360 Q-40,-460 0,-500 Q40,-460 46,-360 Z" fill={tone ?? "#3B4253"} />
          <rect x={-46} y={-300} width={92} height={26} fill={C.red} strokeWidth={4} />
          <circle cx={0} cy={-200} r={26} fill={C.yellow} strokeWidth={4} />
          <path d="M0,-200 L0,-222 M0,-200 L19,-189 M0,-200 L-19,-189" strokeWidth={6} />
          {p.text && <Txt x={0} y={-130} size={30} text={p.text} font={fonts.display} fill={ink} maxW={80} />}
        </g>,
      );
    case "globe": {
      const spin = ((t * 30) % 240) - 120;
      const id = `globe-${Math.round(x)}`;
      return G(
        <g>
          <path d="M-70,0 L70,0 L50,-24 L-50,-24 Z" fill="#8A6448" />
          <path d="M0,-24 L0,-60" strokeWidth={10} />
          <path d="M-130,-190 A130,130 0 0 0 40,-60" fill="none" strokeWidth={8} stroke="#B9A16A" />
          <clipPath id={id}>
            <circle cx={0} cy={-190} r={110} />
          </clipPath>
          <circle cx={0} cy={-190} r={110} fill="#3F72E8" />
          <g clipPath={`url(#${id})`} strokeWidth={0}>
            {[-240, 0, 240].map((o) => (
              <g key={o} transform={`translate(${spin + o},0)`} fill="#7BC47F">
                <path d="M-60,-250 q30,-20 60,0 q20,30 -10,60 q-30,10 -50,-20 Z" />
                <path d="M30,-170 q40,-10 50,20 q0,40 -30,60 q-30,-10 -20,-80 Z" />
                <path d="M-90,-150 q20,0 30,30 q-10,20 -30,10 Z" />
              </g>
            ))}
          </g>
          <circle cx={0} cy={-190} r={110} fill="none" strokeWidth={6} />
          <ellipse cx={0} cy={-190} rx={50} ry={110} fill="none" strokeWidth={2.5} opacity={0.5} />
          <path d="M-110,-190 L110,-190" strokeWidth={2.5} opacity={0.5} />
        </g>,
      );
    }
    case "gasPump":
      return G(
        <g>
          <rect x={-80} y={-330} width={160} height={330} rx={14} fill={tone ?? C.red} />
          <rect x={-58} y={-300} width={116} height={80} rx={6} fill="#1D2330" strokeWidth={4} />
          <Txt x={0} y={-260} size={40} text={p.text ?? "$4.99"} font={fonts.mono} weight={700} fill="#7CF2A0" maxW={104} />
          <rect x={-40} y={-190} width={80} height={60} rx={6} fill={fill} strokeWidth={4} />
          <path d="M80,-200 Q140,-200 140,-120 L140,-60" fill="none" strokeWidth={8} />
          <path d="M126,-60 L160,-60 L156,-30 L132,-30 Z" fill="#1D2330" strokeWidth={4} />
        </g>,
      );
    case "pylon":
      return G(
        <g fill="none" strokeWidth={6}>
          <path d="M-110,0 L-26,-520 L26,-520 L110,0 M-90,-120 L70,-240 M90,-120 L-70,-240 M-62,-240 L44,-380 M62,-240 L-44,-380 M-36,-400 L36,-400" />
          <path d="M-170,-440 L170,-440 M-130,-360 L130,-360" strokeWidth={9} />
          {[-160, 160, -120, 120].map((px, i) => (
            <path key={i} d={`M${px},${i < 2 ? -440 : -360} L${px},${(i < 2 ? -440 : -360) + 34}`} stroke={C.grey} strokeWidth={10} />
          ))}
          <path d="M-160,-406 Q-600,-330 -1100,-400 M160,-406 Q600,-330 1100,-400 M-120,-326 Q-600,-250 -1100,-320 M120,-326 Q600,-250 1100,-320" strokeWidth={3} opacity={0.8} />
        </g>,
      );
    case "toaster":
      return G(
        <g>
          <rect x={-60} y={-80} width={120} height={80} rx={18} fill="#C7CDD6" />
          <path d="M-36,-80 L-36,-92 M0,-80 L0,-92 M36,-80 L36,-92" strokeWidth={8} />
        </g>,
      );
    default:
      return null;
  }
};

export const PropView: React.FC<{ p: PropItem; frame: number }> = ({ p, frame }) => {
  const pal = usePalette();
  return <Prop p={p} pal={pal} frame={frame} />;
};

export const propLayer = (p: PropItem): "back" | "front" => p.layer ?? (BACK_LAYER.has(p.kind) ? "back" : "front");
