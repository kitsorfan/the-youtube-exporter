/**
 * Checks everything a recording or a render needs, and says how to fix what is missing:
 *
 *   npm run doctor                        # the tools both pipelines share
 *   npm run doctor -- mensa-trainer       # and one tutorial product: its app, docs, accounts, a real sign-in
 *
 * It never prints a password.
 */
import { existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import { FFMPEG_INSTALL, ffmpegVersion, findFfmpeg } from "../tutorials/lib/film.mts";
import { request } from "../tutorials/lib/http.mts";
import { PUBLIC_DIR, ROOT, voicePython } from "../tutorials/lib/paths.mts";
import { docsDir, envPrefix, loadProduct, productIds, urls as productUrls, type Product } from "../tutorials/lib/product.mts";
import { errorMessage, runMain } from "../tutorials/lib/redact.mts";
import { desktopUserAgent, openAs, passwordVariable } from "../tutorials/lib/signin.mts";
import { loadSoundtrack, musicCatalogue } from "../tutorials/lib/soundtrack.mts";
import { KokoroVoice } from "../tutorials/lib/voice.mts";

const results: boolean[] = [];
const say = (line: string) => process.stdout.write(`${line}\n`);

/** `optional`: a failure is a warning (⚠) and doesn't fail the doctor. */
async function check(
  name: string,
  test: () => Promise<string | void> | string | void,
  fix: string,
  optional = false
) {
  try {
    const detail = await test();
    say(`  ✓ ${name}${detail ? `: ${detail}` : ""}`);
    results.push(true);
  } catch (error) {
    say(`  ${optional ? "⚠" : "✗"} ${name}: ${errorMessage(error).split("\n")[0]}`);
    say(`      → ${fix}`);
    results.push(optional);
  }
}

/** Any HTTP answer at all means something is listening; a 401 from a backend is fine. */
async function reachable(url: string) {
  const res = await request(url, { timeoutMs: 5000 });
  return `answers (${res.status})`;
}

async function tools() {
  say("Tools (shared by the tutorials and the episodes)");
  await check(
    "Node.js 22.18 or newer",
    () => {
      const [major, minor] = process.versions.node.split(".").map(Number);
      if (major < 22 || (major === 22 && minor < 18)) throw new Error(`this is ${process.versions.node}`);
      return process.versions.node;
    },
    "install a current Node.js LTS (nodejs.org)"
  );
  await check(
    "ffmpeg 5 or newer",
    () => `${findFfmpeg()} (version ${ffmpegVersion() ?? "built from git"})`,
    `${FFMPEG_INSTALL}; or set FFMPEG in .env`
  );
  await check(
    "Chromium for Playwright",
    async () => {
      const browser = await chromium.launch();
      const version = browser.version();
      await browser.close();
      return version;
    },
    "npm run setup; on Linux, also: sudo npx playwright install-deps chromium"
  );
  await check(
    "Narration voice (Kokoro, voice/.venv)",
    async () => {
      const python = voicePython();
      if (!process.env.VOICE_PYTHON && !existsSync(python)) throw new Error(`no ${python}`);
      const settings = loadSoundtrack().voice;
      const cache = mkdtempSync(join(tmpdir(), "tutorial-voice-"));
      const voice = await KokoroVoice.start(settings, cache);
      try {
        const clip = await voice.clip("Checking the narration voice.");
        return `${settings.name} speaks (${(clip.ms / 1000).toFixed(1)} s test line)`;
      } finally {
        voice.stop();
        rmSync(cache, { recursive: true, force: true });
      }
    },
    "npm run setup (or set VOICE_PYTHON in .env to a Python with voice/requirements.txt; or record with --silent)"
  );
  await check(
    "Music beds (public/music/)",
    () => {
      const beds = Object.entries(musicCatalogue().beds);
      const missing = beds.filter(([, bed]) => !existsSync(join(PUBLIC_DIR, bed.file))).map(([name]) => name);
      if (missing.length) throw new Error(`missing: ${missing.join(", ")}`);
      return `all ${beds.length} there`;
    },
    "npm run setup (it downloads them from incompetech.com)"
  );
  if (existsSync(join(ROOT, "tools", "make_sfx.py"))) {
    await check(
      "Sound effects (public/sfx/, for the episodes)",
      () => {
        const dir = join(PUBLIC_DIR, "sfx");
        const wavs = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".wav")) : [];
        if (!wavs.length) throw new Error("none made yet");
        return `${wavs.length} WAV files`;
      },
      "npm run setup (it runs tools/make_sfx.py)",
      true
    );
  }
}

async function product(p: Product) {
  const urls = productUrls(p);
  const key = envPrefix(p.id);
  say(`\n${p.name} (tutorials/products/${p.id})`);
  await check(`App ${urls.app}`, () => reachable(urls.app), `start ${p.name}, or set ${key}APP_URL in .env`);
  await check(
    "Help docs, for the AI to check what each role can do",
    () => {
      const docs = docsDir(p);
      if (!docs) throw new Error("none set");
      if (!existsSync(docs)) throw new Error(`no folder ${docs}`);
      return docs;
    },
    `if the app has docs, set docs in its profile, or ${key}DOCS in .env if they are somewhere else on this machine`,
    true
  );
  const roles = Object.keys(p.accounts);
  await check(
    "Accounts",
    () => {
      if (!roles.length) throw new Error("none yet");
      return roles.join(", ");
    },
    `add the sample-data accounts per role in tutorials/products/${p.id}/product.mts`
  );
  if (p.signIn.method === "form") {
    await check(
      "Password in the environment",
      () => {
        if (process.env[passwordVariable(p)]) return `${passwordVariable(p)} is set`;
        if (process.env.TUTORIAL_PASSWORD) return "TUTORIAL_PASSWORD is set";
        throw new Error(`neither ${passwordVariable(p)} nor TUTORIAL_PASSWORD is set`);
      },
      `set it in this terminal, never in a file, and start Claude Code from the same terminal: see "The password" in tutorials/README.md`
    );
  }
  if (!roles.length) return;
  const first = p.accounts[roles[0]];
  await check(
    `Sign in as ${first.label}`,
    async () => {
      const browser = await chromium.launch();
      try {
        const context = await browser.newContext({ userAgent: desktopUserAgent(browser), timezoneId: p.timezoneId });
        const page = await context.newPage();
        // openAs stops if the sign-in ends outside the app (refused, or a saved session expired).
        await openAs({ product: p, page, context, urls }, first);
        return `opens ${new URL(page.url()).pathname}`;
      } finally {
        await browser.close();
      }
    },
    p.signIn.method === "saved-session"
      ? `npm run tutorial:login -- ${p.id} --as ${roles[0]}`
      : p.signIn.method === "form"
        ? `the password comes from ${passwordVariable(p)} (or TUTORIAL_PASSWORD): see "The password" in tutorials/README.md`
        : `is ${p.name} running at ${urls.app}?`
  );
}

async function main() {
  const asked = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));
  await tools();
  for (const id of asked) await product(await loadProduct(id));
  const failed = results.filter((ok) => !ok).length;
  say(
    failed
      ? `\n${failed} of ${results.length} checks failed.`
      : `\nAll ${results.length} checks passed.` + (asked.length ? ` Try: npm run tutorial:stills -- ${asked[0]}/smoke` : "")
  );
  if (!asked.length) {
    say(`Check a tutorial product too: npm run doctor -- <product>   (products: ${productIds().join(", ") || "none yet"})`);
  }
  process.exit(failed ? 1 : 0);
}

runMain(main);
