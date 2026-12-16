// How a channel's defaults fill an episode. Shared by the Remotion bundle (src/lib/registry.ts) and the
// Node scripts (scripts/lib.mjs imports this file directly: plain TypeScript, type imports only).
// voice/build_audio.py applies the same rules to voice, speed and pacing: keep them in step.

import type { Channel, Episode } from "../types";

/** Defaults for a channel.json that leaves things out. */
export const ENGINE_DEFAULTS = {
  look: "terminal",
  voice: "am_michael",
  speed: 1,
  music: "chaos",
  ask: "What do you think? Tell us in the comments.",
} as const;

/** Episode ids: letters and digits ("ep01", "ep01s"); channel ids: lowercase letters, digits, dashes. */
export const EPISODE_ID = /^[A-Za-z0-9]+$/;
export const CHANNEL_ID = /^[a-z0-9][a-z0-9-]*$/;

/** The narration of a scene: its `narration`, or its dialogue `lines` joined (as captions show them). */
export const sceneNarration = (s: { narration?: string; lines?: { text: string }[] }) =>
  Array.isArray(s.lines) && s.lines.length ? s.lines.map((l) => l.text.trim()).join(" ") : (s.narration ?? "");

/**
 * The episode as the engine uses it: `channel` set, voice, speed, pacing, music, look, mood and ask
 * filled from the channel where the episode leaves them out, and a dialogue scene's narration made
 * from its lines. Throws a readable error for a malformed file.
 */
export const withChannelDefaults = (raw: unknown, channel: Channel, file = "<episode>"): Episode => {
  const ep = { ...(raw as Episode) };
  const where = `channels/${channel.id}/episodes/${file}`;
  for (const k of ["id", "slug", "title", "hook", "scenes"] as const) {
    if (ep[k] === undefined) throw new Error(`${where}: missing "${k}"`);
  }
  if (!EPISODE_ID.test(ep.id)) throw new Error(`${where}: id "${ep.id}" must be letters and digits only (e.g. "ep01")`);
  if (!Array.isArray(ep.scenes) || !ep.scenes.length) throw new Error(`${where}: needs at least one scene`);
  ep.channel = channel.id;
  ep.look = ep.look ?? channel.look ?? ENGINE_DEFAULTS.look;
  ep.mood = ep.mood ?? channel.mood;
  ep.voice = ep.voice ?? channel.voice?.narrator ?? ENGINE_DEFAULTS.voice;
  ep.speed = ep.speed ?? channel.voice?.speed ?? ENGINE_DEFAULTS.speed;
  const pacing = { ...(channel.voice?.pacing ?? {}), ...(ep.pacing ?? {}) };
  ep.pacing = Object.keys(pacing).length ? pacing : undefined;
  ep.music = ep.music ?? channel.music ?? ENGINE_DEFAULTS.music;
  ep.ask = ep.ask ?? channel.ask ?? ENGINE_DEFAULTS.ask;
  const ids = new Set<string>();
  ep.scenes = ep.scenes.map((s) => {
    if (!s.id || ids.has(s.id)) throw new Error(`${where}: scene id "${s.id}" missing or duplicated`);
    ids.add(s.id);
    const narration = sceneNarration(s);
    if (typeof narration !== "string" || !narration.trim()) throw new Error(`${where}/${s.id}: empty narration (give "narration" or dialogue "lines")`);
    if (!Array.isArray(s.beats) || !s.beats.length) throw new Error(`${where}/${s.id}: needs at least one beat`);
    return { ...s, narration };
  });
  if ((ep.format ?? "video") === "video" && !ep.thumbnail) throw new Error(`${where}: missing "thumbnail" (a video needs one)`);
  return ep;
};

/** The id Remotion knows an episode by ("example-ep01"); thumbnails add "thumb-". */
export const compositionId = (channel: string, id: string) => `${channel}-${id}`;
