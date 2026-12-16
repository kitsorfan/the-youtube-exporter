import type { Actor, CastId, Face, Pose } from "../types";
import { GROUND } from "../theme";

// Stick figure kinematics. Angles are degrees measured from "straight down"; positive turns toward
// the direction the figure faces (90 = forward, 180 = up). Arm angles are relative to the torso,
// elbow/knee angles relative to the upper limb.

export type Pt = [number, number];

export const SEG = { torso: 112, ua: 58, fa: 54, th: 70, sh: 70, head: 31, neck: 4, shoulder: 16 };

export type PoseSpec = {
  lean: number;
  head: number;
  ba: [number, number];
  fa: [number, number];
  bl: [number, number];
  fl: [number, number];
  /** Rotate the whole figure (lying down, trust fall). */
  rot?: number;
  /** Lift off the ground (jumps). */
  lift?: number;
  /** Horizontal jitter. */
  dx?: number;
};

const STAND: PoseSpec = { lean: 0, head: 0, ba: [-14, -8], fa: [14, 8], bl: [-9, 0], fl: [9, 0] };
const SEATED_LEGS = { bl: [84, -86] as [number, number], fl: [94, -92] as [number, number] };

export const POSES: Record<Pose, PoseSpec> = {
  stand: STAND,
  wave: { ...STAND, fa: [150, 30] },
  point: { ...STAND, fa: [92, 2] },
  pointUp: { ...STAND, fa: [158, 4] },
  shrug: { ...STAND, head: 10, ba: [-38, -78], fa: [38, 78] },
  armsUp: { ...STAND, ba: [-138, -14], fa: [138, 14] },
  cheer: { ...STAND, ba: [-132, -20], fa: [132, 20] },
  panic: { ...STAND, ba: [-128, -34], fa: [128, 34], bl: [-14, 0], fl: [14, 0] },
  facepalm: { ...STAND, head: 12, fa: [112, 100] },
  think: { ...STAND, head: -6, fa: [100, 160], ba: [-8, 70] },
  crossed: { ...STAND, ba: [-12, 92], fa: [12, -92] },
  hips: { ...STAND, ba: [-48, 98], fa: [48, -98], bl: [-13, 0], fl: [13, 0] },
  typing: { lean: 8, head: 6, ba: [62, 34], fa: [70, 30], ...SEATED_LEGS },
  sit: { lean: 0, head: 0, ba: [28, 52], fa: [36, 50], ...SEATED_LEGS },
  slump: { lean: 18, head: 28, ba: [4, 4], fa: [10, 4], bl: [70, -40], fl: [78, -46] },
  headDesk: { lean: 50, head: 36, ba: [124, 12], fa: [134, 8], ...SEATED_LEGS },
  sleep: { lean: -12, head: -28, ba: [4, 10], fa: [8, 14], bl: [74, -60], fl: [82, -66] },
  walk: { ...STAND },
  run: { ...STAND, lean: 14 },
  present: { ...STAND, fa: [128, 6] },
  hold: { ...STAND, fa: [52, 72] },
  carry: { ...STAND, ba: [70, 22], fa: [76, 18] },
  phone: { ...STAND, head: 8, fa: [118, 140] },
  clap: { ...STAND, ba: [60, 60], fa: [70, 50] },
  kneel: { lean: 4, head: -6, ba: [96, 30], fa: [104, 26], bl: [2, -92], fl: [92, -92] },
  lie: { ...STAND, rot: -90, head: 0, ba: [-6, 0], fa: [6, 0] },
  jump: { ...STAND, ba: [-136, -16], fa: [136, 16], bl: [-20, -30], fl: [25, -40] },
  crouch: { lean: 30, head: -18, ba: [70, 60], fa: [80, 56], bl: [72, -146], fl: [82, -152] },
  trustFall: { ...STAND, rot: -24, ba: [-12, 92], fa: [12, -92] },
  catch: { ...STAND, lean: 6, ba: [104, 12], fa: [112, 8], bl: [-18, 0], fl: [22, -8] },
  talk: { ...STAND, fa: [58, 48] },
  dance: { ...STAND },
  bow: { ...STAND, lean: 52, head: 10, ba: [48, 0], fa: [58, 0] },
  read: { ...STAND, head: 16, ba: [44, 76], fa: [50, 72] },
  sitFloor: { lean: 6, head: 0, ba: [70, 30], fa: [78, 26], bl: [118, -100], fl: [126, -104] },
  shiver: { ...STAND, ba: [-6, 120], fa: [6, -120] },
  nod: { ...STAND },
  /** Front-facing behind a desk: hands resting on the desk top. */
  rest: { ...STAND, ba: [-34, 16], fa: [34, -16] },
  /** Front-facing behind a desk: elbows on the desk, chin in both hands. */
  chin: { ...STAND, head: 0, ba: [-60, -148], fa: [60, 148] },
};

