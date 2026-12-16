import React from "react";
import { interpolate, spring } from "remotion";
import type { Stat } from "../types";
import { alpha, C, fonts, LABELS, T } from "../theme";
import { celTitleStyle, formatCount } from "../widgets/Widgets";

const INK = "#1D1D22";

const num = (s: string | undefined) => {
  if (!s) return null;
  const m = s.replace(/,/g, "").match(/-?\d+(\.\d+)?/);
  return m ? Number(m[0]) : null;
};

/** Top-left day counter. */
export const DayChip: React.FC<{ day: { label: string; sub?: string } }> = ({ day }) => (
  <div style={{ position: "absolute", left: 34, top: 28, display: "flex", alignItems: "stretch", border: `5px solid ${INK}`, borderRadius: 16, overflow: "hidden", boxShadow: "0 6px 0 rgba(0,0,0,0.25)" }}>
    <div style={{ background: INK, color: C.yellow, fontFamily: fonts.display, fontSize: 50, padding: "2px 20px 4px", lineHeight: 1.1 }}>{day.label.toUpperCase()}</div>
    {day.sub && (
      <div style={{ background: "#fff", color: INK, fontFamily: fonts.body, fontWeight: 800, fontSize: 26, padding: "0 18px", display: "flex", alignItems: "center", letterSpacing: 0.5 }}>
        {day.sub}
      </div>
    )}
  </div>
);

