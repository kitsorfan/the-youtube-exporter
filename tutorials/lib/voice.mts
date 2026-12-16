/**
 * The narration's voice: Kokoro, an open text-to-speech model (Apache 2.0) that runs on this
 * machine. It is the repo's shared voice (voice/tts.py, also used by the animated episodes), spoken
 * line by line through voice/line_server.py. Each line is spoken once and kept in a cache under
 * out/voice-cache, so recording a video again only speaks the lines that changed.
 */
import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline";
import type { Voice } from "./director.mts";
import { VOICE_DIR, voicePython } from "./paths.mts";

export interface KokoroSettings {
  /** A Kokoro voice, e.g. "af_heart". */
  name: string;
  /** 1 is Kokoro's own pace. */
  speed: number;
}

/**
 * Part of every clip's cache key: raise it when the same words would now sound different, so old
 * clips are spoken again. 2: lines are read as UTF-8 on Windows. 3: the shared voice (torch Kokoro
 * through voice/tts.py, sentence by sentence) instead of kokoro-onnx.
 */
const CACHE_VERSION = 3;

/** What the voice is told to say for a line on screen: the same words, written to be read out. */
function spoken(text: string) {
  return text
    .replace(/\s*·\s*/g, ", ")
    .replace(/\s+/g, " ")
    .trim();
}

/** voice/pronunciations.json, shared with the episodes: word → phonemes. */
function pronunciations(): Record<string, string> {
  const file = join(VOICE_DIR, "pronunciations.json");
  if (!existsSync(file)) return {};
  const all = JSON.parse(readFileSync(file, "utf8")) as Record<string, string>;
  return Object.fromEntries(Object.entries(all).filter(([word]) => !word.startsWith("_")));
}

/**
 * The pronunciations that change how `words` sound, as part of the cache key: a new or changed
 * entry re-speaks the lines that use it, and only those.
 */
function pronouncedAs(words: string, mapping: Record<string, string>) {
  const lower = words.toLowerCase();
  return Object.keys(mapping)
    .filter((word) => {
      if (!lower.includes(word.toLowerCase())) return false;
      const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return new RegExp(`(?<![\\w\\[])${escaped}(?![\\w\\]])`, "i").test(words);
    })
    .sort()
    .map((word) => `${word}=${mapping[word]}`)
    .join(";");
}

/** How to set the voice up, for errors. */
const SETUP_HINT =
  "Run `npm run setup` (it makes voice/.venv), or set VOICE_PYTHON to a Python that has voice/requirements.txt " +
  "installed, or record with --silent (no narration or music).";

export class KokoroVoice implements Voice {
  private readonly child: ChildProcessWithoutNullStreams;
  private readonly answers: AsyncIterator<string>;
  private readonly settings: KokoroSettings;
  private readonly cacheDir: string;
  private readonly mapping = pronunciations();
  private queue = Promise.resolve();

  private constructor(child: ChildProcessWithoutNullStreams, settings: KokoroSettings, cacheDir: string) {
    this.child = child;
    this.settings = settings;
    this.cacheDir = cacheDir;
    this.answers = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
  }

  /** Starts the line server; fails with the setup steps when the voice is not installed. */
  static async start(settings: KokoroSettings, cacheDir: string) {
    const python = voicePython();
    if (!existsSync(python) && !process.env.VOICE_PYTHON) {
      throw new Error(`The narration voice is not set up (no ${python}). ${SETUP_HINT}`);
    }
    mkdirSync(cacheDir, { recursive: true });
    const child = spawn(python, ["-u", join(VOICE_DIR, "line_server.py"), "--voice", settings.name], {
      stdio: ["pipe", "pipe", "pipe"],
      env: { ...process.env, PYTHONIOENCODING: "utf-8", PYTHONUTF8: "1" },
    });
    let errors = "";
    child.stderr.on("data", (chunk) => (errors = (errors + String(chunk)).slice(-4000)));
    const failed = new Promise<never>((_, reject) =>
      child.on("error", (error) => reject(new Error(`The narration voice did not start (${error.message}). ${SETUP_HINT}`)))
    );
    const voice = new KokoroVoice(child, settings, cacheDir);
    const first = await Promise.race([voice.answer(), failed]);
    if (!first || !("ready" in first)) {
      throw new Error(`The narration voice did not start. ${SETUP_HINT}\n${errors.trim()}`);
    }
    return voice;
  }

  /** The server's next answer; lines that aren't JSON are skipped. Undefined when it has stopped. */
  private async answer(): Promise<{ ready?: boolean; ms?: number; error?: string } | undefined> {
    for (;;) {
      const next = await this.answers.next();
      if (next.done) return undefined;
      try {
        return JSON.parse(String(next.value));
      } catch {
        // not an answer
      }
    }
  }

  /** The clip for a line: from the cache, or spoken now. */
  async clip(text: string): Promise<{ file: string; ms: number }> {
    const words = spoken(text);
    const id = createHash("sha1")
      .update(
        `${CACHE_VERSION}|${this.settings.name}|${this.settings.speed}|${words}|${pronouncedAs(words, this.mapping)}`
      )
      .digest("hex")
      .slice(0, 16);
    const file = join(this.cacheDir, `${this.settings.name}-${id}.wav`);
    const meta = `${file}.json`;
    if (existsSync(file) && existsSync(meta)) {
      return { file, ms: (JSON.parse(readFileSync(meta, "utf8")) as { ms: number }).ms };
    }
    // One request at a time: the server answers in order.
    const answer = new Promise<{ ms?: number; error?: string }>((resolve, reject) => {
      this.queue = this.queue.then(async () => {
        this.child.stdin.write(
          `${JSON.stringify({ text: words, out: file, voice: this.settings.name, speed: this.settings.speed })}\n`
        );
        const next = await this.answer();
        if (!next) reject(new Error("The narration voice stopped."));
        else resolve(next);
      });
    });
    const result = await answer;
    if (result.error || result.ms === undefined) {
      throw new Error(`Could not speak "${words}": ${result.error ?? "no answer"}`);
    }
    writeFileSync(meta, JSON.stringify({ ms: result.ms, text: words }));
    return { file, ms: result.ms };
  }

  stop() {
    this.child.stdin.end();
    this.child.kill();
  }
}
