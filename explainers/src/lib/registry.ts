import { loadBrandFont } from "../theme";
import type { Channel, Episode } from "../types";
import { CHANNEL_ID, compositionId, withChannelDefaults } from "./episodeDefaults";

// Every channel and episode, found on disk: channels/<channel>/channel.json, its media.json and
// channels/<channel>/episodes/*.json. Webpack bundles whatever matches (and the Studio picks up new
// files as they appear), so there is no list of episodes to maintain.

const ctx = import.meta.webpackContext("../../../channels", { recursive: true, regExp: /^\.\/[^/]+\/(channel\.json|media\.json|episodes\/[^/]+\.json)$/ });

/** A credit for one file under public/ (see the channel's media.json). `kind`: "photo", "video", "map",
 * "document" or "image" (shown in the on-screen credit). `cleared`: a file supplied to the channel with
 * the rights confirmed (who and when); `npm run episode:check` lists it instead of blocking it. */
export type MediaCredit = { title: string; credit: string; license: string; source: string; kind?: string; cleared?: string };

const keys = [...new Set(ctx.keys().filter((k) => k.startsWith("./")))].sort();

export const channels: Record<string, Channel> = {};
for (const k of keys) {
  const m = k.match(/^\.\/([^/]+)\/channel\.json$/);
  if (!m) continue;
  if (!CHANNEL_ID.test(m[1])) throw new Error(`channels/${m[1]}: a channel folder name is lowercase letters, digits and dashes`);
  const raw = ctx(k) as Omit<Channel, "id">;
  if (!raw.name) throw new Error(`channels/${m[1]}/channel.json: missing "name"`);
  channels[m[1]] = { ...raw, id: m[1] };
}

/** Every channel's media credits, by path under public/ ("media/<channel>/photo.jpg"). */
export const mediaCredits: Record<string, MediaCredit> = {};
for (const k of keys) {
  if (!/\/media\.json$/.test(k)) continue;
  for (const [src, c] of Object.entries(ctx(k) as Record<string, MediaCredit>)) if (!src.startsWith("_")) mediaCredits[src] = c;
}

export const episodes: Episode[] = [];
for (const k of keys) {
  const m = k.match(/^\.\/([^/]+)\/episodes\/([^/]+)$/);
  if (!m) continue;
  const channel = channels[m[1]];
  if (!channel) throw new Error(`channels/${m[1]} has episodes but no channel.json`);
  episodes.push(withChannelDefaults(ctx(k), channel, m[2]));
}

/** "example/ep01" */
export const episodeKey = (ep: Episode) => `${ep.channel}/${ep.id}`;

const byKey = new Map<string, Episode>();
for (const ep of episodes) {
  const key = episodeKey(ep);
  if (byKey.has(key)) throw new Error(`Two episodes in channels/${ep.channel}/episodes/ have the id "${ep.id}"`);
  byKey.set(key, ep);
}

/** An episode by "<channel>/<id>". */
export const getEpisode = (key: string): Episode => {
  const ep = byKey.get(key);
  if (!ep) throw new Error(`Unknown episode "${key}". Known: ${[...byKey.keys()].join(", ") || "none"}`);
  return ep;
};

export const getChannel = (id: string): Channel => {
  const ch = channels[id];
  if (!ch) throw new Error(`Unknown channel "${id}". Known: ${Object.keys(channels).join(", ") || "none"}`);
  return ch;
};

export { compositionId };

// Load every channel's brand fonts up front, so no frame waits for one.
for (const ch of Object.values(channels)) {
  const f = ch.brand?.fonts;
  if (!f) continue;
  for (const name of [f.title, f.body, f.mono]) if (name) loadBrandFont(name, f.subsets ?? ["latin"]);
}