/** Default expression for a pose (an explicit face always wins). */
export const DEFAULT_FACE: Partial<Record<Pose, Face>> = {
  wave: "happy",
  cheer: "grin",
  panic: "shock",
  facepalm: "tired",
  slump: "tired",
  headDesk: "blank",
  sleep: "sleep",
  jump: "grin",
  dance: "grin",
  trustFall: "nervous",
  shiver: "nervous",
  run: "nervous",
};

const SEATED = new Set<Pose>(["typing", "sit", "headDesk", "sleep", "slump"]);
export const isSeated = (p: Pose) => SEATED.has(p);

const sin = (deg: number) => Math.sin((deg * Math.PI) / 180);
const cos = (deg: number) => Math.cos((deg * Math.PI) / 180);
const TAU = Math.PI * 2;

/** Procedural motion on top of the static pose. `t` is seconds, `ph` a per-actor phase. */
const animate = (pose: Pose, base: PoseSpec, t: number, ph: number, moving: boolean): PoseSpec => {
  const p: PoseSpec = { ...base, ba: [...base.ba], fa: [...base.fa], bl: [...base.bl], fl: [...base.fl] };
  const breathe = Math.sin(TAU * (t / 3.1) + ph);
  p.head += breathe * 1.5;
  switch (pose) {
    case "walk": {
      const w = TAU * (t / (moving ? 0.82 : 1.1)) + ph;
      p.fl = [24 * Math.sin(w), -34 * Math.max(0, Math.cos(w))];
      p.bl = [-24 * Math.sin(w), -34 * Math.max(0, -Math.cos(w))];
      p.fa = [-22 * Math.sin(w), 18];
      p.ba = [22 * Math.sin(w), 18];
      p.lift = 4 * Math.abs(Math.sin(w));
      break;
    }
    case "run": {
      const w = TAU * (t / 0.5) + ph;
      p.fl = [42 * Math.sin(w), -70 * Math.max(0, Math.cos(w)) - 10];
      p.bl = [-42 * Math.sin(w), -70 * Math.max(0, -Math.cos(w)) - 10];
      p.fa = [-50 * Math.sin(w) + 10, 95];
      p.ba = [50 * Math.sin(w) + 10, 95];
      p.lift = 10 * Math.abs(Math.sin(w));
      break;
    }
    case "typing": {
      const w = TAU * t * 5.5 + ph;
      p.fa[1] += 7 * Math.sin(w);
      p.ba[1] += 7 * Math.sin(w + Math.PI);
      break;
    }
    case "wave":
      p.fa[1] = 25 + 28 * Math.sin(TAU * t * 2.1 + ph);
      break;
    case "talk":
      p.fa = [60 + 14 * Math.sin(TAU * t * 0.8 + ph), 50 + 18 * Math.sin(TAU * t * 1.3 + ph)];
      break;
    case "clap": {
      const c = 0.5 + 0.5 * Math.sin(TAU * t * 3 + ph);
      p.fa = [70, 30 + 30 * c];
      p.ba = [60, 40 + 30 * c];
      break;
    }
    case "panic": {
      const j = Math.sin(TAU * t * 7 + ph);
      p.fa[0] += 12 * j;
      p.ba[0] -= 12 * j;
      p.dx = 3 * Math.sin(TAU * t * 11);
      break;
    }
    case "cheer":
    case "jump":
      p.lift = 34 * Math.abs(Math.sin(TAU * t * 0.9 + ph));
      break;
    case "dance": {
      const w = TAU * t * 1.4 + ph;
      p.fa = [110 + 50 * Math.sin(w), 40];
      p.ba = [-110 + 50 * Math.sin(w), -40];
      p.lean = 8 * Math.sin(w);
      p.fl = [14 + 10 * Math.sin(w), -10];
      p.lift = 6 * Math.abs(Math.sin(w));
      break;
    }
    case "shiver":
      p.dx = 2.5 * Math.sin(TAU * t * 14);
      break;
    case "nod":
      p.head = 10 * Math.sin(TAU * t * 1.8 + ph);
      break;
    case "sleep":
      p.head += breathe * 3;
      break;
    case "point":
    case "present":
      p.fa[0] += 2 * Math.sin(TAU * t * 0.7 + ph);
      break;
    default:
      break;
  }
  return p;
};

