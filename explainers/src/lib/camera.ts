import type { Actor } from "../types";
import { HEIGHT, WIDTH } from "../theme";
import { headTop, solveFigure, type Pt } from "../stage/figure";

// Camera shots (Beat.camera): "wide" (default), "close:who", "medium:who", "two:a,b", "ots:from>to",
// "low:who", "high", each with an optional move: "+push", "+pull", "+orbit", "+pan".
// The stage zooms onto the subject (it can't change the angle). Overlays that belong to a figure
// (bubbles, tags) follow it; notes stay where they are on screen.

export type ShotKind = "wide" | "close" | "medium" | "two" | "ots" | "low" | "high";
export type CameraMove = "push" | "pull" | "orbit" | "pan";
export type CameraShot = { kind: ShotKind; a?: string; b?: string; move?: CameraMove };

export const parseCamera = (s?: string): CameraShot => {
  if (!s) return { kind: "wide" };
  const [main, move] = s.split("+") as [string, CameraMove | undefined];
  const [kind, who = ""] = main.split(":") as [ShotKind, string?];
  const [a, b] = kind === "ots" ? who.split(">") : who.split(",");
  return { kind: kind || "wide", a: a || undefined, b: b || undefined, move };
};

/** A 2D framing: stage point `c` lands on screen point `at`, magnified `zoom` times. */
export type Frame2D = { c: Pt; at: Pt; zoom: number };

export const project2D = (fr: Frame2D, p: Pt): Pt => [(p[0] - fr.c[0]) * fr.zoom + fr.at[0], (p[1] - fr.c[1]) * fr.zoom + fr.at[1]];

const find = (cast: Actor[], who?: string) => (who ? cast.find((a) => a.who === who) : undefined);

/** The 2D framing of a camera shot at beat progress k (0..1), or null for a plain wide shot. */
export const frame2D = (cam: CameraShot, cast: Actor[], t: number, progress: number, k: number): Frame2D | null => {
  const head = (a: Actor) => headTop(solveFigure(a, t, progress));
  const size = (a: Actor) => (a.who === "parrot" ? 0.55 : 1) * (a.scale ?? 1);
  let fr: Frame2D | null = null;
  const A = find(cast, cam.a) ?? cast[0];
  const B = find(cast, cam.b);
  if (cam.kind === "close" || cam.kind === "medium" || cam.kind === "low") {
    if (!A) return null;
    const h = head(A);
    const f = solveFigure(A, t, progress).f;
    const zoom = (cam.kind === "close" ? 2.4 : cam.kind === "low" ? 1.75 : 1.65) / Math.max(0.6, size(A));
    // the face a third of the way down, a little room in the direction they look
    fr = { c: [h[0] + f * 40, h[1] + 70 * size(A)], at: [WIDTH / 2, HEIGHT * 0.42], zoom };
  } else if ((cam.kind === "two" || cam.kind === "ots") && A && B) {
    const ha = head(A);
    const hb = head(B);
    const span = Math.abs(ha[0] - hb[0]) + 520;
    const zoom = Math.max(1.1, Math.min(1.9, WIDTH / span));
    const mid: Pt = cam.kind === "ots" ? [hb[0] * 0.65 + ha[0] * 0.35, hb[1] * 0.65 + ha[1] * 0.35] : [(ha[0] + hb[0]) / 2, (ha[1] + hb[1]) / 2];
    fr = { c: [mid[0], mid[1] + 90], at: [WIDTH / 2, HEIGHT * 0.45], zoom };
  } else if (cam.move) {
    fr = { c: [WIDTH / 2, HEIGHT / 2], at: [WIDTH / 2, HEIGHT / 2], zoom: 1 };
  }
  if (!fr) return null;
  // moves over the beat
  if (cam.move === "push") fr.zoom *= 1 + 0.12 * k;
  if (cam.move === "pull") fr.zoom *= 1.12 - 0.12 * k;
  if (cam.move === "orbit" || cam.move === "pan") fr.c = [fr.c[0] + (k - 0.5) * 70, fr.c[1]];
  // never show past the edge of the stage
  const halfW = fr.at[0] / fr.zoom;
  const halfW2 = (WIDTH - fr.at[0]) / fr.zoom;
  const top = fr.at[1] / fr.zoom;
  const bottom = (HEIGHT - fr.at[1]) / fr.zoom;
  fr.c = [Math.min(Math.max(fr.c[0], halfW), WIDTH - halfW2), Math.min(Math.max(fr.c[1], top), HEIGHT - bottom)];
  return fr;
};
