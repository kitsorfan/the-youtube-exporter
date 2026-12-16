import React from "react";
import { Html5Audio, Sequence, staticFile } from "remotion";
import type { ResolvedBeat } from "../lib/resolve";
import { logTiming } from "../widgets/TerminalWidgets";

// Sound effects (public/sfx/, synthesized by tools/make_sfx.py).
//
// Keep them sparse: by default only "typing", and only on the beats that ask for it with
// "sfx": ["typing"]. On a `log` panel the keystrokes play exactly while each line types
// (same timing as the panel, `logTiming`). Other effects can still be placed by hand:
// "sfx": ["boom", "riser@-2.6", "ping@1.2*0.5"] (name[@seconds][*volume]; negative seconds count back
// from the end of the beat). The automatic effects on cuts and widget events (glitch, whoosh, ping,
// impact, ...) only run when the episode sets "sfxAuto": true.

/** Length in seconds of each effect (from tools/make_sfx.py). */
const LEN: Record<string, number> = {
  glitch1: 0.17,
  glitch2: 0.17,
  glitch3: 0.17,
  whoosh: 1.5,
  ping: 2.2,
  impact: 1.7,
  boom: 3.6,
  data: 1.4,
  scan: 1.05,
  transmission: 0.95,
  projector: 8,
  pulse: 2,
  click: 0.09,
  select: 0.16,
  riser: 2.6,
  typing: 6,
};

/** Default volume per effect (the mix sits under the narration). */
const VOL: Record<string, number> = {
  glitch: 0.2,
  whoosh: 0.42,
  ping: 0.34,
  impact: 0.55,
  boom: 0.62,
  data: 0.22,
  scan: 0.28,
  transmission: 0.4,
  projector: 0.14,
  pulse: 0.7,
  click: 0.45,
  select: 0.4,
  riser: 0.45,
  typing: 0.24,
};

type Ev = { name: string; at: number; volume: number; loop?: number; trim?: number };

const vol = (name: string) => VOL[name.replace(/\d+$/, "")] ?? 0.4;

const parse = (s: string, bd: number, fps: number): Ev | null => {
  const m = s.match(/^([a-z]+\d?)(?:@(-?[\d.]+))?(?:\*([\d.]+))?$/i);
  if (!m || !(m[1] in LEN)) throw new Error(`sfx: unknown effect "${s}" (have: ${Object.keys(LEN).join(", ")})`);
  const sec = m[2] ? Number(m[2]) : 0;
  const at = Math.round(sec < 0 ? bd + sec * fps : sec * fps);
  return { name: m[1], at: Math.max(0, at), volume: m[3] ? Number(m[3]) : vol(m[1]) };
};

const auto = (b: ResolvedBeat, i: number, bd: number, firstOfEpisode: boolean): Ev[] => {
  const out: Ev[] = [];
  const add = (name: string, at = 0, volume = vol(name)) => out.push({ name, at, volume });
  if (!firstOfEpisode) add(`glitch${(i % 3) + 1}`);
  const m = b.media;
  if (m) {
    if (/\.(mp4|webm|mov)$/i.test(m.src)) out.push({ name: "projector", at: 0, volume: vol("projector"), loop: bd });
    else add("scan", 2);
  }
  const w = b.widget;
  if (!w) return out;
  switch (w.kind) {
    case "map": {
      if (w.from) add("whoosh");
      // same reveal order as MapView: regions, zones, pins, arrows
      const fresh = (w.regions ?? []).filter((r) => !r.shown).length + (w.zones ?? []).filter((z) => !z.shown).length;
      const n = fresh + (w.pins?.length ?? 0) + (w.arrows?.length ?? 0);
      const start = w.from ? 30 : 6;
      const step = w.instant ? 0 : Math.min(26, Math.max(6, (bd * 0.62 - start) / Math.max(1, n)));
      if (w.pins?.length) add("ping", Math.round(start + fresh * step));
      break;
    }
    case "globe": {
      add("whoosh", 0, 0.3);
      if (w.pins?.length) {
        const n = (w.regions?.length ?? 0) + w.pins.length + (w.arcs?.length ?? 0);
        const step = Math.min(24, Math.max(6, (bd * 0.6 - 8) / Math.max(1, n)));
        add("ping", Math.round(8 + (w.regions?.length ?? 0) * step));
      }
      break;
    }
    case "title":
      add("impact");
      add("data", 16, 0.18);
      break;
    case "stat":
      add("impact", 3);
      break;
    case "poster":
      add("boom", 0, 0.5);
      break;
    case "quote":
      add("transmission");
      break;
    case "log":
    case "memo":
    case "bars":
      add("data", 8);
      break;
    case "list":
      add("data", 8);
      if (w.stamp) add("impact", 10 + w.items.length * 20, 0.65);
      break;
    case "dossier":
      add("scan", 4, 0.36);
      add("data", 16, 0.18);
      break;
    case "scenarios":
      if (w.highlight === undefined) add("data", 6);
      else add("select");
      break;
    case "versus":
      add("select", Math.round(Math.min(bd * 0.25, 20)));
      break;
    case "logo":
      add("pulse", 26);
      break;
    case "endcard":
      add("click", 50);
      break;
    default:
      break;
  }
  return out;
};

/** Keystrokes while the letters of a typing widget appear: one looped stretch per `log` line. */
const typingFor = (b: ResolvedBeat, bd: number, volume: number): Ev[] => {
  const w = b.widget;
  if (w?.kind === "log") {
    return logTiming(w.lines, bd).map((x, k) => ({ name: "typing", at: Math.round(x.start), volume, loop: Math.max(4, Math.round(x.end - x.start)), trim: (k * 41) % 150 }));
  }
  return [{ name: "typing", at: 8, volume, loop: 36 }];
};

export const SfxLayer: React.FC<{ beats: ResolvedBeat[]; starts: number[]; duration: number; fps: number; sceneIndex: number; auto?: boolean }> = ({ beats, starts, duration, fps, sceneIndex, auto: autoOn = false }) => {
  const events: Ev[] = [];
  beats.forEach((b, i) => {
    const start = starts[i];
    const end = i + 1 < starts.length ? starts[i + 1] : duration;
    const bd = end - start;
    const list: Ev[] = autoOn && b.sfxAuto !== false ? auto(b, i, bd, sceneIndex === 0 && i === 0) : [];
    for (const s of b.sfx ?? []) {
      const m = s.match(/^typing(?:\*([\d.]+))?$/);
      if (m) list.push(...typingFor(b, bd, m[1] ? Number(m[1]) : vol("typing")));
      else {
        const e = parse(s, bd, fps);
        if (e) list.push(e);
      }
    }
    for (const e of list) if (e.at < bd - 2) events.push({ ...e, at: start + e.at, loop: e.loop ? Math.min(e.loop, bd - e.at) : undefined });
  });
  return (
    <>
      {events.map((e, k) => (
        <Sequence key={k} from={e.at} durationInFrames={e.loop ?? Math.ceil(LEN[e.name] * fps) + 2} layout="none" name={`sfx ${e.name}`}>
          <Html5Audio src={staticFile(`sfx/${e.name}.wav`)} volume={e.volume} loop={Boolean(e.loop)} trimBefore={e.trim} />
        </Sequence>
      ))}
    </>
  );
};
