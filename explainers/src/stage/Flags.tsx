import React from "react";

// Simplified national flags (emblems and seals left out or reduced to a plain shape), drawn in a w x h
// box with the top-left corner at (0, 0). Codes: us cn ru ua eu de gb fr pl dk gl ve ir in tr br jp
// ussr white, and for BRICS za eg et ae id and the partners by bo kz cu my th ug uz ng vn.
// Saudi Arabia has no entry on purpose: its flag carries the shahada, which is not drawn as a
// simplified shape (a `flags` tile without a code shows a pending card instead).

/** An n-pointed star path (5 by default), `inner` = inner radius / outer radius. */
const starN = (cx: number, cy: number, r: number, n: number, rot = -90, inner = 0.4) => {
  const pts: string[] = [];
  for (let i = 0; i < 2 * n; i++) {
    const a = ((rot + (i * 180) / n) * Math.PI) / 180;
    const rr = i % 2 === 0 ? r : r * inner;
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(2)},${(cy + rr * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pts.join(" L")} Z`;
};
const star = (cx: number, cy: number, r: number, rot = -90) => starN(cx, cy, r, 5, rot, 0.4);

const stripesH = (w: number, h: number, colors: string[]) =>
  colors.map((c, i) => <rect key={i} x={0} y={(h * i) / colors.length} width={w} height={h / colors.length + 0.5} fill={c} />);
const stripesV = (w: number, h: number, colors: string[]) =>
  colors.map((c, i) => <rect key={i} x={(w * i) / colors.length} y={0} width={w / colors.length + 0.5} height={h} fill={c} />);
/** Horizontal stripes with relative heights ([1, 1, 2, 1, 1] for Thailand). */
const stripesW = (w: number, h: number, parts: [string, number][]) => {
  const total = parts.reduce((s, [, k]) => s + k, 0);
  let y = 0;
  return parts.map(([c, k], i) => {
    const r = <rect key={i} x={0} y={y} width={w} height={(h * k) / total + 0.5} fill={c} />;
    y += (h * k) / total;
    return r;
  });
};
/** A crescent opening to the right: an outer disc minus an offset disc (drawn in `bg`). */
const crescent = (cx: number, cy: number, r: number, fg: string, bg: string, off = 0.28) => (
  <g>
    <circle cx={cx} cy={cy} r={r} fill={fg} />
    <circle cx={cx + r * off} cy={cy} r={r * 0.86} fill={bg} />
  </g>
);

export const FLAG_CODES = ["us", "cn", "ru", "ua", "eu", "de", "gb", "fr", "pl", "dk", "gl", "ve", "ir", "in", "tr", "br", "jp", "ussr", "za", "eg", "et", "ae", "id", "by", "bo", "kz", "cu", "my", "th", "ug", "uz", "ng", "vn", "white"] as const;

/** South Africa's pall: the green Y from the hoist corners, white edges outside, gold inside, the black triangle. */
const SouthAfrica: React.FC<{ w: number; h: number }> = ({ w, h }) => {
  const x0 = w * 0.37;
  const y = h / 2;
  const L = Math.hypot(x0, y);
  // the black triangle: the fork of the Y shrunk inward by the green half-width plus the gold border
  const o = h / 10 + h / 15;
  const d1 = (o * L) / x0;
  const t = 1 - (2 * o * x0) / (L * h);
  const xb = (-o * h) / (2 * L) + t * x0;
  const arms = `M0,0 L${x0},${y} L${w},${y} M0,${h} L${x0},${y}`;
  return (
    <g>
      <rect width={w} height={y} fill="#E03C31" />
      <rect y={y} width={w} height={y} fill="#001489" />
      <path d={arms} stroke="#FFFFFF" strokeWidth={h / 3} fill="none" strokeLinejoin="miter" strokeMiterlimit={10} />
      <path d={`M0,0 L${x0},${y} L0,${h} Z`} fill="#FFB81C" />
      <path d={arms} stroke="#007749" strokeWidth={h / 5} fill="none" strokeLinejoin="miter" strokeMiterlimit={10} />
      <path d={`M0,${d1} L${xb},${y} L0,${h - d1} Z`} fill="#000000" />
    </g>
  );
};

export const FlagFace: React.FC<{ code: string; w: number; h: number }> = ({ code, w, h }) => {
  switch (code) {
    case "za":
      return <SouthAfrica w={w} h={h} />;
    case "eg": {
      // the Eagle of Saladin reduced to a gold shield with spread wings
      const cx = w / 2;
      const cy = h / 2;
      const s = h / 3;
      return (
        <g>
          {stripesH(w, h, ["#CE1126", "#FFFFFF", "#000000"])}
          <path d={`M${cx - s * 0.75},${cy - s * 0.2} Q${cx - s * 0.35},${cy - s * 0.42} ${cx - s * 0.12},${cy - s * 0.08} L${cx + s * 0.12},${cy - s * 0.08} Q${cx + s * 0.35},${cy - s * 0.42} ${cx + s * 0.75},${cy - s * 0.2} L${cx + s * 0.3},${cy + s * 0.3} L${cx - s * 0.3},${cy + s * 0.3} Z`} fill="#C09300" />
          <circle cx={cx} cy={cy - s * 0.28} r={s * 0.13} fill="#C09300" />
          <rect x={cx - s * 0.16} y={cy - s * 0.05} width={s * 0.32} height={s * 0.36} fill="#FFFFFF" stroke="#C09300" strokeWidth={Math.max(0.6, s * 0.05)} />
          <rect x={cx - s * 0.36} y={cy + s * 0.36} width={s * 0.72} height={s * 0.1} fill="#C09300" />
        </g>
      );
    }
    case "et": {
      const r = h * 0.25;
      return (
        <g>
          {stripesH(w, h, ["#078930", "#FCDD09", "#DA121A"])}
          <circle cx={w / 2} cy={h / 2} r={r} fill="#0F47AF" />
          <path d={starN(w / 2, h / 2, r * 0.72, 5, -90, 0.38)} fill="none" stroke="#FCDD09" strokeWidth={Math.max(0.8, r * 0.07)} strokeLinejoin="round" />
          {Array.from({ length: 5 }).map((_, i) => {
            const a = ((-54 + i * 72) * Math.PI) / 180;
            return <path key={i} d={`M${w / 2 + Math.cos(a) * r * 0.34},${h / 2 + Math.sin(a) * r * 0.34} L${w / 2 + Math.cos(a) * r * 0.86},${h / 2 + Math.sin(a) * r * 0.86}`} stroke="#FCDD09" strokeWidth={Math.max(0.6, r * 0.045)} />;
          })}
        </g>
      );
    }
    case "ae":
      return (
        <g>
          {stripesH(w, h, ["#00732F", "#FFFFFF", "#000000"])}
          <rect width={w / 4} height={h} fill="#FF0000" />
        </g>
      );
    case "id":
      return <g>{stripesH(w, h, ["#FF0000", "#FFFFFF"])}</g>;
    case "by": {
      // red over green, with the white-and-red ornament band at the hoist (a diamond chain)
      const bw = w * 0.11;
      const n = 6;
      return (
        <g>
          <rect width={w} height={(h * 2) / 3} fill="#C8313E" />
          <rect y={(h * 2) / 3} width={w} height={h / 3} fill="#4AA657" />
          <rect width={bw} height={h} fill="#FFFFFF" />
          {Array.from({ length: n }).map((_, i) => {
            const cy = (h * (i + 0.5)) / n;
            const dy = h / n / 2;
            return <path key={i} d={`M${bw / 2},${cy - dy * 0.85} L${bw * 0.88},${cy} L${bw / 2},${cy + dy * 0.85} L${bw * 0.12},${cy} Z`} fill="#C8313E" />;
          })}
        </g>
      );
    }
    case "bo":
      return <g>{stripesH(w, h, ["#D52B1E", "#F9E300", "#007934"])}</g>;
    case "kz": {
      // sky blue, the golden sun with rays, the eagle's wings under it, the ornament at the hoist
      const cx = w * 0.52;
      const cy = h * 0.42;
      const r = h * 0.14;
      return (
        <g>
          <rect width={w} height={h} fill="#00AFCA" />
          <circle cx={cx} cy={cy} r={r} fill="#FEC50C" />
          {Array.from({ length: 32 }).map((_, i) => {
            const a = (i * 360) / 32;
            const rad = (a * Math.PI) / 180;
            return <path key={i} d={`M${cx + Math.cos(rad) * r * 1.2},${cy + Math.sin(rad) * r * 1.2} L${cx + Math.cos(rad) * r * 1.65},${cy + Math.sin(rad) * r * 1.65}`} stroke="#FEC50C" strokeWidth={Math.max(0.5, r * 0.1)} />;
          })}
          <path d={`M${cx - r * 2.6},${cy + r * 2.0} Q${cx - r * 1.2},${cy + r * 1.3} ${cx},${cy + r * 2.4} Q${cx + r * 1.2},${cy + r * 1.3} ${cx + r * 2.6},${cy + r * 2.0} Q${cx + r * 1.2},${cy + r * 2.1} ${cx},${cy + r * 2.9} Q${cx - r * 1.2},${cy + r * 2.1} ${cx - r * 2.6},${cy + r * 2.0} Z`} fill="#FEC50C" />
          <rect x={w * 0.04} y={0} width={w * 0.05} height={h} fill="none" stroke="#FEC50C" strokeWidth={Math.max(0.5, w * 0.012)} strokeDasharray={`${h * 0.04} ${h * 0.03}`} />
        </g>
      );
    }
    case "cu": {
      const tx = (h * Math.sqrt(3)) / 2;
      return (
        <g>
          {stripesH(w, h, ["#002A8F", "#FFFFFF", "#002A8F", "#FFFFFF", "#002A8F"])}
          <path d={`M0,0 L${tx},${h / 2} L0,${h} Z`} fill="#CF142B" />
          <path d={star(tx / 3, h / 2, h * 0.13)} fill="#FFFFFF" />
        </g>
      );
    }
    case "my": {
      const stripes = Array.from({ length: 14 }, (_, i) => (i % 2 === 0 ? "#CC0001" : "#FFFFFF"));
      const ch = (h * 8) / 14;
      const cw = w / 2;
      return (
        <g>
          {stripesH(w, h, stripes)}
          <rect width={cw} height={ch} fill="#010066" />
          {crescent(cw * 0.36, ch / 2, ch * 0.36, "#FFCC00", "#010066", 0.3)}
          <path d={starN(cw * 0.68, ch / 2, ch * 0.27, 14, -90, 0.45)} fill="#FFCC00" />
        </g>
      );
    }
    case "th":
      return <g>{stripesW(w, h, [["#A51931", 1], ["#F4F5F8", 1], ["#2D2A4A", 2], ["#F4F5F8", 1], ["#A51931", 1]])}</g>;
    case "ug":
      return (
        <g>
          {stripesH(w, h, ["#000000", "#FCDC04", "#D90000", "#000000", "#FCDC04", "#D90000"])}
          <circle cx={w / 2} cy={h / 2} r={h * 0.22} fill="#FFFFFF" />
          <circle cx={w / 2} cy={h / 2} r={h * 0.22} fill="none" stroke="#000" strokeWidth={Math.max(0.4, h * 0.01)} opacity={0.4} />
        </g>
      );
    case "uz": {
      const band = h / 3;
      const fim = h / 40;
      return (
        <g>
          <rect width={w} height={band} fill="#0099B5" />
          <rect y={band} width={w} height={band} fill="#FFFFFF" />
          <rect y={2 * band} width={w} height={band} fill="#1EB53A" />
          <rect y={band - fim / 2} width={w} height={fim} fill="#CE1126" />
          <rect y={2 * band - fim / 2} width={w} height={fim} fill="#CE1126" />
          {crescent(band * 0.62, band / 2, band * 0.33, "#FFFFFF", "#0099B5", 0.32)}
          {/* twelve stars in rows of 3, 4 and 5, right-aligned */}
          {[0, 1, 2].map((row) =>
            Array.from({ length: row + 3 }).map((_, i) => <path key={`${row}-${i}`} d={star(band * 2.6 - band * 0.3 * (row + 2 - i), band * (0.22 + row * 0.28), band * 0.075)} fill="#FFFFFF" />),
          )}
        </g>
      );
    }
    case "ng":
      return <g>{stripesV(w, h, ["#008751", "#FFFFFF", "#008751"])}</g>;
    case "vn":
      return (
        <g>
          <rect width={w} height={h} fill="#DA251D" />
          <path d={star(w / 2, h / 2, h * 0.3)} fill="#FFFF00" />
        </g>
      );
    case "us": {
      const stripes = Array.from({ length: 13 }, (_, i) => (i % 2 === 0 ? "#B22234" : "#FFFFFF"));
      const cw = w * 0.42;
      const ch = (h * 7) / 13;
      return (
        <g>
          {stripesH(w, h, stripes)}
          <rect x={0} y={0} width={cw} height={ch} fill="#3C3B6E" />
          {Array.from({ length: 4 }).map((_, r) =>
            Array.from({ length: 5 }).map((__, c) => <circle key={`${r}-${c}`} cx={(cw * (c + 0.5 + (r % 2) * 0.25)) / 5.3} cy={(ch * (r + 0.6)) / 4.2} r={Math.max(1, h * 0.025)} fill="#fff" />),
          )}
        </g>
      );
    }
    case "cn":
      return (
        <g>
          <rect width={w} height={h} fill="#DE2910" />
          <path d={star(w * 0.17, h * 0.27, h * 0.16)} fill="#FFDE00" />
          {[
            [0.33, 0.1],
            [0.4, 0.2],
            [0.4, 0.35],
            [0.33, 0.45],
          ].map(([x, y], i) => (
            <path key={i} d={star(w * x, h * y, h * 0.055, -60 + i * 20)} fill="#FFDE00" />
          ))}
        </g>
      );
    case "ru":
      return <g>{stripesH(w, h, ["#FFFFFF", "#0039A6", "#D52B1E"])}</g>;
    case "ua":
      return <g>{stripesH(w, h, ["#0057B7", "#FFD700"])}</g>;
    case "eu":
      return (
        <g>
          <rect width={w} height={h} fill="#003399" />
          {Array.from({ length: 12 }).map((_, i) => {
            const a = (i * 30 * Math.PI) / 180;
            return <path key={i} d={star(w / 2 + Math.cos(a) * h * 0.33, h / 2 + Math.sin(a) * h * 0.33, h * 0.055)} fill="#FFCC00" />;
          })}
        </g>
      );
    case "de":
      return <g>{stripesH(w, h, ["#1D1D1D", "#DD0000", "#FFCE00"])}</g>;
    case "fr":
      return <g>{stripesV(w, h, ["#0055A4", "#FFFFFF", "#EF4135"])}</g>;
    case "pl":
      return <g>{stripesH(w, h, ["#FFFFFF", "#DC143C"])}</g>;
    case "gb":
      return (
        <g>
          <rect width={w} height={h} fill="#012169" />
          <path d={`M0,0 L${w},${h} M${w},0 L0,${h}`} stroke="#FFFFFF" strokeWidth={h * 0.2} />
          <path d={`M0,0 L${w},${h} M${w},0 L0,${h}`} stroke="#C8102E" strokeWidth={h * 0.07} />
          <path d={`M${w / 2},0 L${w / 2},${h} M0,${h / 2} L${w},${h / 2}`} stroke="#FFFFFF" strokeWidth={h * 0.32} />
          <path d={`M${w / 2},0 L${w / 2},${h} M0,${h / 2} L${w},${h / 2}`} stroke="#C8102E" strokeWidth={h * 0.18} />
        </g>
      );
    case "dk":
      return (
        <g>
          <rect width={w} height={h} fill="#C8102E" />
          <rect x={w * 0.32} y={0} width={w * 0.12} height={h} fill="#FFFFFF" />
          <rect x={0} y={h * 0.42} width={w} height={h * 0.16} fill="#FFFFFF" />
        </g>
      );
    case "gl":
      return (
        <g>
          {stripesH(w, h, ["#FFFFFF", "#C8102E"])}
          <path d={`M${w * 0.12},${h / 2} A${h * 0.3},${h * 0.3} 0 0 1 ${w * 0.12 + h * 0.6},${h / 2} Z`} fill="#C8102E" />
          <path d={`M${w * 0.12},${h / 2} A${h * 0.3},${h * 0.3} 0 0 0 ${w * 0.12 + h * 0.6},${h / 2} Z`} fill="#FFFFFF" />
        </g>
      );
    case "ve":
      return (
        <g>
          {stripesH(w, h, ["#FFCC00", "#00247D", "#CF142B"])}
          {Array.from({ length: 8 }).map((_, i) => {
            const a = ((200 + i * 20) * Math.PI) / 180;
            return <path key={i} d={star(w / 2 + Math.cos(a) * h * 0.26, h * 0.62 + Math.sin(a) * h * 0.26, h * 0.04)} fill="#FFFFFF" />;
          })}
        </g>
      );
    case "ir":
      return (
        <g>
          {stripesH(w, h, ["#239F40", "#FFFFFF", "#DA0000"])}
          <circle cx={w / 2} cy={h / 2} r={h * 0.09} fill="none" stroke="#DA0000" strokeWidth={Math.max(1, h * 0.03)} />
        </g>
      );
    case "in": {
      const r = h * 0.13;
      return (
        <g>
          {stripesH(w, h, ["#FF9933", "#FFFFFF", "#138808"])}
          <circle cx={w / 2} cy={h / 2} r={r} fill="none" stroke="#000080" strokeWidth={Math.max(1, h * 0.022)} />
          {/* the Ashoka Chakra's 24 spokes */}
          {Array.from({ length: 24 }).map((_, i) => {
            const a = (i * 15 * Math.PI) / 180;
            return <path key={i} d={`M${w / 2},${h / 2} L${w / 2 + Math.cos(a) * r},${h / 2 + Math.sin(a) * r}`} stroke="#000080" strokeWidth={Math.max(0.4, h * 0.007)} />;
          })}
          <circle cx={w / 2} cy={h / 2} r={r * 0.18} fill="#000080" />
        </g>
      );
    }
    case "tr":
      return (
        <g>
          <rect width={w} height={h} fill="#E30A17" />
          <circle cx={w * 0.38} cy={h / 2} r={h * 0.25} fill="#FFFFFF" />
          <circle cx={w * 0.42} cy={h / 2} r={h * 0.2} fill="#E30A17" />
          <path d={star(w * 0.56, h / 2, h * 0.11, 0)} fill="#FFFFFF" />
        </g>
      );
    case "br":
      return (
        <g>
          <rect width={w} height={h} fill="#009C3B" />
          <path d={`M${w * 0.08},${h / 2} L${w / 2},${h * 0.1} L${w * 0.92},${h / 2} L${w / 2},${h * 0.9} Z`} fill="#FFDF00" />
          <circle cx={w / 2} cy={h / 2} r={h * 0.22} fill="#002776" />
          {/* the white motto band and a scatter of stars (the motto's letters left out) */}
          <clipPath id={`brdisc-${Math.round(w)}x${Math.round(h)}`}>
            <circle cx={w / 2} cy={h / 2} r={h * 0.22} />
          </clipPath>
          <g clipPath={`url(#brdisc-${Math.round(w)}x${Math.round(h)})`}>
            <path d={`M${w / 2 - h * 0.3},${h * 0.47} Q${w / 2},${h * 0.36} ${w / 2 + h * 0.3},${h * 0.53}`} stroke="#FFFFFF" strokeWidth={h * 0.05} fill="none" />
            {[
              [-0.1, 0.58],
              [-0.04, 0.63],
              [0.03, 0.6],
              [0.09, 0.66],
              [0.0, 0.69],
              [-0.12, 0.66],
              [0.12, 0.58],
              [0.06, 0.54],
            ].map(([dx, y], i) => (
              <path key={i} d={star(w / 2 + dx * h, h * y, h * (i % 3 === 0 ? 0.018 : 0.012))} fill="#FFFFFF" />
            ))}
          </g>
        </g>
      );
    case "jp":
      return (
        <g>
          <rect width={w} height={h} fill="#FFFFFF" />
          <circle cx={w / 2} cy={h / 2} r={h * 0.3} fill="#BC002D" />
        </g>
      );
    case "ussr":
      return (
        <g>
          <rect width={w} height={h} fill="#CC0000" />
          <path d={star(w * 0.18, h * 0.16, h * 0.07)} fill="none" stroke="#FFD700" strokeWidth={Math.max(1, h * 0.02)} />
          <path d={`M${w * 0.1},${h * 0.42} Q${w * 0.1},${h * 0.26} ${w * 0.22},${h * 0.26}`} fill="none" stroke="#FFD700" strokeWidth={Math.max(1.5, h * 0.035)} strokeLinecap="round" />
          <path d={`M${w * 0.12},${h * 0.26} L${w * 0.24},${h * 0.42}`} stroke="#FFD700" strokeWidth={Math.max(1.5, h * 0.035)} strokeLinecap="round" />
        </g>
      );
    case "white":
    default:
      return <rect width={w} height={h} fill="#FAFAF5" />;
  }
};