export type Figure = {
  f: 1 | -1;
  scale: number;
  hip: Pt;
  neck: Pt;
  shoulder: Pt;
  head: Pt;
  headAngle: number;
  lean: number;
  elbows: [Pt, Pt]; // back, front
  hands: [Pt, Pt];
  knees: [Pt, Pt];
  feet: [Pt, Pt];
  /** Chest point for badges/ties. */
  chest: Pt;
  rot: number;
};

const add = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]];
const vec = (len: number, ang: number, f: number): Pt => [f * len * sin(ang), len * cos(ang)];

/** Desk top (stage y) for actors seated behind a front-facing desk (`+front`). */
export const FRONT_DESK_Y = 790;

export const isFront = (a: Actor) => a.facing === "front" || a.furniture === "front";

export const facingOf = (a: Actor): 1 | -1 => {
  if (isFront(a)) return 1;
  if (a.facing) return a.facing === "left" ? -1 : 1;
  if (a.to !== undefined && a.x !== undefined) return a.to >= a.x ? 1 : -1;
  if (a.furniture === "desk") return 1;
  return (a.x ?? 960) > 1010 ? -1 : 1;
};

export const phaseOf = (who: CastId, x: number) => ((who.length * 1.7 + x * 0.013) % TAU);

/**
 * Solve joint positions in stage coordinates. `t` = seconds (for idle/procedural motion),
 * `progress` = 0..1 through the beat (for walking to `to`).
 */
export const solveFigure = (a: Actor, t: number, progress: number): Figure => {
  if (a.who === "parrot") return parrotFigure(solveParrot(a, t, progress));
  const pose: Pose = a.pose ?? "stand";
  const f = facingOf(a);
  const scale = a.scale ?? 1;
  const moving = a.to !== undefined;
  const x0 = a.x ?? 960;
  const x = moving ? x0 + (a.to! - x0) * Math.min(1, progress) : x0;
  const groundY = a.y ?? GROUND;
  const p = animate(pose, POSES[pose] ?? STAND, t, phaseOf(a.who, x0), moving);

  // local coordinates: hip at origin
  const torsoDir = (len: number) => vec(len, 180 - p.lean, f); // up and forward
  const neck = torsoDir(SEG.torso);
  const shoulder = torsoDir(SEG.torso - SEG.shoulder);
  const headAngle = p.lean + p.head;
  const head = add(neck, vec(SEG.head + SEG.neck, 180 - headAngle, f));
  const arm = ([u, r]: [number, number]): [Pt, Pt] => {
    const elbow = add(shoulder, vec(SEG.ua, u - p.lean, f));
    const hand = add(elbow, vec(SEG.fa, u + r - p.lean, f));
    return [elbow, hand];
  };
  const leg = ([u, r]: [number, number]): [Pt, Pt] => {
    const knee = vec(SEG.th, u, f);
    const foot = add(knee, vec(SEG.sh, u + r, f));
    return [knee, foot];
  };
  const [eb, hb] = arm(p.ba);
  const [ef, hf] = arm(p.fa);
  const [kb, fb] = leg(p.bl);
  const [kf, ff] = leg(p.fl);
  const chest = torsoDir(SEG.torso - 46);

  let pts: Pt[] = [[0, 0], neck, shoulder, head, eb, hb, ef, hf, kb, fb, kf, ff, chest];
  const rot = p.rot ?? 0;
  if (rot) {
    const r = (f * rot * Math.PI) / 180;
    const c = Math.cos(r);
    const s = Math.sin(r);
    pts = pts.map(([px, py]) => [px * c - py * s, px * s + py * c]);
  }
  // rest the lowest point on the ground
  const lowPts = rot ? [...pts, [pts[3][0], pts[3][1] + SEG.head] as Pt] : [pts[9], pts[11], pts[8], pts[10]];
  const low = Math.max(...lowPts.map((q) => q[1]));
  const lift = p.lift ?? 0;
  const tx = x + (p.dx ?? 0) * scale;
  // behind a front desk the hip sits just below the desk top (the legs are hidden)
  const ty = a.furniture === "front" ? (a.y ?? FRONT_DESK_Y) + 30 * scale - lift * scale : groundY - (low + 4) * scale - lift * scale;
  const T = ([px, py]: Pt): Pt => [tx + px * scale, ty + py * scale];
  const P = pts.map(T);
  return {
    f,
    scale,
    hip: P[0],
    neck: P[1],
    shoulder: P[2],
    head: P[3],
    headAngle: headAngle + rot,
    lean: p.lean + rot,
    elbows: [P[4], P[6]],
    hands: [P[5], P[7]],
    knees: [P[8], P[10]],
    feet: [P[9], P[11]],
    chest: P[12],
    rot,
  };
};

/** Top of the head in stage coordinates (for bubbles and tags). */
export const headTop = (fig: Figure): Pt => [fig.head[0], fig.head[1] - SEG.head * fig.scale];

