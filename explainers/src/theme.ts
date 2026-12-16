import { loadFont as loadAnton } from "@remotion/google-fonts/Anton";
import * as ArchivoBlack from "@remotion/google-fonts/ArchivoBlack";
import * as Barlow from "@remotion/google-fonts/Barlow";
import * as BarlowCondensed from "@remotion/google-fonts/BarlowCondensed";
import * as BebasNeue from "@remotion/google-fonts/BebasNeue";
import * as DMSans from "@remotion/google-fonts/DMSans";
import * as FiraCode from "@remotion/google-fonts/FiraCode";
import * as IBMPlexMono from "@remotion/google-fonts/IBMPlexMono";
import * as IBMPlexSans from "@remotion/google-fonts/IBMPlexSans";
import * as Inter from "@remotion/google-fonts/Inter";
import * as JetBrainsMono from "@remotion/google-fonts/JetBrainsMono";
import * as Lato from "@remotion/google-fonts/Lato";
import * as Lora from "@remotion/google-fonts/Lora";
import * as Manrope from "@remotion/google-fonts/Manrope";
import * as Merriweather from "@remotion/google-fonts/Merriweather";
import * as Montserrat from "@remotion/google-fonts/Montserrat";
import * as NotoSans from "@remotion/google-fonts/NotoSans";
import * as NotoSansMono from "@remotion/google-fonts/NotoSansMono";
import * as Nunito from "@remotion/google-fonts/Nunito";
import * as OpenSans from "@remotion/google-fonts/OpenSans";
import * as Oswald from "@remotion/google-fonts/Oswald";
import * as Outfit from "@remotion/google-fonts/Outfit";
import { loadFont as loadMarker } from "@remotion/google-fonts/PermanentMarker";
import * as PlayfairDisplay from "@remotion/google-fonts/PlayfairDisplay";
import * as Poppins from "@remotion/google-fonts/Poppins";
import * as Roboto from "@remotion/google-fonts/Roboto";
import * as RobotoCondensed from "@remotion/google-fonts/RobotoCondensed";
import * as RobotoMono from "@remotion/google-fonts/RobotoMono";
import { loadFont as loadRubik } from "@remotion/google-fonts/Rubik";
import * as Sora from "@remotion/google-fonts/Sora";
import * as SourceCodePro from "@remotion/google-fonts/SourceCodePro";
import * as SpaceGrotesk from "@remotion/google-fonts/SpaceGrotesk";
import * as SpaceMono from "@remotion/google-fonts/SpaceMono";
import * as WorkSans from "@remotion/google-fonts/WorkSans";
import type { BrandColors, Channel, Labels, Look } from "./types";

// ---------------------------------------------------------------- fonts
//
// The cartoon looks use fixed faces (all SIL Open Font License 1.1): Anton (titles, day cards, HUD
// numbers), Permanent Marker (hand-drawn notes), Rubik (the rounded title face of the "cel" look). The
// data look uses the channel's brand fonts: `title`, `body` and `mono` from channel.json, any family in
// FONT_LIBRARY (all Google Fonts, open licenses). To use another Google font, add one import line and
// one entry below (the import name is the family without spaces: "Space Grotesk" -> SpaceGrotesk).

type FontModule = {
  fontFamily: string;
  getInfo: () => { fonts: Record<string, Record<string, Record<string, string>>>; subsets: string[] };
  loadFont: (style?: string, options?: { weights?: string[]; subsets?: string[] }) => { fontFamily: string; waitUntilDone: () => Promise<unknown> };
};

const asFont = (m: unknown) => m as FontModule;

