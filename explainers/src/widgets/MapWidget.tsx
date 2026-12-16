import { geoCentroid, geoGraticule10, geoNaturalEarth1, geoPath, type GeoProjection } from "d3-geo";
import type { MultiPoint } from "geojson";
import React, { useMemo } from "react";
import { interpolate, spring } from "remotion";
import { COUNTRIES, expandNames, focusBox } from "../map/world";
import { type Layout, useLayout } from "../lib/layout";
import { alpha, C, EXTRA_TONES, fonts, mix, T, toneColor } from "../theme";
import type { LonLat, MapWidget } from "../types";

// The world map widget: a dark "monitor" ocean, light land, spheres of influence filled in one after
// another, pins and arrows. It can fly from one view to another during the first second of the beat.

const OCEAN = ["#22324F", "#121B2E"];
const LAND = "#C9CFD8";
const BORDER = "#5D6880";
const INK = "#121826";
const CREAM = "#FFF6DE";

const ease = (x: number) => 1 - Math.pow(1 - x, 3);
const spr = (f: number, at: number) => (f < at ? 0 : spring({ frame: f - at, fps: 30, config: { stiffness: 180, damping: 16, mass: 0.7 } }));

/** Map tones: the episode's named tones plus a few map-only ones. */
const termTone = (t: string | undefined) =>
  t === "blue" || t === "cyan" ? T.blue : t === "red" || t === "bad" ? T.red : t === "gold" ? T.gold : t === "violet" || t === "purple" ? T.violet : t === "yellow" ? T.yellow : t === "teal" || t === "green" || t === "good" ? T.teal : t === "white" ? T.white : t === "slate" || t === "grey" ? T.line : (EXTRA_TONES[t ?? ""] ?? T.accent);
const mapTone = (t: string | undefined) =>
  t === "violet" ? "#8FA8F0" : t === "yellow" ? "#F5D547" : t === "teal" ? "#2BB3A3" : t === "orange" ? C.orange : toneColor(t);

/** Where the focus box is fitted: the landscape frame minus margins (the caption strip at the bottom),
 * or the widget stage of a vertical Short (the map itself still fills the whole frame). */
const extentOf = (L: Layout): [[number, number], [number, number]] =>
  L.vertical
    ? [
        [L.stage.x, L.stage.y + 40],
        [L.stage.x + L.stage.w, L.stage.y + L.stage.h - 20],
      ]
    : [
        [90, 70],
        [L.W - 90, L.H - 150],
      ];

/** Fit a Natural Earth projection to a [w, s, e, n] box inside the frame (with a margin). */
const fitTo = (box: [number, number, number, number], center: number, extent: [[number, number], [number, number]]): { scale: number; translate: [number, number] } => {
  const [w, s, e, n] = box;
  const pts: [number, number][] = [];
  for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) pts.push([w + ((e - w) * i) / 4, s + ((n - s) * j) / 4]);
  const mp: MultiPoint = { type: "MultiPoint", coordinates: pts };
  const p = geoNaturalEarth1().rotate([-center, 0]).fitExtent(extent, mp);
  return { scale: p.scale(), translate: p.translate() as [number, number] };
};

const projectionAt = (a: ReturnType<typeof fitTo>, b: ReturnType<typeof fitTo>, k: number, center = 0): GeoProjection => {
  // fly: interpolate the scale geometrically and the translation linearly
  const scale = a.scale * Math.pow(b.scale / a.scale, k);
  const translate: [number, number] = [a.translate[0] + (b.translate[0] - a.translate[0]) * k, a.translate[1] + (b.translate[1] - a.translate[1]) * k];
  return geoNaturalEarth1().rotate([-center, 0]).scale(scale).translate(translate);
};

