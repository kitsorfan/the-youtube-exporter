// npm run episode:audio -- <channel>/<id> [more ...|<channel>/all|all] [--only=s01,s02] [--force] [--voice=...] [--speed=...] [--no-normalize]
//
// Builds the narration (Kokoro TTS, word timings) of each episode into public/audio/<channel>/<id>/:
// a thin wrapper around voice/build_audio.py in the voice venv. Only scenes whose text, voice, speed,
// pacing or soundbite changed are rebuilt (--force rebuilds all).
import path from "node:path";
import { expandIds, main, parseArgs, ROOT, run, venvPython } from "./lib.mjs";

main(async () => {
  const { flags, positional } = parseArgs(process.argv.slice(2));
  const keys = expandIds(positional);
  if (!keys.length) throw new Error("No episodes found under channels/*/episodes/.");
  const python = venvPython();
  for (const key of keys) {
    const args = [path.join(ROOT, "voice", "build_audio.py"), key];
    for (const k of ["only", "voice", "speed"]) if (typeof flags[k] === "string") args.push(`--${k}`, flags[k]);
    if (flags.force) args.push("--force");
    if (flags["no-normalize"]) args.push("--no-normalize");
    run(python, ["-W", "ignore", ...args], { env: { ...process.env, PYTHONIOENCODING: "utf-8" } });
  }
});