/** Google Fonts a channel can name in `brand.fonts`. */
export const FONT_LIBRARY: Record<string, FontModule> = {
  "Archivo Black": asFont(ArchivoBlack),
  Barlow: asFont(Barlow),
  "Barlow Condensed": asFont(BarlowCondensed),
  "Bebas Neue": asFont(BebasNeue),
  "DM Sans": asFont(DMSans),
  "Fira Code": asFont(FiraCode),
  "IBM Plex Mono": asFont(IBMPlexMono),
  "IBM Plex Sans": asFont(IBMPlexSans),
  Inter: asFont(Inter),
  "JetBrains Mono": asFont(JetBrainsMono),
  Lato: asFont(Lato),
  Lora: asFont(Lora),
  Manrope: asFont(Manrope),
  Merriweather: asFont(Merriweather),
  Montserrat: asFont(Montserrat),
  "Noto Sans": asFont(NotoSans),
  "Noto Sans Mono": asFont(NotoSansMono),
  Nunito: asFont(Nunito),
  "Open Sans": asFont(OpenSans),
  Oswald: asFont(Oswald),
  Outfit: asFont(Outfit),
  "Playfair Display": asFont(PlayfairDisplay),
  Poppins: asFont(Poppins),
  Roboto: asFont(Roboto),
  "Roboto Condensed": asFont(RobotoCondensed),
  "Roboto Mono": asFont(RobotoMono),
  Sora: asFont(Sora),
  "Source Code Pro": asFont(SourceCodePro),
  "Space Grotesk": asFont(SpaceGrotesk),
  "Space Mono": asFont(SpaceMono),
  "Work Sans": asFont(WorkSans),
};

const WANTED_WEIGHTS = ["400", "500", "600", "700", "800", "900"];
const pending: Promise<unknown>[] = [];
const loaded = new Map<string, string>();

/** Load a brand font (the weights 400-900 it has, in the given subsets) and return its CSS family. */
export const loadBrandFont = (name: string, subsets: string[] = ["latin"]): string => {
  const key = `${name}|${subsets.join(",")}`;
  const hit = loaded.get(key);
  if (hit) return hit;
  const mod = FONT_LIBRARY[name];
  if (!mod) throw new Error(`Unknown brand font "${name}". Available: ${Object.keys(FONT_LIBRARY).join(", ")}. To add another Google font, add it to FONT_LIBRARY in explainers/src/theme.ts.`);
  const info = mod.getInfo();
  const normal = info.fonts.normal ?? {};
  const weights = WANTED_WEIGHTS.filter((w) => normal[w]);
  const subs = subsets.filter((s) => info.subsets.includes(s));
  if (!subs.length) throw new Error(`Font "${name}" has none of the subsets ${subsets.join(", ")} (it has ${info.subsets.join(", ")})`);
  const f = mod.loadFont("normal", { weights: weights.length ? weights : Object.keys(normal), subsets: subs });
  pending.push(f.waitUntilDone());
  loaded.set(key, f.fontFamily);
  return f.fontFamily;
};

const anton = loadAnton("normal", { weights: ["400"], subsets: ["latin"] });
const marker = loadMarker("normal", { weights: ["400"], subsets: ["latin"] });
const rubik = loadRubik("normal", { weights: ["700", "800", "900"], subsets: ["latin"] });
pending.push(anton.waitUntilDone(), marker.waitUntilDone(), rubik.waitUntilDone());

const DEFAULT_BODY = "Inter";
const DEFAULT_MONO = "JetBrains Mono";

/** Font families in use. `title`, `body` and `mono` follow the channel brand (applyBrand). */
export const fonts = {
  display: anton.fontFamily,
  marker: marker.fontFamily,
  round: rubik.fontFamily,
  body: loadBrandFont(DEFAULT_BODY),
  title: loadBrandFont(DEFAULT_BODY),
  mono: loadBrandFont(DEFAULT_MONO),
};

/** Resolves when every font requested so far has loaded (the text audit measures after it). */
export const fontsReady = () => Promise.all(pending);

// ---------------------------------------------------------------- geometry

export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;

/** Stage geometry (1920x1080). Feet stand on GROUND; captions live below it. */
export const GROUND = 836;
export const CENTER = 960;

// ---------------------------------------------------------------- the brand (data look)

/** The default palette of the data look: deep navy, one amber signal colour, slate wireframes. A
 * channel's `brand.colors` overrides any of these. */
