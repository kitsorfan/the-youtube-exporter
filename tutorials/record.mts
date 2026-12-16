/**
 * Records a tutorial video from the running app.
 *
 *   npm run tutorial:record -- mensa-trainer/learner-one-minute-tour   # the MP4 with narration and music, subtitles, script
 *   npm run tutorial:stills -- mensa-trainer/learner-one-minute-tour   # a picture per line instead, in seconds
 *
 * A video is tutorials/products/<product>/videos/<video>.mts; the product's profile
 * (tutorials/products/<product>/product.mts) says where the app runs, how to sign in, what to hide
 * and which colours to use. A bare video name works too when only one product has it. The
 * narration's voice and the music are in tutorials/soundtrack.json (or the file the product names).
 * Everything is written to out/tutorials/<product>/<video>/.
 *
 * Options:
 *   --stills              no film: one screenshot per line of narration, no waiting (to check a script)
 *   --headed              show the browser while it records
 *   --app <url>           the app (default: <PRODUCT>_APP_URL, else the product's urls.app)
 *   --wpm <n>             narration pace the captions are held for (default 150 words a minute)
 *   --silent              no narration or music: a silent film, to voice over by hand
 *   --keep-frames         keep the raw frames next to the MP4
 *
 * The password comes from <PRODUCT>_PASSWORD or TUTORIAL_PASSWORD. See tutorials/README.md.
 */
