import React from "react";
import type { SetId } from "../types";
import { C, fonts, GROUND, HEIGHT, WIDTH } from "../theme";
import { usePalette } from "./palette";

// Backgrounds: faint line art behind the action. Everything uses the palette's `line` colors so the
// stick figures (ink) always read first.

const Floor: React.FC<{ color: string; fill?: string }> = ({ color, fill }) => (
  <g>
    {fill && <rect x={0} y={GROUND} width={WIDTH} height={HEIGHT - GROUND} fill={fill} />}
    <path d={`M0,${GROUND} L${WIDTH},${GROUND}`} stroke={color} strokeWidth={6} />
  </g>
);

const Skyline: React.FC<{ y: number; color: string; fill: string; scale?: number }> = ({ y, color, fill, scale = 1 }) => {
  const blocks = [
    [0, 160],
    [110, 230],
    [190, 140],
    [300, 300],
    [400, 200],
    [520, 260],
    [640, 170],
    [730, 340],
    [850, 210],
    [980, 280],
    [1100, 150],
    [1210, 320],
    [1330, 190],
    [1450, 250],
    [1580, 160],
    [1690, 290],
    [1800, 200],
  ];
  return (
    <g stroke={color} strokeWidth={4} fill={fill}>
      {blocks.map(([x, h], i) => (
        <rect key={i} x={x} y={y - h * scale} width={(i % 3 === 1 ? 120 : 100) * 1} height={h * scale} />
      ))}
    </g>
  );
};

const DeskSilhouette: React.FC<{ x: number; y: number; s: number; color: string; fill: string; person?: boolean }> = ({ x, y, s, color, fill, person = true }) => (
  <g transform={`translate(${x},${y}) scale(${s})`} stroke={color} strokeWidth={6} fill={fill} strokeLinecap="round">
    <rect x={-70} y={-84} width={140} height={12} />
    <path d="M-60,-72 L-60,0 M60,-72 L60,0" />
    <rect x={-30} y={-150} width={70} height={54} rx={4} />
    <path d="M5,-96 L5,-84" />
    {person && (
      <g fill="none">
        <circle cx={-90} cy={-178} r={24} fill={fill} />
        <path d="M-90,-154 L-96,-70 M-96,-70 L-40,-70 L-40,0 M-92,-130 L-30,-100" />
      </g>
    )}
  </g>
);

