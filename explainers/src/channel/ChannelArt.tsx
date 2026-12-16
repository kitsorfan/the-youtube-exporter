import { geoCentroid, geoGraticule, geoGraticule10, geoNaturalEarth1, geoOrthographic, geoPath } from "d3-geo";
import type { FeatureCollection } from "geojson";
import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { getChannel, getEpisode } from "../lib/loadEpisode";
import { COUNTRIES, expandNames } from "../map/world";
import { Aurora } from "../stage/TerminalSets";
import { FlagWord, toneOf } from "../widgets/TerminalWidgets";
import { celTitleStyle } from "../widgets/Widgets";
import { parseActor, parseNote, parseProp } from "../lib/shorthand";
import { layoutCast, Shot } from "../stage/Shot";
import { alpha, applyBrand, BRAND, C, fonts, HEIGHT, mix, T, WIDTH } from "../theme";
import type { Fx } from "../types";

const INK = "#1D1D22";

/** "*Return* to Office" -> spans with the starred words in the accent color. */
const Starred: React.FC<{ text: string; accent: string }> = ({ text, accent }) => (
  <>
    {text.split(/(\*[^*]+\*)/).map((part, i) =>
      part.startsWith("*") ? (
        <span key={i} style={{ color: accent }}>
          {part.slice(1, -1)}
        </span>
      ) : (
        <span key={i}>{part}</span>
      ),
    )}
  </>
);

export const Thumbnail: React.FC<{ episodeId: string }> = ({ episodeId }) => {
  const ep = getEpisode(episodeId);
  applyBrand(getChannel(ep.channel));
  const th = ep.thumbnail;
  if (!th) throw new Error(`${ep.id}: no thumbnail`);
  const cast = layoutCast((th.cast ?? []).map(parseActor), "left");
  const fx = (Array.isArray(th.fx) ? th.fx : th.fx ? [th.fx] : []) as Fx[];
  const accent = th.accent ?? C.yellow;
  // a Short's thumbnail and an Instagram video's cover share the vertical layout
  const vertical = ep.format === "short" || ep.format === "instagram";
  if (ep.look === "terminal") return vertical ? <ShortThumb ep={ep} /> : <BriefingThumb ep={ep} />;
  if (ep.look === "cel") {
    // full-bleed painted scene, the title centred across the top (cream, dark outline)
    const castFull = layoutCast((th.cast ?? []).map(parseActor));
    // "\n" in the text breaks the title into two big lines
    const longest = Math.max(...th.text.replace(/\*/g, "").split("\n").map((l) => l.length));
    const size = Math.min(124, Math.floor(1220 / (0.74 * Math.max(1, longest))));
    return (
      <AbsoluteFill style={{ overflow: "hidden", background: "#6E7B91" }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: WIDTH, height: HEIGHT, transform: `scale(${1280 / WIDTH})`, transformOrigin: "0 0" }}>
          <Shot
            shot={{ look: "cel", set: th.set ?? "office", dark: th.dark ?? false, setText: "", cast: castFull, props: (th.props ?? []).map(parseProp), notes: (th.notes ?? []).map(parseNote), fx }}
            frame={64}
            duration={120}
            t={1.3}
            zoomDir="none"
          />
        </div>
        <div style={{ position: "absolute", left: 30, right: 30, top: 18, display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
          <div style={{ ...celTitleStyle(size), whiteSpace: "pre-line", textTransform: "uppercase" }}>
            <Starred text={th.text} accent={accent} />
          </div>
          {th.sub && (
            <div style={{ fontFamily: fonts.round, fontWeight: 900, fontSize: 40, color: "#fff", background: C.red, border: `5px solid ${INK}`, borderRadius: 12, padding: "0 20px 4px", transform: "rotate(-2deg)", boxShadow: `0 6px 0 ${INK}` }}>
              {th.sub.toUpperCase()}
            </div>
          )}
        </div>
        {th.chip && (
          <div style={{ position: "absolute", right: 24, bottom: 24, fontFamily: fonts.round, fontWeight: 900, fontSize: 36, color: "#fff", background: INK, border: `5px solid #fff`, borderRadius: 14, padding: "2px 16px 4px", boxShadow: "0 6px 0 rgba(0,0,0,0.3)" }}>
            {th.chip}
          </div>
        )}
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ background: th.bg ?? C.blue, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: WIDTH, height: HEIGHT, transform: `scale(${1280 / WIDTH})`, transformOrigin: "0 0" }}>
        <Shot
          shot={{ look: ep.look, set: th.set ?? "office", dark: th.dark ?? false, setText: "", cast, props: (th.props ?? []).map(parseProp), notes: (th.notes ?? []).map(parseNote), fx }}
          frame={40}
          duration={120}
          t={1.3}
          zoomDir="none"
        />
      </div>
      <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 760, background: `linear-gradient(90deg, ${th.bg ?? C.blue} 62%, transparent)` }} />
      <div style={{ position: "absolute", left: 40, top: 40, width: 690, display: "flex", flexDirection: "column", gap: 18 }}>
        <div
          style={{
            fontFamily: fonts.display,
            // a single word cannot wrap: size the text so the longest word fits the 690 px column
            fontSize: Math.min(th.text.replace(/\*/g, "").length > 16 ? 112 : 132, Math.floor(690 / (0.5 * Math.max(...th.text.replace(/\*/g, "").split(/\s+/).map((w) => w.length))))),
            lineHeight: 0.98,
            color: "#fff",
            WebkitTextStroke: `12px ${INK}`,
            paintOrder: "stroke fill",
            textShadow: `0 9px 0 ${INK}`,
            textTransform: "uppercase",
          }}
        >
          <Starred text={th.text} accent={accent} />
        </div>
        {th.sub && (
          <div style={{ alignSelf: "flex-start", fontFamily: fonts.display, fontSize: 64, color: "#fff", background: C.red, border: `7px solid ${INK}`, padding: "0 24px 4px", transform: "rotate(-2deg)", boxShadow: `0 8px 0 ${INK}` }}>
            {th.sub.toUpperCase()}
          </div>
        )}
      </div>
      {th.chip && (
        <div style={{ position: "absolute", right: 28, top: 26, fontFamily: fonts.display, fontSize: 46, color: "#fff", background: INK, border: `5px solid #fff`, borderRadius: 14, padding: "0 18px 4px", boxShadow: "0 6px 0 rgba(0,0,0,0.3)" }}>
          {th.chip}
        </div>
      )}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ the data look's brand art
