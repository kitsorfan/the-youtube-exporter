import React from "react";
import { interpolate, spring } from "remotion";
import type { Widget, WidgetSide } from "../types";
import { useLayout } from "../lib/layout";
import { usePalette } from "../stage/palette";
import { BRAND, C, fonts, LABELS, toneColor } from "../theme";
import { MapView } from "./MapWidget";
import { TerminalWidget } from "./TerminalWidgets";

// Widgets: big readable UI elements laid over (or beside) the stage. Their items reveal across the
// beat: `bt` = frames since the beat started, `bd` = beat length in frames.

const INK = "#1D1D22";
const clampX = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const spr = (f: number, at: number, stiff = 200, damp = 15) => (f < at ? 0 : spring({ frame: f - at, fps: 30, config: { stiffness: stiff, damping: damp, mass: 0.7 } }));

const BOX: Record<WidgetSide, React.CSSProperties> = {
  center: { left: 330, top: 80, width: 1260, height: 680 },
  left: { left: 60, top: 90, width: 960, height: 660 },
  right: { left: 900, top: 90, width: 960, height: 660 },
  top: { left: 260, top: 46, width: 1400, height: 330 },
};

/** Reveal frame for item k of n, spread over the first ~70% of the beat. */
const revealAt = (k: number, n: number, bd: number, start = 8) => {
  const span = Math.max(10, bd * 0.68 - start);
  const step = Math.min(22, span / Math.max(n, 1));
  return start + k * step;
};

const Panel: React.FC<{ bt: number; side: WidgetSide; title?: string; children: React.ReactNode; bg?: string; pad?: number; titleBg?: string; style?: React.CSSProperties }> = ({
  bt,
  side,
  title,
  children,
  bg = "#fff",
  pad = 34,
  titleBg = INK,
  style,
}) => {
  const p = spr(bt, 1, 240, 17);
  return (
    <div
      style={{
        position: "absolute",
        ...BOX[side],
        transform: `scale(${0.86 + 0.14 * p}) rotate(${(1 - p) * -2}deg)`,
        opacity: interpolate(p, [0, 0.3], [0, 1], clampX),
        display: "flex",
        flexDirection: "column",
        ...style,
      }}
    >
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          background: bg,
          border: `6px solid ${INK}`,
          borderRadius: 26,
          boxShadow: "0 14px 0 rgba(0,0,0,0.18)",
          overflow: "hidden",
          fontFamily: fonts.body,
          color: INK,
        }}
      >
        {title && (
          <div style={{ background: titleBg, color: "#fff", fontFamily: fonts.display, fontSize: 46, letterSpacing: 1, padding: "10px 30px 12px", lineHeight: 1.1 }}>{title}</div>
        )}
        <div style={{ flex: 1, padding: pad, display: "flex", flexDirection: "column", minHeight: 0 }}>{children}</div>
      </div>
    </div>
  );
};

const Stamp: React.FC<{ text: string; bt: number; at: number; color?: string; right?: number; bottom?: number }> = ({ text, bt, at, color = C.red, right = 40, bottom = 40 }) => {
  const p = spr(bt, at, 300, 18);
  if (p <= 0) return null;
  return (
    <div
      style={{
        position: "absolute",
        right,
        bottom,
        transform: `rotate(-12deg) scale(${2.2 - 1.2 * p})`,
        opacity: Math.min(1, p * 1.5),
        border: `8px solid ${color}`,
        color,
        borderRadius: 14,
        padding: "6px 22px",
        fontFamily: fonts.display,
        fontSize: 64,
        letterSpacing: 2,
        background: "rgba(255,255,255,0.85)",
      }}
    >
      {text}
    </div>
  );
};

const parseNumber = (s: string) => {
  const m = s.match(/^([^\d-]*)(-?[\d,]*\.?\d+)(.*)$/);
  if (!m) return null;
  const n = Number(m[2].replace(/,/g, ""));
  if (!Number.isFinite(n)) return null;
  const decimals = (m[2].split(".")[1] ?? "").length;
  return { prefix: m[1], value: n, suffix: m[3], decimals, commas: m[2].includes(",") };
};

export const formatCount = (target: string, k: number) => {
  const p = parseNumber(target);
  if (!p) return target;
  const v = p.value * k;
  let body = v.toFixed(p.decimals);
  if (p.commas || Math.abs(p.value) >= 10000) body = Number(body).toLocaleString("en-US", { minimumFractionDigits: p.decimals, maximumFractionDigits: p.decimals });
  return `${p.prefix}${body}${p.suffix}`;
};

const colorCycle = [C.blue, C.purple, C.red, C.green, C.orange, C.pink];
const hashColor = (s: string) => colorCycle[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % colorCycle.length];

// ------------------------------------------------------------------------------------------------

/** Big rounded title text of the cel look: cream fill, dark outline, a hard drop shadow. */
export const celTitleStyle = (size: number): React.CSSProperties => ({
  fontFamily: fonts.round,
  fontWeight: 900,
  fontSize: size,
  lineHeight: 1.02,
  color: CEL_CREAM,
  WebkitTextStroke: `${Math.round(size * 0.1)}px ${CEL_INK}`,
  paintOrder: "stroke fill",
  textShadow: `0 ${Math.round(size * 0.07)}px 0 ${CEL_INK}`,
  textAlign: "center",
  letterSpacing: Math.round(size * 0.035),
  wordSpacing: Math.round(size * 0.12),
});
const CEL_CREAM = "#FFF6DE";
const CEL_INK = "#161A26";

/** Widget kinds the terminal look draws itself (the rest keep their cartoon style). */
const TERMINAL_KINDS = new Set(["map", "globe", "title", "logo", "endcard", "stat", "list", "bars", "quote", "scenarios", "versus", "memo", "progress", "poster", "clock", "log", "dossier", "flagword", "flags"]);

/** The channel word mark (cartoon looks): the first words of the channel name over a dark monitor
 * screen with a live pulse line and the last word on it (a one-word name sits on the screen alone).
 * `p` and `m` (0..1) animate the two parts in; `bt` moves the pulse. */
export const LogoMark: React.FC<{ size: number; p?: number; m?: number; bt?: number; name?: string }> = ({ size, p = 1, m = 1, bt = 40, name = BRAND.name }) => {
  const words = name.toUpperCase().split(/\s+/).filter(Boolean);
  const top = words.length > 1 ? words.slice(0, -1).join(" ") : "";
  const screen = words[words.length - 1] ?? "";
  const w = size * 6.2;
  const screenSize = Math.min(size * 0.62, (w * 0.86) / Math.max(1, screen.length * 0.82));
  const h = size * 0.95;
  const pulse = (x: number) => {
    // a calm line with one spike (a heartbeat / seismograph)
    const u = x / w;
    const spike = Math.exp(-Math.pow((u - 0.5) * 22, 2));
    return h * 0.5 - spike * h * 0.36 * Math.sin(u * 60) - Math.sin(u * 14 + bt * 0.15) * h * 0.04;
  };
  const pts = Array.from({ length: 121 }, (_, i) => `${(i / 120) * w},${pulse((i / 120) * w).toFixed(1)}`).join(" ");
  const sweep = ((bt * 9) % (w + 200)) - 100;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: size * 0.08 }}>
      {top && <div style={{ ...celTitleStyle(Math.min(size, (size * 9) / Math.max(1, top.length * 0.8))), opacity: Math.min(1, p * 2), transform: `scale(${0.85 + 0.15 * p})`, lineHeight: 1, whiteSpace: "nowrap" }}>{top}</div>}
      <div style={{ position: "relative", width: w, height: h, background: "#0F1A2B", border: `${size * 0.06}px solid ${CEL_INK}`, borderRadius: size * 0.16, boxShadow: `0 ${size * 0.07}px 0 ${CEL_INK}`, overflow: "hidden", transform: `scale(${m})` }}>
        <svg width={w} height={h} style={{ position: "absolute", inset: 0 }}>
          <polyline points={pts} fill="none" stroke="#3BD67E" strokeWidth={size * 0.05} strokeLinejoin="round" opacity={0.85} />
          <rect x={sweep} y={0} width={60} height={h} fill="#3BD67E" opacity={0.12} />
        </svg>
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: fonts.round, fontWeight: 900, fontSize: screenSize, letterSpacing: screenSize * 0.22, color: CEL_CREAM, WebkitTextStroke: `${size * 0.05}px ${CEL_INK}`, paintOrder: "stroke fill", whiteSpace: "nowrap" }}>
          {screen}
        </div>
      </div>
    </div>
  );
};

