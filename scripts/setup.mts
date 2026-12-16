/**
 * One-time setup, after `npm install`:  npm run setup
 *
 * Installs everything both pipelines need that npm does not:
 *
 *   1. checks Node.js (22.18 or newer) and ffmpeg (5 or newer);
 *   2. the narration voice: Kokoro in a Python 3.12 virtual environment, voice/.venv (about 2 GB
 *      with torch), made with uv if you have it, else with a local Python 3.12;
 *   3. warms the voice up once: the first line spoken downloads the model from Hugging Face (~330 MB);
 *   4. Playwright's Chromium, for the screen tutorials;
 *   5. the music beds in public/music/catalogue.json, downloaded and evened out to -20 LUFS;
 *   6. the sound effects (public/sfx/), when tools/make_sfx.py is there;
 *   7. your .env, from .env.example.
 *
 * Safe to run again: each step says what it did, or that it was already done. `--force` redoes
 * every step (it reinstalls the voice's packages into the existing environment rather than
 * deleting it). Nothing here is committed (see .gitignore).
 */
import { spawnSync } from "node:child_process";
import { copyFileSync, createWriteStream, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream } from "node:stream/web";
import { fileURLToPath } from "node:url";
import { ffmpegVersion, findFfmpeg } from "../tutorials/lib/film.mts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const VOICE = join(ROOT, "voice");
const VENV = join(VOICE, ".venv");
const VENV_PYTHON = join(VENV, process.platform === "win32" ? "Scripts/python.exe" : "bin/python");
const REQUIREMENTS = join(VOICE, "requirements.txt");
const CATALOGUE = join(ROOT, "public", "music", "catalogue.json");
const SFX_SCRIPT = join(ROOT, "tools", "make_sfx.py");
const SFX_DIR = join(ROOT, "public", "sfx");
/** Every bed gets the same treatment, so one set of levels fits them all (see the catalogue). */
const BED_FILTER = "equalizer=f=1700:t=q:w=1.2:g=-3,loudnorm=I=-20:TP=-1.5:LRA=11";

const force = process.argv.includes("--force");
const log = (line: string) => process.stdout.write(`${line}\n`);
const step = (title: string) => log(`\n▸ ${title}`);
/** What went wrong, for the summary at the end; the steps after a failure still run when they can. */
const problems: string[] = [];
const fail = (problem: string) => {
  log(`  ✗ ${problem}`);
  problems.push(problem);
};

/** Runs a program directly (no shell, so arguments are passed as they are). */
function run(command: string, args: string[], quiet = false) {
  const result = spawnSync(command, args, { cwd: ROOT, stdio: quiet ? "pipe" : "inherit", encoding: "utf8" });
  return { ok: result.status === 0, out: `${result.stdout ?? ""}${result.stderr ?? ""}` };
}

/** Runs an npm command line: npx is a .cmd script on Windows, which only a shell can start. */
function runNpm(commandLine: string) {
  return spawnSync(commandLine, { cwd: ROOT, stdio: "inherit", shell: true }).status === 0;
}

/* --------------------------------- 1. Node and ffmpeg --------------------------------- */

function checkNode() {
  step("Node.js 22.18 or newer");
  const [major, minor] = process.versions.node.split(".").map(Number);
  if (major < 22 || (major === 22 && minor < 18)) {
    throw new Error(`This is Node.js ${process.versions.node}: install a current LTS from nodejs.org, then run npm install and npm run setup again.`);
  }
  if (!existsSync(join(ROOT, "node_modules", "@playwright", "test"))) {
    throw new Error("The npm packages are missing: run `npm install` first, then `npm run setup`.");
  }
  log(`  found: ${process.versions.node}`);
}

/** Whether ffmpeg 5+ is there; the music needs it, and so does every recording and render. */
function checkFfmpeg() {
  step("ffmpeg 5 or newer (encodes the films, mixes the sound, prepares the music)");
  try {
    log(`  found: ${findFfmpeg()} (version ${ffmpegVersion() ?? "built from git"})`);
    return true;
  } catch (error) {
    fail(`${error instanceof Error ? error.message : error} After installing it, open a new terminal and run npm run setup again.`);
    return false;
  }
}

