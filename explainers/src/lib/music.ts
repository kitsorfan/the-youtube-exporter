import catalogue from "../../../public/music/catalogue.json";

// The music beds (public/music/catalogue.json, shared by both pipelines). Every bed is prepared the
// same way by `npm run setup` (-20 LUFS, a gentle EQ dip for the voice), so one set of `levels` fits
// them all; a bed may override any level. Beds loop when the video runs longer.

export type MusicBed = { id: string; file: string; credit?: string; level: number; underVoice: number; duckInFrames: number; duckOutFrames: number; bridgeFrames: number };

type Levels = Omit<MusicBed, "id" | "file" | "credit">;
type Raw = { levels: Levels; beds: Record<string, { file: string; credit?: string } & Partial<Levels>> };
const CAT = catalogue as unknown as Raw;

/** The bed for an episode's `music` id; null for "none". */
export const musicBed = (id: string | undefined): MusicBed | null => {
  if (!id || id === "none") return null;
  const bed = CAT.beds[id];
  if (!bed) throw new Error(`Unknown music "${id}". Beds in public/music/catalogue.json: ${Object.keys(CAT.beds).join(", ")} (or "none")`);
  const { levels } = CAT;
  return {
    id,
    file: bed.file,
    credit: bed.credit,
    level: bed.level ?? levels.level,
    underVoice: bed.underVoice ?? levels.underVoice,
    duckInFrames: bed.duckInFrames ?? levels.duckInFrames,
    duckOutFrames: bed.duckOutFrames ?? levels.duckOutFrames,
    bridgeFrames: bed.bridgeFrames ?? levels.bridgeFrames,
  };
};