// Built from the channel's colours: a dark ground with a fine grid and faint data lines, a wireframe
// globe, the accent "signal" line with one spike and a node, the name in the body font, the tagline in
// the accent.

const BrandBg: React.FC<{ w: number; h: number; seed?: number }> = ({ w, h, seed = 1 }) => {
  const grid: React.ReactNode[] = [];
  const step = Math.round(w / 32);
  for (let x = 0; x <= w; x += step) grid.push(<path key={`x${x}`} d={`M${x},0 L${x},${h}`} stroke={T.grid} strokeWidth={1} />);
  for (let y = 0; y <= h; y += step) grid.push(<path key={`y${y}`} d={`M0,${y} L${w},${y}`} stroke={T.grid} strokeWidth={1} />);
  const series = [0.17, 0.7, 0.8].map((fy, j) => {
    const pts = Array.from({ length: 65 }, (_, i) => {
      const x = (i / 64) * w;
      const v = Math.sin(i * 0.5 + j * 2 + seed) * 0.012 + Math.sin(i * 1.7 + j) * 0.006;
      return `${x.toFixed(1)},${((fy + v) * h).toFixed(1)}`;
    });
    return <polyline key={j} points={pts.join(" ")} fill="none" stroke={T.line} strokeWidth={Math.max(1.5, w / 1300)} opacity={0.22} />;
  });
  return (
    <svg width={w} height={h} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <radialGradient id={`brandBg${seed}`} cx="0.75" cy="0.55" r="0.9">
          <stop offset="0" stopColor={T.bg2} />
          <stop offset="1" stopColor={mix(T.bg, "#000000", 0.3)} />
        </radialGradient>
      </defs>
      <rect width={w} height={h} fill={`url(#brandBg${seed})`} />
      {grid}
      {series}
    </svg>
  );
};

/** A wireframe globe (graticule only), as on the banner. With `regions` the countries are drawn too and
 * the named ones lit (the globe turns to face them). */