/* ------------------------------------ 2. The voice ------------------------------------ */

const IMPORT_CHECK = "import kokoro, misaki, soundfile";
const kokoroImports = () => existsSync(VENV_PYTHON) && run(VENV_PYTHON, ["-c", IMPORT_CHECK], true).ok;
const pythonRuns = () => existsSync(VENV_PYTHON) && run(VENV_PYTHON, ["-c", "import sys"], true).ok;
const hasUv = () => run("uv", ["--version"], true).ok;

/** A local Python 3.12, to make the environment with when uv isn't there. */
function findPython312(): string[] | undefined {
  const probe = "import sys; print('%d.%d' % sys.version_info[:2])";
  const candidates =
    process.platform === "win32"
      ? [["py", "-3.12"], ["python3.12"], ["python"], ["python3"]]
      : [["python3.12"], ["python3"], ["python"]];
  return candidates.find(([command, ...args]) => {
    const result = run(command, [...args, "-c", probe], true);
    return result.ok && result.out.trim().split(/\s+/).pop() === "3.12";
  });
}

const UV_INSTALL =
  process.platform === "win32"
    ? "winget install astral-sh.uv   (or: powershell -ExecutionPolicy ByPass -c \"irm https://astral.sh/uv/install.ps1 | iex\")"
    : process.platform === "darwin"
      ? "brew install uv   (or: curl -LsSf https://astral.sh/uv/install.sh | sh)"
      : "curl -LsSf https://astral.sh/uv/install.sh | sh";

function setUpVoice() {
  step("The narration voice: Kokoro (Apache 2.0, runs on this machine), in voice/.venv");
  if (!force && kokoroImports()) {
    log(`  already there: ${VENV} (kokoro imports)`);
    return true;
  }
  // A folder whose Python no longer runs (moved, or made on another machine) is made again.
  if (existsSync(VENV) && !pythonRuns()) {
    log(`  ${VENV} is there but its Python doesn't run: making it again`);
    rmSync(VENV, { recursive: true, force: true });
  }
  if (hasUv()) {
    if (!existsSync(VENV)) {
      log("  making voice/.venv with uv (it fetches Python 3.12 itself if needed)");
      if (!run("uv", ["venv", VENV, "--python", "3.12"]).ok) {
        fail("uv could not make voice/.venv: see its error above.");
        return false;
      }
    }
    log("  installing voice/requirements.txt with uv (the first time downloads about 2 GB: torch, Kokoro, spaCy)");
    if (!run("uv", ["pip", "install", "--python", VENV, "-r", REQUIREMENTS]).ok) {
      fail("uv could not install the voice's packages (voice/requirements.txt): see its error above.");
      return false;
    }
  } else {
    const python = findPython312();
    if (!python) {
      fail(
        "The voice needs Python 3.12, and the easiest way to get it is uv, which fetches it for you. Install uv:\n" +
          `      ${UV_INSTALL}\n` +
          "    then open a new terminal and run npm run setup again. (Or install Python 3.12 itself: " +
          "python.org, `brew install python@3.12`, or your Linux packages.)"
      );
      return false;
    }
    if (!existsSync(VENV)) {
      log(`  uv isn't installed; making voice/.venv with ${python.join(" ")}`);
      if (!run(python[0], [...python.slice(1), "-m", "venv", VENV]).ok) {
        rmSync(VENV, { recursive: true, force: true });
        fail("Could not make the virtual environment (on Debian or Ubuntu: sudo apt install python3.12-venv).");
        return false;
      }
    }
    log("  installing voice/requirements.txt with pip (the first time downloads about 2 GB: torch, Kokoro, spaCy)");
    const pip = ["-m", "pip", "install", "--disable-pip-version-check", "-r", REQUIREMENTS];
    if (!run(VENV_PYTHON, pip).ok) {
      fail("pip could not install the voice's packages (voice/requirements.txt): see its error above.");
      return false;
    }
  }
  if (!kokoroImports()) {
    fail(`The packages installed, but \`${IMPORT_CHECK}\` still fails in voice/.venv: see the error above.`);
    return false;
  }
  log("  ready: kokoro imports in voice/.venv");
  return true;
}

