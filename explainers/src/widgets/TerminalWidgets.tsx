import React, { useEffect, useState } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { continueRender, delayRender, Img, interpolate, spring, staticFile } from "remotion";
import { creditLine } from "../components/Media";
import { useLayout } from "../lib/layout";
import { FlagFace } from "../stage/Flags";
import { alpha, BRAND, EXTRA_TONES, fonts, LABELS, mix, T } from "../theme";
import type { Widget, WidgetSide } from "../types";
import { GlobeView } from "./GlobeWidget";
import { MapView } from "./MapWidget";

// Widgets of the terminal look: dark glass panels with a green frame and corner brackets, mono
// headers, text that types itself in, and a blinking cursor. Returns null for kinds it doesn't
// restyle (the caller falls back to the cartoon widgets).

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const spr = (f: number, at: number, stiff = 180, damp = 18) => (f < at ? 0 : spring({ frame: f - at, fps: 30, config: { stiffness: stiff, damping: damp, mass: 0.7 } }));

/** Characters of `s` visible `bt` frames into the beat, typing from frame `at` at `cps` chars/second. */
const typed = (s: string, bt: number, at: number, cps = 38) => s.slice(0, Math.max(0, Math.floor(((bt - at) / 30) * cps)));
const typeEnd = (s: string, at: number, cps = 38) => at + (s.length / cps) * 30;

/** When each line of a `log` panel types (frames from the beat start). Shared with the typing sound
 * (src/components/Sfx.tsx) so the keystrokes play exactly while letters appear. */
export const logTiming = (lines: string[], bd: number) => {
  const n = lines.length;
  let at = 8;
  return lines.map((l) => {
    const cps = Math.max(45, (l.length * n * 30) / Math.max(30, bd * 0.45));
    const start = at;
    const end = typeEnd(l, at, cps);
    at = end + 4;
    return { start, end, cps };
  });
};
const Cursor: React.FC<{ bt: number; color?: string }> = ({ bt, color = T.accent }) => (
  <span style={{ display: "inline-block", width: "0.55em", height: "1em", marginLeft: 4, background: color, opacity: Math.floor(bt / 8) % 2 ? 0 : 0.9, verticalAlign: "-0.12em" }} />
);

export const toneOf = (t?: string) =>
  t === "red" || t === "bad"
    ? T.red
    : t === "gold"
      ? T.gold
      : t === "blue" || t === "cyan"
        ? T.blue
        : t === "violet" || t === "purple"
          ? T.violet
          : t === "yellow"
            ? T.yellow
            : t === "teal" || t === "good" || t === "green"
              ? T.teal
              : t === "white"
                ? T.white
                : t === "slate" || t === "grey"
                  ? T.line
                  : (EXTRA_TONES[t ?? ""] ?? T.accent);

const BOX: Record<WidgetSide, React.CSSProperties> = {
  center: { left: 260, top: 90, width: 1400, height: 690 },
  left: { left: 70, top: 110, width: 940, height: 640 },
  right: { left: 910, top: 110, width: 940, height: 640 },
  top: { left: 260, top: 60, width: 1400, height: 330 },
};

/** Corner brackets around a box. */
const Brackets: React.FC<{ color: string; size?: number; w?: number }> = ({ color, size = 26, w = 4 }) => {
  const s: React.CSSProperties = { position: "absolute", width: size, height: size, borderColor: color, borderStyle: "solid", borderWidth: 0 };
  return (
    <>
      <div style={{ ...s, left: -8, top: -8, borderLeftWidth: w, borderTopWidth: w }} />
      <div style={{ ...s, right: -8, top: -8, borderRightWidth: w, borderTopWidth: w }} />
      <div style={{ ...s, left: -8, bottom: -8, borderLeftWidth: w, borderBottomWidth: w }} />
      <div style={{ ...s, right: -8, bottom: -8, borderRightWidth: w, borderBottomWidth: w }} />
    </>
  );
};

export const TPanel: React.FC<{ bt: number; side?: WidgetSide; box?: React.CSSProperties; title?: string; tone?: string; children: React.ReactNode; pad?: number; /** vertical Short without a `box`: the panel's minimum height (it grows with its content) */ minH?: number }> = ({ bt, side = "center", box, title, tone, children, pad = 34, minH = 460 }) => {
  const L = useLayout();
  const col = toneOf(tone);
  const p = spr(bt, 0, 220, 20);
  // the panel "draws" open: width first, then height
  const wk = interpolate(bt, [0, 6], [0.1, 1], clamp);
  const hk = interpolate(bt, [4, 10], [0.04, 1], clamp);
  // In a vertical Short a panel without an explicit box takes the stage width, sizes itself to its
  // content and sits in the middle of the stage.
  const auto = L.vertical && !box;
  const panel = (
    <div style={{ position: auto ? "relative" : "absolute", ...(auto ? { width: "100%" } : { ...BOX[side], ...box }), opacity: Math.min(1, p * 2), transform: `scale(${wk}, ${hk})` }}>
      <div style={{ position: auto ? "relative" : "absolute", inset: auto ? undefined : 0, minHeight: auto ? minH : undefined, background: T.panel, border: `1.5px solid ${T.line}88`, boxShadow: `0 20px 60px rgba(0,0,0,0.5), inset 0 0 60px ${col}0D`, backdropFilter: "blur(6px)", display: "flex", flexDirection: "column", overflow: "hidden" }}>
        {title && (
          <div style={{ display: "flex", alignItems: "center", gap: 14, padding: L.vertical ? "12px 22px" : "12px 24px", borderBottom: `1.5px solid ${T.line}66`, background: "rgba(255,255,255,0.02)", fontFamily: fonts.mono, fontWeight: 500, fontSize: 24, lineHeight: L.vertical ? 1.35 : undefined, letterSpacing: L.vertical ? 4 : 6, color: col }}>
            <span style={{ width: 12, height: 12, flexShrink: 0, background: col, display: "inline-block", opacity: Math.floor(bt / 15) % 2 ? 0.35 : 1 }} />
            {title.toUpperCase()}
          </div>
        )}
        <div style={{ flex: 1, padding: pad, display: "flex", flexDirection: "column", minHeight: 0, color: T.text, fontFamily: fonts.body }}>{children}</div>
      </div>
      <Brackets color={col} />
    </div>
  );
  if (!auto) return panel;
  return <div style={{ position: "absolute", left: L.stage.x, top: L.stage.y, width: L.stage.w, height: L.stage.h, display: "flex", alignItems: "center" }}>{panel}</div>;
};