// ---------------------------------------------------------------- the parrot
//
// Not a stick figure: a bird about 140 px tall (scale 1) that perches on a stand (`+perch`), a chair
// back (`+chair`) or the floor. Human pose names map to bird moves: talk (head bobs), point (a wing
// points), armsUp/cheer/panic/clap (wings flap), jump (flies, with `~x` across the stage), nod.
// Local units: feet at (0, 0), +x = the way it faces, y down.

/** Perch heights above the ground line (stage px at scale 1). */
export const PERCH_H = { perch: 205, chair: 221, desk: 118, floor: 0 } as const;

export type ParrotPose = {
  f: 1 | -1;
  front: boolean;
  s: number;
  /** Feet position (stage). */
  x: number;
  y: number;
  /** Ground line (for the stand and the shadow). */
  ground: number;
  perch: number;
  /** Body tilt (deg, + = leaning forward), head bob (deg), wing angles (deg; 0 = folded). */
  tilt: number;
  bob: number;
  wingNear: number;
  wingFar: number;
  flying: boolean;
};

export const solveParrot = (a: Actor, t: number, progress: number): ParrotPose => {
  const pose: Pose = a.pose ?? "stand";
  const s = (a.scale ?? 1) * 1;
  const front = a.facing === "front";
  const f = front ? 1 : facingOf(a);
  const x0 = a.x ?? 960;
  const moving = a.to !== undefined;
  const x = moving ? x0 + (a.to! - x0) * Math.min(1, progress) : x0;
  const ground = a.y ?? GROUND;
  const flying = pose === "jump";
  const perch = flying ? 0 : a.furniture === "perch" ? PERCH_H.perch : a.furniture === "chair" ? PERCH_H.chair : a.furniture === "desk" ? PERCH_H.desk : 0;
  const ph = phaseOf(a.who, x0);
  const flapping = pose === "armsUp" || pose === "cheer" || pose === "panic" || pose === "clap" || flying;
  const flapHz = flying ? 5.5 : pose === "panic" ? 7 : 4;
  const flap = flapping ? 0.5 + 0.5 * Math.sin(TAU * flapHz * t + ph) : 0;
  const wingNear = pose === "point" ? -95 + 4 * Math.sin(TAU * 0.8 * t) : pose === "shrug" ? 35 : flapping ? 55 + 100 * flap : 0;
  const wingFar = pose === "point" ? 0 : flapping ? 55 + 100 * (0.5 + 0.5 * Math.sin(TAU * flapHz * t + ph + 0.4)) : pose === "shrug" ? 35 : 0;
  const talkBob = pose === "talk" || pose === "nod" ? 7 * Math.sin(TAU * (pose === "nod" ? 1.6 : 2.4) * t + ph) : 0;
  const idle = 1.6 * Math.sin(TAU * 0.9 * t + ph);
  const lift = flying ? 170 + 18 * Math.sin(TAU * 1.3 * t + ph) : 0;
  return {
    f,
    front,
    s,
    x,
    y: ground - (perch + lift) * s + idle * 0.6 * s,
    ground,
    perch,
    tilt: flying ? 38 : pose === "bow" ? 30 : 4,
    bob: talkBob,
    wingNear,
    wingFar,
    flying,
  };
};

/** Head centre of the parrot (stage), the same point Parrot.tsx draws it at. */
export const parrotHead = (p: ParrotPose): Pt => {
  const local: Pt = p.front ? [0, -104] : [12, -104];
  const r = (p.f * p.tilt * Math.PI) / 180;
  const [lx, ly] = [local[0] * p.f, local[1]];
  // the body tilts around the feet
  const c = Math.cos(r);
  const sn = Math.sin(r);
  return [p.x + (lx * c - ly * sn) * p.s, p.y + (lx * sn + ly * c) * p.s];
};

/** A Figure for overlays (bubbles, tags, fx, camera framing): head top = top of the parrot's head. */
const parrotFigure = (p: ParrotPose): Figure => {
  const head = parrotHead(p);
  const h: Pt = [head[0], head[1] - 24 * p.s + SEG.head * p.s];
  const body: Pt = [p.x, p.y - 50 * p.s];
  return {
    f: p.f,
    scale: p.s,
    hip: body,
    neck: [head[0], head[1] + 20 * p.s],
    shoulder: body,
    head: h,
    headAngle: 0,
    lean: 0,
    elbows: [body, body],
    hands: [body, body],
    knees: [[p.x, p.y], [p.x, p.y]],
    feet: [[p.x, p.y], [p.x, p.y]],
    chest: body,
    rot: 0,
  };
};
