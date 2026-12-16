import type { Actor, Beat, Episode, Fx, Media, Note, Stat, Widget, WidgetSide } from "../types";
import { layoutCast, type ShotSpec } from "../stage/Shot";
import { parseActor, parseNote, parseProp } from "./shorthand";

// Beats inherit from the previous beat (across scenes): `set`/`dark`/`setText` always,
// cast/props/notes/fx only with `keep: true`. The HUD is a running merge of scene and beat stats.

export type ResolvedBeat = {
  index: number;
  cue?: string;
  /** Seconds after the cue word starts. */
  offset?: number;
  shot: ShotSpec;
  widget?: Widget & { side?: WidgetSide };
  hud: Stat;
  prevHud: Stat;
  /** Keys whose value changed at this beat (flash in the HUD). */
  changed: string[];
  zoom: "in" | "out" | "none" | "punch";
  media?: Media;
  sfx?: string[];
  sfxAuto?: boolean;
};

export type ResolvedScene = {
  beats: ResolvedBeat[];
  day?: { label: string; sub?: string };
  showHud: boolean;
};

const asArray = <T,>(v: T | T[] | undefined): T[] => (v === undefined ? [] : Array.isArray(v) ? v : [v]);

export const MAX_HUD_ROWS = 4;

const BARE_WIDGETS = new Set(["stat", "clock", "title", "logo", "endcard", "progress", "versus", "poster", "stickies", "phone", "meter", "quote", "scenarios", "map", "flagword", "flags"]);

/** Merge stat changes. "" removes a stat. Past MAX_HUD_ROWS the oldest stat (except the first,
 * the episode's main stat) is dropped. */
const applyHud = (hud: Stat, patch: Stat | undefined): Stat => {
  if (!patch) return hud;
  const out: Stat = { ...hud };
  for (const [k, v] of Object.entries(patch)) {
    if (v === "") delete out[k];
    else out[k] = v;
  }
  const keys = Object.keys(out);
  while (keys.length > MAX_HUD_ROWS) {
    const drop = keys.slice(1).find((k) => !(k in patch)) ?? keys[1];
    delete out[drop];
    keys.splice(keys.indexOf(drop), 1);
  }
  return out;
};

export const resolveEpisode = (ep: Episode): Record<string, ResolvedScene> => {
  const out: Record<string, ResolvedScene> = {};
  let set: ShotSpec["set"] = "office";
  let dark = false;
  let tone: ShotSpec["tone"] = "none";
  let setText: string | undefined;
  let prev: ShotSpec | null = null as ShotSpec | null;
  let hud: Stat = {};
  let day: { label: string; sub?: string } | undefined;
  let beatCounter = 0;

  for (const scene of ep.scenes) {
    if (scene.noHud) {
      day = undefined;
    }
    if (scene.day) day = scene.day;
    const sceneHudBefore = { ...hud };
    hud = applyHud(hud, scene.hud);
    const beats: ResolvedBeat[] = [];
    scene.beats.forEach((b: Beat, bi) => {
      if (b.set) {
        set = b.set;
        dark = b.dark ?? false;
        tone = b.tone ?? "none";
        setText = b.setText;
      } else {
        if (b.dark !== undefined) dark = b.dark;
        if (b.tone !== undefined) tone = b.tone;
        if (b.setText !== undefined) setText = b.setText;
      }
      // a map drawn under the stage replaces the set for this beat only
      const under = b.widget?.kind === "map" && b.widget.under;
      const keep = b.keep && prev;
      const side = b.widget?.side ?? (b.widget ? "center" : undefined);
      const cast = b.cast ? layoutCast(b.cast.map(parseActor), b.widget ? side : undefined) : keep ? prev!.cast : [];
      // Full-screen text widgets would collide with set text (a meeting-room screen, the lobby logo).
      const bare = b.widget && !b.set && BARE_WIDGETS.has(b.widget.kind);
      // Notes and bubbles that are still there from the previous beat should not pop in again.
      const prevShot = prev as ShotSpec | null;
      const sameNote = (n: Note) => prevShot?.notes.some((q) => q.text === n.text && q.x === n.x && q.y === n.y);
      const sameTalk = (a: Actor) => prevShot?.cast.some((q) => q.who === a.who && (q.say ?? q.think ?? q.tag) !== undefined && q.say === a.say && q.think === a.think && q.tag === a.tag);
      const notes0 = b.notes ? b.notes.map(parseNote) : keep ? prev!.notes : [];
      const notes = notes0.map((n) => (sameNote(n) ? { ...n, steady: true } : n));
      const castSteady = cast.map((a) => (sameTalk(a) ? { ...a, steady: true } : a));
      const shot: ShotSpec = {
        look: ep.look,
        set: under ? "none" : set,
        dark,
        tone,
        setText: bare ? "" : setText,
        cast: castSteady,
        props: b.props ? b.props.map(parseProp) : keep ? prev!.props : [],
        notes,
        fx: b.fx !== undefined ? (asArray(b.fx) as Fx[]) : keep ? prev!.fx : [],
        camera: b.camera,
      };
      const before = bi === 0 ? sceneHudBefore : { ...hud };
      hud = applyHud(hud, b.hud);
      const changed = Object.keys(hud).filter((k) => hud[k] !== before[k]);
      // a camera shot frames the beat itself: no automatic slow zoom on top
      const zoom = b.zoom ?? (b.widget || (b.camera && b.camera !== "wide") ? "none" : beatCounter % 2 === 0 ? "in" : "out");
      beats.push({ index: bi, cue: b.cue, offset: b.offset, shot, widget: b.widget, hud: { ...hud }, prevHud: before, changed, zoom: b.media && !b.zoom ? "none" : zoom, media: b.media, sfx: b.sfx, sfxAuto: b.sfxAuto });
      prev = shot;
      beatCounter++;
    });
    out[scene.id] = { beats, day, showHud: !scene.noHud && Object.keys(hud).length > 0 };
  }
  return out;
};