/** A glowing headline in the terminal style, with an RGB split while it settles. */
export const GlowTitle: React.FC<{ text: string; size: number; bt: number; color?: string }> = ({ text, size, bt, color = T.white }) => {
  const settle = interpolate(bt, [0, 14], [1, 0], clamp);
  const jitter = settle > 0 ? Math.sin(bt * 7.3) * 10 * settle : 0;
  const base: React.CSSProperties = { fontFamily: fonts.title, fontWeight: 800, fontSize: size, letterSpacing: size * -0.01, lineHeight: 1.02, whiteSpace: "pre-line", textAlign: "center" };
  return (
    <div style={{ position: "relative" }}>
      {settle > 0 && (
        <>
          <div style={{ ...base, position: "absolute", inset: 0, color: alpha(T.red, 0.55), transform: `translateX(${jitter + 6 * settle}px)` }}>{text}</div>
          <div style={{ ...base, position: "absolute", inset: 0, color: alpha(T.blue, 0.55), transform: `translateX(${-jitter - 6 * settle}px)` }}>{text}</div>
        </>
      )}
      <div style={{ ...base, position: "relative", color, textShadow: `0 0 ${size * 0.3}px ${T.accent}33` }}>{text}</div>
    </div>
  );
};

const Mono: React.FC<{ children: React.ReactNode; size?: number; color?: string; style?: React.CSSProperties }> = ({ children, size = 30, color = T.accent, style }) => (
  <div style={{ fontFamily: fonts.mono, fontWeight: 700, fontSize: size, color, letterSpacing: 2, ...style }}>{children}</div>
);

/** The amber signal line of the banner: calm, one spike, then a node. `k` (0..1) draws it in. */
export const SignalLine: React.FC<{ w: number; h: number; k?: number; spikeAt?: number; bt?: number; strokeW?: number }> = ({ w, h, k = 1, spikeAt = 0.74, bt = 0, strokeW = 5 }) => {
  const pts: string[] = [];
  const N = 160;
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    let y = h * 0.62 + Math.sin(i * 1.7 + bt * 0.05) * h * 0.012 + Math.sin(i * 0.37) * h * 0.01;
    const d = u - spikeAt;
    if (d > -0.025 && d < 0) y = h * 0.62 + (-d / 0.025 - 1) * -h * 0.2;
    else if (d >= 0 && d < 0.025) y = h * 0.62 + h * 0.2 - (d / 0.025) * h * 0.62;
    else if (d >= 0.025 && d < 0.045) y = h * 0.2 + ((d - 0.025) / 0.02) * h * 0.38;
    else if (d >= 0.045) y = h * 0.52;
    pts.push(`${(u * w).toFixed(1)},${y.toFixed(1)}`);
  }
  const shown = pts.slice(0, Math.max(2, Math.round(pts.length * k)));
  const node = pts[Math.round(N * (spikeAt + 0.055))].split(",").map(Number);
  return (
    <svg width={w} height={h} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
      <polyline points={shown.join(" ")} fill="none" stroke={T.accent} strokeWidth={strokeW} strokeLinejoin="round" style={{ filter: `drop-shadow(0 0 8px ${T.accent})` }} />
      {k > spikeAt + 0.06 && (
        <g>
          <circle cx={node[0]} cy={node[1]} r={strokeW * 2.2} fill={T.accent} />
          <circle cx={node[0]} cy={node[1]} r={strokeW * 5} fill="none" stroke={T.accent} strokeWidth={2} opacity={0.4} />
        </g>
      )}
    </svg>
  );
};

/** The channel mark: its name glowing, the tagline typed under it (an optional mono kicker above).
 * Name and tagline default to the channel's. */
export const TerminalLogo: React.FC<{ size: number; bt: number; tagline?: string; kicker?: string; name?: string }> = ({ size, bt, tagline = BRAND.tagline, kicker, name = BRAND.name }) => (
  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: size * 0.12 }}>
    {kicker && <div style={{ fontFamily: fonts.mono, fontWeight: 500, fontSize: size * 0.24, letterSpacing: size * 0.08, color: T.muted, opacity: spr(bt, 0) }}>{kicker}</div>}
    <GlowTitle text={name.toUpperCase()} size={size} bt={bt} />
    {tagline && <div style={{ fontFamily: fonts.body, fontWeight: 600, fontSize: size * 0.4, color: T.accent }}>{typed(tagline, bt, 14, 40)}</div>}
  </div>
);

// ------------------------------------------------------------------ flags

/** A flag as an SVG data URL (600x400), for CSS backgrounds (the letters of a `flagword`). */
const flagUrls = new Map<string, string>();
export const flagDataUrl = (code: string) => {
  let u = flagUrls.get(code);
  if (!u) {
    const svg = renderToStaticMarkup(
      <svg xmlns="http://www.w3.org/2000/svg" width={600} height={400} viewBox="0 0 600 400">
        <FlagFace code={code} w={600} h={400} />
      </svg>,
    );
    u = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    flagUrls.set(code, u);
  }
  return u;
};