const WireGlobe: React.FC<{ cx: number; cy: number; r: number; tilt?: number; regions?: { names: string[]; tone: string }[] }> = ({ cx, cy, r, tilt = 0, regions }) => {
  const lit = litCountries(regions);
  const facing: [number, number] = lit.length ? geoCentroid({ type: "FeatureCollection", features: lit.map((l) => l.c) } as FeatureCollection) : [10, 20];
  const proj = regions ? geoOrthographic().scale(r).translate([cx, cy]).rotate([-facing[0], -Math.max(-30, Math.min(45, facing[1]))]).clipAngle(90) : geoOrthographic().scale(r).translate([cx, cy]).rotate([0, -tilt]);
  const path = geoPath(proj);
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill={T.bg2} opacity={regions ? 0.8 : 0.35} />
      <path d={path(geoGraticule().step([20, 15])()) ?? ""} fill="none" stroke={T.line} strokeWidth={Math.max(1.5, r / 300)} opacity={0.55} />
      {regions && COUNTRIES.map((c, i) => <path key={i} d={path(c) ?? ""} fill={mix(T.bg2, T.line, 0.35)} stroke={T.line} strokeWidth={Math.max(1, r / 400)} opacity={0.9} />)}
      {lit.map((l, i) => (
        <path key={`l${i}`} d={path(l.c) ?? ""} fill={l.color} stroke={T.bg} strokeWidth={Math.max(1, r / 400)} style={{ filter: `drop-shadow(0 0 ${r / 40}px ${alpha(l.color, 0.7)})` }} />
      ))}
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={T.muted} strokeWidth={Math.max(2, r / 220)} opacity={0.7} />
    </g>
  );
};

/** The countries a thumbnail lights up, with their colours. */
const litCountries = (regions?: { names: string[]; tone: string }[]) => {
  const out: { c: (typeof COUNTRIES)[number]; color: string }[] = [];
  for (const r of regions ?? []) {
    const names = new Set(expandNames(r.names));
    for (const c of COUNTRIES) if (names.has(c.properties.name)) out.push({ c, color: toneOf(r.tone) });
  }
  return out;
};

/** A flat world map (Natural Earth projection) with the `regions` lit, filling a w x h box. */
const WorldArt: React.FC<{ w: number; h: number; regions?: { names: string[]; tone: string }[] }> = ({ w, h, regions }) => {
  const proj = geoNaturalEarth1().fitExtent(
    [
      [w * 0.02, h * 0.04],
      [w * 0.98, h * 0.96],
    ],
    { type: "Sphere" },
  );
  const path = geoPath(proj);
  const lit = litCountries(regions);
  return (
    <g>
      <path d={path({ type: "Sphere" }) ?? ""} fill={alpha(T.bg2, 0.6)} />
      <path d={path(geoGraticule10()) ?? ""} fill="none" stroke={T.line} strokeWidth={1} opacity={0.25} />
      {COUNTRIES.map((c, i) => (
        <path key={i} d={path(c) ?? ""} fill={mix(T.bg2, T.line, 0.3)} stroke={T.line} strokeWidth={0.8} opacity={0.85} />
      ))}
      {lit.map((l, i) => (
        <path key={`l${i}`} d={path(l.c) ?? ""} fill={l.color} stroke={T.bg} strokeWidth={0.8} style={{ filter: `drop-shadow(0 0 6px ${alpha(l.color, 0.6)})` }} />
      ))}
    </g>
  );
};

/** The drawn picture behind a photo-less data-look thumbnail (`art`: the globe or a world map). */
const ThumbArt: React.FC<{ th: NonNullable<ReturnType<typeof getEpisode>["thumbnail"]>; W: number; H: number; vertical: boolean }> = ({ th, W, H, vertical }) => {
  if (th.art === "map")
    return vertical ? (
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <g transform={`translate(${-W * 0.35}, 560)`}>
          <WorldArt w={W * 1.7} h={W * 0.88} regions={th.regions} />
        </g>
      </svg>
    ) : (
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <g transform={`translate(${W * 0.1}, ${-H * 0.04})`}>
          <WorldArt w={W * 1.0} h={H * 0.92} regions={th.regions} />
        </g>
      </svg>
    );
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
      {vertical ? <WireGlobe cx={W / 2} cy={830} r={400} tilt={10} regions={th.regions} /> : <WireGlobe cx={W * 0.76} cy={H * 0.46} r={H * 0.5} tilt={10} regions={th.regions} />}
    </svg>
  );
};

