import React from "react";
import { interpolate, spring } from "remotion";
import type { Actor, Note } from "../types";
import { C, fonts } from "../theme";
import { headTop, type Pt, solveFigure } from "./figure";

const pop = (frame: number, at: number, fps = 30) => (frame < at ? 0 : spring({ frame: frame - at, fps, config: { stiffness: 220, damping: 14, mass: 0.6 } }));

/** Speech/thought bubble above an actor (HTML, so text wraps). */
export const Bubble: React.FC<{ actor: Actor; frame: number; t: number; progress: number; index: number; anchor?: Pt | null }> = ({ actor, frame, t, progress, index, anchor }) => {
  const text = actor.say ?? actor.think;
  if (!text) return null;
  const fig = solveFigure(actor, t, progress);
  const [hx, hy] = anchor ?? headTop(fig);
  const think = actor.think !== undefined && actor.say === undefined;
  const at = actor.steady ? -30 : (actor.delay ?? 4) + index * 10;
  const p = pop(frame, at);
  if (p <= 0) return null;
  const long = text.length > 34;
  const maxW = long ? 470 : 400;
  const fontSize = text.length > 60 ? 27 : 32;
  const cx = Math.min(Math.max(hx + fig.f * 70, maxW / 2 + 30), 1920 - maxW / 2 - 30);
  const bottom = 1080 - (hy - 38);
  const tailX = Math.min(Math.max(hx - (cx - maxW / 2), 40), maxW - 40);
  return (
    <div
      style={{
        position: "absolute",
        left: cx - maxW / 2,
        width: maxW,
        bottom,
        display: "flex",
        justifyContent: "center",
        transform: `scale(${0.5 + 0.5 * p})`,
        transformOrigin: `${tailX}px 100%`,
        opacity: interpolate(p, [0, 0.3], [0, 1], { extrapolateRight: "clamp" }),
      }}
    >
      <div
        style={{
          position: "relative",
          background: "#fff",
          border: `5px solid #1D1D22`,
          borderRadius: think ? 60 : 26,
          padding: "14px 24px",
          fontFamily: fonts.body,
          fontWeight: 800,
          fontSize,
          lineHeight: 1.18,
          color: "#1D1D22",
          textAlign: "center",
          maxWidth: maxW,
          boxShadow: "0 6px 0 rgba(0,0,0,0.15)",
          fontStyle: think ? "italic" : "normal",
        }}
      >
        {text}
        {think ? (
          <>
            <div style={{ position: "absolute", left: tailX - 18 - (cx - maxW / 2 - (cx - maxW / 2)), bottom: -30, width: 22, height: 22, borderRadius: 99, background: "#fff", border: "4px solid #1D1D22" }} />
          </>
        ) : (
          <div
            style={{
              position: "absolute",
              left: "50%",
              bottom: -19,
              width: 30,
              height: 30,
              background: "#fff",
              borderRight: "5px solid #1D1D22",
              borderBottom: "5px solid #1D1D22",
              transform: `translateX(${fig.f > 0 ? -60 : 30}px) rotate(45deg)`,
            }}
          />
        )}
      </div>
    </div>
  );
};

const Arrow: React.FC<{ from: [number, number]; to: [number, number]; color: string; p: number }> = ({ from, to, color, p }) => {
  const [x1, y1] = from;
  const [x2, y2] = to;
  const mx = (x1 + x2) / 2 + (y2 - y1) * 0.18;
  const my = (y1 + y2) / 2 - (x2 - x1) * 0.18;
  const ang = Math.atan2(y2 - my, x2 - mx);
  const h = 22;
  const a1 = [x2 - h * Math.cos(ang - 0.45), y2 - h * Math.sin(ang - 0.45)];
  const a2 = [x2 - h * Math.cos(ang + 0.45), y2 - h * Math.sin(ang + 0.45)];
  const len = Math.hypot(x2 - x1, y2 - y1) * 1.3 + 40;
  return (
    <g stroke={color} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={`M${x1},${y1} Q${mx},${my} ${x2},${y2}`} strokeDasharray={len} strokeDashoffset={len * (1 - p)} />
      {p > 0.85 && <path d={`M${a1[0]},${a1[1]} L${x2},${y2} L${a2[0]},${a2[1]}`} />}
    </g>
  );
};

/** Red marker label above an actor's head ("YOU"). */
export const Tag: React.FC<{ actor: Actor; frame: number; t: number; progress: number; anchor?: Pt | null }> = ({ actor, frame, t, progress, anchor }) => {
  if (!actor.tag) return null;
  const fig = solveFigure(actor, t, progress);
  const [hx, hy] = anchor ?? headTop(fig);
  const p = actor.steady ? 1 : pop(frame, 6);
  const side = actor.say || actor.think ? -fig.f : 1;
  const tx = hx + side * (actor.say || actor.think ? 170 : 90);
  const ty = hy - (actor.say || actor.think ? 40 : 110);
  const ease = actor.steady ? 1 : interpolate(frame, [6, 18], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <g opacity={Math.min(1, p * 2)}>
      <Arrow from={[tx - side * 10, ty + 26]} to={[hx + side * 26, hy - 8]} color={C.red} p={ease} />
      <text
        x={tx}
        y={ty}
        textAnchor="middle"
        fontFamily={fonts.marker}
        fontSize={48}
        fill={C.red}
        transform={`rotate(-4 ${tx} ${ty}) scale(1)`}
        style={{ transformBox: "fill-box" }}
      >
        {actor.tag}
      </text>
    </g>
  );
};

export const NoteView: React.FC<{ note: Note; frame: number; index: number }> = ({ note, frame, index }) => {
  const at = note.steady ? -30 : 8 + index * 12;
  const p = pop(frame, at);
  if (p <= 0) return null;
  const color = note.color === "yellow" ? C.yellowDeep : note.color === "blue" ? C.blue : note.color === "green" ? C.green : note.color ?? C.red;
  const size = note.size ?? 46;
  const ease = interpolate(frame, [at + 4, at + 16], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const lines = note.text.split("\\n").join("\n").split("\n");
  return (
    <g>
      {note.to && <Arrow from={[note.x, note.y + size * 0.5 + (lines.length - 1) * size * 0.55]} to={note.to} color={color} p={ease} />}
      <g transform={`translate(${note.x},${note.y}) rotate(${note.rotate ?? -3}) scale(${0.6 + 0.4 * p})`}>
        <text textAnchor="middle" fontFamily={fonts.marker} fontSize={size} fill={color} stroke="#fff" strokeWidth={10} paintOrder="stroke" strokeLinejoin="round">
          {lines.map((l, i) => (
            <tspan key={i} x={0} dy={i === 0 ? 0 : size * 1.05}>
              {l}
            </tspan>
          ))}
        </text>
      </g>
    </g>
  );
};
