import React from "react";
import type { Actor, Fx } from "../types";
import { C, fonts, HEIGHT, WIDTH } from "../theme";
import { headTop, solveFigure } from "./figure";

// Particle-ish effects. Deterministic: positions depend only on the beat-local frame and an index.

const rnd = (i: number, k = 1) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const Envelope: React.FC<{ x: number; y: number; r: number; s: number }> = ({ x, y, r, s }) => (
  <g transform={`translate(${x},${y}) rotate(${r}) scale(${s})`} stroke="#1D1D22" strokeWidth={4} strokeLinejoin="round">
    <rect x={-40} y={-26} width={80} height={52} rx={4} fill="#fff" />
    <path d="M-40,-26 L0,6 L40,-26" fill="none" />
  </g>
);

export const FxLayer: React.FC<{ fx: Fx[]; frame: number; cast: Actor[]; t: number; progress: number }> = ({ fx, frame, cast, t, progress }) => {
  const heads = cast.map((a) => {
    const fig = solveFigure(a, t, progress);
    return { top: headTop(fig), f: fig.f, actor: a };
  });
  const main = heads[0];
  return (
    <g>
      {fx.map((kind) => {
        switch (kind) {
          case "confetti":
            return (
              <g key={kind}>
                {Array.from({ length: 70 }).map((_, i) => {
                  const x = rnd(i) * WIDTH;
                  const speed = 6 + rnd(i, 2) * 8;
                  const y = ((frame * speed + rnd(i, 3) * HEIGHT) % (HEIGHT + 100)) - 60;
                  const col = [C.red, C.blue, C.yellow, C.green, C.purple, C.orange][i % 6];
                  return <rect key={i} x={x + Math.sin(frame / 8 + i) * 20} y={y} width={14} height={22} fill={col} transform={`rotate(${frame * 6 + i * 40} ${x} ${y})`} />;
                })}
              </g>
            );
          case "rain":
            return (
              <g key={kind} stroke="#7FA0C8" strokeWidth={4} strokeLinecap="round" opacity={0.7}>
                {Array.from({ length: 90 }).map((_, i) => {
                  const x = rnd(i) * (WIDTH + 200);
                  const y = ((frame * 38 + rnd(i, 2) * HEIGHT) % (HEIGHT + 80)) - 40;
                  return <path key={i} d={`M${x},${y} l-12,36`} />;
                })}
              </g>
            );
          case "emails":
            return (
              <g key={kind}>
                {Array.from({ length: 16 }).map((_, i) => {
                  const start = i * 5;
                  const k = Math.max(0, frame - start);
                  const x = -120 + ((k * (14 + rnd(i) * 10) + rnd(i, 4) * 300) % (WIDTH + 260));
                  const y = 120 + rnd(i, 2) * 560 + Math.sin(k / 9 + i) * 30;
                  return frame >= start ? <Envelope key={i} x={x} y={y} r={Math.sin(k / 10 + i) * 14} s={0.7 + rnd(i, 3) * 0.6} /> : null;
                })}
              </g>
            );
          case "papers":
            return (
              <g key={kind} stroke="#1D1D22" strokeWidth={3}>
                {Array.from({ length: 24 }).map((_, i) => {
                  const x = rnd(i) * WIDTH;
                  const y = ((frame * (4 + rnd(i, 2) * 4) + rnd(i, 3) * HEIGHT) % (HEIGHT + 100)) - 80;
                  return <rect key={i} x={x + Math.sin(frame / 12 + i) * 40} y={y} width={44} height={58} fill="#fff" transform={`rotate(${Math.sin(frame / 15 + i) * 40} ${x} ${y})`} />;
                })}
              </g>
            );
          case "tickets":
            // paper ticket stubs raining down, each with a number
            return (
              <g key={kind} stroke="#1D1D22" strokeWidth={3} strokeLinejoin="round">
                {Array.from({ length: 26 }).map((_, i) => {
                  const x = rnd(i, 5) * WIDTH;
                  const y = ((frame * (4 + rnd(i, 6) * 5) + rnd(i, 7) * HEIGHT) % (HEIGHT + 120)) - 90;
                  const r = Math.sin(frame / 14 + i) * 35;
                  return (
                    <g key={i} transform={`translate(${x + Math.sin(frame / 11 + i) * 36},${y}) rotate(${r}) scale(${0.8 + rnd(i, 8) * 0.5})`}>
                      <path d="M-44,-24 L44,-24 L44,-8 Q36,0 44,8 L44,24 L-44,24 L-44,8 Q-36,0 -44,-8 Z" fill={i % 5 === 0 ? "#FFD3D3" : "#FFF1B8"} />
                      <text x={0} y={2} textAnchor="middle" dominantBaseline="middle" fontFamily={fonts.mono} fontWeight={700} fontSize={17} fill="#1D1D22" stroke="none">
                        #{4000 + Math.floor(rnd(i, 9) * 900)}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          case "money":
            return (
              <g key={kind} stroke={C.greenDeep} strokeWidth={3}>
                {Array.from({ length: 26 }).map((_, i) => {
                  const x = rnd(i) * WIDTH;
                  const y = ((frame * (5 + rnd(i, 2) * 5) + rnd(i, 3) * HEIGHT) % (HEIGHT + 100)) - 80;
                  return (
                    <g key={i} transform={`translate(${x + Math.sin(frame / 10 + i) * 30},${y}) rotate(${Math.sin(frame / 14 + i) * 50})`}>
                      <rect x={-34} y={-18} width={68} height={36} rx={3} fill="#B9E08F" />
                      <text x={0} y={9} textAnchor="middle" fontFamily={fonts.display} fontSize={26} fill={C.greenDeep} stroke="none">
                        $
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          case "sweat":
            return (
              <g key={kind}>
                {heads.map((h, hi) =>
                  [0, 1, 2].map((i) => {
                    const k = (frame + i * 9 + hi * 5) % 27;
                    const x = h.top[0] + (i - 1) * 38 + (i - 1) * k * 1.4;
                    const y = h.top[1] + 10 + k * 1.6;
                    return <path key={`${hi}-${i}`} d={`M${x},${y} q-8,13 0,17 q8,-4 0,-17 Z`} fill="#7FB2FF" stroke="#1D1D22" strokeWidth={2.5} opacity={1 - k / 27} />;
                  }),
                )}
              </g>
            );
          case "zzz":
            return (
              <g key={kind}>
                {heads
                  .filter((h) => h.actor.pose === "sleep" || h.actor.face === "sleep" || heads.length === 1)
                  .map((h, hi) =>
                    [0, 1, 2].map((i) => {
                      const k = (frame + i * 20) % 60;
                      return (
                        <text key={`${hi}-${i}`} x={h.top[0] + 30 + k * 1.2} y={h.top[1] - k * 1.6} fontFamily={fonts.marker} fontSize={30 + i * 10} fill={C.blue} opacity={1 - k / 60}>
                          Z
                        </text>
                      );
                    }),
                  )}
              </g>
            );
          case "stars":
            return main ? (
              <g key={kind}>
                {[0, 1, 2, 3].map((i) => {
                  const a = frame / 6 + (i * Math.PI) / 2;
                  return (
                    <text key={i} x={main.top[0] + Math.cos(a) * 60} y={main.top[1] - 14 + Math.sin(a) * 16} fontSize={34} textAnchor="middle" fill={C.yellowDeep} fontFamily={fonts.body}>
                      ★
                    </text>
                  );
                })}
              </g>
            ) : null;
          case "hearts":
            return (
              <g key={kind}>
                {heads.map((h, hi) =>
                  [0, 1].map((i) => {
                    const k = (frame + i * 22 + hi * 11) % 44;
                    return (
                      <text key={`${hi}-${i}`} x={h.top[0] + (i ? 40 : -40)} y={h.top[1] - k * 2} fontSize={36} textAnchor="middle" fill={C.red} opacity={1 - k / 44}>
                        ♥
                      </text>
                    );
                  }),
                )}
              </g>
            );
          case "question":
            return (
              <g key={kind}>
                {heads.map((h, hi) => (
                  <text key={hi} x={h.top[0] + 10} y={h.top[1] - 26 - Math.abs(Math.sin(frame / 8 + hi)) * 10} fontSize={64} textAnchor="middle" fill={C.blue} fontFamily={fonts.marker}>
                    ?
                  </text>
                ))}
              </g>
            );
          case "sparkles":
            return (
              <g key={kind}>
                {Array.from({ length: 14 }).map((_, i) => {
                  const x = 160 + rnd(i) * 1600;
                  const y = 120 + rnd(i, 2) * 560;
                  const tw = Math.max(0, Math.sin(frame / 7 + i * 1.7));
                  const s = 0.4 + tw * 0.9;
                  return (
                    <path
                      key={i}
                      d="M0,-30 C4,-6 6,-4 30,0 C6,4 4,6 0,30 C-4,6 -6,4 -30,0 C-6,-4 -4,-6 0,-30 Z"
                      transform={`translate(${x},${y}) scale(${s})`}
                      fill={i % 3 === 0 ? C.purple : i % 3 === 1 ? C.yellow : C.blue}
                      opacity={0.35 + tw * 0.65}
                    />
                  );
                })}
              </g>
            );
          case "notifications":
            return (
              <g key={kind}>
                {Array.from({ length: 18 }).map((_, i) => {
                  const at = i * 4;
                  if (frame < at) return null;
                  const x = 120 + rnd(i) * 1680;
                  const y = 110 + rnd(i, 2) * 600;
                  const p = Math.min(1, (frame - at) / 6);
                  const label = ["1", "3", "12", "99+", "2", "47", "5", "!"][i % 8];
                  return (
                    <g key={i} transform={`translate(${x},${y}) scale(${p})`}>
                      <circle r={30} fill={C.red} stroke="#fff" strokeWidth={5} />
                      <text y={11} textAnchor="middle" fontFamily={fonts.body} fontWeight={900} fontSize={label.length > 2 ? 22 : 30} fill="#fff">
                        {label}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          case "smoke":
            return (
              <g key={kind} fill="#9AA0AA">
                {Array.from({ length: 12 }).map((_, i) => {
                  const k = (frame * 2 + i * 23) % 240;
                  return <circle key={i} cx={960 + Math.sin(i * 2.1) * 500 + Math.sin(k / 30) * 30} cy={700 - k * 2.4} r={30 + k * 0.3} opacity={0.4 * (1 - k / 240)} />;
                })}
              </g>
            );
          case "alarm": {
            const a = 0.18 * (0.5 + 0.5 * Math.sin(frame / 3));
            return <rect key={kind} x={0} y={0} width={WIDTH} height={HEIGHT} fill={C.red} opacity={a} />;
          }
          case "flash": {
            const a = Math.max(0, 1 - frame / 8);
            return <rect key={kind} x={0} y={0} width={WIDTH} height={HEIGHT} fill="#fff" opacity={a} />;
          }
          default:
            return null;
        }
      })}
    </g>
  );
};