/** A flag on a pole. (x, y) = foot of the pole; `t` (seconds) makes the cloth ripple. */
export const FlagOnPole: React.FC<{ code: string; x: number; y: number; s: number; ink: string; t: number; pole?: number; small?: boolean }> = ({ code, x, y, s, ink, t, pole = 380, small }) => {
  const fw = (small ? 66 : 190) * s;
  const fh = (small ? 44 : 126) * s;
  const top = y - pole * s;
  const skew = Math.sin(t * 2.4 + x * 0.01) * 3;
  const id = `flag-${code}-${Math.round(x)}-${Math.round(y)}`;
  return (
    <g>
      <path d={`M${x},${y} L${x},${top - 6 * s}`} stroke={ink} strokeWidth={Math.max(3, 7 * s)} strokeLinecap="round" />
      <circle cx={x} cy={top - 8 * s} r={Math.max(3, 8 * s)} fill="#E8C35A" stroke={ink} strokeWidth={Math.max(1.5, 3 * s)} />
      <g transform={`translate(${x + 3 * s},${top}) skewY(${skew})`}>
        <clipPath id={id}>
          <rect width={fw} height={fh} rx={3 * s} />
        </clipPath>
        <g clipPath={`url(#${id})`}>
          <FlagFace code={code} w={fw} h={fh} />
          {/* folds */}
          <rect x={fw * 0.3} y={0} width={fw * 0.12} height={fh} fill="#000" opacity={0.08} />
          <rect x={fw * 0.68} y={0} width={fw * 0.1} height={fh} fill="#fff" opacity={0.1} />
        </g>
        <rect width={fw} height={fh} rx={3 * s} fill="none" stroke={ink} strokeWidth={Math.max(1.5, 4 * s)} />
      </g>
    </g>
  );
};