/** The amber signal: a calm line, one spike, a node, then flat. Coordinates in px of the parent svg. */
const Signal: React.FC<{ x0: number; x1: number; y: number; spikeX: number; amp: number; sw: number }> = ({ x0, x1, y, spikeX, amp, sw }) => {
  const pts: string[] = [];
  for (let x = x0; x < spikeX - amp * 0.5; x += amp * 0.4) pts.push(`${x.toFixed(1)},${(y + Math.sin(x * 0.05) * amp * 0.05 + Math.sin(x * 0.013) * amp * 0.04).toFixed(1)}`);
  pts.push(`${spikeX - amp * 0.45},${y}`, `${spikeX - amp * 0.05},${y + amp * 0.55}`, `${spikeX + amp * 0.45},${y - amp}`, `${spikeX + amp * 0.85},${y - amp * 0.18}`, `${spikeX + amp * 1.1},${y - amp * 0.4}`);
  const node: [number, number] = [spikeX + amp * 1.1, y - amp * 0.4];
  return (
    <g style={{ filter: `drop-shadow(0 0 ${sw * 1.6}px ${T.accent})` }}>
      <polyline points={pts.join(" ")} fill="none" stroke={T.accent} strokeWidth={sw} strokeLinejoin="round" />
      <path d={`M${node[0]},${node[1]} L${x1},${node[1]}`} stroke={T.accent} strokeWidth={sw} />
      <circle cx={node[0]} cy={node[1]} r={sw * 2} fill={T.accent} />
      <circle cx={node[0]} cy={node[1]} r={sw * 5} fill="none" stroke={T.accent} strokeWidth={sw * 0.4} opacity={0.4} />
    </g>
  );
};

/** Colour of the *starred* words in a terminal thumbnail: a tone ("red") or a hex colour; the brand accent by default. */
const thumbAccent = (a?: string) => (!a ? T.accent : a.startsWith("#") ? a : toneOf(a));

const thumbPhoto = "grayscale(0.55) contrast(1.15) brightness(0.78)";

/** Where a thumbnail photo is framed (`photoFocus`) and how close (`photoZoom`, around that point). */
const photoZoom = (th: NonNullable<ReturnType<typeof getEpisode>["thumbnail"]>, i: number): React.CSSProperties => {
  const at = th.photoFocus?.[i] ?? "50% 30%";
  const z = Math.max(1, th.photoZoom?.[i] ?? 1);
  return { objectPosition: at, ...(z > 1 ? { transformOrigin: at, transform: `scale(${z})` } : {}) };
};

/** The backdrop picture: cover, enlarged around its focus by `backdropZoom`, in its own colours. */
const backdropStyle = (th: NonNullable<ReturnType<typeof getEpisode>["thumbnail"]>, filter: string): React.CSSProperties => ({
  width: "100%",
  height: "100%",
  objectFit: "cover",
  objectPosition: th.backdropFocus ?? "50% 50%",
  transformOrigin: th.backdropFocus ?? "50% 50%",
  transform: `scale(${Math.max(1, th.backdropZoom ?? 1)})`,
  filter,
});

/** Terminal-look thumbnail with a `backdrop` (a historical map in its own colours): the map on the left,
 * the faces standing in front of it on the right (the first one feathered into the map), the title low. */