/* ---------------------------------- 3. Voice warm-up ---------------------------------- */

/** Hugging Face's model cache, where Kokoro's weights land on the first line spoken. */
function huggingFaceHub() {
  if (process.env.HF_HUB_CACHE) return process.env.HF_HUB_CACHE;
  if (process.env.HF_HOME) return join(process.env.HF_HOME, "hub");
  return join(process.env.XDG_CACHE_HOME ?? join(homedir(), ".cache"), "huggingface", "hub");
}

/** Whether the model and the voice are already downloaded. */
function kokoroDownloaded(voice: string) {
  const snapshots = join(huggingFaceHub(), "models--hexgrad--Kokoro-82M", "snapshots");
  if (!existsSync(snapshots)) return false;
  return readdirSync(snapshots).some(
    (snap) => existsSync(join(snapshots, snap, "kokoro-v1_0.pth")) && existsSync(join(snapshots, snap, "voices", `${voice}.pt`))
  );
}

function warmUpVoice() {
  const voice = (JSON.parse(readFileSync(join(ROOT, "tutorials", "soundtrack.json"), "utf8")) as { voice: { name: string } }).voice.name;
  step(`Warming the voice up (${voice})`);
  if (!force && kokoroDownloaded(voice)) {
    log("  already done: Kokoro's model and voice are in the Hugging Face cache");
    return;
  }
  log("  speaking one test line; the first time downloads the model from Hugging Face (~330 MB)...");
  const out = join(ROOT, "out", "voice-cache", "setup-check.wav");
  if (!run(VENV_PYTHON, [join(VOICE, "tts.py"), "The narration voice works.", "--voice", voice, "--out", out]).ok) {
    fail("The voice could not speak its test line: see the error above (a network problem on the first run?).");
    return;
  }
  log(`  it speaks: ${out}`);
}

/* ------------------------------------ 4. Chromium ------------------------------------ */

async function chromiumStarts() {
  const { chromium } = await import("@playwright/test");
  const browser = await chromium.launch();
  const version = browser.version();
  await browser.close();
  return version;
}

async function setUpChromium() {
  step("Playwright's Chromium (records the screen tutorials)");
  if (!force) {
    try {
      log(`  already there: Chromium ${await chromiumStarts()} starts`);
      return;
    } catch {
      // not installed yet
    }
  }
  if (!runNpm("npx playwright install chromium")) {
    fail("Could not install Chromium: run `npx playwright install chromium` and look at its error.");
    return;
  }
  // Installed isn't the same as able to start: on Linux it needs system libraries npm can't install.
  try {
    log(`  installed: Chromium ${await chromiumStarts()} starts`);
  } catch (error) {
    const fix =
      process.platform === "linux"
        ? "It needs system libraries: run `sudo npx playwright install-deps chromium`, then npm run setup again."
        : "Run `npx playwright install chromium` and look at its error.";
    fail(`Chromium is installed but can't start. ${fix}\n    ${String(error).split("\n").slice(0, 3).join("\n    ")}`);
  }
}

/* ------------------------------------- 5. Music ------------------------------------- */

interface Bed {
  title: string;
  artist: string;
  file: string;
  source: string;
  license: string;
}

async function download(url: string, file: string) {
  const res = await fetch(url, { redirect: "follow" });
  if (!res.ok || !res.body) throw new Error(`${url} answered ${res.status}`);
  const total = Number(res.headers.get("content-length") ?? 0);
  let done = 0;
  let shown = -1;
  const body = Readable.fromWeb(res.body as ReadableStream);
  body.on("data", (chunk: Buffer) => {
    done += chunk.length;
    const pct = total ? Math.floor((done / total) * 10) * 10 : -1;
    if (pct !== shown && pct >= 0 && process.stdout.isTTY) {
      shown = pct;
      process.stdout.write(`    ${pct}%\r`);
    }
  });
  await pipeline(body, createWriteStream(file));
}