/** Hold the render (delayRender) until the flag images have decoded, so no frame shows empty letters. */
const useImagesReady = (urls: string[]) => {
  const key = urls.join("|");
  const [handle] = useState(() => delayRender("flag letters"));
  useEffect(() => {
    let open = true;
    const finish = () => {
      if (open) {
        open = false;
        continueRender(handle);
      }
    };
    Promise.all(
      key.split("|").map((u) => {
        const img = new Image();
        img.src = u;
        return img.decode().catch(() => undefined);
      }),
    ).then(finish, finish);
    return finish;
  }, [handle, key]);
};

/** Where a flag sits inside a letter (CSS background-position): the hoist for flags whose emblem is there. */
const FLAG_POS: Record<string, string> = { cn: "0% 20%", za: "0% 50%", cu: "0% 50%", ae: "0% 50%", my: "0% 0%", us: "0% 0%", uz: "0% 0%", by: "0% 50%" };

/** A word in letters filled with flags (one flag per letter, cycling), with a white edge and a soft
 * shadow. `bt` settles the letters one after another (they are visible from the first frame). */
export const FlagWord: React.FC<{ text: string; flags: string[]; size: number; bt?: number; stagger?: number }> = ({ text, flags, size, bt = 600, stagger = 4 }) => {
  const urls = flags.map(flagDataUrl);
  useImagesReady(urls);
  const letters = [...text];
  const edge = Math.max(1.5, size * 0.008);
  return (
    <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "center", gap: size * 0.015, filter: `drop-shadow(0 ${size * 0.035}px ${size * 0.05}px rgba(0,0,0,0.6))` }}>
      {letters.map((ch, i) => {
        const code = flags[i % flags.length];
        const p = spr(bt, i * stagger, 190, 13);
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              fontFamily: fonts.body,
              fontWeight: 900,
              fontSize: size,
              lineHeight: 0.9,
              backgroundImage: `url("${urls[i % urls.length]}")`,
              backgroundSize: "cover",
              backgroundPosition: FLAG_POS[code] ?? "50% 50%",
              WebkitBackgroundClip: "text",
              backgroundClip: "text",
              color: "transparent",
              // the white edge is traced around the letter's silhouette (a text stroke would also draw
              // the font's overlapping contours inside the R)
              filter: [
                [1, 0],
                [-1, 0],
                [0, 1],
                [0, -1],
              ]
                .map(([x, y]) => `drop-shadow(${x * edge}px ${y * edge}px 0 rgba(255,255,255,0.95))`)
                .join(" "),
              // visible from the first frame (a Short's cover is its first frame); the letters only settle
              transform: `translateY(${(1 - p) * size * 0.08}px) scale(${0.86 + 0.14 * p})`,
            }}
          >
            {ch}
          </span>
        );
      })}
    </div>
  );
};

/** A flag in a w x h box with a satin sheen and a thin edge (inline SVG). */
export const FlagCard: React.FC<{ code: string; w: number; h: number; radius?: number }> = ({ code, w, h, radius = 8 }) => {
  const id = `fc-${code}-${Math.round(w)}`;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ display: "block", overflow: "visible" }}>
      <defs>
        <clipPath id={id}>
          <rect width={w} height={h} rx={radius} />
        </clipPath>
        <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="1" y2="0.35">
          <stop offset="0" stopColor="#fff" stopOpacity={0.16} />
          <stop offset="0.35" stopColor="#fff" stopOpacity={0} />
          <stop offset="0.62" stopColor="#000" stopOpacity={0.1} />
          <stop offset="0.8" stopColor="#fff" stopOpacity={0.08} />
          <stop offset="1" stopColor="#000" stopOpacity={0.12} />
        </linearGradient>
      </defs>
      <g clipPath={`url(#${id})`}>
        <FlagFace code={code} w={w} h={h} />
        <rect width={w} height={h} fill={`url(#${id}-sheen)`} />
      </g>
      <rect width={w} height={h} rx={radius} fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth={2} />
    </svg>
  );
};

/** File photos in a cool monochrome, like a monitored feed. */
const photoFilter = "grayscale(1) sepia(0.35) hue-rotate(180deg) saturate(1.4) brightness(0.88) contrast(1.12)";

