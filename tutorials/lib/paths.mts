/**
 * Where everything is, from this file's own location, so the commands work from any folder.
 * Everything generated goes under the repo's `out/`, which is never committed.
 */
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** tutorials/ */
export const TUTORIALS = join(dirname(fileURLToPath(import.meta.url)), "..");
/** The repository root. */
export const ROOT = join(TUTORIALS, "..");
export const PRODUCTS_DIR = join(TUTORIALS, "products");

/** Everything generated, for both pipelines. */
export const OUT = join(ROOT, "out");
/** Recordings and stills: out/tutorials/<product>/<video>/. */
export const RECORDINGS = join(OUT, "tutorials");
/** `npm run tutorial:inspect`: out/tutorials/inspect/<product>/. */
export const INSPECTIONS = join(RECORDINGS, "inspect");
/** Saved sign-ins (`npm run tutorial:login`): secrets, like passwords. */
export const AUTH = join(OUT, "auth");
/** Spoken lines, kept so a re-record only speaks what changed. */
export const VOICE_CACHE = join(OUT, "voice-cache");

/** The shared narration voice (Kokoro, Python): voice/tts.py and its virtual environment. */
export const VOICE_DIR = join(ROOT, "voice");
/** Music beds and their catalogue (public/music/catalogue.json). */
export const PUBLIC_DIR = join(ROOT, "public");
export const MUSIC_CATALOGUE = join(PUBLIC_DIR, "music", "catalogue.json");

/**
 * The voice's Python: $VOICE_PYTHON, else the virtual environment `npm run setup` makes in
 * voice/.venv.
 */
export function voicePython() {
  return (
    process.env.VOICE_PYTHON ||
    join(VOICE_DIR, ".venv", process.platform === "win32" ? "Scripts/python.exe" : "bin/python")
  );
}