const Label: React.FC<{ x: number; y: number; text: string; size: number; color: string; p: number; terminal?: boolean }> = ({ x, y, text, size, color, p, terminal }) => (
  <text
    x={x}
    y={y}
    textAnchor="middle"
    dominantBaseline="middle"
    fontFamily={terminal ? fonts.mono : fonts.round}
    fontWeight={terminal ? 700 : 900}
    fontSize={size}
    fill={color}
    stroke={terminal ? "#000" : INK}
    strokeWidth={size * 0.16}
    paintOrder="stroke fill"
    strokeLinejoin="round"
    opacity={Math.min(1, p * 2)}
    transform={`translate(${x},${y}) scale(${0.7 + 0.3 * p}) translate(${-x},${-y})`}
    style={{ letterSpacing: size * 0.03 }}
  >
    {text.split("\n").map((l, i, all) => (
      <tspan key={i} x={x} dy={i === 0 ? (-(all.length - 1) * size * 1.02) / 2 : size * 1.02}>
        {l}
      </tspan>
    ))}
  </text>
);

export const MapView: React.FC<{ w: MapWidget; bt: number; bd: number; terminal?: boolean }> = ({ w, bt, bd, terminal = false }) => {
  const L = useLayout();
  const { W: WIDTH, H: HEIGHT } = L;
  const center = w.center ?? 0;
  const extent = extentOf(L);
  const ek = extent.flat().join(",");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const to = useMemo(() => fitTo(focusBox(w.focus), center, extent), [w.focus, center, ek]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const from = useMemo(() => (w.from ? fitTo(focusBox(w.from), center, extent) : to), [w.from, to, center, ek]);
  const tone = terminal ? termTone : mapTone;
  const LANDc = terminal ? mix(T.bg2, T.line, 0.3) : LAND;
  const BORDERc = terminal ? T.line : BORDER;
  const LABELc = terminal ? T.white : CREAM;
  const regions = useMemo(() => (w.regions ?? []).map((r) => ({ ...r, set: new Set(expandNames(r.names)) })), [w.regions]);
  const flight = w.from ? ease(interpolate(bt, [2, 34], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })) : 1;
  const proj = projectionAt(from, to, flight, center);
  const path = geoPath(proj);
  const grat = path(geoGraticule10()) ?? "";

  // reveal: regions one after another over the first ~60% of the beat, then zones, pins, arrows
  const nFresh = (w.regions ?? []).filter((r) => !r.shown).length;
  const zones = w.zones ?? [];
  const zFresh = zones.filter((z) => !z.shown).length;
  const n = nFresh + zFresh + (w.pins?.length ?? 0) + (w.arrows?.length ?? 0);
  const start = w.from ? 30 : 6;
  const step = w.instant ? 0 : Math.min(26, Math.max(6, (bd * 0.62 - start) / Math.max(1, n)));
  const at = (i: number) => start + i * step;

  // regions marked `shown` were already on screen in the previous beat: no fade, no slot in the reveal order
  const order = regions.map((r, i) => (r.shown ? -1 : regions.slice(0, i).filter((q) => !q.shown).length));
  const fresh = order.filter((o) => o >= 0).length;
  const zOrder = zones.map((z, i) => (z.shown ? -1 : fresh + zones.slice(0, i).filter((q) => !q.shown).length));
  /** First reveal slot of the pins (arrows follow the pins). */
  const pinBase = fresh + zFresh;
  const fillOf = new Map<string, { color: string; p: number }>();
  regions.forEach((r, i) => {
    const p = r.shown ? 1 : interpolate(bt, [at(order[i]), at(order[i]) + 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    for (const name of r.set) fillOf.set(name, { color: tone(r.tone), p });
  });

  const pt = (ll: LonLat) => proj(ll) ?? [0, 0];
  const appear = spr(bt, 0);

  return (
    <div style={{ position: "absolute", inset: 0, opacity: Math.min(1, appear * 1.6) }}>
      <svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <radialGradient id="mapOcean" cx="0.5" cy="0.45" r="0.8">
            <stop offset="0" stopColor={terminal ? mix(T.bg, T.bg2, 0.1) : OCEAN[0]} />
            <stop offset="1" stopColor={terminal ? mix(T.bg, "#000000", 0.5) : OCEAN[1]} />
          </radialGradient>
          <pattern id="mapScan" width="6" height="6" patternUnits="userSpaceOnUse">
            <rect width="6" height="3" fill="#FFFFFF" opacity="0.025" />
          </pattern>
        </defs>
        <rect width={WIDTH} height={HEIGHT} fill="url(#mapOcean)" />
        <path d={grat} fill="none" stroke={terminal ? T.lineDim : "#3A4C70"} strokeWidth={1.2} opacity={terminal ? 0.8 : 0.55} />
        {COUNTRIES.map((c) => {
          const f = fillOf.get(c.properties.name);
          const fill = f ? mixHex(LANDc, terminal ? mixHex(T.bg, f.color, 0.6) : f.color, f.p) : LANDc;
          const hot = f && f.p > 0.5;
          return (
            <path
              key={c.properties.name}
              d={path(c) ?? ""}
              fill={fill}
              stroke={hot ? (terminal ? f.color : INK) : BORDERc}
              strokeWidth={hot ? (terminal ? 2.4 : 2) : terminal ? 1.1 : 1}
              strokeLinejoin="round"
            />
          );
        })}
        {zones.map((z, i) => {
          const t0 = at(zOrder[i]);
          const k = z.shown ? 1 : interpolate(bt, [t0, t0 + 24], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
          if (k <= 0 || z.points.length < 3) return null;
          const P = z.points.map(pt);
          // draw the outline on edge by edge, so the dashes run along it
          const ring = [...P, P[0]];
          const segs = ring.slice(1).map((q, j) => Math.hypot(q[0] - ring[j][0], q[1] - ring[j][1]));
          let left = segs.reduce((a, b) => a + b, 0) * k;
          const drawn: [number, number][] = [ring[0]];
          for (let j = 0; j < segs.length && left > 0; j++) {
            const f = Math.min(1, left / Math.max(1e-6, segs[j]));
            drawn.push([ring[j][0] + (ring[j + 1][0] - ring[j][0]) * f, ring[j][1] + (ring[j + 1][1] - ring[j][1]) * f]);
            left -= segs[j];
          }
          const line = drawn.map((p) => p.join(",")).join(" ");
          const col = tone(z.tone ?? "accent");
          const fillP = z.shown ? 1 : interpolate(bt, [t0 + 18, t0 + 32], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
          const [cx, cy] = z.at ? pt(z.at) : [P.reduce((a, p) => a + p[0], 0) / P.length, P.reduce((a, p) => a + p[1], 0) / P.length];
          return (
            <g key={`z${i}`}>
              <path d={`M${P.map((p) => p.join(",")).join("L")}Z`} fill={col} opacity={0.18 * fillP} />
              <polyline points={line} fill="none" stroke={terminal ? "#000" : INK} strokeWidth={10} strokeLinejoin="round" opacity={0.55} />
              <polyline points={line} fill="none" stroke={col} strokeWidth={5} strokeDasharray="20 12" strokeLinejoin="round" />
              {z.label && <Label x={cx} y={cy} text={z.label.toUpperCase()} size={z.size ?? (terminal ? 40 : 46)} color={LABELc} p={z.shown ? 1 : spr(bt, t0 + 20)} terminal={terminal} />}
            </g>
          );
        })}
        {regions.map((r, i) => {
          if (!r.label) return null;
          const p = r.shown ? 1 : spr(bt, at(order[i]) + 6);
          const first = COUNTRIES.find((c) => r.set.has(c.properties.name));
          const ll = r.at ?? (first ? (geoCentroid(first) as LonLat) : ([0, 0] as LonLat));
          const [x, y] = pt(ll);
          return <Label key={`l${i}`} x={x} y={y} text={r.label.toUpperCase()} size={r.size ?? (terminal ? 44 : 52)} color={LABELc} p={p} terminal={terminal} />;
        })}
        {(w.arrows ?? []).map((a, i) => {
          const slot = pinBase + (w.pins?.length ?? 0) + i;
          const k = interpolate(bt, [at(slot), at(slot) + 18], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
          if (k <= 0) return null;
          const [x1, y1] = pt(a.from);
          const [x2, y2] = pt(a.to);
          const mx = (x1 + x2) / 2;
          const my = (y1 + y2) / 2 - Math.hypot(x2 - x1, y2 - y1) * 0.25;
          const len = Math.hypot(x2 - x1, y2 - y1) * 1.15 + 1;
          const col = tone(a.tone ?? "red");
          // arrow head along the curve's end tangent
          const ang = Math.atan2(y2 - my, x2 - mx);
          const hx = (s: number, d: number) => x2 - Math.cos(ang + d) * s;
          const hy = (s: number, d: number) => y2 - Math.sin(ang + d) * s;
          return (
            <g key={`a${i}`}>
              <path d={`M${x1},${y1} Q${mx},${my} ${x2},${y2}`} fill="none" stroke={terminal ? "#000" : INK} strokeWidth={13} strokeDasharray={`${len * k} ${len}`} strokeLinecap="round" />
              <path d={`M${x1},${y1} Q${mx},${my} ${x2},${y2}`} fill="none" stroke={col} strokeWidth={7} strokeDasharray={`${len * k} ${len}`} strokeLinecap="round" />
              {k > 0.95 && <path d={`M${hx(30, 0.45)},${hy(30, 0.45)} L${x2},${y2} L${hx(30, -0.45)},${hy(30, -0.45)}`} fill="none" stroke={col} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />}
              {a.label && k > 0.6 && <Label x={mx} y={my - 10} text={a.label.toUpperCase()} size={34} color={LABELc} p={spr(bt, at(slot) + 12)} terminal={terminal} />}
            </g>
          );
        })}
        {(w.pins ?? []).map((pin, i) => {
          const p = spr(bt, at(pinBase + i));
          if (p <= 0) return null;
          const [x, y] = pt(pin.at);
          const col = tone(pin.tone ?? "red");
          const pulse = ((bt + i * 9) % 40) / 40;
          return (
            <g key={`p${i}`}>
              <circle cx={x} cy={y} r={14 + pulse * 30} fill="none" stroke={col} strokeWidth={4} opacity={(1 - pulse) * 0.8} />
              <circle cx={x} cy={y} r={13 * p} fill={col} stroke={terminal ? "#000" : INK} strokeWidth={4} />
              {pin.label && (
                <g opacity={Math.min(1, p * 2)}>
                  <Label x={x} y={y - 48} text={pin.label.toUpperCase()} size={terminal ? 34 : 38} color={LABELc} p={p} terminal={terminal} />
                </g>
              )}
            </g>
          );
        })}
        <rect width={WIDTH} height={HEIGHT} fill="url(#mapScan)" />
        {terminal && <rect x={((bt * 14) % (WIDTH + 400)) - 200} y={0} width={2} height={HEIGHT} fill={T.accent} opacity={0.35} />}
      </svg>
      {w.title && terminal && (
        <div style={{ position: "absolute", left: L.head.x, top: L.head.y, maxWidth: WIDTH - 2 * L.head.x, boxSizing: "border-box", fontFamily: fonts.mono, fontWeight: 500, fontSize: 28, lineHeight: L.vertical ? 1.35 : undefined, letterSpacing: L.vertical ? 4 : 6, color: T.accent, background: alpha(T.bg, 0.75), border: `1.5px solid ${T.line}88`, padding: "8px 20px", opacity: spr(bt, 2) }}>
          {`[ ${w.title.toUpperCase()} ]`}
        </div>
      )}
      {w.title && !terminal && (
        <div
          style={{
            position: "absolute",
            left: 48,
            top: 40,
            fontFamily: fonts.round,
            fontWeight: 900,
            fontSize: 46,
            color: CREAM,
            background: INK,
            border: `5px solid ${CREAM}`,
            borderRadius: 14,
            padding: "2px 22px 6px",
            letterSpacing: 2,
            transform: `scale(${spr(bt, 4)})`,
            transformOrigin: "left center",
          }}
        >
          {w.title.toUpperCase()}
        </div>
      )}
    </div>
  );
};

const mixHex = (a: string, b: string, t: number) => {
  const h = (c: string) => [0, 2, 4].map((i) => parseInt(c.replace("#", "").slice(i, i + 2), 16));
  const A = h(a);
  const B = h(b);
  return `#${A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join("")}`;
};
