/**
 * Mensa Trainer has no accounts: everything a learner has done lives in the browser's localStorage
 * (key `mensa-trainer:v1`, schema version 2; see the app's src/lib/types.ts). So the "demo account"
 * is a demo profile, written into the recording browser before the camera rolls: three weeks of
 * daily practice by a made-up learner, Alex, up to yesterday and dated back from today, so the
 * streak, the week strip and the exam countdown are always current and today's plan is still to do.
 *
 * Nothing here touches anyone's real data: every recording opens a fresh browser.
 */

/**
 * Fixes the page's random numbers to a seed, so the puzzles are the same in the stills and the
 * film (the app draws every puzzle with Math.random). Runs at the start of every page load.
 */
export const SEEDED_RANDOM = `(() => {
  let a = 20261215;
  Math.random = function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
})();`;

/** Writes the demo profile into localStorage. Runs in the page: it must not use anything outside it. */
export function writeDemoProfile() {
  type Skill = "matrices" | "series" | "rotation" | "analogies" | "oddone" | "nback" | "digitspan" | "math";
  interface Log {
    d: string;
    r: string[];
    m: string[];
    ok: boolean;
    s: number;
    x: "p" | "d" | "e";
  }

  // A fixed sequence, so the profile is the same every time.
  let seed = 11;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  /** A time `n` days ago; today's never later than now. */
  const at = (n: number, hour: number, minute: number) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - n, hour, minute);
    return n === 0 && d > now ? new Date(now.getTime() - 10 * 60000) : d;
  };
  let ids = 0;
  const id = () => `demo${(ids++).toString(36)}`;

  /** How often each matrix rule is missed: "Lines: shared ones cancel" is Alex's weak spot. */
  const missRate: Record<string, number> = {
    "lines.xor": 0.42,
    "rot.distribute": 0.24,
    "count.sum": 0.2,
    "lines.minus": 0.16,
    "shape.progression": 0.08,
    "lines.or": 0.06,
    "lines.and": 0.08,
    "rot.progression": 0.07,
    "count.distribute": 0.05,
    "fill.distribute": 0.04,
    "size.distribute": 0.04,
    const: 0.05,
  };
  const minLevel: Record<string, number> = {
    "count.distribute": 3,
    "shape.progression": 3,
    "size.distribute": 3,
    "fill.distribute": 3,
    "rot.progression": 2,
    "lines.or": 4,
    "lines.and": 4,
    "lines.xor": 6,
    "lines.minus": 6,
    "count.sum": 6,
    "rot.distribute": 6,
    const: 1,
  };
  const matrixLog: Log[] = [];
  /** One answered matrix puzzle at `level`; drills always include their rule. */
  const puzzle = (day: string, level: number, x: Log["x"], rule?: string): boolean => {
    const pool = Object.keys(minLevel).filter((r) => minLevel[r] <= Math.max(level, 4) && r !== rule);
    const r = [...(rule ? [rule] : []), pool[Math.floor(rnd() * pool.length)], "const"];
    const m = r.filter((k) => rnd() < (missRate[k] ?? 0.05) * (x === "e" ? 1.2 : 1));
    const ok = m.length === 0;
    matrixLog.push({ d: day, r, m, ok, s: Math.round(13 + rnd() * 24), x });
    return ok;
  };

  const sessions: Record<string, unknown>[] = [];
  const add = (
    n: number,
    hour: number,
    skill: Skill,
    total: number,
    correct: number,
    level: number,
    levelAfter: number,
    extra: Record<string, unknown> = {}
  ) => {
    const when = at(n, hour, Math.floor(rnd() * 50));
    const accuracy = total ? correct / total : 0;
    const xp = Math.round(accuracy * 100 * (1 + (Math.min(level, 10) - 1) * 0.12)) + 15 + (correct === total ? 25 : 0);
    sessions.push({
      id: id(),
      skill,
      at: when.toISOString(),
      day: dayKey(when),
      durationSec: Math.round(total * (14 + rnd() * 10)),
      correct,
      total,
      accuracy,
      level,
      levelAfter,
      xp,
      ...extra,
    });
  };
  /** A matrix session: practice (moves the level) or a drill on one rule. */
  const matrices = (n: number, hour: number, level: number, levelAfter: number, rule?: string) => {
    const day = dayKey(at(n, hour, 0));
    let correct = 0;
    for (let i = 0; i < 8; i++) if (puzzle(day, rule ? Math.max(level, minLevel[rule] ?? 1) : level, rule ? "d" : "p", rule)) correct++;
    const recent = matrixLog.slice(-8);
    add(n, hour, "matrices", 8, correct, level, rule ? level : levelAfter, {
      ...(rule ? { mode: `drill:${rule}` } : {}),
      avgSec: Math.round((recent.reduce((s, e) => s + e.s, 0) / 8) * 10) / 10,
    });
  };

  // Three weeks, every day: matrices (level 3 up to 6), rotation, a drill, and now and then the rest.
  const matrixLevels = [3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 6, 6, 6, 6, 6, 6, 6, 6];
  const others: [Skill, number, number][] = [
    ["series", 8, 5],
    ["nback", 20, 2],
    ["digitspan", 8, 6],
    ["analogies", 10, 4],
    ["oddone", 10, 4],
    ["math", 12, 5],
  ];
  for (let n = 20; n >= 1; n--) {
    const level = matrixLevels[20 - n];
    const next = matrixLevels[21 - n] ?? level;
    const hour = n === 17 ? 7 : 18 + (n % 3);
    matrices(n, hour, level, next);
    const rot = 3 + Math.floor((20 - n) / 7);
    add(n, hour, "rotation", 10, 7 + Math.floor(rnd() * 4), rot, rot + (n % 7 === 0 ? 1 : 0));
    if (n % 2 === 0) matrices(n, hour + 1, level, level, n > 10 ? "rot.distribute" : "lines.xor");
    if (n % 3 === 0) {
      const [skill, total, lvl] = others[(n / 3) % others.length];
      const correct = skill === "nback" ? 16 : total - 1 - Math.floor(rnd() * 3);
      add(n, hour + 1, skill, total, correct, lvl, lvl, skill === "digitspan" ? { mode: "forward", best: 7 } : {});
    }
  }
  // A perfect round, for the Flawless achievement, and every exercise tried at least once.
  add(12, 19, "math", 12, 12, 4, 5);
  add(9, 19, "oddone", 10, 9, 4, 4);
  add(5, 20, "analogies", 10, 8, 4, 4);
  // Nothing yet today: the plan starts with Pattern Matrices.

  // Three Mensa Greece mock exams, a week apart, getting better.
  const exams = [
    [15, 24],
    [8, 29],
    [2, 33],
  ].map(([n, correct]) => {
    const when = at(n, 11, 0);
    const day = dayKey(when);
    for (let i = 0; i < 45; i++) puzzle(day, 1 + Math.round((i * 9) / 44), "e");
    return {
      id: id(),
      kind: "frt",
      at: when.toISOString(),
      day,
      correct,
      total: 45,
      durationSec: 1200,
      timeLimitSec: 1200,
      byType: { matrices: { correct, total: 45 } },
      xp: Math.round((correct / 45) * 300) + 50,
    };
  });

  const stamp = (n: number) => at(n, 20, 0).toISOString();
  const inExamDays = 46;
  const examDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + inExamDays);
  const data = {
    version: 2,
    createdAt: at(21, 18, 0).toISOString(),
    onboarded: true,
    settings: {
      name: "Alex",
      dailyGoal: 3,
      examDate: dayKey(examDate),
      sound: false,
      speech: false,
      theme: "light",
      nbackMode: "single",
    },
    levels: { matrices: 6, rotation: 5, series: 5, analogies: 4, oddone: 4, "nback:single": 2, digitspan: 6, math: 5 },
    sessions: sessions.sort((a, b) => String(a.at).localeCompare(String(b.at))),
    exams: exams.sort((a, b) => a.at.localeCompare(b.at)),
    achievements: {
      first: stamp(20),
      streak3: stamp(18),
      perfect: stamp(12),
      matrix5: stamp(13),
      streak7: stamp(14),
      exam1: stamp(15),
      early: stamp(17),
      sessions25: stamp(9),
      allround: stamp(5),
    },
    matrixLog: matrixLog.sort((a, b) => a.d.localeCompare(b.d)),
  };
  localStorage.setItem("mensa-trainer:v1", JSON.stringify(data));
}