/** Top-right stats (the HUD). Changed values count to their new number and flash. */
export const StatsHud: React.FC<{ hud: Stat; prev: Stat; changed: string[]; bt: number; terminal?: boolean }> = ({ hud, prev, changed, bt, terminal }) => {
  const keys = Object.keys(hud);
  if (!keys.length) return null;
  if (terminal) {
    return (
      <div style={{ position: "absolute", right: 40, top: 34, minWidth: 360, background: alpha(T.bg, 0.8), border: `1.5px solid ${alpha(T.line, 0.55)}`, padding: "12px 18px", display: "flex", flexDirection: "column", gap: 6 }}>
        <div style={{ fontFamily: fonts.mono, fontWeight: 500, fontSize: 16, letterSpacing: 5, color: T.muted, marginBottom: 4 }}>{LABELS.hud.toUpperCase()}</div>
        {keys.map((k) => {
          const isChanged = changed.includes(k);
          const flash = isChanged ? Math.max(0, 1 - bt / 30) : 0;
          return (
            <div key={k} style={{ display: "flex", justifyContent: "space-between", gap: 26, fontFamily: fonts.mono, fontWeight: 700, fontSize: 22, letterSpacing: 2 }}>
              <span style={{ color: T.muted }}>{k.toUpperCase()}</span>
              <span style={{ color: flash > 0 ? T.accent : T.text, textShadow: flash > 0 ? `0 0 ${12 * flash}px ${T.accent}` : undefined }}>{hud[k]}</span>
            </div>
          );
        })}
      </div>
    );
  }
  return (
    <div style={{ position: "absolute", right: 34, top: 28, display: "flex", flexDirection: "column", gap: 8, alignItems: "flex-end" }}>
      {keys.map((k) => {
        const v = hud[k];
        const isChanged = changed.includes(k);
        const flash = isChanged ? Math.max(0, 1 - bt / 30) : 0;
        const pop = isChanged ? spring({ frame: bt, fps: 30, config: { stiffness: 300, damping: 12 } }) : 1;
        const a = num(prev[k]);
        const b = num(v);
        let shown = v;
        if (isChanged && a !== null && b !== null && /\d/.test(v)) {
          const t = interpolate(bt, [2, 22], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
          const cur = a + (b - a) * t;
          shown = formatCount(v, b === 0 ? 0 : cur / b);
          if (b === 0) shown = v.replace(/-?[\d,]*\.?\d+/, String(Math.round(cur)));
        }
        const pct = /%$/.test(v.trim()) ? Math.max(0, Math.min(100, num(shown) ?? 0)) : null;
        const worse = isChanged && a !== null && b !== null ? (b < a ? "down" : "up") : null;
        return (
          <div
            key={k}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              background: flash > 0 ? `rgba(255,216,77,${0.4 + 0.6 * flash})` : "#fff",
              border: `4px solid ${INK}`,
              borderRadius: 14,
              padding: "4px 16px",
              boxShadow: "0 5px 0 rgba(0,0,0,0.22)",
              transform: `scale(${isChanged ? 0.9 + 0.1 * pop : 1})`,
              transformOrigin: "right center",
            }}
          >
            <div style={{ fontFamily: fonts.body, fontWeight: 900, fontSize: 21, letterSpacing: 1, color: "#555A66" }}>{k.toUpperCase()}</div>
            {pct !== null && (
              <div style={{ width: 120, height: 18, border: `3px solid ${INK}`, borderRadius: 9, overflow: "hidden", background: "#eee" }}>
                <div style={{ width: `${pct}%`, height: "100%", background: pct < 34 ? C.red : pct < 67 ? C.yellowDeep : C.green }} />
              </div>
            )}
            <div style={{ fontFamily: fonts.display, fontSize: 38, color: INK, minWidth: 40, textAlign: "right", lineHeight: 1.15 }}>
              {shown}
              {worse && flash > 0 && <span style={{ color: worse === "down" ? C.red : C.blue, fontSize: 30, marginLeft: 6 }}>{worse === "down" ? "▼" : "▲"}</span>}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** Full-screen "DAY 3" card at the start of a day scene. */
export const DayCard: React.FC<{ day: { label: string; sub?: string }; frame: number; duration: number; cel?: boolean; terminal?: boolean }> = ({ day, frame, duration, cel, terminal }) => {
  const p = spring({ frame, fps: 30, config: { stiffness: 260, damping: 15, mass: 0.8 } });
  const p2 = spring({ frame: frame - 7, fps: 30, config: { stiffness: 220, damping: 16 } });
  const out = interpolate(frame, [duration - 5, duration], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  if (terminal) {
    // a dated log entry: the set shows through dimmed, the date in amber mono over a signal rule
    const rule = interpolate(frame, [4, 18], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    return (
      <div style={{ position: "absolute", inset: 0, background: alpha(T.bg, 0.86), display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 30, opacity: out }}>
        <div style={{ fontFamily: fonts.mono, fontWeight: 700, fontSize: 130, lineHeight: 1, letterSpacing: 10, color: T.accent, textShadow: `0 0 40px ${T.accent}AA`, transform: `scale(${1.25 - 0.25 * p})`, opacity: Math.min(1, p * 2) }}>
          {day.label.toUpperCase()}
        </div>
        <div style={{ width: 860 * rule, height: 3, background: T.accent, boxShadow: `0 0 18px ${T.accent}` }} />
        {day.sub && (
          <div style={{ fontFamily: fonts.mono, fontWeight: 700, fontSize: 38, letterSpacing: 8, color: T.text, opacity: Math.max(0, Math.min(1, p2)) }}>
            {`[ ${day.sub.toUpperCase()} ]`}
          </div>
        )}
      </div>
    );
  }
  if (cel) {
    // the first picture of the day shows through, blurred and darkened
    return (
      <div style={{ position: "absolute", inset: 0, background: "rgba(18,22,36,0.72)", backdropFilter: "blur(12px)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 26, opacity: out }}>
        <div style={{ ...celTitleStyle(260), transform: `scale(${2.1 - 1.1 * p})`, opacity: Math.min(1, p * 2), letterSpacing: 4 }}>{day.label.toUpperCase()}</div>
        {day.sub && (
          <div style={{ fontFamily: fonts.round, fontWeight: 900, fontSize: 58, color: INK, background: C.yellow, border: `7px solid ${INK}`, borderRadius: 16, padding: "4px 30px 8px", boxShadow: `0 9px 0 ${INK}`, transform: `translateY(${(1 - p2) * 40}px) rotate(-2deg)`, opacity: Math.max(0, p2) }}>
            {day.sub.toUpperCase()}
          </div>
        )}
      </div>
    );
  }
  return (
    <div style={{ position: "absolute", inset: 0, background: INK, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 20, opacity: out }}>
      <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(-45deg, rgba(255,255,255,0.03) 0 22px, transparent 22px 44px)" }} />
      <div style={{ fontFamily: fonts.display, fontSize: 290, lineHeight: 1, color: "#fff", transform: `scale(${2.2 - 1.2 * p})`, opacity: Math.min(1, p * 2), letterSpacing: 6 }}>{day.label.toUpperCase()}</div>
      {day.sub && (
        <div style={{ fontFamily: fonts.body, fontWeight: 900, fontSize: 56, color: INK, background: C.yellow, padding: "6px 30px", transform: `translateY(${(1 - p2) * 40}px) rotate(-2deg)`, opacity: Math.max(0, p2) }}>
          {day.sub.toUpperCase()}
        </div>
      )}
    </div>
  );
};
