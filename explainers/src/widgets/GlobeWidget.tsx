import { geoCentroid, geoGraticule10, geoInterpolate, geoOrthographic, geoPath } from "d3-geo";
import React, { useMemo } from "react";
import { interpolate, spring } from "remotion";
import { COUNTRIES, expandNames } from "../map/world";
import { useLayout } from "../lib/layout";
import { fonts, mix, T } from "../theme";
import type { LonLat, Widget } from "../types";
import { toneOf } from "./TerminalWidgets";

// A rotating wireframe globe (orthographic projection): phosphor outlines on black, highlighted
// countries, pulsing pins and great-circle arcs that draw themselves.

type GlobeW = Extract<Widget, { kind: "globe" }>;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const GlobeView: React.FC<{ w: GlobeW; bt: number; bd: number }> = ({ w, bt, bd }) => {
  const regions = useMemo(() => (w.regions ?? []).map((r) => ({ ...r, set: new Set(expandNames(r.names)) })), [w.regions]);
  const L = useLayout();
  const { W: WIDTH, H: HEIGHT } = L;
  // a vertical Short: the globe fills the width of the stage
  const R = L.vertical ? 440 : 420;
  const cx = L.vertical ? L.stage.x + L.stage.w / 2 : WIDTH / 2;
  const cy = L.vertical ? L.stage.y + L.stage.h / 2 + 10 : HEIGHT / 2 - 20;
  const [lon, lat] = w.rotate ?? [60, 25];
  const spin = (w.spin ?? 4) * (bt / 30);
  const proj = geoOrthographic()
    .scale(R)
    .translate([cx, cy])
    .rotate([-(lon + spin), -lat])
    .clipAngle(90);
  const path = geoPath(proj);
  const appear = spring({ frame: bt, fps: 30, config: { stiffness: 140, damping: 18 } });
  const n = regions.length + (w.pins?.length ?? 0) + (w.arcs?.length ?? 0);
  const step = Math.min(24, Math.max(6, (bd * 0.6 - 8) / Math.max(1, n)));
  const at = (i: number) => 8 + i * step;
  const fill = new Map<string, { c: string; p: number }>();
  regions.forEach((r, i) => {
    const p = interpolate(bt, [at(i), at(i) + 10], [0, 1], clamp);
    for (const name of r.set) fill.set(name, { c: toneOf(r.tone), p });
  });
  const visible = (ll: LonLat) => {
    const rot = proj.rotate();
    // a point is on the near side when its angular distance from the view centre is < 90 degrees
    const toRad = Math.PI / 180;
    const [l0, p0] = [-rot[0] * toRad, -rot[1] * toRad];
    const [l1, p1] = [ll[0] * toRad, ll[1] * toRad];
    return Math.sin(p0) * Math.sin(p1) + Math.cos(p0) * Math.cos(p1) * Math.cos(l1 - l0) > 0.05;
  };
  return (
    <div style={{ position: "absolute", inset: 0, opacity: Math.min(1, appear * 1.5) }}>
      <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <radialGradient id="globeGlow" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0.75" stopColor={T.blue} stopOpacity={0.12} />
            <stop offset="1" stopColor={T.blue} stopOpacity={0} />
          </radialGradient>
        </defs>
        <circle cx={cx} cy={cy} r={R * 1.25} fill="url(#globeGlow)" />
        <circle cx={cx} cy={cy} r={R * appear} fill={mix(T.bg, T.bg2, 0.15)} stroke={T.line} strokeWidth={2.5} />
        <path d={path(geoGraticule10()) ?? ""} fill="none" stroke={T.line} strokeWidth={1} opacity={0.35} />
        {COUNTRIES.map((c) => {
          const f = fill.get(c.properties.name);
          return (
            <path
              key={c.properties.name}
              d={path(c) ?? ""}
              fill={f ? f.c : mix(T.bg, T.bg2, 0.7)}
              fillOpacity={f ? 0.25 + 0.55 * f.p : 0.9}
              stroke={f && f.p > 0.5 ? f.c : T.line}
              strokeWidth={f && f.p > 0.5 ? 2.2 : 1}
              strokeOpacity={0.9}
            />
          );
        })}
        {(w.arcs ?? []).map((a, i) => {
          const s = at(regions.length + (w.pins?.length ?? 0) + i);
          const k = interpolate(bt, [s, s + 20], [0, 1], clamp);
          if (k <= 0) return null;
          const ip = geoInterpolate(a.from, a.to);
          const coords = Array.from({ length: 41 }, (_, j) => ip((j / 40) * k));
          const d = path({ type: "LineString", coordinates: coords }) ?? "";
          const col = toneOf(a.tone ?? "red");
          return <path key={`a${i}`} d={d} fill="none" stroke={col} strokeWidth={4} strokeLinecap="round" style={{ filter: `drop-shadow(0 0 6px ${col})` }} />;
        })}
        {regions.map((r, i) => {
          if (!r.label) return null;
          const first = COUNTRIES.find((c) => r.set.has(c.properties.name));
          const ll = r.at ?? (first ? (geoCentroid(first) as LonLat) : ([0, 0] as LonLat));
          if (!visible(ll)) return null;
          const [x, y] = proj(ll) ?? [0, 0];
          const p = interpolate(bt, [at(i) + 6, at(i) + 14], [0, 1], clamp);
          return (
            <text key={`l${i}`} x={x} y={y} textAnchor="middle" fontFamily={fonts.mono} fontWeight={700} fontSize={34} fill={T.white} stroke="#000" strokeWidth={6} paintOrder="stroke fill" opacity={p} style={{ letterSpacing: 3 }}>
              {r.label.toUpperCase()}
            </text>
          );
        })}
        {(w.pins ?? []).map((pin, i) => {
          if (!visible(pin.at)) return null;
          const s = at(regions.length + i);
          if (bt < s) return null;
          const [x, y] = proj(pin.at) ?? [0, 0];
          const col = toneOf(pin.tone ?? "red");
          const pulse = ((bt + i * 11) % 36) / 36;
          return (
            <g key={`p${i}`}>
              <circle cx={x} cy={y} r={10 + pulse * 26} fill="none" stroke={col} strokeWidth={3} opacity={1 - pulse} />
              <circle cx={x} cy={y} r={8} fill={col} />
              {pin.label && (
                <text x={x + 18} y={y - 14} fontFamily={fonts.mono} fontWeight={700} fontSize={30} fill={T.white} stroke="#000" strokeWidth={6} paintOrder="stroke fill">
                  {pin.label.toUpperCase()}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      {w.title && <div style={{ position: "absolute", left: L.vertical ? L.head.x : 60, top: L.vertical ? L.head.y : 50, maxWidth: WIDTH - 120, fontFamily: fonts.mono, fontWeight: 500, fontSize: 28, letterSpacing: 6, color: T.accent }}>{`[ ${w.title.toUpperCase()} ]`}</div>}
    </div>
  );
};