export const DEFAULT_COLORS: BrandColors = {
  bg: "#0A1020",
  bg2: "#13254A",
  panel: "rgba(9,15,30,0.9)",
  accent: "#F2A93B",
  accentDim: "#9C6B22",
  line: "#5B6B85",
  lineDim: "#2A3852",
  grid: "#16223A",
  text: "#E8ECF2",
  muted: "#8A97AD",
  white: "#F5F7FA",
  red: "#FF5A5F",
  gold: "#FFC24B",
  blue: "#5FA8FF",
  violet: "#A99CFF",
  yellow: "#FFE45E",
  teal: "#3DD6C6",
};

/** The brand colours in use. Set once per composition by `applyBrand` (before anything draws), read
 * everywhere at render time: never copy a value into a module-level constant. */
export const T: BrandColors = { ...DEFAULT_COLORS };

export const DEFAULT_LABELS: Labels = {
  subscribe: "SUBSCRIBE",
  subscribed: "SUBSCRIBED",
  follow: "FOLLOW",
  following: "FOLLOWING",
  quote: "QUOTE",
  file: "FILE",
  document: "DOCUMENT",
  log: "TERMINAL",
  versusLeft: "What they say",
  versusRight: "What it means",
  hud: "MONITOR",
  feed: "FEED",
  image: "IMAGE",
  endcardAsk: "What do you think?",
  noun: "noun",
};

/** On-screen words in use (the channel's `labels` over the defaults). */
export const LABELS: Labels = { ...DEFAULT_LABELS };

/** The channel whose brand is applied (name, tagline, handle for the logo, end card and art). */
export const BRAND: { id: string; name: string; tagline: string; handle: string; kicker: string } = { id: "", name: "Your Channel", tagline: "", handle: "", kicker: "" };

const HEX = /^#[0-9a-f]{6}$/i;
let applied: string | null = null;

/** Make `T`, `fonts`, `LABELS` and `BRAND` this channel's. Call it at the top of every composition
 * (episode, thumbnail, channel art) before anything is drawn; calling it again for the same channel
 * does nothing. Without a channel the defaults apply. */
export const applyBrand = (channel: Channel | undefined | null) => {
  const key = channel ? JSON.stringify([channel.id, channel.brand, channel.labels, channel.name, channel.tagline, channel.handle, channel.kicker]) : "";
  if (key === applied) return;
  const colors = channel?.brand?.colors ?? {};
  for (const [k, v] of Object.entries(colors)) {
    if (!(k in DEFAULT_COLORS)) throw new Error(`channels/${channel?.id}/channel.json: unknown brand colour "${k}" (have: ${Object.keys(DEFAULT_COLORS).join(", ")})`);
    if (k !== "panel" && !HEX.test(String(v))) throw new Error(`channels/${channel?.id}/channel.json: brand colour ${k} must be a #RRGGBB hex colour, got "${v}"`);
  }
  Object.assign(T, DEFAULT_COLORS, colors);
  const f = channel?.brand?.fonts ?? {};
  const subsets = f.subsets ?? ["latin"];
  fonts.body = loadBrandFont(f.body ?? DEFAULT_BODY, subsets);
  fonts.title = loadBrandFont(f.title ?? f.body ?? DEFAULT_BODY, subsets);
  fonts.mono = loadBrandFont(f.mono ?? DEFAULT_MONO, subsets);
  Object.assign(LABELS, DEFAULT_LABELS, channel?.labels ?? {});
  Object.assign(BRAND, { id: channel?.id ?? "", name: channel?.name ?? "Your Channel", tagline: channel?.tagline ?? "", handle: channel?.handle ?? "", kicker: channel?.kicker ?? "" });
  applied = key;
};