async function setUpMusic(ffmpegOk: boolean) {
  step("The music beds (public/music/catalogue.json): Kevin MacLeod, incompetech.com, CC BY 4.0");
  const beds = (JSON.parse(readFileSync(CATALOGUE, "utf8")) as { beds: Record<string, Bed> }).beds;
  const missing = Object.entries(beds).filter(([, bed]) => force || !existsSync(join(ROOT, "public", bed.file)));
  if (!missing.length) {
    log(`  already there: all ${Object.keys(beds).length} beds`);
    return;
  }
  if (!ffmpegOk) {
    fail(`Skipped ${missing.length} music bed(s): they are prepared with ffmpeg, which is missing (see above).`);
    return;
  }
  const work = mkdtempSync(join(tmpdir(), "music-"));
  try {
    for (const [name, bed] of missing) {
      const target = join(ROOT, "public", bed.file);
      const raw = join(work, `${name}.source.mp3`);
      log(`  ${name}: “${bed.title}”, downloading ${bed.source}`);
      try {
        await download(bed.source, raw);
        mkdirSync(dirname(target), { recursive: true });
        const partial = `${target}.part`;
        const encoded = run(
          findFfmpeg(),
          ["-hide_banner", "-loglevel", "error", "-y", "-i", raw, "-af", BED_FILTER, "-ar", "44100", "-b:a", "192k", "-f", "mp3", partial],
          true
        );
        if (!encoded.ok) throw new Error(`ffmpeg could not prepare it: ${encoded.out.trim().split("\n").pop()}`);
        renameSync(partial, target);
        log(`    → public/${bed.file} (evened out to -20 LUFS)`);
      } catch (error) {
        fail(`${name}: ${error instanceof Error ? error.message : error}`);
      }
    }
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

/* ---------------------------------- 6. Sound effects ---------------------------------- */

function setUpSfx(voiceOk: boolean) {
  if (!existsSync(SFX_SCRIPT)) return; // this checkout has no sound effects to make
  step("The sound effects (public/sfx/, made by tools/make_sfx.py)");
  const wavs = existsSync(SFX_DIR) ? readdirSync(SFX_DIR).filter((f) => f.endsWith(".wav")) : [];
  if (!force && wavs.length) {
    log(`  already there: ${wavs.length} WAV files`);
    return;
  }
  if (!voiceOk) {
    fail("Skipped the sound effects: tools/make_sfx.py runs with voice/.venv's Python, which isn't ready (see above).");
    return;
  }
  if (!run(VENV_PYTHON, [SFX_SCRIPT]).ok) {
    fail("tools/make_sfx.py failed: see its error above.");
    return;
  }
  log(`  made: ${readdirSync(SFX_DIR).filter((f) => f.endsWith(".wav")).length} WAV files in public/sfx/`);
}

/* ------------------------------------- 7. .env ------------------------------------- */

function setUpEnv() {
  step("Your settings (.env)");
  const env = join(ROOT, ".env");
  if (existsSync(env)) {
    log("  already there: .env (never overwritten, not even with --force)");
    return;
  }
  copyFileSync(join(ROOT, ".env.example"), env);
  log("  created .env from .env.example: change what differs on this machine. Passwords never go in it.");
}

async function main() {
  log(force ? "Setting up everything again (--force)." : "Setting up; anything already done is skipped.");
  checkNode();
  const ffmpegOk = checkFfmpeg();
  const voiceOk = setUpVoice();
  if (voiceOk) warmUpVoice();
  await setUpChromium();
  await setUpMusic(ffmpegOk);
  setUpSfx(voiceOk);
  setUpEnv();

  if (problems.length) {
    log(`\n✗ Setup finished with ${problems.length} problem(s):`);
    for (const problem of problems) log(`  - ${problem.split("\n")[0]}`);
    log("Fix them, then run npm run setup again: what is done already is skipped.");
    process.exit(1);
  }
  log(
    "\nDone. Next:\n" +
      "  npm run tutorial:record -- _selftest/smoke   a 25-second video with no app at all: out/tutorials/_selftest/smoke/\n" +
      "  npm run doctor                               checks the tools any time; npm run doctor -- <product> checks an app too"
  );
}

main().catch((error) => {
  console.error(`\n✗ ${error instanceof Error ? error.message : error}`);
  process.exit(1);
});