export const WidgetView: React.FC<{ widget: Widget & { side?: WidgetSide }; bt: number; bd: number }> = ({ widget: w, bt, bd }) => {
  const side: WidgetSide = w.side ?? "center";
  const pal = usePalette();
  const insta = useLayout().platform === "instagram";
  if (pal.terminal) {
    const tw = <TerminalWidget widget={w} bt={bt} bd={bd} />;
    if (TERMINAL_KINDS.has(w.kind)) return tw;
  }
  const cel = Boolean(pal.cel);
  if (cel && w.kind === "title") {
    const p = spr(bt, 2, 240, 15);
    const p2 = spr(bt, 16, 300, 16);
    return (
      <div style={{ position: "absolute", left: 0, right: 0, top: 46, display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
        <div style={{ ...celTitleStyle(w.title.length > 18 ? 132 : 150), whiteSpace: "pre-line", maxWidth: 1600, transform: `scale(${1.6 - 0.6 * p})`, opacity: Math.min(1, p * 2) }}>{w.title.toUpperCase()}</div>
        {w.sub && (
          <div
            style={{
              fontFamily: fonts.round,
              fontWeight: 900,
              fontSize: 64,
              color: "#fff",
              background: C.red,
              border: `7px solid ${CEL_INK}`,
              borderRadius: 18,
              padding: "2px 30px 6px",
              transform: `rotate(-2deg) scale(${p2})`,
              boxShadow: `0 10px 0 ${CEL_INK}`,
            }}
          >
            {w.sub.toUpperCase()}
          </div>
        )}
      </div>
    );
  }
  if (cel && w.kind === "endcard") {
    const p = spr(bt, 2);
    const b = spr(bt, 16, 300, 12);
    const click = bt > 50 && bt < 80;
    return (
      <div style={{ position: "absolute", left: 0, right: 0, top: 80, display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
        <div style={{ ...celTitleStyle(118), whiteSpace: "pre-line", opacity: p, transform: `scale(${0.8 + 0.2 * p})` }}>{(w.ask ?? LABELS.endcardAsk).toUpperCase()}</div>
        <div
          style={{
            background: click ? "#8A8F9C" : C.red,
            color: "#fff",
            fontFamily: fonts.round,
            fontWeight: 900,
            fontSize: 58,
            padding: "12px 54px",
            borderRadius: 22,
            border: `7px solid ${CEL_INK}`,
            transform: `scale(${b * (click ? 0.94 : 1)})`,
            boxShadow: `0 10px 0 ${CEL_INK}`,
          }}
        >
          {insta ? (click || bt >= 80 ? `${LABELS.following} ✓` : LABELS.follow) : click || bt >= 80 ? `${LABELS.subscribed} ✓` : LABELS.subscribe}
        </div>
      </div>
    );
  }
  if (w.kind === "map") return w.under ? null : <MapView w={w} bt={bt} bd={bd} />;
  switch (w.kind) {
    case "quote": {
      // an exact public statement with its attribution (never a paraphrase in quote marks)
      const p = spr(bt, 2, 220, 16);
      const a = spr(bt, 18, 220, 16);
      const col = toneColor(w.tone ?? "blue");
      const long = w.text.length > 70;
      return (
        <div style={{ position: "absolute", left: 210, right: 210, top: 150, display: "flex", flexDirection: "column", gap: 26, opacity: Math.min(1, p * 2), transform: `translateY(${(1 - p) * 40}px)` }}>
          <div style={{ position: "relative", background: CEL_CREAM, border: `7px solid ${CEL_INK}`, borderLeft: `26px solid ${col}`, borderRadius: 26, padding: "40px 56px 44px 70px", boxShadow: `0 14px 0 ${CEL_INK}` }}>
            <div style={{ position: "absolute", left: 18, top: -40, fontFamily: fonts.round, fontWeight: 900, fontSize: 190, lineHeight: 1, color: col, WebkitTextStroke: `8px ${CEL_INK}`, paintOrder: "stroke fill" }}>“</div>
            <div style={{ fontFamily: fonts.round, fontWeight: 800, fontSize: long ? 60 : 76, lineHeight: 1.18, color: CEL_INK }}>{w.text}</div>
          </div>
          <div style={{ alignSelf: "flex-end", opacity: a, transform: `translateX(${(1 - a) * 40}px)`, fontFamily: fonts.body, fontWeight: 900, fontSize: 40, color: "#fff", background: CEL_INK, borderRadius: 14, padding: "8px 26px" }}>
            {"— "}
            {w.who}
            {w.when && <span style={{ fontWeight: 600, color: "#C9CFD8" }}>, {w.when}</span>}
          </div>
        </div>
      );
    }
    case "scenarios": {
      const n = w.items.length;
      return (
        <div style={{ position: "absolute", left: 110, right: 110, top: 60, display: "flex", flexDirection: "column", gap: 22 }}>
          {w.title && <div style={{ ...celTitleStyle(84), opacity: spr(bt, 1) }}>{w.title.toUpperCase()}</div>}
          <div style={{ display: "flex", gap: 30, alignItems: "stretch" }}>
            {w.items.map((it, i) => {
              const p = spr(bt, revealAt(i, n, bd, 6), 200, 16);
              const hl = w.highlight === i;
              const col = toneColor(it.tone ?? ["green", "gold", "red"][i % 3]);
              return (
                <div
                  key={i}
                  style={{
                    flex: 1,
                    background: CEL_CREAM,
                    border: `7px solid ${CEL_INK}`,
                    borderRadius: 24,
                    overflow: "hidden",
                    boxShadow: `0 ${hl ? 16 : 10}px 0 ${CEL_INK}`,
                    transform: `translateY(${(1 - p) * 60 - (hl ? 14 : 0)}px) scale(${hl ? 1.04 : 1})`,
                    opacity: w.highlight !== undefined && !hl ? 0.55 * Math.min(1, p * 2) : Math.min(1, p * 2),
                    display: "flex",
                    flexDirection: "column",
                  }}
                >
                  <div style={{ background: col, color: "#fff", fontFamily: fonts.round, fontWeight: 900, fontSize: 40, padding: "8px 24px", borderBottom: `6px solid ${CEL_INK}`, WebkitTextStroke: `2px ${CEL_INK}`, paintOrder: "stroke fill" }}>{it.label.toUpperCase()}</div>
                  <div style={{ flex: 1, padding: "22px 26px", fontFamily: fonts.body, fontWeight: 800, fontSize: 38, lineHeight: 1.2, color: CEL_INK }}>{it.text}</div>
                  {it.odds && <div style={{ margin: "0 22px 22px", alignSelf: "flex-start", fontFamily: fonts.marker, fontSize: 34, color: C.red }}>{it.odds}</div>}
                </div>
              );
            })}
          </div>
        </div>
      );
    }
    case "portal": {
      // a request form: values type themselves in, errors appear in red under their field
      const n = w.fields.length;
      const accent = toneColor(w.tone ?? "blue");
      const btnAt = revealAt(n, n + 1, bd);
      const pressed = bt > btnAt + 10 && bt < btnAt + 18;
      return (
        <Panel bt={bt} side={side} title={w.title ?? "THE PORTAL"} titleBg="#24345E" pad={30}>
          {w.heading && <div style={{ fontWeight: 900, fontSize: 42, marginBottom: 16, lineHeight: 1.1 }}>{w.heading}</div>}
          <div style={{ display: "flex", flexDirection: "column", gap: n > 4 ? 12 : 18 }}>
            {w.fields.map((fl, i) => {
              const at = revealAt(i, n + 1, bd);
              const shown = bt < at ? 0 : Math.min(fl.value.length, Math.floor((bt - at) * 1.4) + 1);
              const typing = shown > 0 && shown < fl.value.length;
              const errAt = at + fl.value.length / 1.4 + 6;
              const errP = spr(bt, errAt, 320, 12);
              const shake = errP > 0 && bt - errAt < 12 ? Math.sin((bt - errAt) * 2.4) * 8 * (1 - (bt - errAt) / 12) : 0;
              return (
                <div key={fl.label + i} style={{ opacity: bt < at - 4 ? 0.35 : 1 }}>
                  <div style={{ fontWeight: 800, fontSize: 22, letterSpacing: 1.5, color: "#5B6272", marginBottom: 5 }}>{fl.label.toUpperCase()}</div>
                  <div
                    style={{
                      border: `4px solid ${fl.error && errP > 0 ? C.red : INK}`,
                      borderRadius: 10,
                      padding: "8px 16px",
                      fontSize: n > 4 ? 28 : 32,
                      fontWeight: 700,
                      minHeight: n > 4 ? 34 : 40,
                      background: "#FBFCFE",
                      transform: `translateX(${shake}px)`,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                    }}
                  >
                    {fl.value.slice(0, shown)}
                    {typing && <span style={{ color: accent }}>|</span>}
                  </div>
                  {fl.error && errP > 0 && <div style={{ color: C.red, fontWeight: 800, fontSize: 24, marginTop: 4, opacity: Math.min(1, errP * 2) }}>⚠ {fl.error}</div>}
                </div>
              );
            })}
          </div>
          {w.button && (
            <div style={{ marginTop: "auto", alignSelf: "flex-end", opacity: spr(bt, btnAt), background: accent, color: "#fff", fontWeight: 900, fontSize: 32, padding: "10px 34px", borderRadius: 14, border: `4px solid ${INK}`, transform: `scale(${pressed ? 0.93 : 1})`, boxShadow: `0 ${pressed ? 2 : 7}px 0 ${INK}` }}>
              {w.button}
            </div>
          )}
          {w.stamp && <Stamp text={w.stamp} bt={bt} at={btnAt + 14} right={w.button ? 300 : 40} bottom={30} />}
        </Panel>
      );
    }
    case "title": {
      const p = spr(bt, 2, 260, 14);
      const p2 = spr(bt, 14, 300, 16);
      return (
        <div style={{ position: "absolute", left: 0, right: 0, top: 150, display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
          {w.kicker && (
            <div style={{ fontFamily: fonts.body, fontWeight: 900, fontSize: 34, letterSpacing: 8, color: INK, opacity: p, background: C.yellow, padding: "6px 20px", border: `5px solid ${INK}` }}>{w.kicker}</div>
          )}
          <div
            style={{
              fontFamily: fonts.display,
              fontSize: w.title.length > 18 ? 150 : 180,
              lineHeight: 0.95,
              color: "#fff",
              WebkitTextStroke: `14px ${INK}`,
              paintOrder: "stroke fill",
              textAlign: "center",
              transform: `scale(${2 - p}) rotate(${(1 - p) * -6}deg)`,
              opacity: Math.min(1, p * 2),
              textShadow: `0 12px 0 ${INK}`,
              maxWidth: 1700,
            }}
          >
            {w.title.toUpperCase()}
          </div>
          {w.sub && (
            <div
              style={{
                fontFamily: fonts.display,
                fontSize: 96,
                color: "#fff",
                background: C.red,
                border: `8px solid ${INK}`,
                padding: "0 36px 6px",
                transform: `rotate(-3deg) scale(${p2})`,
                boxShadow: `0 12px 0 ${INK}`,
              }}
            >
              {w.sub.toUpperCase()}
            </div>
          )}
        </div>
      );
    }
    case "logo": {
      const p = spr(bt, 2, 200, 16);
      const m = spr(bt, 14, 240, 14);
      const d = spr(bt, 40, 200, 18);
      return (
        <div style={{ position: "absolute", left: 0, right: 0, top: 150, display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
          <LogoMark size={150} p={p} m={m} bt={bt} />
          {(w.tagline ?? BRAND.tagline) && <div style={{ fontFamily: fonts.round, fontWeight: 800, fontSize: 50, color: CEL_CREAM, WebkitTextStroke: `6px ${CEL_INK}`, paintOrder: "stroke fill", opacity: d }}>{w.tagline ?? BRAND.tagline}</div>}
          {w.definition && (
            <div style={{ maxWidth: 1250, background: CEL_CREAM, border: `6px solid ${CEL_INK}`, borderRadius: 20, padding: "22px 34px", fontFamily: fonts.body, fontSize: 38, fontWeight: 600, color: CEL_INK, opacity: d, boxShadow: `0 10px 0 ${CEL_INK}` }}>
              <span style={{ fontWeight: 900 }}>{(w.term ?? BRAND.name).toLowerCase()}</span> <span style={{ fontStyle: "italic", color: C.grey }}>({LABELS.noun})</span> {"—"} {w.definition}
            </div>
          )}
        </div>
      );
    }
    case "stat": {
      const p = spr(bt, 2, 220, 16);
      const k = interpolate(bt, [4, Math.min(40, bd * 0.6)], [0, 1], { ...clampX, easing: (x) => 1 - Math.pow(1 - x, 3) });
      const col = toneColor(w.tone ?? "bad");
      const box = side === "center" ? { left: 0, right: 0 } : side === "left" ? { left: 40, width: 980 } : { left: 900, width: 980 };
      return (
        <div style={{ position: "absolute", ...box, top: side === "top" ? 40 : 170, display: "flex", flexDirection: "column", alignItems: "center", opacity: Math.min(1, p * 2), transform: `scale(${0.7 + 0.3 * p})` }}>
          <div style={{ fontFamily: fonts.display, fontSize: w.value.length > 9 ? 190 : 250, lineHeight: 1, color: col, WebkitTextStroke: `10px ${INK}`, paintOrder: "stroke fill", textShadow: `0 12px 0 ${INK}` }}>
            {formatCount(w.value, k)}
          </div>
          {w.label && <div style={{ fontFamily: fonts.display, fontSize: 84, color: INK, marginTop: 12, textAlign: "center", lineHeight: 1 }}>{w.label.toUpperCase()}</div>}
          {w.sub && <div style={{ fontFamily: fonts.marker, fontSize: 44, color: C.red, marginTop: 16, transform: "rotate(-2deg)", textAlign: "center" }}>{w.sub}</div>}
        </div>
      );
    }
    case "calendar": {
      const days = w.days ?? ["MONDAY"];
      const hours = ["9", "10", "11", "12", "1", "2", "3", "4"];
      const slots = days.length * hours.length;
      // deterministic scatter order so the week fills up chaotically
      const order = Array.from({ length: slots }, (_, i) => i).sort((a, b) => ((a * 37) % 11) - ((b * 37) % 11) || a - b);
      const n = Math.min(w.events.length, slots);
      return (
        <Panel bt={bt} side={side} title={w.title ?? "CALENDAR"} titleBg={C.blue} pad={18}>
          <div style={{ display: "grid", gridTemplateColumns: `70px repeat(${days.length}, 1fr)`, gridTemplateRows: `44px repeat(${hours.length}, 1fr)`, gap: 6, flex: 1 }}>
            <div />
            {days.map((d) => (
              <div key={d} style={{ fontWeight: 900, fontSize: 24, textAlign: "center", alignSelf: "center" }}>
                {d}
              </div>
            ))}
            {hours.map((h, r) => (
              <React.Fragment key={h}>
                <div style={{ fontWeight: 800, fontSize: 22, color: C.grey, textAlign: "right", paddingRight: 6, paddingTop: 2 }}>{h}</div>
                {days.map((d, c) => {
                  const slot = c * hours.length + r;
                  const k = order.indexOf(slot);
                  const ev = k < n ? w.events[k] : null;
                  const at = revealAt(k, n, bd);
                  const p = ev ? spr(bt, at, 320, 18) : 0;
                  const col = w.tone ? toneColor(w.tone) : colorCycle[k % colorCycle.length];
                  return (
                    <div key={d + h} style={{ borderTop: "2px solid #E4E1D8", position: "relative" }}>
                      {ev && p > 0 && (
                        <div
                          style={{
                            position: "absolute",
                            inset: 2,
                            background: col,
                            color: "#fff",
                            borderRadius: 8,
                            border: `3px solid ${INK}`,
                            fontWeight: 800,
                            fontSize: days.length > 3 ? 17 : 24,
                            lineHeight: 1.1,
                            padding: "3px 8px",
                            overflow: "hidden",
                            transform: `scale(${p})`,
                          }}
                        >
                          {ev}
                        </div>
                      )}
                    </div>
                  );
                })}
              </React.Fragment>
            ))}
          </div>
        </Panel>
      );
    }
    case "inbox": {
      const n = w.items.length;
      const k = interpolate(bt, [6, Math.max(12, bd * 0.85)], [0, 1], clampX);
      const shown = w.items.filter((_, i) => bt >= revealAt(i, n, bd));
      return (
        <Panel bt={bt} side={side} pad={0}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "18px 28px", borderBottom: `4px solid ${INK}`, background: "#F2F4F8" }}>
            <div style={{ fontFamily: fonts.display, fontSize: 52 }}>{w.title ?? "INBOX"}</div>
            <div style={{ background: C.red, color: "#fff", fontFamily: fonts.display, fontSize: 48, borderRadius: 40, padding: "2px 26px", border: `4px solid ${INK}` }}>
              {Math.round(w.count * k).toLocaleString("en-US")}
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            {[...shown].reverse().slice(0, 7).map((subj, i) => (
              <div key={subj + i} style={{ display: "flex", alignItems: "center", gap: 18, padding: "16px 28px", borderBottom: "2px solid #E4E1D8", background: i === 0 ? "#FFF8D6" : "#fff" }}>
                <div style={{ width: 16, height: 16, borderRadius: 10, background: C.blue, flexShrink: 0 }} />
                <div style={{ fontWeight: 800, fontSize: 30, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{subj}</div>
              </div>
            ))}
          </div>
        </Panel>
      );
    }
    case "chart": {
      const all = w.series.flatMap((s) => s.points);
      const min = Math.min(...all, 0);
      const max = Math.max(...all) || 1;
      const W = 820;
      const H = 360;
      const k = interpolate(bt, [8, Math.max(20, bd * 0.7)], [0, 1], clampX);
      return (
        <Panel bt={bt} side={side} title={w.title} titleBg={INK}>
          <svg viewBox={`-80 -20 ${W + 380} ${H + 80}`} style={{ flex: 1, width: "100%", minHeight: 0 }}>
            <path d={`M0,0 L0,${H} L${W},${H}`} stroke={INK} strokeWidth={6} fill="none" />
            {w.yLabel && (
              <text x={-30} y={H / 2} transform={`rotate(-90 -30 ${H / 2})`} textAnchor="middle" fontFamily={fonts.body} fontWeight={800} fontSize={26} fill={C.grey}>
                {w.yLabel}
              </text>
            )}
            {(w.xLabels ?? []).map((l, i, arr) => (
              <text key={l} x={(i / Math.max(arr.length - 1, 1)) * W} y={H + 44} textAnchor="middle" fontFamily={fonts.body} fontWeight={800} fontSize={26} fill={INK}>
                {l}
              </text>
            ))}
            {w.series.map((s, si) => {
              const pts = s.points.map((v, i) => [(i / Math.max(s.points.length - 1, 1)) * W, H - ((v - min) / (max - min)) * (H - 20)] as [number, number]);
              const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0]},${p[1]}`).join(" ");
              const len = pts.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);
              const col = toneColor(s.tone ?? (si === 0 ? "bad" : "blue"));
              const last = pts[pts.length - 1];
              return (
                <g key={s.name}>
                  <path d={d} stroke={col} strokeWidth={12} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={len} strokeDashoffset={len * (1 - k)} />
                  {k > 0.95 && (
                    <text x={last[0] + 20} y={last[1] + 10} fontFamily={fonts.display} fontSize={40} fill={col}>
                      {s.name.toUpperCase()}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </Panel>
      );
    }
    case "bars": {
      const max = Math.max(...w.bars.map((b) => b.value), 1);
      const n = w.bars.length;
      return (
        <Panel bt={bt} side={side} title={w.title}>
          <div style={{ flex: 1, display: "flex", alignItems: "flex-end", gap: 30, padding: "0 10px" }}>
            {w.bars.map((b, i) => {
              const p = spr(bt, revealAt(i, n, bd), 120, 16);
              const col = toneColor(b.tone ?? (i === n - 1 ? "bad" : "blue"));
              return (
                <div key={b.label} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", height: "100%" }}>
                  <div style={{ fontFamily: fonts.display, fontSize: 44, opacity: p }}>{b.text ?? b.value.toLocaleString("en-US")}</div>
                  <div style={{ width: "100%", height: `${(b.value / max) * 72 * p}%`, background: col, border: `5px solid ${INK}`, borderRadius: "10px 10px 0 0", minHeight: p > 0 ? 6 : 0 }} />
                  <div style={{ fontWeight: 900, fontSize: 26, textAlign: "center", marginTop: 10, lineHeight: 1.1, minHeight: 60 }}>{b.label}</div>
                </div>
              );
            })}
          </div>
        </Panel>
      );
    }
    case "org": {
      const L = w.levels.length;
      return (
        <Panel bt={bt} side={side} title={w.title ?? "ORG CHART"} titleBg={C.navy} pad={22}>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-around", position: "relative" }}>
            {w.levels.map((row, li) => {
              const p = spr(bt, revealAt(li, L, bd), 240, 16);
              return (
                <div key={li} style={{ display: "flex", justifyContent: "center", gap: row.length > 6 ? 8 : 18, opacity: Math.min(1, p * 2), transform: `translateY(${(1 - p) * 30}px)`, position: "relative" }}>
                  {li > 0 && <div style={{ position: "absolute", top: -22, left: "50%", width: 5, height: 18, background: INK, transform: "translateX(-50%)" }} />}
                  {row.map((name, i) => {
                    const hl = w.highlight && name === w.highlight;
                    const cross = w.cross && name === w.cross;
                    return (
                      <div
                        key={name + i}
                        style={{
                          position: "relative",
                          background: hl ? C.yellow : "#fff",
                          border: `4px solid ${INK}`,
                          borderRadius: 10,
                          padding: row.length > 6 ? "6px 8px" : "8px 16px",
                          fontWeight: 800,
                          fontSize: row.length > 6 ? 17 : row.length > 4 ? 21 : 26,
                          textAlign: "center",
                          lineHeight: 1.1,
                          boxShadow: "0 4px 0 rgba(0,0,0,0.15)",
                        }}
                      >
                        {name}
                        {cross && <div style={{ position: "absolute", inset: -6, fontFamily: fonts.marker, color: C.red, fontSize: 70, lineHeight: 0.8, textAlign: "center" }}>X</div>}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </Panel>
      );
    }
    case "slide": {
      const n = w.bullets?.length ?? 0;
      return (
        <Panel bt={bt} side={side} pad={0} style={{ height: side === "center" ? 640 : undefined }}>
          <div style={{ background: C.navy, color: "#fff", padding: "22px 40px", fontFamily: fonts.display, fontSize: 60, lineHeight: 1.05 }}>{w.title}</div>
          <div style={{ flex: 1, padding: "26px 44px", display: "flex", flexDirection: "column", gap: 16, justifyContent: w.big ? "center" : "flex-start" }}>
            {w.big && (
              <div style={{ fontFamily: fonts.display, fontSize: 150, textAlign: "center", color: C.blue, opacity: spr(bt, 10), lineHeight: 1 }}>
                {w.big}
              </div>
            )}
            {(w.bullets ?? []).map((b, i) => {
              const p = spr(bt, revealAt(i, n, bd, 12));
              return (
                <div key={b} style={{ display: "flex", gap: 18, alignItems: "baseline", fontSize: n > 4 ? 34 : 40, fontWeight: 700, opacity: Math.min(1, p * 2), transform: `translateX(${(1 - p) * -40}px)` }}>
                  <div style={{ width: 18, height: 18, background: C.blue, flexShrink: 0, transform: "translateY(-4px)" }} />
                  <div>{b}</div>
                </div>
              );
            })}
          </div>
          {w.footer && <div style={{ padding: "10px 40px", fontSize: 20, fontWeight: 800, color: C.grey, borderTop: "3px solid #E4E1D8", letterSpacing: 2 }}>{w.footer}</div>}
        </Panel>
      );
    }
    case "chat": {
      const n = w.messages.length;
      const shown = w.messages.map((m, i) => ({ m, i, at: revealAt(i, n, bd) })).filter((x) => bt >= x.at);
      return (
        <Panel bt={bt} side={side} pad={0}>
          <div style={{ padding: "16px 28px", borderBottom: `4px solid ${INK}`, fontFamily: fonts.body, fontWeight: 900, fontSize: 36, background: "#3F0E40", color: "#fff" }}>{w.channel ?? "# general"}</div>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "flex-end", padding: "10px 24px 20px", gap: 12, overflow: "hidden" }}>
            {shown.slice(-6).map(({ m, i, at }) => {
              const p = spr(bt, at, 300, 18);
              return (
                <div key={i} style={{ display: "flex", gap: 16, alignItems: "flex-start", opacity: Math.min(1, p * 2), transform: `translateY(${(1 - p) * 20}px)` }}>
                  <div style={{ width: 54, height: 54, borderRadius: 12, background: hashColor(m.from), border: `3px solid ${INK}`, flexShrink: 0, color: "#fff", fontWeight: 900, fontSize: 28, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {m.from[0]}
                  </div>
                  <div style={{ display: "flex", flexDirection: "column" }}>
                    <div style={{ fontWeight: 900, fontSize: 26 }}>{m.from}</div>
                    <div style={{ fontWeight: 600, fontSize: 30, lineHeight: 1.2, color: m.tone ? toneColor(m.tone) : INK }}>{m.text}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>
      );
    }
    case "email": {
      const n = (w.body ?? []).length;
      return (
        <Panel bt={bt} side={side} pad={0}>
          <div style={{ padding: "18px 30px", borderBottom: `4px solid ${INK}`, background: "#F2F4F8", fontFamily: fonts.mono, fontSize: 26, lineHeight: 1.5 }}>
            <div>
              <b>From:</b> {w.from}
            </div>
            {w.to && (
              <div>
                <b>To:</b> {w.to}
              </div>
            )}
            <div style={{ fontFamily: fonts.body, fontWeight: 900, fontSize: 38, marginTop: 6 }}>{w.subject}</div>
          </div>
          <div style={{ flex: 1, padding: "20px 30px", display: "flex", flexDirection: "column", gap: 14, position: "relative" }}>
            {(w.body ?? []).map((b, i) => {
              const p = spr(bt, revealAt(i, n + (w.button ? 1 : 0), bd, 10));
              return (
                <div key={i} style={{ fontSize: 31, fontWeight: 600, lineHeight: 1.3, opacity: Math.min(1, p * 2) }}>
                  {b}
                </div>
              );
            })}
            {w.button && (
              <div style={{ alignSelf: "flex-start", background: C.blue, color: "#fff", fontWeight: 900, fontSize: 30, padding: "12px 28px", borderRadius: 12, border: `4px solid ${INK}`, opacity: spr(bt, revealAt(n, n + 1, bd, 10)) }}>
                {w.button}
              </div>
            )}
            {w.stamp && <Stamp text={w.stamp} bt={bt} at={Math.min(bd * 0.6, 40)} />}
          </div>
        </Panel>
      );
    }
    case "list": {
      const n = w.items.length;
      const style = w.style ?? "check";
      return (
        <Panel bt={bt} side={side} title={w.title}>
          <div style={{ display: "flex", flexDirection: "column", gap: n > 6 ? 10 : 18, position: "relative", flex: 1 }}>
            {w.items.map((it, i) => {
              const at = revealAt(i, n, bd);
              const p = spr(bt, at);
              const mark = style === "check" ? "✓" : style === "cross" ? "✗" : style === "number" ? `${i + 1}.` : style === "box" ? "" : "•";
              const markColor = style === "check" ? C.green : style === "cross" ? C.red : C.blue;
              return (
                <div key={it + i} style={{ display: "flex", gap: 20, alignItems: "center", fontSize: n > 6 ? 31 : 38, fontWeight: 700, opacity: Math.min(1, p * 2), transform: `translateX(${(1 - p) * -30}px)` }}>
                  <div
                    style={{
                      width: 46,
                      height: 46,
                      flexShrink: 0,
                      border: style === "check" || style === "cross" || style === "box" ? `4px solid ${INK}` : "none",
                      borderRadius: 8,
                      color: markColor,
                      fontWeight: 900,
                      fontSize: style === "number" || style === "bullet" ? 38 : 44,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      lineHeight: 1,
                    }}
                  >
                    {mark}
                  </div>
                  <div style={{ lineHeight: 1.15 }}>{it}</div>
                </div>
              );
            })}
            {w.stamp && <Stamp text={w.stamp} bt={bt} at={revealAt(n, n + 1, bd) + 6} right={10} bottom={0} />}
          </div>
        </Panel>
      );
    }
    case "matrix": {
      const p = spr(bt, 6);
      const dp = spr(bt, Math.min(30, bd * 0.4), 120, 14);
      const [dx, dy] = w.dot ?? [0.2, 0.2];
      return (
        <Panel bt={bt} side={side} title={w.title ?? "STRATEGIC ASSESSMENT"} titleBg={C.navy} pad={20}>
          <div style={{ flex: 1, display: "flex", gap: 14 }}>
            <div style={{ writingMode: "vertical-rl", transform: "rotate(180deg)", fontWeight: 900, fontSize: 28, textAlign: "center" }}>{w.y} →</div>
            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ flex: 1, position: "relative", display: "grid", gridTemplateColumns: "1fr 1fr", gridTemplateRows: "1fr 1fr", gap: 8, opacity: p }}>
                {w.quadrants.map((q, i) => (
                  <div key={q} style={{ background: ["#E8F0FF", "#E6F6EE", "#FDECEC", "#FFF6D6"][i], border: `4px solid ${INK}`, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 32, textAlign: "center", padding: 10 }}>
                    {q}
                  </div>
                ))}
                {w.dot && dp > 0 && (
                  <div style={{ position: "absolute", left: `${dx * 100}%`, top: `${(1 - dy) * 100}%`, transform: `translate(-50%,-50%) scale(${dp})` }}>
                    <div style={{ width: 44, height: 44, borderRadius: 30, background: C.red, border: `5px solid ${INK}` }} />
                    {w.dotLabel && <div style={{ position: "absolute", left: 54, top: -16, fontFamily: fonts.marker, fontSize: 46, color: C.red, whiteSpace: "nowrap" }}>{w.dotLabel}</div>}
                  </div>
                )}
              </div>
              <div style={{ textAlign: "center", fontWeight: 900, fontSize: 28 }}>{w.x} →</div>
            </div>
          </div>
        </Panel>
      );
    }
    case "bell": {
      const W = 900;
      const H = 340;
      const k = interpolate(bt, [6, 30], [0, 1], clampX);
      const curve = Array.from({ length: 61 }, (_, i) => {
        const x = i / 60;
        const y = Math.exp(-Math.pow((x - 0.5) / 0.17, 2) / 2);
        return [x * W, H - y * (H - 20)] as [number, number];
      });
      const d = curve.map((p, i) => `${i ? "L" : "M"}${p[0]},${p[1]}`).join(" ");
      const hp = spr(bt, Math.min(bd * 0.45, 40), 140, 14);
      const hx = (w.highlight ?? 0.1) * W;
      const hy = H - Math.exp(-Math.pow(((w.highlight ?? 0.1) - 0.5) / 0.17, 2) / 2) * (H - 20);
      const labels = w.labels ?? ["BELOW", "MEETS", "EXCEEDS"];
      return (
        <Panel bt={bt} side={side} title={w.title ?? "PERFORMANCE DISTRIBUTION"}>
          <svg viewBox={`-30 -60 ${W + 60} ${H + 120}`} style={{ flex: 1, width: "100%" }}>
            <path d={`${d} L${W},${H} L0,${H} Z`} fill="#E8F0FF" opacity={k} />
            <path d={d} stroke={C.blue} strokeWidth={10} fill="none" strokeDasharray={1400} strokeDashoffset={1400 * (1 - k)} />
            <path d={`M0,${H} L${W},${H}`} stroke={INK} strokeWidth={6} />
            {[0.2, 0.8].map((x) => (
              <path key={x} d={`M${x * W},${H} L${x * W},40`} stroke={INK} strokeWidth={3} strokeDasharray="12 10" opacity={k} />
            ))}
            {labels.map((l, i) => (
              <text key={l} x={[0.1, 0.5, 0.9][i] * W} y={H + 50} textAnchor="middle" fontFamily={fonts.display} fontSize={40} fill={[C.red, INK, C.green][i]}>
                {l}
              </text>
            ))}
            {hp > 0 && (
              <g transform={`translate(${hx},${hy - 20 - (1 - hp) * 200})`}>
                <circle r={22} fill={C.red} stroke={INK} strokeWidth={5} />
                {w.highlightLabel && (
                  <text x={hx > W / 2 ? -36 : 36} y={-30} textAnchor={hx > W / 2 ? "end" : "start"} fontFamily={fonts.marker} fontSize={46} fill={C.red}>
                    {w.highlightLabel}
                  </text>
                )}
              </g>
            )}
          </svg>
        </Panel>
      );
    }
    case "invoice": {
      const n = w.lines.length;
      const totalAt = revealAt(n, n + 1, bd);
      return (
        <Panel bt={bt} side={side} title={w.title ?? "INVOICE"} titleBg={INK} bg="#FFFEF8">
          <div style={{ display: "flex", flexDirection: "column", gap: 8, fontFamily: fonts.mono, fontSize: n > 6 ? 26 : 30, position: "relative", flex: 1 }}>
            {w.lines.map(([desc, amt], i) => {
              const p = spr(bt, revealAt(i, n + 1, bd));
              return (
                <div key={desc} style={{ display: "flex", justifyContent: "space-between", gap: 20, borderBottom: "2px dashed #CFCAC0", padding: "6px 0", opacity: Math.min(1, p * 2) }}>
                  <span>{desc}</span>
                  <span style={{ fontWeight: 700, whiteSpace: "nowrap" }}>{amt}</span>
                </div>
              );
            })}
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 12, fontFamily: fonts.display, fontSize: 60, opacity: spr(bt, totalAt) }}>
              <span>TOTAL</span>
              <span style={{ color: C.red }}>{w.total}</span>
            </div>
            {w.stamp && <Stamp text={w.stamp} bt={bt} at={totalAt + 10} right={20} bottom={80} />}
          </div>
        </Panel>
      );
    }
    case "phone": {
      const n = w.notifications.length;
      const box = side === "left" ? { left: 300 } : side === "right" ? { left: 1180 } : { left: 760 };
      const p = spr(bt, 1);
      return (
        <div style={{ position: "absolute", ...box, top: 60, width: 420, height: 720, transform: `translateY(${(1 - p) * 300}px)`, opacity: Math.min(1, p * 2) }}>
          <div style={{ width: "100%", height: "100%", background: "#1D2330", borderRadius: 54, border: `6px solid ${INK}`, padding: 16, boxSizing: "border-box" }}>
            <div style={{ width: "100%", height: "100%", background: "linear-gradient(#5B7BD9, #9B6BD9)", borderRadius: 40, padding: "60px 16px 16px", boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ textAlign: "center", color: "#fff", fontFamily: fonts.body, fontWeight: 800, fontSize: 64, marginBottom: 10 }}>{w.title ?? "9:41"}</div>
              {w.notifications.map((nt, i) => {
                const q = spr(bt, revealAt(i, n, bd), 300, 18);
                return q > 0 ? (
                  <div key={i} style={{ background: "rgba(255,255,255,0.92)", borderRadius: 18, padding: "10px 14px", transform: `scale(${q})`, fontFamily: fonts.body }}>
                    <div style={{ fontWeight: 900, fontSize: 18, color: C.grey, letterSpacing: 1 }}>{nt.app.toUpperCase()}</div>
                    <div style={{ fontWeight: 700, fontSize: 23, lineHeight: 1.2, color: INK }}>{nt.text}</div>
                  </div>
                ) : null;
              })}
            </div>
          </div>
        </div>
      );
    }
    case "board": {
      const n = w.cards.length;
      return (
        <Panel bt={bt} side={side} title={w.title ?? "SPRINT BOARD"} titleBg={C.blue} pad={16}>
          <div style={{ flex: 1, display: "flex", gap: 10 }}>
            {w.columns.map((col, ci) => (
              <div key={col} style={{ flex: 1, background: "#F2F4F8", borderRadius: 12, border: `3px solid ${INK}`, padding: 8, display: "flex", flexDirection: "column", gap: 8, minWidth: 0 }}>
                <div style={{ fontWeight: 900, fontSize: w.columns.length > 5 ? 15 : 20, textAlign: "center", lineHeight: 1.1, minHeight: 44, display: "flex", alignItems: "center", justifyContent: "center" }}>{col}</div>
                {w.cards.map(([c, text], i) => {
                  if (c !== ci) return null;
                  const p = spr(bt, revealAt(i, n, bd), 300, 18);
                  return p > 0 ? (
                    <div key={i} style={{ background: "#fff", border: `3px solid ${INK}`, borderRadius: 8, padding: "6px 8px", fontWeight: 700, fontSize: w.columns.length > 5 ? 15 : 19, lineHeight: 1.15, transform: `scale(${p})` }}>
                      {text}
                    </div>
                  ) : null;
                })}
              </div>
            ))}
          </div>
        </Panel>
      );
    }
    case "memo": {
      const n = w.body.length;
      return (
        <Panel bt={bt} side={side} bg="#FFFEF8" pad={36}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", borderBottom: `5px solid ${INK}`, paddingBottom: 10 }}>
            <div style={{ fontFamily: fonts.display, fontSize: 64, letterSpacing: 4 }}>MEMO</div>
            <div style={{ fontFamily: fonts.mono, fontSize: 24 }}>FROM: {w.from}</div>
          </div>
          <div style={{ fontWeight: 900, fontSize: 40, margin: "18px 0 12px" }}>{w.title}</div>
          {w.body.map((b, i) => {
            const p = spr(bt, revealAt(i, n + 1, bd, 10));
            return (
              <div key={i} style={{ fontSize: 31, fontWeight: 600, lineHeight: 1.3, marginBottom: 12, opacity: Math.min(1, p * 2) }}>
                {b}
              </div>
            );
          })}
          {w.sign && <div style={{ fontFamily: fonts.marker, fontSize: 46, color: C.blue, marginTop: "auto", opacity: spr(bt, revealAt(n, n + 1, bd, 10)) }}>{w.sign}</div>}
        </Panel>
      );
    }
    case "clock": {
      const p = spr(bt, 2);
      const blink = Math.floor(bt / 15) % 2 === 0;
      const box = side === "left" ? { left: 60, width: 960 } : side === "right" ? { left: 900, width: 960 } : { left: 0, right: 0 };
      return (
        <div style={{ position: "absolute", ...box, top: side === "top" ? 50 : 200, display: "flex", flexDirection: "column", alignItems: "center", gap: 20, transform: `scale(${0.8 + 0.2 * p})`, opacity: Math.min(1, p * 2) }}>
          <div style={{ background: "#14161C", border: `8px solid ${INK}`, borderRadius: 30, padding: "16px 60px", boxShadow: "0 14px 0 rgba(0,0,0,0.25)" }}>
            <div style={{ fontFamily: fonts.mono, fontWeight: 700, fontSize: 190, color: toneColor(w.tone ?? "bad"), lineHeight: 1, letterSpacing: 4 }}>
              {blink ? w.time : w.time.replace(":", " ")}
            </div>
          </div>
          {w.label && <div style={{ fontFamily: fonts.display, fontSize: 70, color: INK, background: "#fff", border: `5px solid ${INK}`, padding: "0 26px" }}>{w.label.toUpperCase()}</div>}
        </div>
      );
    }
    case "meter": {
      const k = interpolate(bt, [8, Math.min(50, bd * 0.7)], [0, 1], { ...clampX, easing: (x) => 1 - Math.pow(1 - x, 3) });
      const v = w.value * k;
      const ang = -90 + (v / 100) * 180;
      const col = toneColor(w.tone ?? (w.value < 34 ? "bad" : w.value < 67 ? "gold" : "good"));
      return (
        <Panel bt={bt} side={side} title={w.label.toUpperCase()}>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
            <svg viewBox="-260 -250 520 300" style={{ width: "100%", height: "62%" }}>
              <path d="M-220,0 A220,220 0 0 1 -110,-190.5" stroke={C.red} strokeWidth={46} fill="none" />
              <path d="M-110,-190.5 A220,220 0 0 1 110,-190.5" stroke={C.yellow} strokeWidth={46} fill="none" />
              <path d="M110,-190.5 A220,220 0 0 1 220,0" stroke={C.green} strokeWidth={46} fill="none" />
              <path d="M0,0 L0,-190" stroke={INK} strokeWidth={14} strokeLinecap="round" transform={`rotate(${ang})`} />
              <circle r={22} fill={INK} />
            </svg>
            <div style={{ fontFamily: fonts.display, fontSize: 110, color: col, lineHeight: 1 }}>{Math.round(v)}%</div>
            {w.sub && <div style={{ fontFamily: fonts.marker, fontSize: 40, color: C.red }}>{w.sub}</div>}
          </div>
        </Panel>
      );
    }
    case "form": {
      const n = w.rows.length;
      return (
        <Panel bt={bt} side={side} title={w.title} titleBg={C.purple}>
          <div style={{ display: "flex", flexDirection: "column", gap: n > 5 ? 12 : 22 }}>
            {w.rows.map((r, i) => {
              const at = revealAt(i, n, bd);
              const p = spr(bt, at);
              return (
                <div key={r.label} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 20, opacity: Math.min(1, p * 2) }}>
                  <div style={{ fontWeight: 800, fontSize: n > 5 ? 28 : 34, lineHeight: 1.1 }}>{r.label}</div>
                  <div style={{ display: "flex", gap: 10, flexShrink: 0 }}>
                    {[1, 2, 3, 4, 5].map((v) => (
                      <div
                        key={v}
                        style={{
                          width: 46,
                          height: 46,
                          borderRadius: 30,
                          border: `4px solid ${INK}`,
                          background: r.rating === v && bt > at + 8 ? C.purple : "#fff",
                          color: r.rating === v && bt > at + 8 ? "#fff" : INK,
                          fontWeight: 900,
                          fontSize: 24,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        {v}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>
      );
    }
    case "poster": {
      const p = spr(bt, 2);
      const col = toneColor(w.tone ?? "navy");
      const box = side === "left" ? { left: 230 } : side === "right" ? { left: 1100 } : { left: 660 };
      return (
        <div style={{ position: "absolute", ...box, top: 70, width: 600, height: 720, transform: `rotate(${-2 + (1 - p) * -8}deg) scale(${0.8 + 0.2 * p})`, opacity: Math.min(1, p * 2) }}>
          <div style={{ width: "100%", height: "100%", background: "#111", padding: 22, boxSizing: "border-box", boxShadow: "0 16px 0 rgba(0,0,0,0.25)" }}>
            <div style={{ width: "100%", height: "100%", background: w.tone ? col : C.navy, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", padding: 34, boxSizing: "border-box", gap: 14 }}>
              <svg viewBox="0 0 400 200" style={{ width: "100%", marginBottom: "auto", marginTop: 40 }}>
                <path d="M0,200 L120,60 L190,140 L260,40 L400,200 Z" fill="#ffffff2a" />
                <circle cx={300} cy={50} r={26} fill="#ffffff55" />
              </svg>
              <div style={{ fontFamily: fonts.display, fontSize: w.text.length > 9 ? 90 : 120, color: "#fff", letterSpacing: 4, lineHeight: 1, textAlign: "center" }}>{w.text.toUpperCase()}</div>
              {w.sub && <div style={{ fontFamily: fonts.body, fontWeight: 600, fontStyle: "italic", fontSize: 28, color: "#ffffffdd", textAlign: "center", lineHeight: 1.25 }}>{w.sub}</div>}
            </div>
          </div>
        </div>
      );
    }
    case "stickies": {
      const n = w.notes.length;
      const cols = n > 9 ? 5 : n > 4 ? 4 : n;
      const single = n === 1;
      const colors = [C.yellow, "#FF9EC4", "#9FE0B9", "#9CC3FF", "#FFC28A"];
      return (
        <div style={{ position: "absolute", ...BOX[side], display: "flex", flexDirection: "column", gap: 14 }}>
          {w.title && <div style={{ fontFamily: fonts.marker, fontSize: 56, color: C.red, textAlign: "center", opacity: spr(bt, 2) }}>{w.title}</div>}
          <div style={{ flex: 1, display: "grid", gridTemplateColumns: single ? "600px" : `repeat(${cols}, 1fr)`, justifyContent: "center", gap: 18, alignContent: "center" }}>
            {w.notes.map((t, i) => {
              const p = spr(bt, revealAt(i, n, bd), 260, 14);
              return (
                <div
                  key={t + i}
                  style={{
                    aspectRatio: "1",
                    background: colors[i % colors.length],
                    border: `3px solid ${INK}`,
                    boxShadow: "0 8px 0 rgba(0,0,0,0.15)",
                    transform: `rotate(${((i * 53) % 11) - 5}deg) scale(${p})`,
                    fontFamily: fonts.marker,
                    fontSize: single ? 70 : t.length > 18 ? 26 : 32,
                    lineHeight: 1.1,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    textAlign: "center",
                    padding: 12,
                    color: INK,
                  }}
                >
                  {t}
                </div>
              );
            })}
          </div>
        </div>
      );
    }
    case "ticket": {
      const fields = w.fields ?? [];
      return (
        <Panel bt={bt} side={side} pad={30}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ fontFamily: fonts.mono, fontWeight: 700, fontSize: 30, color: C.blue }}>{w.key}</div>
            <div style={{ background: C.purple, color: "#fff", fontWeight: 900, fontSize: 26, padding: "6px 18px", borderRadius: 10, border: `3px solid ${INK}` }}>{w.status.toUpperCase()}</div>
          </div>
          <div style={{ fontWeight: 900, fontSize: 46, lineHeight: 1.15, margin: "18px 0 22px" }}>{w.title}</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {fields.map(([k, v], i) => (
              <div key={k} style={{ display: "flex", gap: 20, fontSize: 30, opacity: Math.min(1, spr(bt, revealAt(i, fields.length, bd)) * 2) }}>
                <div style={{ width: 260, fontWeight: 800, color: C.grey }}>{k}</div>
                <div style={{ fontWeight: 700 }}>{v}</div>
              </div>
            ))}
          </div>
          {w.points && (
            <div style={{ position: "absolute", right: 40, bottom: 30, width: 110, height: 110, borderRadius: 60, background: C.yellow, border: `5px solid ${INK}`, fontFamily: fonts.display, fontSize: 64, display: "flex", alignItems: "center", justifyContent: "center" }}>
              {w.points}
            </div>
          )}
        </Panel>
      );
    }
    case "endcard": {
      const p = spr(bt, 2);
      const b = spr(bt, 16, 300, 12);
      const click = bt > 50 && bt < 80;
      return (
        <div style={{ position: "absolute", left: 0, right: 0, top: 70, display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
          <div style={{ fontFamily: fonts.display, fontSize: 130, color: "#fff", WebkitTextStroke: `12px ${INK}`, paintOrder: "stroke fill", textShadow: `0 10px 0 ${INK}`, opacity: p, transform: `scale(${0.8 + 0.2 * p})` }}>
            {(w.ask ?? "What do you think?").toUpperCase()}
          </div>
          <div
            style={{
              background: click ? "#8A8F9C" : C.red,
              color: "#fff",
              fontFamily: fonts.body,
              fontWeight: 900,
              fontSize: 58,
              padding: "14px 54px",
              borderRadius: 20,
              border: `6px solid ${INK}`,
              transform: `scale(${b * (click ? 0.94 : 1)})`,
              boxShadow: `0 10px 0 ${INK}`,
            }}
          >
            {click || bt >= 80 ? "SUBSCRIBED ✓" : "SUBSCRIBE"}
          </div>
          {w.next && (
            <div style={{ fontFamily: fonts.body, fontWeight: 800, fontSize: 40, color: INK, opacity: spr(bt, 30), background: C.yellow, border: `5px solid ${INK}`, padding: "8px 26px", borderRadius: 14 }}>
              NEXT: {w.next}
            </div>
          )}
        </div>
      );
    }
    case "progress": {
      const k = interpolate(bt, [8, Math.max(20, bd * 0.75)], [0, 1], { ...clampX, easing: (x) => 1 - Math.pow(1 - x, 2) });
      const v = w.value * k;
      const box = side === "left" ? { left: 80, width: 920 } : side === "right" ? { left: 920, width: 920 } : side === "top" ? { left: 360, width: 1200 } : { left: 360, width: 1200 };
      return (
        <div style={{ position: "absolute", ...box, top: side === "top" ? 70 : 330, display: "flex", flexDirection: "column", gap: 18, opacity: spr(bt, 2) }}>
          <div style={{ fontFamily: fonts.display, fontSize: 64, color: INK }}>{w.label.toUpperCase()}</div>
          <div style={{ height: 80, border: `6px solid ${INK}`, borderRadius: 18, background: "#fff", overflow: "hidden", boxShadow: "0 10px 0 rgba(0,0,0,0.15)" }}>
            <div style={{ width: `${v}%`, height: "100%", background: toneColor(w.tone ?? "blue") }} />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontFamily: fonts.body, fontWeight: 900, fontSize: 40 }}>
            <span style={{ fontFamily: fonts.marker, color: C.red, fontWeight: 400 }}>{w.sub ?? ""}</span>
            <span>{v.toFixed(w.value % 1 ? 1 : 0)}%</span>
          </div>
        </div>
      );
    }
    case "versus": {
      const p1 = spr(bt, 4);
      const p2 = spr(bt, Math.min(bd * 0.45, 36));
      const card = (title: string, sub: string | undefined, p: number, col: string, head: string) => (
        <div style={{ flex: 1, background: "#fff", border: `6px solid ${INK}`, borderRadius: 24, overflow: "hidden", boxShadow: "0 12px 0 rgba(0,0,0,0.18)", transform: `scale(${0.8 + 0.2 * p})`, opacity: Math.min(1, p * 2), display: "flex", flexDirection: "column" }}>
          <div style={{ background: col, color: "#fff", fontFamily: fonts.display, fontSize: 40, padding: "8px 24px", letterSpacing: 2 }}>{head}</div>
          <div style={{ flex: 1, padding: "26px 28px", display: "flex", flexDirection: "column", justifyContent: "center", gap: 14 }}>
            <div style={{ fontFamily: fonts.body, fontWeight: 900, fontSize: title.length > 40 ? 40 : 50, lineHeight: 1.15 }}>{title}</div>
            {sub && <div style={{ fontFamily: fonts.body, fontWeight: 600, fontSize: 30, color: C.grey, lineHeight: 1.25 }}>{sub}</div>}
          </div>
        </div>
      );
      return (
        <div style={{ position: "absolute", left: 120, right: 120, top: 120, height: 560, display: "flex", gap: 50, alignItems: "stretch" }}>
          {card(w.left, w.leftSub, p1, C.blue, (w.leftHead ?? "What they say").toUpperCase())}
          {card(w.right, w.rightSub, p2, C.red, (w.rightHead ?? "What it means").toUpperCase())}
        </div>
      );
    }
    default:
      return null;
  }
};