/** `#RRGGBB` (or `#RGB`) + alpha 0..1 -> `rgba(...)`. Anything else is returned unchanged. */
export const alpha = (hex: string, a: number) => {
  const m = hex.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return hex;
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1];
  const n = parseInt(h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

/** Mix two #RRGGBB colours (k = 0 -> a, 1 -> b). */
export const mix = (a: string, b: string, k: number) => {
  const p = (h: string) => {
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  if (!HEX.test(a) || !HEX.test(b)) return a;
  const [x, y] = [p(a), p(b)];
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, "0")).join("")}`;
};

// ---------------------------------------------------------------- the cartoon palettes

export type Palette = {
  bg: string;
  /** Background line art (walls, windows, distant desks). */
  line: string;
  lineSoft: string;
  /** Stick figures and prop outlines. */
  ink: string;
  /** Prop fills. */
  fill: string;
  fillShade: string;
  dark: boolean;
  /** The "cel" look: painted sets in perspective, thick outlines, flat fills with shading. */
  cel?: boolean;
  /** The "terminal" (data) look: the brand background, code rain or grid, scanlines. */
  terminal?: boolean;
};

/** Visual style of an episode: "line" (line art on cream), "cel" (painted, shaded sets) or "terminal" (the data look). */
export type { Look };

export const light: Palette = {
  bg: "#F6F3EC",
  line: "#CBC5B8",
  lineSoft: "#E5E0D4",
  ink: "#1D1D22",
  fill: "#FFFFFF",
  fillShade: "#E8E4DA",
  dark: false,
};

export const darkPalette: Palette = {
  bg: "#13151B",
  line: "#3B404D",
  lineSoft: "#262A33",
  ink: "#F2F0EA",
  fill: "#22252E",
  fillShade: "#2E323C",
  dark: true,
};

/** The cel look. Props read ink/fill/fillShade, so they pick up cream fills and blue-grey shading. */
export const celPalette: Palette = {
  bg: "#7E8BA0",
  line: "#2A3142",
  lineSoft: "#6B788D",
  ink: "#17181D",
  fill: "#F3EEE2",
  fillShade: "#B4BDCB",
  dark: false,
  cel: true,
};

/** Cel at night: the set gets a blue night tint; figures keep black outlines and white heads. */
export const celNight: Palette = { ...celPalette, bg: "#1F2636", dark: true };

/** The data look's palette for the stage (props and figures drawn on it), from the brand colours. */
export const terminalPalette = (): Palette => ({
  bg: T.bg,
  line: mix(T.line, T.bg, 0.25),
  lineSoft: mix(T.grid, T.bg, 0.2),
  ink: T.text,
  fill: mix(T.bg, T.bg2, 0.3),
  fillShade: mix(T.bg, T.bg2, 0.5),
  dark: true,
  terminal: true,
});

/** Extra tones for the bright mood's maps and panels: flag-like colours, distinct from the base tones
 * (`emerald`, `orange`, `pink`, `sky`, `lime`). */
export const EXTRA_TONES: Record<string, string> = { emerald: "#34D399", orange: "#FF9F43", pink: "#FF7AB6", sky: "#6FD3FF", lime: "#C6F05A" };

export const paletteFor = (look: Look | undefined, dark: boolean): Palette =>
  look === "terminal" ? terminalPalette() : look === "cel" ? (dark ? celNight : celPalette) : dark ? darkPalette : light;

/** Accent colors of the cartoon looks (same in both modes). */
export const C = {
  blue: "#2F6BFF",
  blueDeep: "#1F4FCC",
  red: "#E5484D",
  redDeep: "#B8343A",
  yellow: "#FFD84D",
  yellowDeep: "#E8B923",
  green: "#2EA36B",
  greenDeep: "#1F7A4E",
  gold: "#F2B33D",
  purple: "#7C5CFF",
  navy: "#24345E",
  pink: "#E05A9C",
  orange: "#F28B30",
  grey: "#8A8F9C",
  paper: "#FFFDF7",
  skin: "#FFFFFF",
};

export const toneColor = (tone?: string) =>
  tone === "good" || tone === "green"
    ? C.green
    : tone === "bad" || tone === "red"
      ? C.red
      : tone === "gold" || tone === "yellow"
        ? C.yellowDeep
        : tone === "purple"
          ? C.purple
          : tone === "grey"
            ? C.grey
            : C.blue;

export const STROKE = 9; // stick figure line width at scale 1