export const TerminalWidget: React.FC<{ widget: Widget & { side?: WidgetSide }; bt: number; bd: number }> = ({ widget: w, bt, bd }) => {
  const L = useLayout();
  // V: a vertical Short (1080x1920); every layout below has a landscape and a vertical variant
  const V = L.vertical;
  const side: WidgetSide = V ? "center" : (w.side ?? "center");
  /** Full-width column for centred text widgets: `top` in landscape, `vTop` in a Short. */
  const column = (top: number, vTop: number, gap: number): React.CSSProperties => ({
    position: "absolute",
    left: V ? L.stage.x : 0,
    right: V ? L.W - L.stage.x - L.stage.w : 0,
    top: V ? vTop : top,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    textAlign: V ? "center" : undefined,
    gap,
  });
  switch (w.kind) {
    case "map":
      return w.under ? null : <MapView w={w} bt={bt} bd={bd} terminal />;
    case "globe":
      return <GlobeView w={w} bt={bt} bd={bd} />;
    case "title": {
      const subAt = 16;
      const kicker = w.kicker ?? BRAND.kicker;
      return (
        <div style={column(250, 560, V ? 34 : 30)}>
          {kicker && <Mono size={V ? 24 : 30} style={{ letterSpacing: V ? 5 : 8, opacity: spr(bt, 0) }}>{`[ ${kicker.toUpperCase()} ]`}</Mono>}
          <GlowTitle text={w.title.toUpperCase()} size={V ? (w.title.length > 12 ? 112 : 132) : w.title.length > 16 ? 140 : 168} bt={bt} />
          {w.sub && (
            <Mono size={V ? 34 : 40} color={T.text} style={{ letterSpacing: V ? 3 : 4 }}>
              {"> "}
              {typed(w.sub.toUpperCase(), bt, subAt)}
              <Cursor bt={bt} />
            </Mono>
          )}
        </div>
      );
    }
    case "logo":
      return (
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}>
          <div style={{ position: "absolute", left: 0, top: V ? 840 : 560, width: L.W, height: V ? 200 : 220 }}>
            <SignalLine w={L.W} h={V ? 200 : 220} k={interpolate(bt, [0, 40], [0, 1], clamp)} bt={bt} />
          </div>
          <div style={{ position: "absolute", left: V ? L.stage.x : 300, top: V ? 620 : 330 }}>
            <TerminalLogo size={V ? 70 : 120} bt={bt} tagline={w.tagline} />
          </div>
          {w.definition && (
            <div style={{ position: "absolute", left: V ? L.stage.x : 300, top: V ? 1060 : 820, maxWidth: V ? L.stage.w : 1300, fontFamily: fonts.body, fontWeight: 600, fontSize: V ? 30 : 34, color: T.muted, opacity: spr(bt, 30) }}>
              <span style={{ color: T.text, fontWeight: 800 }}>{(w.term ?? BRAND.name).toLowerCase()}</span> ({LABELS.noun}): {w.definition}
            </div>
          )}
        </div>
      );
    case "endcard": {
      const click = bt > 50 && bt < 80;
      return (
        <div style={column(150, 500, 46)}>
          <GlowTitle text={(w.ask ?? LABELS.endcardAsk).toUpperCase()} size={V ? 80 : 96} bt={bt} />
          <div style={{ position: "relative", fontFamily: fonts.mono, fontWeight: 700, fontSize: V ? 40 : 46, letterSpacing: 6, color: click || bt >= 80 ? T.bg : T.accent, background: click || bt >= 80 ? T.accent : "transparent", border: `3px solid ${T.accent}`, padding: "14px 46px", boxShadow: `0 0 30px ${T.accent}66`, opacity: spr(bt, 14) }}>
            {L.platform === "instagram" ? (click || bt >= 80 ? LABELS.following : `[ ${LABELS.follow} ]`) : click || bt >= 80 ? LABELS.subscribed : `[ ${LABELS.subscribe} ]`}
          </div>
          {w.next && <Mono size={V ? 30 : 30} color={V ? T.text : T.muted} style={V ? { whiteSpace: "pre-line", lineHeight: 1.4 } : undefined}>{w.next}</Mono>}
        </div>
      );
    }
    case "stat": {
      const k = w.count === false ? 1 : interpolate(bt, [4, Math.min(36, bd * 0.6)], [0, 1], { ...clamp, easing: (x) => 1 - Math.pow(1 - x, 3) });
      const col = toneOf(w.tone ?? "green");
      const m = w.value.match(/^(\D*)([\d,]+(?:\.\d+)?)(.*)$/);
      // count up; keep the written decimals ("$84.6B") and thousands separators only if the value was
      // written with them (years stay "2027")
      const dec = m ? (m[2].split(".")[1] ?? "").length : 0;
      const n0 = m ? Number(m[2].replace(/,/g, "")) * k : 0;
      const num = m && m[2].includes(",") ? n0.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec }) : n0.toFixed(dec);
      const shown = m ? `${m[1]}${num}${m[3]}` : w.value;
      return (
        <div style={column(230, 540, 16)}>
          <div style={{ fontFamily: fonts.mono, fontWeight: 700, fontSize: V ? (w.value.length > 6 ? 140 : w.value.length > 4 ? 180 : 230) : w.value.length > 8 ? 170 : 230, color: col, lineHeight: 1, textShadow: `0 0 40px ${col}AA` }}>{shown}</div>
          {w.label && <Mono size={V ? 46 : 56} color={T.text} style={{ letterSpacing: V ? 6 : 10 }}>{w.label.toUpperCase()}</Mono>}
          {w.sub && <Mono size={V ? 32 : 32} color={T.muted} style={V ? { lineHeight: 1.4 } : undefined}>{typed(`// ${w.sub}`, bt, 12)}</Mono>}
        </div>
      );
    }
    case "list": {
      const n = w.items.length;
      return (
        <TPanel bt={bt} side={side} title={w.title} tone={w.stamp ? "red" : "green"}>
          <div style={{ display: "flex", flexDirection: "column", gap: 22, marginTop: 10, marginBottom: V && w.stamp ? 110 : 0 }}>
            {w.items.map((it, i) => {
              const at = 10 + i * Math.min(24, (bd * 0.55) / Math.max(1, n));
              const mark = w.style === "cross" ? "[x]" : w.style === "check" ? "[+]" : ">";
              return (
                <div key={i} style={{ display: "flex", gap: 18, fontFamily: fonts.mono, fontWeight: 700, fontSize: V ? (n > 4 ? 36 : 42) : n > 4 ? 38 : 46, lineHeight: V ? 1.3 : undefined, color: bt >= at ? T.text : "transparent" }}>
                  <span style={{ color: T.accent }}>{bt >= at ? mark : ""}</span>
                  <span>{typed(it, bt, at, 60)}</span>
                </div>
              );
            })}
          </div>
          {w.stamp && (
            <div
              style={{
                position: "absolute",
                right: V ? 40 : 60,
                bottom: V ? 40 : 60,
                fontFamily: fonts.mono,
                fontWeight: 700,
                fontSize: V ? 54 : 64,
                letterSpacing: 6,
                color: T.red,
                border: `5px solid ${T.red}`,
                padding: "6px 26px",
                transform: `rotate(-8deg) scale(${1.6 - 0.6 * spr(bt, 10 + n * 20, 300, 16)})`,
                opacity: spr(bt, 10 + n * 20, 300, 16),
                textShadow: `0 0 16px ${T.red}`,
                boxShadow: `0 0 16px ${T.red}66`,
              }}
            >
              {w.stamp.toUpperCase()}
            </div>
          )}
        </TPanel>
      );
    }
    case "bars": {
      const max = Math.max(...w.bars.map((b) => b.value), 1);
      const n = w.bars.length;
      return (
        <TPanel bt={bt} side={side} title={w.title}>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: V ? 40 : 46 }}>
            {w.bars.map((b, i) => {
              const at = 8 + i * Math.min(18, (bd * 0.5) / n);
              const k = interpolate(bt, [at, at + 24], [0, 1], { ...clamp, easing: (x) => 1 - Math.pow(1 - x, 3) });
              const col = toneOf(b.tone);
              const valueText = k > 0 ? (b.text ?? Math.round(b.value * k).toLocaleString("en-US")) : "";
              if (V)
                return (
                  <div key={b.label} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", fontFamily: fonts.mono, fontWeight: 700 }}>
                      <span style={{ fontSize: 32, color: T.text }}>{b.label.toUpperCase()}</span>
                      <span style={{ fontSize: 40, color: col }}>{valueText}</span>
                    </div>
                    <div style={{ height: 56, border: `2px solid ${col}66`, position: "relative" }}>
                      <div style={{ width: `${(b.value / max) * 100 * k}%`, height: "100%", background: `repeating-linear-gradient(90deg, ${col} 0 14px, ${col}55 14px 18px)`, boxShadow: `0 0 18px ${col}88` }} />
                    </div>
                  </div>
                );
              return (
                <div key={b.label} style={{ display: "flex", alignItems: "center", gap: 26 }}>
                  <div style={{ width: 300, fontFamily: fonts.mono, fontWeight: 700, fontSize: 36, color: T.text, textAlign: "right" }}>{b.label.toUpperCase()}</div>
                  <div style={{ flex: 1, height: 64, border: `2px solid ${col}66`, position: "relative" }}>
                    <div style={{ width: `${(b.value / max) * 100 * k}%`, height: "100%", background: `repeating-linear-gradient(90deg, ${col} 0 14px, ${col}55 14px 18px)`, boxShadow: `0 0 18px ${col}88` }} />
                  </div>
                  <div style={{ width: 200, fontFamily: fonts.mono, fontWeight: 700, fontSize: 44, color: col }}>{k > 0 ? (b.text ?? Math.round(b.value * k).toLocaleString("en-US")) : ""}</div>
                </div>
              );
            })}
          </div>
        </TPanel>
      );
    }
    case "quote": {
      const col = toneOf(w.tone ?? "green");
      const head = `${LABELS.quote} // ${w.who.toUpperCase()}${w.when ? ` // ${w.when.toUpperCase()}` : ""}`;
      const at = 12;
      // the landscape panel has a fixed height: long quotes get a smaller size so the whole text fits
      const n = w.text.length;
      const size = V ? (n > 150 ? 46 : n > 100 ? 52 : n > 60 ? 58 : 70) : n > 150 ? 52 : n > 100 ? 58 : n > 60 ? 64 : 82;
      return (
        <TPanel bt={bt} box={V ? undefined : { left: 210, top: 200, width: 1500, height: 470 }} minH={520} title={head} tone={w.tone ?? "green"} pad={V ? 44 : 50}>
          <div style={{ fontFamily: fonts.body, fontWeight: 800, fontSize: size, lineHeight: 1.18, color: T.white, textShadow: `0 0 20px ${col}55` }}>
            {"“"}
            {typed(w.text, bt, at, 30)}
            {bt >= typeEnd(w.text, at, 30) ? "”" : <Cursor bt={bt} color={col} />}
          </div>
          <div style={{ marginTop: V ? 44 : "auto", fontFamily: fonts.mono, fontWeight: 700, fontSize: V ? 28 : 30, lineHeight: V ? 1.35 : undefined, color: T.muted, opacity: spr(bt, typeEnd(w.text, at, 30)) }}>
            {"— "}
            {w.who}
            {w.when ? `, ${w.when}` : ""}
          </div>
        </TPanel>
      );
    }
    case "scenarios": {
      const n = w.items.length;
      // with a highlight the board is already on screen from the previous beat: no re-typing
      const bt0 = bt;
      bt = w.highlight !== undefined ? bt + 400 : bt;
      return (
        <div style={{ position: "absolute", left: V ? L.stage.x : 90, right: V ? L.W - L.stage.x - L.stage.w : 90, top: V ? L.stage.y - 30 : 80, display: "flex", flexDirection: "column", gap: V ? 26 : 34 }}>
          {w.title && <Mono size={V ? 30 : 40} style={{ textAlign: "center", letterSpacing: V ? 5 : 10 }}>{`[ ${w.title.toUpperCase()} ]`}</Mono>}
          <div style={{ position: "relative", display: "flex", flexDirection: V ? "column" : "row", gap: V ? 26 : 34, height: V ? 900 : 560 }}>
            {w.items.map((it, i) => {
              const hl = w.highlight === i;
              const dim = w.highlight !== undefined && !hl;
              const at = 6 + i * Math.min(16, (bd * 0.4) / n);
              return (
                <div key={i} style={{ position: "relative", flex: 1, opacity: dim ? 1 - 0.68 * Math.min(1, bt0 / 8) : 1, transform: `scale(${hl ? 1 + 0.03 * Math.min(1, bt0 / 8) : 1})` }}>
                  <TPanel bt={Math.max(0, bt - at)} box={{ left: 0, top: 0, width: "100%", height: "100%" }} title={it.label} tone={it.tone ?? ["green", "amber", "red"][i % 3]} pad={28}>
                    <div style={{ fontFamily: fonts.body, fontWeight: 700, fontSize: V ? 36 : 40, lineHeight: 1.22, color: T.text }}>{typed(it.text, bt, at + 8, 55)}</div>
                    {it.odds && (
                      <div style={{ marginTop: "auto", fontFamily: fonts.mono, fontWeight: 700, fontSize: V ? 24 : 28, color: toneOf(it.tone ?? ["green", "amber", "red"][i % 3]), letterSpacing: 3 }}>
                        {it.odds.toUpperCase()}
                      </div>
                    )}
                  </TPanel>
                </div>
              );
            })}
          </div>
        </div>
      );
    }
    case "versus": {
      const p2at = Math.min(bd * 0.25, 20);
      return (
        <div style={V ? { position: "absolute", left: L.stage.x, width: L.stage.w, top: L.stage.y + 40, height: 860, display: "flex", flexDirection: "column", gap: 50 } : { position: "absolute", left: 120, right: 120, top: 170, height: 520, display: "flex", gap: 60 }}>
          {[
            [w.leftHead ?? LABELS.versusLeft, w.left, w.leftSub, 0, "green"],
            [w.rightHead ?? LABELS.versusRight, w.right, w.rightSub, p2at, "red"],
          ].map(([head, text, sub, at, tone]) => (
            <div key={String(head)} style={{ position: "relative", flex: 1 }}>
              <TPanel bt={Math.max(0, bt - Number(at))} box={{ left: 0, top: 0, width: "100%", height: "100%" }} title={String(head)} tone={String(tone)} pad={40}>
                <div style={{ fontFamily: fonts.body, fontWeight: 900, fontSize: V ? (String(text).length > 30 ? 52 : 66) : String(text).length > 30 ? 60 : 78, lineHeight: 1.12, color: T.white }}>{typed(String(text), bt, Number(at) + 8, 40)}</div>
                {sub && <div style={{ marginTop: 22, fontFamily: fonts.mono, fontSize: 30, color: T.muted }}>{String(sub)}</div>}
              </TPanel>
            </div>
          ))}
        </div>
      );
    }
    case "memo": {
      const n = w.body.length;
      return (
        <TPanel bt={bt} side={side} title={`${LABELS.document} // ${w.from}`} pad={V ? 40 : 46}>
          <div style={{ fontFamily: fonts.body, fontWeight: 900, fontSize: V ? 50 : 58, lineHeight: V ? 1.1 : undefined, color: T.white, marginBottom: 26 }}>{w.title}</div>
          {w.body.map((line, i) => {
            const at = 14 + i * Math.min(30, (bd * 0.6) / n);
            return (
              <div key={i} style={{ fontFamily: fonts.mono, fontWeight: 700, fontSize: 36, lineHeight: 1.35, color: T.text, marginBottom: 12, minHeight: 48 }}>
                {typed(line, bt, at, 55)}
              </div>
            );
          })}
          {w.sign && <div style={{ marginTop: V ? 24 : "auto", fontFamily: fonts.mono, fontSize: V ? 26 : 30, color: T.muted }}>{`// ${w.sign}`}</div>}
        </TPanel>
      );
    }
    case "progress": {
      const k = interpolate(bt, [8, Math.max(20, bd * 0.7)], [0, 1], { ...clamp, easing: (x) => 1 - Math.pow(1 - x, 2) });
      const v = w.value * k;
      const col = toneOf(w.tone ?? "green");
      const segs = 40;
      return (
        <div style={{ position: "absolute", left: V ? L.stage.x : 260, width: V ? L.stage.w : 1400, top: V ? 560 : 330, display: "flex", flexDirection: "column", gap: 22 }}>
          <Mono size={V ? 42 : 54} color={T.text} style={{ letterSpacing: V ? 4 : 6 }}>{w.label.toUpperCase()}</Mono>
          <div style={{ display: "flex", gap: 6, height: 70 }}>
            {Array.from({ length: segs }).map((_, i) => (
              <div key={i} style={{ flex: 1, background: i / segs < v / 100 ? col : `${col}22`, boxShadow: i / segs < v / 100 ? `0 0 10px ${col}88` : undefined }} />
            ))}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <Mono size={34} color={T.muted}>{w.sub ? typed(`// ${w.sub}`, bt, 10) : ""}</Mono>
            <Mono size={40} color={col}>{`${v.toFixed(0)}%`}</Mono>
          </div>
        </div>
      );
    }
    case "poster":
      return (
        <div style={column(300, 600, 34)}>
          <GlowTitle text={w.text.toUpperCase()} size={V ? (w.text.length > 14 ? 96 : w.text.length > 9 ? 116 : 140) : w.text.length > 14 ? 130 : 170} bt={bt} color={w.tone ? toneOf(w.tone) : T.white} />
          {w.sub && (
            <Mono size={V ? 34 : 38} color={T.text} style={V ? { lineHeight: 1.4 } : undefined}>
              {typed(w.sub, bt, 14)}
              <Cursor bt={bt} />
            </Mono>
          )}
        </div>
      );
    case "clock":
      return (
        <div style={column(300, 620, 20)}>
          <div style={{ fontFamily: fonts.mono, fontWeight: 700, fontSize: V ? 160 : 200, color: toneOf(w.tone), textShadow: `0 0 40px ${toneOf(w.tone)}AA` }}>{w.time}</div>
          {w.label && <Mono size={48} color={T.text} style={{ letterSpacing: 10 }}>{w.label.toUpperCase()}</Mono>}
        </div>
      );
    case "log": {
      const n = w.lines.length;
      const timing = logTiming(w.lines, bd);
      const starts = timing.map((x) => x.start);
      return (
        <TPanel bt={bt} side={side} title={w.title ?? LABELS.log} tone={w.tone} pad={36}>
          {w.lines.map((l, i) => {
            const cps = timing[i].cps;
            const shown = typed(l, bt, starts[i], cps);
            const active = bt >= starts[i] && (i === n - 1 || bt < starts[i + 1]);
            return (
              <div key={i} style={{ fontFamily: fonts.mono, fontWeight: 700, fontSize: V ? 40 : 38, lineHeight: V ? 1.35 : 1.45, color: l.startsWith("!") ? T.red : T.text, minHeight: V ? 54 : 55, marginBottom: V ? 10 : 0 }}>
                {bt >= starts[i] ? <span style={{ color: T.accent }}>{"> "}</span> : null}
                {l.startsWith("!") ? shown.slice(1) : shown}
                {active && <Cursor bt={bt} />}
              </div>
            );
          })}
        </TPanel>
      );
    }
    case "dossier": {
      const col = toneOf(w.tone ?? "green");
      const n = w.fields.length;
      const photoP = interpolate(bt, [4, 20], [0, 1], clamp);
      // a Short: the photo across the top of a tall card, the fields underneath
      const box = V ? { left: L.stage.x, top: L.stage.y - 30, width: L.stage.w, height: L.stage.h + 20 } : { left: 150, top: 110, width: 1620, height: 660 };
      return (
        <TPanel bt={bt} side="center" box={box} title={`${LABELS.file} // ${w.name.toUpperCase()}`} tone={w.tone} pad={0}>
          <div style={{ display: "flex", flexDirection: V ? "column" : "row", height: "100%" }}>
            {w.flag && !w.photo && (
              <div style={{ position: "relative", flexShrink: 0, width: V ? "100%" : 560, height: V ? 430 : "100%", borderRight: V ? undefined : `2px solid ${col}66`, borderBottom: V ? `2px solid ${col}66` : undefined, overflow: "hidden", background: `radial-gradient(ellipse at 50% 45%, ${mix(T.bg2, T.blue, 0.15)} 0%, ${mix(T.bg, T.bg2, 0.25)} 75%)`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <div style={{ transform: `scale(${0.8 + 0.2 * spr(bt, 4, 160, 14)}) rotate(${(1 - spr(bt, 4, 160, 14)) * -4}deg)`, opacity: Math.min(1, spr(bt, 4) * 2), filter: "drop-shadow(0 14px 24px rgba(0,0,0,0.55))" }}>
                  <FlagCard code={w.flag} w={V ? 540 : 460} h={V ? 360 : 307} radius={10} />
                </div>
              </div>
            )}
            {w.photo && (
              <div style={{ position: "relative", flexShrink: 0, width: V ? "100%" : 560, height: V ? 430 : "100%", borderRight: V ? undefined : `2px solid ${col}66`, borderBottom: V ? `2px solid ${col}66` : undefined, overflow: "hidden", background: "#000" }}>
                <Img src={staticFile(w.photo)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: w.focus ?? "50% 30%", filter: photoFilter, clipPath: `inset(0 0 ${(1 - photoP) * 100}% 0)` }} />
                <div style={{ position: "absolute", left: 0, right: 0, top: `${photoP * 100}%`, height: 4, background: col, boxShadow: `0 0 18px ${col}`, opacity: photoP < 1 ? 1 : 0 }} />
                <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(0deg, rgba(0,0,0,0.3) 0 2px, transparent 2px 4px)" }} />
                <div style={{ position: "absolute", left: 10, bottom: 8, right: 10, fontFamily: fonts.body, fontWeight: 600, fontSize: 16, color: "#fff", textShadow: "0 1px 3px #000" }}>{creditLine(w.photo)}</div>
              </div>
            )}
            <div style={{ flex: 1, minHeight: 0, padding: V ? "26px 36px" : "34px 44px", display: "flex", flexDirection: "column", gap: V ? 14 : 18 }}>
              <div style={{ fontFamily: fonts.body, fontWeight: 900, fontSize: V ? 56 : 64, color: T.white, lineHeight: 1 }}>{w.name}</div>
              {w.role && <Mono size={V ? 26 : 30} color={T.muted}>{w.role.toUpperCase()}</Mono>}
              <div style={{ height: 2, background: `${col}55`, margin: "6px 0" }} />
              {w.fields.map(([k, v], i) => {
                // a short beat types faster so every field lands in time
                const quick = bd < 150;
                const at = (quick ? 10 : 16) + i * Math.min(quick ? 14 : 26, (bd * 0.6) / n);
                return (
                  <div key={k} style={{ display: "flex", gap: V ? 18 : 22, alignItems: "baseline", opacity: bt >= at ? 1 : 0 }}>
                    <div style={{ width: V ? 190 : 230, flexShrink: 0, fontFamily: fonts.mono, fontWeight: 700, fontSize: V ? 22 : 26, color: col, letterSpacing: 2 }}>{k.toUpperCase()}</div>
                    <div style={{ fontFamily: fonts.body, fontWeight: 700, fontSize: V ? 32 : 36, lineHeight: 1.2, color: T.text }}>{typed(v, bt, at, quick ? 110 : 60)}</div>
                  </div>
                );
              })}
              {w.status && (
                <div style={{ marginTop: "auto", alignSelf: "flex-start", fontFamily: fonts.mono, fontWeight: 700, fontSize: V ? 26 : 30, letterSpacing: 4, color: T.bg, background: col, padding: "6px 18px", opacity: spr(bt, 16 + n * 22) }}>
                  {w.status.toUpperCase()}
                </div>
              )}
            </div>
          </div>
        </TPanel>
      );
    }
    case "flagword":
      return (
        <div style={column(V ? 0 : 210, 470, V ? 40 : 34)}>
          {w.kicker && <Mono size={V ? 24 : 30} style={{ letterSpacing: V ? 5 : 8, opacity: spr(bt, 0) }}>{`[ ${w.kicker.toUpperCase()} ]`}</Mono>}
          <FlagWord text={w.text} flags={w.flags} size={V ? (w.text.length > 5 ? 170 : 210) : w.text.length > 6 ? 230 : 290} bt={bt} />
          {w.sub && (
            <Mono size={V ? 34 : 40} color={T.text} style={{ letterSpacing: V ? 3 : 4, ...(V ? { lineHeight: 1.4, textAlign: "center" } : {}) }}>
              {"> "}
              {typed(w.sub.toUpperCase(), bt, 22)}
              <Cursor bt={bt} />
            </Mono>
          )}
        </div>
      );
    case "flags": {
      const n = w.items.length;
      const cols = w.cols ?? (V ? (n <= 4 ? 2 : n <= 9 ? 3 : 4) : n <= 5 ? n : n <= 10 ? 5 : 6);
      const rows = Math.ceil(n / cols);
      const areaW = V ? L.stage.w : 1700;
      const gap = V ? 22 : cols >= 6 ? 30 : 38;
      const tileW = Math.min(V ? 440 : 360, (areaW - gap * (cols - 1)) / cols);
      const flagH = tileW / 1.5;
      const labelSize = V ? (cols >= 4 ? 28 : 34) : cols >= 6 ? 30 : 34;
      const step = w.shown ? 0 : Math.min(9, (bd * 0.5) / Math.max(1, n));
      const hl = new Set(w.highlight ?? []);
      // centre the block (title + rows) in the frame above the captions, or in a Short's stage
      const anySub = w.items.some((it) => it.sub);
      const rowGap = V ? 30 : 34;
      const rowH = flagH + 10 + labelSize * 1.05 + (anySub ? 36 : 0);
      const total = (w.title ? (V ? 42 : 50) + (V ? 34 : 44) : 0) + rows * rowH + (rows - 1) * rowGap;
      const top = V ? Math.max(L.stage.y - 70, L.stage.y + (L.stage.h - total) / 2) : Math.max(50, 50 + (850 - total) / 2);
      return (
        <div style={{ position: "absolute", left: V ? L.stage.x : 110, width: areaW, top, display: "flex", flexDirection: "column", alignItems: "center", gap: V ? 34 : 44 }}>
          {w.title && <Mono size={V ? 30 : 38} style={{ textAlign: "center", letterSpacing: V ? 5 : 9, opacity: spr(bt, 0) }}>{`[ ${w.title.toUpperCase()} ]`}</Mono>}
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: `${rowGap}px ${gap}px`, width: areaW }}>
            {w.items.map((it, i) => {
              const p = w.shown ? 1 : spr(bt, 6 + i * step, 200, 15);
              const lit = hl.size === 0 || hl.has(i);
              const dimK = hl.size && !lit ? Math.min(1, bt / 8) : 0;
              const pending = it.pending || !it.code;
              return (
                <div key={i} style={{ width: tileW, display: "flex", flexDirection: "column", alignItems: "center", gap: 10, opacity: Math.min(1, p * 2) * (1 - 0.7 * dimK), filter: dimK ? `grayscale(${0.8 * dimK})` : undefined, transform: `translateY(${(1 - p) * 40}px) scale(${(0.75 + 0.25 * p) * (hl.size && lit ? 1 + 0.05 * Math.min(1, bt / 8) : 1)})` }}>
                  <div style={{ position: "relative", filter: lit && hl.size ? `drop-shadow(0 0 18px ${T.accent}AA)` : "drop-shadow(0 12px 18px rgba(0,0,0,0.5))" }}>
                    {pending ? (
                      <div style={{ width: tileW, height: flagH, boxSizing: "border-box", border: `3px dashed ${T.muted}`, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: fonts.body, fontWeight: 900, fontSize: flagH * 0.55, color: T.muted, background: "rgba(255,255,255,0.03)" }}>?</div>
                    ) : (
                      <FlagCard code={it.code!} w={tileW} h={flagH} />
                    )}
                    {lit && hl.size > 0 && <div style={{ position: "absolute", inset: -6, border: `3px solid ${T.accent}`, borderRadius: 12 }} />}
                  </div>
                  <div style={{ fontFamily: fonts.body, fontWeight: 800, fontSize: labelSize, lineHeight: 1.05, color: T.white, textAlign: "center" }}>{it.label}</div>
                  {it.sub && <div style={{ fontFamily: fonts.mono, fontWeight: 700, fontSize: V ? 20 : 21, letterSpacing: 1, color: pending ? T.muted : T.accent, textAlign: "center", lineHeight: 1.2 }}>{it.sub.toUpperCase()}</div>}
                </div>
              );
            })}
          </div>
        </div>
      );
    }
    default:
      return null;
  }
};