const BackdropThumb: React.FC<{ ep: ReturnType<typeof getEpisode> }> = ({ ep }) => {
  const th = ep.thumbnail!;
  const photos = th.photos ?? [];
  const W = 1280;
  const H = 720;
  const faceW = photos.length > 2 ? 250 : 300;
  const facesX = W - photos.length * faceW;
  const lines = th.text.split("\n");
  const longest = Math.max(1, ...lines.map((l) => l.replace(/\*/g, "").length));
  const size = Math.min(132, Math.floor((W - 90) / (0.68 * longest)));
  return (
    <AbsoluteFill style={{ background: T.bg, overflow: "hidden" }}>
      <BrandBg w={W} h={H} seed={3} />
      <div style={{ position: "absolute", left: 0, top: 0, width: facesX + 160, height: H, overflow: "hidden" }}>
        <Img src={staticFile(th.backdrop!)} style={backdropStyle(th, "contrast(1.1) saturate(1.15) brightness(0.9)")} />
        <div style={{ position: "absolute", inset: 0, background: `radial-gradient(ellipse at 45% 35%, transparent 40%, ${alpha(T.bg, 0.6)} 100%)` }} />
      </div>
      {photos.map((src, i) => (
        <div
          key={src}
          style={{
            position: "absolute",
            left: facesX + i * faceW,
            top: 0,
            width: faceW,
            height: H,
            overflow: "hidden",
            borderLeft: i ? `3px solid ${T.bg}` : undefined,
            WebkitMaskImage: i === 0 ? "linear-gradient(90deg, transparent 0, #000 110px)" : undefined,
            maskImage: i === 0 ? "linear-gradient(90deg, transparent 0, #000 110px)" : undefined,
          }}
        >
          <Img src={staticFile(src)} style={{ width: "100%", height: "100%", objectFit: "cover", ...photoZoom(th, i), filter: thumbPhoto }} />
        </div>
      ))}
      <div style={{ position: "absolute", inset: 0, background: `linear-gradient(180deg, transparent 38%, ${alpha(T.bg, 0.72)} 62%, ${alpha(T.bg, 0.96)} 92%)` }} />
      <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(0deg, rgba(0,0,0,0.14) 0 1px, transparent 1px 3px)" }} />
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <Signal x0={0} x1={W} y={612} spikeX={1050} amp={60} sw={5} />
      </svg>
      <div style={{ position: "absolute", left: 44, bottom: 118, fontFamily: fonts.title, fontWeight: 900, fontSize: size, lineHeight: 0.92, letterSpacing: -2, color: T.white, textTransform: "uppercase", textShadow: "0 6px 30px rgba(0,0,0,0.9)" }}>
        {lines.map((l, i) => (
          <div key={i}>
            <Starred text={l} accent={thumbAccent(th.accent)} />
          </div>
        ))}
      </div>
      {th.sub && (
        <div style={{ position: "absolute", left: 48, bottom: 50, fontFamily: fonts.mono, fontWeight: 700, fontSize: 34, letterSpacing: 6, color: T.text, background: alpha(T.bg, 0.85), padding: "4px 16px" }}>{th.sub.toUpperCase()}</div>
      )}
      {th.chip && (
        <div style={{ position: "absolute", right: 30, top: 28, fontFamily: fonts.mono, fontWeight: 700, fontSize: 38, letterSpacing: 4, color: T.accent, border: `3px solid ${T.accent}`, background: alpha(T.bg, 0.85), padding: "2px 16px" }}>{th.chip}</div>
      )}
    </AbsoluteFill>
  );
};

/** Vertical thumbnail with a `backdrop`, laid out as a poster inside the 4:5 band YouTube keeps (y 285-1635):
 * the title on top, the map under it, the faces below the map (feathered into it), the sub line last. */