import { mkdirSync, renameSync, rmSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";
import { Director } from "./lib/director.mts";
import { Clock, Film, findFfmpeg } from "./lib/film.mts";
import { installOverlay } from "./lib/overlay.mts";
import { RECORDINGS, VOICE_CACHE } from "./lib/paths.mts";
import { findVideo, loadProduct, urls as productUrls, type Account } from "./lib/product.mts";
import { redact, runMain } from "./lib/redact.mts";
import { desktopUserAgent, openAs as openSignedIn } from "./lib/signin.mts";
import { addSoundtrack, loadSoundtrack } from "./lib/soundtrack.mts";
import { minutesSeconds, writeSubtitles, writeVoiceOverScript } from "./lib/timeline.mts";
import type { Video } from "./lib/video.mts";
import { KokoroVoice } from "./lib/voice.mts";

/**
 * Laid out like a laptop, drawn at full HD: 1536 CSS pixels is a common laptop width (a 1920-pixel
 * screen at 125%), so the app shows its desktop layout, and every pixel is drawn at 1.25x.
 */
const VIEW = { width: 1536, height: 864 };
const OUTPUT = { width: 1920, height: 1080 };
const FPS = 30;

/** What the film hides in any app, because real users never see it; each product adds its own. */
const PAGE_CSS = [
  // Tailwind's breakpoint label (debug-screens), shown in development builds.
  "body.debug-screens::before { display: none !important; }",
  // Next.js's dev tools bubble, on every page `next dev` serves.
  "nextjs-portal { display: none !important; }",
].join("\n");

/** Progress for whoever runs it. */
const log = (line: string) => process.stdout.write(`${line}\n`);

const argv = process.argv.slice(2);
const flag = (name: string) => argv.includes(`--${name}`);
const option = (name: string) => {
  const at = argv.indexOf(`--${name}`);
  return at >= 0 && argv[at + 1] ? argv[at + 1] : undefined;
};

async function main() {
  const valued = new Set(["--app", "--wpm"]);
  const name = argv.find((arg, i) => !arg.startsWith("--") && !valued.has(argv[i - 1]));
  if (!name) {
    throw new Error("Name the video to record, e.g. npm run tutorial:record -- mensa-trainer/learner-one-minute-tour");
  }
  const found = findVideo(name);
  const product = await loadProduct(found.productId);
  const video = (await import(pathToFileURL(found.file).href)).default as Video;
  const urls = productUrls(product, { app: option("app") });

  const stills = flag("stills");
  const wordsPerMinute = Number(option("wpm") ?? "150");
  // Sound only goes into a film; stills and --silent films have none.
  const sound = stills || flag("silent") ? null : loadSoundtrack(product.soundtrack);
  const music = sound?.music;
  const outDir = join(RECORDINGS, product.id, video.id);
  const stillsDir = join(outDir, "stills");
  const framesDir = join(outDir, "frames");
  rmSync(stills ? stillsDir : framesDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  if (!stills) findFfmpeg();

  const browser = await chromium.launch({
    headless: !flag("headed"),
    args: ["--hide-scrollbars", "--force-color-profile=srgb"],
  });
  const css = [PAGE_CSS, product.css ?? ""].join("\n");
  const hide = product.hide ?? [];

  let voice: KokoroVoice | undefined;
  try {
    if (sound) {
      log(`Starting the narration voice: ${sound.voice.label}...`);
      voice = await KokoroVoice.start(sound.voice, VOICE_CACHE);
    }
    const context = await browser.newContext({
      userAgent: desktopUserAgent(browser),
      viewport: VIEW,
      deviceScaleFactor: OUTPUT.width / VIEW.width,
      locale: "en-US",
      timezoneId: video.timezoneId ?? product.timezoneId,
      colorScheme: "light",
    });
    // The product's colours first, then the overlay that reads them.
    const theme = { ...product.brand, app: product.appName ?? product.name };
    await context.addInitScript({ content: `window.__tutorTheme = ${JSON.stringify(theme)};` });
    await context.addInitScript({ content: `(${installOverlay.toString()})();` });
    if (video.prepare) await video.prepare(context);
    const page = await context.newPage();
    page.on("pageerror", (error) => console.warn(`  page error: ${redact(error.message)}`));

    /** Every account the video is shown as, for the voice-over script. */
    const accountsShown = new Set([video.account.label]);
    /** Signs an account in and opens the app as it: the start of a video, or `d.signInAs`. */
    const openAs = async (account: Account) => {
      log(`Signing in as ${account.label} and opening ${product.name}...`);
      accountsShown.add(account.label);
      await openSignedIn({ product, page, context, urls }, account);
    };

    const clock = new Clock();
    const film = stills ? null : new Film(page, framesDir, clock, OUTPUT);
    const director = new Director(page, film, clock, {
      stillsDir: stills ? stillsDir : undefined,
      wordsPerMinute,
      badge: product.badge ?? "Demo · sample data",
      corner: video.corner,
      css,
      hide,
      chapters: video.chapters,
      voice,
      credit: music?.credit,
      openAs,
    });

    await director.offCamera(() => openAs(video.account));
    await page.evaluate(() => document.fonts.ready);

    await film?.start();
    director.roll();
    log(stills ? "Taking stills..." : "Recording...");
    try {
      await video.run(director);
    } catch (error) {
      // What was on screen when it stopped, to see why.
      await page.screenshot({ path: join(outDir, `${video.id}-failure.png`) }).catch(() => {});
      throw error;
    }
    const cues = director.finish();
    await film?.stop();

    if (stills) {
      // Stills don't wait, so estimate the film from the words, the way the director holds a line
      // (lib/director.mts readingMs), plus the pause before each topic. Actions can run longer.
      const lines = cues.filter((cue) => cue.kind === "line");
      const words = lines.reduce((sum, cue) => sum + cue.text.trim().split(/\s+/).length, 0);
      const ms = cues.reduce((sum, cue) => {
        const w = cue.text.trim().split(/\s+/).length;
        return sum + Math.max(2200, (w / wordsPerMinute) * 60000 + 700) + (cue.kind === "chapter" ? 1000 : 0);
      }, 0);
      const estimate = minutesSeconds(ms);
      log(`Stills in ${stillsDir}`);
      log(`${cues.length} pictures, ${lines.length} narration lines, ${words} words: the film will be about ${estimate}.`);
      return;
    }
    const base = join(outDir, video.id);
    log("Encoding...");
    const picture = sound ? `${base}.picture.mp4` : `${base}.mp4`;
    const { seconds, frames } = await film!.encode(picture, FPS);
    if (sound) {
      log("Mixing the narration and music...");
      if (!(await addSoundtrack(picture, `${base}.mp4`, cues, seconds, { music: music?.file }))) {
        renameSync(picture, `${base}.mp4`);
      }
      rmSync(picture, { force: true });
    }
    writeSubtitles(base, cues);
    writeVoiceOverScript(
      `${base}-voice-over.md`,
      {
        title: video.title,
        audience: video.audience,
        account: [...accountsShown].join("; "),
        product: product.name,
        // Today where it was recorded, not in UTC.
        recordedOn: new Date().toLocaleDateString("en-CA"),
        seconds,
        wordsPerMinute,
        sound: sound
          ? [
              `The narration in the MP4 is an AI voice, ${sound.voice.label}.`,
              ...(music ? [/[.!?/]$/.test(music.credit) ? music.credit : `${music.credit}.`] : []),
            ]
          : undefined,
      },
      cues
    );
    if (!flag("keep-frames")) rmSync(framesDir, { recursive: true, force: true });
    const length = minutesSeconds(seconds * 1000);
    log(`Done: ${base}.mp4 (${length}, ${frames} frames), .srt, .vtt and -voice-over.md`);
  } finally {
    voice?.stop();
    await browser.close();
  }
}

runMain(main);
