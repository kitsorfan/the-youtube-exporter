// The world map: Natural Earth 1:110m countries (public domain) from the world-atlas package (ISC).
//
// Natural Earth draws de facto control, so its Russia polygon includes Crimea. This channel follows
// international law (UN General Assembly resolution 68/262): at load time the Crimea polygon is moved
// out of Russia and merged into Ukraine (the shared border at the Perekop isthmus is dissolved).
import { geoContains } from "d3-geo";
import type { Feature, Geometry, MultiPolygon, Polygon } from "geojson";
import { feature, merge } from "topojson-client";
import type { GeometryCollection, MultiPolygon as TopoMultiPolygon, Polygon as TopoPolygon, Topology } from "topojson-specification";
import atlas from "world-atlas/countries-110m.json";

export type Country = Feature<Polygon | MultiPolygon, { name: string }>;

const topo = atlas as unknown as Topology;
const geoms = (topo.objects.countries as GeometryCollection<{ name: string }>).geometries;
const nameOf = (g: { properties?: unknown }) => (g.properties as { name?: string } | undefined)?.name ?? "";
const byName = (n: string) => geoms.find((g) => nameOf(g) === n);

const build = (): Country[] => {
  const ru = byName("Russia") as TopoMultiPolygon<{ name: string }>;
  const ua = byName("Ukraine") as TopoPolygon<{ name: string }> | TopoMultiPolygon<{ name: string }>;
  const CRIMEA: [number, number] = [34.1, 45.0];
  const idx = ru.arcs.findIndex((poly) => geoContains(feature(topo, { type: "Polygon", arcs: poly }) as Feature<Geometry>, CRIMEA));
  // French Guiana is part of France in the data. It becomes its own feature so a map can colour the
  // Americas without France, or Europe without South America (it is listed in @europe, so Europe maps
  // look as before).
  const fr = byName("France") as TopoMultiPolygon<{ name: string }>;
  const GUIANA: [number, number] = [-53.0, 4.0];
  const gIdx = fr.arcs.findIndex((poly) => geoContains(feature(topo, { type: "Polygon", arcs: poly }) as Feature<Geometry>, GUIANA));
  const out: Country[] = [];
  for (const g of geoms) {
    const name = nameOf(g);
    if (name === "Antarctica" || name === "Fr. S. Antarctic Lands") continue;
    if (gIdx >= 0 && g === fr) {
      const rest: TopoMultiPolygon<{ name: string }> = { ...fr, arcs: fr.arcs.filter((_, i) => i !== gIdx) };
      out.push(feature(topo, rest) as unknown as Country);
      const guiana = feature(topo, { type: "Polygon", arcs: fr.arcs[gIdx] }) as Feature<Polygon>;
      out.push({ type: "Feature", id: "GUF", properties: { name: "French Guiana" }, geometry: guiana.geometry });
    } else if (idx >= 0 && g === ru) {
      const rest: TopoMultiPolygon<{ name: string }> = { ...ru, arcs: ru.arcs.filter((_, i) => i !== idx) };
      out.push(feature(topo, rest) as unknown as Country);
    } else if (idx >= 0 && g === ua) {
      const geometry = merge(topo, [ua, { type: "Polygon", arcs: ru.arcs[idx] }]) as MultiPolygon;
      out.push({ type: "Feature", id: ua.id, properties: { name }, geometry });
    } else {
      out.push(feature(topo, g as TopoPolygon<{ name: string }>) as unknown as Country);
    }
  }
  return out;
};

export const COUNTRIES: Country[] = build();

/** Friendlier names for authoring ("United States" -> the data's "United States of America"). */
const ALIASES: Record<string, string> = {
  "United States": "United States of America",
  America: "United States of America",
  Bosnia: "Bosnia and Herz.",
  "North Macedonia": "Macedonia",
  "Czech Republic": "Czechia",
  Congo: "Congo",
  "Democratic Republic of the Congo": "Dem. Rep. Congo",
  "Dominican Republic": "Dominican Rep.",
  "Central African Republic": "Central African Rep.",
  "South Sudan": "S. Sudan",
  "Western Sahara": "W. Sahara",
  "Northern Cyprus": "N. Cyprus",
  Eswatini: "eSwatini",
};

/** Country groups for spheres-of-influence maps (`@name` in a map's or globe's `names`). Editorial:
 * check membership lists before you rely on them. */