const BackdropShortThumb: React.FC<{ ep: ReturnType<typeof getEpisode> }> = ({ ep }) => {
  const th = ep.thumbnail!;
  const photos = th.photos ?? [];
  const W = 1080;
  const H = 1920;
  const lines = th.text.split("\n");
  const longest = Math.max(1, ...lines.map((l) => l.replace(/\*/g, "").length));
  const size = Math.min(190, Math.floor((W - 96) / (0.7 * longest)));
  // bands: title 300-620, map 600-1240, faces 1120-1640 (cross-fading 120 px with the map), sub line at 1540
  const mapTop = 600;
  const mapH = 640;
  const faceTop = 1120;
  const faceH = 520;
  const faceW = W / Math.max(1, photos.length);
  const fade = (dir: string, a: number, b: number) => `linear-gradient(${dir}, transparent 0, #000 ${a}px, #000 calc(100% - ${b}px), transparent 100%)`;
  return (
    <AbsoluteFill style={{ background: T.bg, overflow: "hidden" }}>
      <BrandBg w={W} h={H} seed={3} />
      <div style={{ position: "absolute", left: 0, top: mapTop, width: W, height: mapH, overflow: "hidden", WebkitMaskImage: fade("180deg", 80, 120), maskImage: fade("180deg", 80, 120) }}>
        <Img src={staticFile(th.backdrop!)} style={backdropStyle(th, "contrast(1.1) saturate(1.15) brightness(0.92)")} />
      </div>
      {photos.map((src, i) => (
        <div
          key={src}
          style={{
            position: "absolute",
            left: i * faceW,
            top: faceTop,
            width: faceW,
            height: faceH,
            overflow: "hidden",
            borderLeft: i ? `4px solid ${T.bg}` : undefined,
            WebkitMaskImage: "linear-gradient(180deg, transparent 0, #000 120px)",
            maskImage: "linear-gradient(180deg, transparent 0, #000 120px)",
          }}
        >
          <Img src={staticFile(src)} style={{ width: "100%", height: "100%", objectFit: "cover", ...photoZoom(th, i), filter: thumbPhoto }} />
        </div>
      ))}
      <div style={{ position: "absolute", left: 0, right: 0, top: faceTop + faceH - 240, height: 240, background: `linear-gradient(180deg, transparent, ${alpha(T.bg, 0.95)})` }} />
      <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(0deg, rgba(0,0,0,0.14) 0 1px, transparent 1px 3px)" }} />
      <div style={{ position: "absolute", left: 48, right: 48, top: 300, fontFamily: fonts.title, fontWeight: 900, fontSize: size, lineHeight: 0.92, letterSpacing: -2, color: T.white, textTransform: "uppercase", textShadow: "0 6px 30px rgba(0,0,0,0.8)" }}>
        {lines.map((l, i) => (
          <div key={i}>
            <Starred text={l} accent={thumbAccent(th.accent)} />
          </div>
        ))}
      </div>
      {th.sub && (
        <div style={{ position: "absolute", left: 52, right: 52, top: faceTop + faceH - 100, fontFamily: fonts.mono, fontWeight: 700, fontSize: 40, lineHeight: 1.35, letterSpacing: 5, color: T.text }}>
          <span style={{ background: alpha(T.bg, 0.85), padding: "4px 16px", boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" }}>{th.sub.toUpperCase()}</span>
        </div>
      )}
      {th.chip && (
        <div style={{ position: "absolute", right: 48, top: 320, fontFamily: fonts.mono, fontWeight: 700, fontSize: 44, letterSpacing: 4, color: T.accent, border: `3px solid ${T.accent}`, background: alpha(T.bg, 0.85), padding: "2px 18px" }}>{th.chip}</div>
      )}
    </AbsoluteFill>
  );
};

/** Terminal-look thumbnail with `flags`: the title in flag-filled letters over the aurora glows,
 * the sub as a big second line, the signal line under it. Landscape (1280x720) or a Short (1080x1920:
 * everything inside the centre 4:5 band, y 285-1635). */
const FlagThumb: React.FC<{ ep: ReturnType<typeof getEpisode>; vertical?: boolean }> = ({ ep, vertical = false }) => {
  const th = ep.thumbnail!;
  const W = vertical ? 1080 : 1280;
  const H = vertical ? 1920 : 720;
  const word = th.text.replace(/\*/g, "").replace(/\n/g, "").trim();
  const subLines = (th.sub ?? "").split("\n");
  const longest = Math.max(1, ...subLines.map((l) => l.replace(/\*/g, "").length));
  const subSize = vertical ? Math.min(140, Math.floor((W - 110) / (0.66 * longest))) : Math.min(96, Math.floor((W - 120) / (0.64 * longest)));
  const wordSize = vertical ? Math.min(300, Math.floor((W - 90) / (0.66 * word.length))) : Math.min(330, Math.floor((W - 120) / (0.64 * word.length)));
  return (
    <AbsoluteFill style={{ background: T.bg, overflow: "hidden" }}>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <Aurora t={4} w={W} h={H} id="thAur" strength={1.35} />
      </svg>
      <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(0deg, rgba(0,0,0,0.08) 0 1px, transparent 1px 3px)" }} />
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <Signal x0={0} x1={W} y={vertical ? 1420 : 655} spikeX={vertical ? 780 : 1040} amp={vertical ? 70 : 42} sw={vertical ? 6 : 4} />
      </svg>
      <div style={{ position: "absolute", left: 0, right: 0, top: vertical ? 560 : 58, display: "flex", flexDirection: "column", alignItems: "center", gap: vertical ? 70 : 34 }}>
        <FlagWord text={word} flags={th.flags!} size={wordSize} />
        {th.sub && (
          <div style={{ fontFamily: fonts.title, fontWeight: 900, fontSize: subSize, lineHeight: 0.95, letterSpacing: -1, color: T.white, textAlign: "center", textTransform: "uppercase", textShadow: "0 6px 26px rgba(0,0,0,0.85)" }}>
            {subLines.map((l, i) => (
              <div key={i}>
                <Starred text={l} accent={thumbAccent(th.accent)} />
              </div>
            ))}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};

/** Terminal-look thumbnail: the subjects (`photos`) side by side, the title over them, the signal line.
 * Without photos a drawn picture (`art`) fills the right side instead. */
const BriefingThumb: React.FC<{ ep: ReturnType<typeof getEpisode> }> = ({ ep }) => {
  const th = ep.thumbnail!;
  if (th.flags?.length) return <FlagThumb ep={ep} />;
  if (th.backdrop) return <BackdropThumb ep={ep} />;
  const photos = th.photos ?? [];
  const W = 1280;
  const H = 720;
  const colW = photos.length ? W / photos.length : W;
  const lines = th.text.split("\n");
  const longest = Math.max(1, ...lines.map((l) => l.replace(/\*/g, "").length));
  const size = Math.min(132, Math.floor((W - 90) / (0.68 * longest)));
  return (
    <AbsoluteFill style={{ background: T.bg, overflow: "hidden" }}>
      <BrandBg w={W} h={H} seed={3} />
      {!photos.length && <ThumbArt th={th} W={W} H={H} vertical={false} />}
      {!photos.length && <div style={{ position: "absolute", inset: 0, background: `linear-gradient(90deg, ${alpha(T.bg, 0.85)} 0%, ${alpha(T.bg, 0.35)} 55%, transparent 80%), linear-gradient(180deg, transparent 50%, ${alpha(T.bg, 0.8)} 100%)` }} />}
      {photos.map((src, i) => (
        <div key={src} style={{ position: "absolute", left: i * colW, top: 0, width: colW, height: H, overflow: "hidden", borderLeft: i ? `3px solid ${T.bg}` : undefined }}>
          <Img src={staticFile(src)} style={{ width: "100%", height: "100%", objectFit: "cover", ...photoZoom(th, i), filter: thumbPhoto }} />
          <div style={{ position: "absolute", inset: 0, background: `linear-gradient(180deg, ${alpha(T.bg, 0.1)} 30%, ${alpha(T.bg, 0.95)} 88%)` }} />
        </div>
      ))}
      <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(0deg, rgba(0,0,0,0.14) 0 1px, transparent 1px 3px)" }} />
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <Signal x0={0} x1={W} y={600} spikeX={1010} amp={70} sw={5} />
      </svg>
      <div style={{ position: "absolute", left: 44, bottom: 120, fontFamily: fonts.title, fontWeight: 900, fontSize: size, lineHeight: 0.92, letterSpacing: -2, color: T.white, textTransform: "uppercase", textShadow: "0 6px 30px rgba(0,0,0,0.8)" }}>
        {lines.map((l, i) => (
          <div key={i}>
            <Starred text={l} accent={thumbAccent(th.accent)} />
          </div>
        ))}
      </div>
      {th.sub && (
        <div style={{ position: "absolute", left: 48, bottom: 52, fontFamily: fonts.mono, fontWeight: 700, fontSize: 34, letterSpacing: 6, color: T.text, background: alpha(T.bg, 0.8), padding: "4px 16px" }}>{th.sub.toUpperCase()}</div>
      )}
      {th.chip && (
        <div style={{ position: "absolute", right: 30, top: 28, fontFamily: fonts.mono, fontWeight: 700, fontSize: 38, letterSpacing: 4, color: T.accent, border: `3px solid ${T.accent}`, background: alpha(T.bg, 0.85), padding: "2px 16px" }}>{th.chip}</div>
      )}
    </AbsoluteFill>
  );
};

/** Terminal-look Short thumbnail (1080x1920): the photos stacked full-width (or the drawn `art`), the title in the lower middle.
 * Key content stays inside the centre 4:5 band (y 285-1635), which survives the crops YouTube uses for Shorts. */
const ShortThumb: React.FC<{ ep: ReturnType<typeof getEpisode> }> = ({ ep }) => {
  const th = ep.thumbnail!;
  if (th.flags?.length) return <FlagThumb ep={ep} vertical />;
  if (th.backdrop) return <BackdropShortThumb ep={ep} />;
  const photos = th.photos ?? [];
  const W = 1080;
  const H = 1920;
  const rowH = photos.length ? H / photos.length : H;
  const lines = th.text.split("\n");
  const longest = Math.max(1, ...lines.map((l) => l.replace(/\*/g, "").length));
  const size = Math.min(190, Math.floor((W - 96) / (0.7 * longest)));
  return (
    <AbsoluteFill style={{ background: T.bg, overflow: "hidden" }}>
      <BrandBg w={W} h={H} seed={3} />
      {!photos.length && <ThumbArt th={th} W={W} H={H} vertical />}
      {photos.map((src, i) => (
        <div key={src} style={{ position: "absolute", left: 0, top: i * rowH, width: W, height: rowH, overflow: "hidden", borderTop: i ? `4px solid ${T.bg}` : undefined }}>
          <Img src={staticFile(src)} style={{ width: "100%", height: "100%", objectFit: "cover", ...photoZoom(th, i), filter: thumbPhoto }} />
        </div>
      ))}
      <div style={{ position: "absolute", inset: 0, background: `linear-gradient(180deg, ${alpha(T.bg, 0.05)} 30%, ${alpha(T.bg, 0.9)} 62%, ${alpha(T.bg, 0.97)} 100%)` }} />
      <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(0deg, rgba(0,0,0,0.14) 0 1px, transparent 1px 3px)" }} />
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <Signal x0={0} x1={W} y={1500} spikeX={800} amp={80} sw={6} />
      </svg>
      <div style={{ position: "absolute", left: 48, right: 48, bottom: 560, fontFamily: fonts.title, fontWeight: 900, fontSize: size, lineHeight: 0.92, letterSpacing: -2, color: T.white, textTransform: "uppercase", textShadow: "0 6px 30px rgba(0,0,0,0.8)" }}>
        {lines.map((l, i) => (
          <div key={i}>
            <Starred text={l} accent={thumbAccent(th.accent)} />
          </div>
        ))}
      </div>
      {th.sub && (
        <div style={{ position: "absolute", left: 52, right: 52, top: H - 540, fontFamily: fonts.mono, fontWeight: 700, fontSize: 40, lineHeight: 1.35, letterSpacing: 5, color: T.text }}>
          <span style={{ background: alpha(T.bg, 0.8), padding: "4px 16px", boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" }}>{th.sub.toUpperCase()}</span>
        </div>
      )}
      {th.chip && (
        <div style={{ position: "absolute", right: 48, top: 320, fontFamily: fonts.mono, fontWeight: 700, fontSize: 44, letterSpacing: 4, color: T.accent, border: `3px solid ${T.accent}`, background: alpha(T.bg, 0.85), padding: "2px 18px" }}>{th.chip}</div>
      )}
    </AbsoluteFill>
  );
};

/** The channel banner (2560x1440; YouTube keeps the middle 1546x423 on every screen): the brand
 * ground, the wireframe globe on the right, the signal line, the name and the tagline. */
export const Banner: React.FC<{ channel?: string }> = ({ channel }) => {
  applyBrand(channel ? getChannel(channel) : null);
  const name = BRAND.name.toUpperCase();
  const size = Math.min(150, Math.floor(1450 / (0.66 * Math.max(1, name.length))));
  const tagSize = Math.min(56, Math.floor(1450 / (0.5 * Math.max(1, BRAND.tagline.length))));
  return (
    <AbsoluteFill style={{ background: T.bg }}>
      <BrandBg w={2560} h={1440} />
      <svg width={2560} height={1440} style={{ position: "absolute", inset: 0 }}>
        <WireGlobe cx={2080} cy={720} r={600} tilt={8} />
        <Signal x0={0} x1={2560} y={880} spikeX={1950} amp={95} sw={6} />
      </svg>
      <div style={{ position: "absolute", left: 555, top: 780 - size, fontFamily: fonts.title, fontWeight: 800, fontSize: size, letterSpacing: -3, color: T.text, lineHeight: 1, whiteSpace: "nowrap" }}>{name}</div>
      {BRAND.tagline && <div style={{ position: "absolute", left: 562, top: 790, fontFamily: fonts.body, fontWeight: 600, fontSize: tagSize, color: T.accent, whiteSpace: "nowrap" }}>{BRAND.tagline}</div>}
    </AbsoluteFill>
  );
};

/** Channel picture: the wireframe globe crossed by the signal line (reads at 98 px). */
export const Avatar: React.FC<{ channel?: string }> = ({ channel }) => {
  applyBrand(channel ? getChannel(channel) : null);
  return (
    <AbsoluteFill style={{ background: T.bg }}>
      <BrandBg w={800} h={800} seed={5} />
      <svg width={800} height={800} style={{ position: "absolute", inset: 0 }}>
        <WireGlobe cx={400} cy={400} r={270} tilt={12} />
        <Signal x0={0} x1={800} y={470} spikeX={360} amp={150} sw={16} />
      </svg>
    </AbsoluteFill>
  );
};

/** Transparent PNG with the avatar in a ring; YouTube shows it bottom right as a subscribe button. */
export const Watermark: React.FC<{ channel?: string }> = ({ channel }) => {
  applyBrand(channel ? getChannel(channel) : null);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ width: 138, height: 138, borderRadius: 69, border: `5px solid ${T.accent}`, overflow: "hidden", position: "relative", boxSizing: "border-box" }}>
        <div style={{ position: "absolute", width: 800, height: 800, transform: `scale(${128 / 800})`, transformOrigin: "0 0" }}>
          <Avatar channel={channel} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

export { parseActor };
