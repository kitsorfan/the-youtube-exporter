import type React from "react";
import { interpolate, spring } from "remotion";

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** 0 -> 1 spring starting at frame `at` (overshoots slightly). */
export const pop = (frame: number, at: number, fps: number, stiffness = 170, damping = 13) =>
  at < 0 ? 0 : spring({ frame: frame - at, fps, config: { stiffness, damping, mass: 0.7 } });

/** Smooth 0 -> 1 without overshoot. */
export const ease = (frame: number, at: number, fps: number, durationInFrames = 18) =>
  at < 0 ? 0 : spring({ frame: frame - at, fps, durationInFrames, config: { damping: 200 } });

export const popStyle = (p: number, from = 0.5): React.CSSProperties => ({
  transform: `scale(${from + (1 - from) * p})`,
  opacity: interpolate(p, [0, 0.35], [0, 1], clamp),
});

export const riseStyle = (p: number, dist = 40): React.CSSProperties => ({
  transform: `translateY(${(1 - p) * dist}px)`,
  opacity: interpolate(p, [0, 0.6], [0, 1], clamp),
});

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