export const SetView: React.FC<{ set: SetId; text?: string }> = ({ set, text }) => {
  const pal = usePalette();
  const L = pal.line;
  const LS = pal.lineSoft;
  const bg = pal.bg;
  const sw = 5;
  const common = { stroke: L, strokeWidth: sw, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

  switch (set) {
    case "blank":
      return <Floor color={L} />;
    case "office":
      return (
        <g {...common}>
          <path d={`M0,${GROUND - 30} L${WIDTH},${GROUND - 30}`} stroke={LS} strokeWidth={4} />
          <rect x={150} y={180} width={340} height={260} fill={LS} />
          <path d="M320,180 L320,440 M150,310 L490,310" />
          <rect x={1460} y={210} width={170} height={210} />
          <path d="M1480,390 L1520,330 L1560,370 L1600,300" />
          <path d="M760,0 L760,60 M1160,0 L1160,60" stroke={LS} />
          <path d="M700,60 L820,60 M1100,60 L1220,60" strokeWidth={10} stroke={LS} />
          <Floor color={L} />
        </g>
      );
    case "openOffice":
      return (
        <g>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <path key={i} d={`M${120 + i * 240},0 L${120 + i * 240},50 M${60 + i * 240},50 L${180 + i * 240},50`} stroke={LS} strokeWidth={8} />
          ))}
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <DeskSilhouette key={`a${i}`} x={160 + i * 270} y={560} s={0.62} color={LS} fill={bg} person={i % 3 !== 1} />
          ))}
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <DeskSilhouette key={`b${i}`} x={290 + i * 280} y={700} s={0.8} color={L} fill={bg} person={i % 2 === 0} />
          ))}
          <Floor color={L} />
        </g>
      );
    case "cubicles":
      return (
        <g {...common}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <g key={i}>
              <rect x={40 + i * 320} y={520} width={300} height={GROUND - 520} fill={LS} />
              <path d={`M${40 + i * 320},560 L${340 + i * 320},560`} stroke={L} />
            </g>
          ))}
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path key={`l${i}`} d={`M${160 + i * 320},0 L${160 + i * 320},40 M${110 + i * 320},40 L${210 + i * 320},40`} stroke={LS} strokeWidth={8} />
          ))}
          <Floor color={L} />
        </g>
      );
    case "meeting":
      return (
        <g {...common}>
          <rect x={560} y={110} width={800} height={430} rx={10} fill={pal.dark ? "#0E1015" : "#FBFAF6"} stroke={L} strokeWidth={8} />
          {text && (
            <text x={960} y={300} textAnchor="middle" fontFamily={fonts.display} fontSize={74} fill={L} stroke="none" dominantBaseline="middle">
              {text}
            </text>
          )}
          <path d="M960,540 L960,600" />
          <rect x={120} y={200} width={220} height={280} />
          <path d="M160,250 L300,250 M160,300 L280,300 M160,350 L300,350 M160,400 L250,400" stroke={LS} />
          <rect x={1580} y={200} width={220} height={280} />
          <path d="M1610,440 L1660,360 L1710,400 L1770,280" />
          <Floor color={L} />
        </g>
      );
    case "home":
      return (
        <g {...common}>
          <rect x={1260} y={170} width={420} height={330} fill={LS} />
          <path d="M1470,170 L1470,500 M1260,335 L1680,335" />
          <path d="M1220,150 Q1240,330 1210,520 M1720,150 Q1700,330 1730,520" strokeWidth={10} />
          <path d="M1200,150 L1740,150" strokeWidth={8} />
          <rect x={260} y={240} width={180} height={140} />
          <circle cx={350} cy={300} r={36} />
          <path d={`M120,${GROUND} L120,560 M80,560 L160,560 L140,500 L100,500 Z`} />
          <Floor color={L} />
        </g>
      );
    case "bedroom":
      return (
        <g {...common}>
          <rect x={1230} y={160} width={360} height={300} fill={pal.dark ? "#0B1430" : LS} />
          <path d="M1410,160 L1410,460 M1230,310 L1590,310" />
          <circle cx={1520} cy={230} r={26} fill={pal.dark ? "#FFF3C4" : "none"} stroke={pal.dark ? "none" : L} />
          <rect x={300} y={240} width={160} height={200} />
          <Floor color={L} />
        </g>
      );
    case "lobby":
      return (
        <g {...common}>
          <rect x={560} y={120} width={800} height={200} rx={12} stroke={L} fill={LS} />
          <text x={960} y={224} textAnchor="middle" fontFamily={fonts.display} fontSize={110} fill={L} stroke="none" dominantBaseline="middle">
            {text === undefined ? "HQ" : text}
          </text>
          {[180, 420].map((x) => (
            <g key={x}>
              <rect x={x} y={360} width={190} height={GROUND - 360} />
              <path d={`M${x + 95},360 L${x + 95},${GROUND}`} />
            </g>
          ))}
          {[1520, 1740].map((x) => (
            <path key={x} d={`M${x},${GROUND} L${x},430 M${x - 50},430 L${x + 50},430`} stroke={LS} strokeWidth={10} />
          ))}
          <Floor color={L} />
        </g>
      );
    case "street":
      return (
        <g {...common}>
          <Skyline y={GROUND - 60} color={LS} fill={bg} scale={1.6} />
          <path d={`M0,${GROUND - 60} L${WIDTH},${GROUND - 60}`} stroke={L} />
          <Floor color={L} />
        </g>
      );
    case "road":
      return (
        <g {...common}>
          <Skyline y={560} color={LS} fill={bg} scale={1.2} />
          <path d={`M0,600 L${WIDTH},600`} stroke={L} />
          {Array.from({ length: 12 }).map((_, i) => (
            <path key={i} d={`M${i * 170},720 L${i * 170 + 90},720`} stroke={L} strokeWidth={8} />
          ))}
          <Floor color={L} />
        </g>
      );
    case "stairwell":
      return (
        <g {...common}>
          <path d={`M0,${GROUND} ${Array.from({ length: 9 }).map((_, i) => `L${i * 110},${GROUND - i * 60} L${(i + 1) * 110},${GROUND - i * 60}`).join(" ")}`} stroke={LS} strokeWidth={8} />
          <path d="M1100,600 L1100,120 L1900,120" stroke={LS} strokeWidth={8} />
          <path d={`M60,${GROUND - 120} L1000,${GROUND - 640}`} stroke={L} strokeWidth={8} />
          <rect x={1130} y={120} width={150} height={60} rx={6} fill={pal.dark ? "#1D5A3A" : "#CFEBD9"} stroke={L} />
          <text x={1205} y={152} textAnchor="middle" fontFamily={fonts.display} fontSize={40} fill={pal.dark ? "#7FE0A8" : C.green} stroke="none" dominantBaseline="middle">
            EXIT
          </text>
          <Floor color={L} />
        </g>
      );
    case "serverRoom":
      return (
        <g {...common}>
          {Array.from({ length: 9 }).map((_, i) => (
            <g key={i}>
              <rect x={60 + i * 210} y={300} width={150} height={GROUND - 300} fill={LS} />
              {Array.from({ length: 6 }).map((__, j) => (
                <path key={j} d={`M${80 + i * 210},${340 + j * 70} L${190 + i * 210},${340 + j * 70}`} />
              ))}
            </g>
          ))}
          <Floor color={L} />
        </g>
      );
    case "forest":
      return (
        <g {...common}>
          <path d="M0,560 L300,300 L520,480 L800,240 L1100,500 L1380,280 L1700,520 L1920,380" stroke={LS} strokeWidth={8} />
          {[80, 260, 470, 1380, 1580, 1800].map((x, i) => (
            <path key={x} d={`M${x},${GROUND} L${x},${GROUND - 40} M${x},${GROUND - 300 - (i % 2) * 60} L${x - 80},${GROUND - 40} L${x + 80},${GROUND - 40} Z`} stroke={L} fill={LS} />
          ))}
          <Floor color={L} />
        </g>
      );
    case "beach":
      return (
        <g {...common}>
          <circle cx={1200} cy={300} r={90} stroke={C.yellowDeep} fill={pal.dark ? "#4a4020" : "#FFF1B8"} />
          <path d={`M0,600 L${WIDTH},600`} stroke={L} strokeWidth={6} />
          {Array.from({ length: 10 }).map((_, i) => (
            <path key={i} d={`M${60 + i * 200},660 q30,-20 60,0 q30,20 60,0`} stroke={LS} />
          ))}
          <rect x={0} y={GROUND} width={WIDTH} height={HEIGHT - GROUND} fill={pal.dark ? "#2a2618" : "#F3E3BC"} stroke="none" />
          <Floor color={L} />
        </g>
      );
    case "cafeteria":
      return (
        <g {...common}>
          <rect x={120} y={140} width={520} height={200} rx={8} />
          <text x={380} y={196} textAnchor="middle" fontFamily={fonts.display} fontSize={56} fill={L} stroke="none" dominantBaseline="middle">
            {text === undefined ? "CAFETERIA" : text}
          </text>
          <path d="M170,250 L590,250 M170,295 L520,295" stroke={LS} />
          <rect x={60} y={560} width={720} height={GROUND - 560} fill={LS} />
          {[1100, 1500].map((x) => (
            <path key={x} d={`M${x - 140},640 L${x + 140},640 M${x - 110},640 L${x - 110},${GROUND} M${x + 110},640 L${x + 110},${GROUND}`} />
          ))}
          <Floor color={L} />
        </g>
      );
    case "hallway":
      return (
        <g {...common}>
          {[150, 620, 1090, 1560].map((x, i) => (
            <g key={x}>
              <rect x={x} y={GROUND - 300} width={200} height={300} fill={LS} />
              <rect x={x + 40} y={GROUND - 270} width={120} height={36} rx={4} />
              <circle cx={x + 170} cy={GROUND - 150} r={6} fill={L} />
              {i === 1 && text && (
                <text x={x + 100} y={GROUND - 251} textAnchor="middle" fontFamily={fonts.body} fontWeight={800} fontSize={20} fill={L} stroke="none" dominantBaseline="middle">
                  {text}
                </text>
              )}
            </g>
          ))}
          {[380, 860, 1330].map((x) => (
            <path key={x} d={`M${x},0 L${x},50 M${x - 70},50 L${x + 70},50`} stroke={LS} strokeWidth={8} />
          ))}
          <Floor color={L} />
        </g>
      );
    case "ballroom":
      return (
        <g {...common}>
          <path d="M0,0 Q120,300 60,700 M1920,0 Q1800,300 1860,700" stroke={C.red} strokeOpacity={0.35} strokeWidth={30} />
          {[480, 960, 1440].map((x) => (
            <g key={x}>
              <path d={`M${x},0 L${x},80`} />
              <path d={`M${x - 100},100 Q${x},150 ${x + 100},100`} />
              {[-100, -50, 0, 50, 100].map((dx) => (
                <circle key={dx} cx={x + dx} cy={dx === 0 ? 128 : Math.abs(dx) === 50 ? 122 : 100} r={8} fill={LS} />
              ))}
            </g>
          ))}
          <rect x={560} y={240} width={800} height={300} rx={10} fill={LS} />
          {text && (
            <text x={960} y={390} textAnchor="middle" fontFamily={fonts.display} fontSize={64} fill={L} stroke="none" dominantBaseline="middle">
              {text}
            </text>
          )}
          <Floor color={L} />
        </g>
      );
    case "startup": {
      // the early office: brick wall, string lights, a hand-written sign, a big window with plants
      const bricks: React.ReactNode[] = [];
      for (let r = 0; r < 11; r++) {
        for (let c = 0; c < 8; c++) {
          const x = 70 + c * 86 + (r % 2 ? 43 : 0);
          if (x > 740) continue;
          bricks.push(<rect key={`${r}-${c}`} x={x} y={130 + r * 40} width={78} height={32} rx={3} fill={LS} stroke="none" />);
        }
      }
      const bulbs = Array.from({ length: 15 }, (_, i) => {
        const x = 40 + i * 130;
        const t = (x % 960) / 960;
        const y = 70 + Math.sin(t * Math.PI) * 60;
        return <circle key={i} cx={x} cy={y + 14} r={9} fill={[C.yellow, C.orange, C.red, C.green][i % 4]} stroke="none" opacity={pal.dark ? 0.9 : 0.55} />;
      });
      return (
        <g {...common}>
          {bricks}
          <path d="M0,70 Q480,130 960,70 Q1440,130 1920,70" stroke={LS} strokeWidth={4} />
          {bulbs}
          <text x={420} y={200} textAnchor="middle" fontFamily={fonts.marker} fontSize={52} fill={L} stroke="none" transform="rotate(-4 420 200)">
            {text ?? "SHIP IT!"}
          </text>
          <rect x={1240} y={180} width={460} height={330} fill={pal.dark ? "#0B1430" : LS} />
          <path d="M1470,180 L1470,510 M1240,345 L1700,345" />
          <path d={`M1300,510 q-20,-60 10,-90 M1330,510 q10,-70 40,-80 M1610,510 q-10,-60 -40,-80 M1640,510 q20,-50 0,-90`} stroke={pal.dark ? "#2E5E45" : "#9CC9AE"} strokeWidth={8} />
          <path d={`M0,${GROUND - 30} L${WIDTH},${GROUND - 30}`} stroke={LS} strokeWidth={4} />
          <Floor color={L} />
        </g>
      );
    }
    case "rooftop":
      return (
        <g {...common}>
          <Skyline y={GROUND - 120} color={LS} fill={bg} scale={1.3} />
          <path d={`M0,${GROUND - 120} L${WIDTH},${GROUND - 120}`} stroke={L} />
          {Array.from({ length: 20 }).map((_, i) => (
            <path key={i} d={`M${i * 100},${GROUND - 120} L${i * 100},${GROUND - 60}`} stroke={L} />
          ))}
          <path d={`M0,${GROUND - 60} L${WIDTH},${GROUND - 60}`} stroke={L} />
          <Floor color={L} />
        </g>
      );
    default:
      return <Floor color={L} />;
  }
};