export const GROUPS: Record<string, string[]> = {
  americas: [
    "United States of America", "Canada", "Mexico", "Greenland", "Guatemala", "Belize", "Honduras", "El Salvador", "Nicaragua", "Costa Rica",
    "Panama", "Cuba", "Jamaica", "Haiti", "Dominican Rep.", "Puerto Rico", "Bahamas", "Trinidad and Tobago", "Colombia", "Venezuela",
    "Guyana", "Suriname", "Ecuador", "Peru", "Brazil", "Bolivia", "Paraguay", "Chile", "Argentina", "Uruguay", "Falkland Is.",
  ],
  europe: [
    "Iceland", "Ireland", "United Kingdom", "Portugal", "Spain", "France", "Belgium", "Netherlands", "Luxembourg", "Germany", "Switzerland",
    "Italy", "Austria", "Denmark", "Norway", "Sweden", "Finland", "Estonia", "Latvia", "Lithuania", "Poland", "Czechia", "Slovakia",
    "Hungary", "Slovenia", "Croatia", "Bosnia and Herz.", "Serbia", "Montenegro", "Kosovo", "Albania", "Macedonia", "Greece", "Bulgaria",
    "Romania", "Cyprus", "French Guiana",
  ],
  /** The former Soviet republics outside the European Union (Russia calls them its "near abroad"). */
  formerSoviet: ["Belarus", "Ukraine", "Moldova", "Georgia", "Armenia", "Azerbaijan", "Kazakhstan", "Uzbekistan", "Turkmenistan", "Kyrgyzstan", "Tajikistan"],
  eastAsia: ["Mongolia", "North Korea", "South Korea", "Japan", "Taiwan", "Philippines", "Vietnam", "Laos", "Cambodia", "Thailand", "Myanmar", "Malaysia", "Brunei", "Indonesia"],
  gulf: ["Saudi Arabia", "United Arab Emirates", "Qatar", "Kuwait", "Oman"],
  // BRICS, as of late 2026: the ten members everyone lists. Saudi Arabia, invited in 2023, had not
  // formally accepted, so it is left out. Membership changes: check it before an episode uses it.
  /** The members: the founders (2009; South Africa 2010), the four of January 2024, Indonesia (January 2025). */
  brics: ["Brazil", "Russia", "India", "China", "South Africa", "Egypt", "Ethiopia", "Iran", "United Arab Emirates", "Indonesia"],
  /** The partner countries (eight from January 2025, then Nigeria and Vietnam). */
  bricsPartners: ["Belarus", "Bolivia", "Kazakhstan", "Cuba", "Malaysia", "Thailand", "Uganda", "Uzbekistan", "Nigeria", "Vietnam"],
};

/** Expand names and @groups to the data's country names. Unknown names throw (typos fail loudly). */
export const expandNames = (names: string[]): string[] => {
  const out: string[] = [];
  for (const n of names) {
    if (n.startsWith("@")) {
      const g = GROUPS[n.slice(1)];
      if (!g) throw new Error(`map: unknown group "${n}" (groups: ${Object.keys(GROUPS).map((k) => "@" + k).join(", ")})`);
      out.push(...g);
      continue;
    }
    const name = ALIASES[n] ?? n;
    if (!COUNTRIES.some((c) => c.properties.name === name)) throw new Error(`map: unknown country "${n}"`);
    out.push(name);
  }
  return out;
};

/** View boxes [west, south, east, north] in degrees. */
export const FOCUS: Record<string, [number, number, number, number]> = {
  world: [-168, -56, 180, 80],
  europe: [-12, 34, 46, 70],
  ukraine: [21, 43.5, 41, 53.5],
  eurasia: [-10, 30, 150, 75],
  eastAsia: [92, -2, 150, 52],
  taiwan: [112, 17, 132, 32],
  americas: [-168, -56, -14, 82],
  greenland: [-76, 56, -8, 83],
  middleEast: [28, 10, 66, 42],
  hormuz: [47, 22, 62, 31],
  crimea: [30, 42.5, 39, 48],
  africa: [-19, -36, 53, 38],
  southAsia: [60, 5, 98, 37],
  oceania: [110, -48, 180, -8],
};

export const focusBox = (f: string | [number, number, number, number] | undefined): [number, number, number, number] => {
  if (!f) return FOCUS.world;
  if (Array.isArray(f)) return f;
  const b = FOCUS[f];
  if (!b) throw new Error(`map: unknown focus "${f}" (presets: ${Object.keys(FOCUS).join(", ")})`);
  return b;
};
