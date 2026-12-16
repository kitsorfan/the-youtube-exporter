/**
 * What a video script talks to: it points, clicks, types and highlights in the
 * real app at a watchable pace, puts the narration on screen as captions, and
 * keeps a timeline of every line for the subtitles and the voice-over script.
 *
 * Time on screen follows the narration, not the machine: each `say` holds its
 * caption for as long as the line takes to read aloud, and any wait for the app
 * (a page loading, a request to the backend) happens with the camera cut, so it
 * never reaches the film.
 */
import { mkdirSync } from "node:fs";
import type { Account } from "./product.mts";
import { join } from "node:path";
import type { Locator, Page, Request } from "@playwright/test";
import type { Clock, Film } from "./film.mts";
import type { Card, HideRule, OverlayState, Rect } from "./overlay.mts";

/** A line of narration, a title card or a topic card, and when it is on screen (film ms). */
export interface Cue {
  kind: "line" | "card" | "chapter";
  start: number;
  end: number;
  text: string;
  chapter: string;
  /** The narration spoken over it: a sound file, its length, and how long after `start` it begins. */
  voice?: { file: string; ms: number; leadMs: number; said: string };
}

/** Speaks a line: the narration's voice (see voice.mts). */
export interface Voice {
  clip(text: string): Promise<{ file: string; ms: number }>;
}

export type Target = Locator | Rect | { x: number; y: number };

/** One topic of a video. */
export interface Chapter {
  title: string;
  /** One short line under the title on its card: what the topic is about. */
  intro: string;
}

export interface DirectorOptions {
  /** Skip every hold and glide and take a picture per line instead of filming (--stills). */
  stillsDir?: string;
  /** Narration pace the captions are held for, in words per minute. */
  wordsPerMinute: number;
  badge: string;
  /** Where the chapter label and the badge sit (see OverlayState.corner). */
  corner?: "left" | "right";
  css: string;
  hide: HideRule[];
  /** The video's topics, in order: `chapter(title)` opens one. */
  chapters: Chapter[];
  /**
   * The narration's voice. Every line, and every card, is then spoken as well as shown, and stays
   * up until it has been said.
   */
  voice?: Voice;
  /** A credit for the end card, such as the music's. */
  credit?: string;
  /**
   * Signs another demo account in and opens the app as it (record.mts supplies it): what
   * `signInAs` runs with the camera cut.
   */
  openAs?: (account: Account) => Promise<void>;
}

/** A line's voice starts this long after its caption comes up. */
const VOICE_LEAD_MS = 250;
/** A card's voice starts this long after the card starts to fade in. */
const CARD_VOICE_LEAD_MS = 550;
/** The rest after a line is said, before the next one comes up. */
const VOICE_TAIL_MS = 450;

export interface SayOptions {
  /** Where the caption sits; move it up when the bottom of the screen matters. */
  place?: "bottom" | "top";
  /** Hold this much longer than the reading time. */
  extraMs?: number;
}

export interface ClickOptions {
  /** Where on the element to click, as a fraction of its width and height (default the middle). */
  at?: { x: number; y: number };
  /** Glide time for the pointer, in milliseconds. */
  glideMs?: number;
  /**
   * For a click that leaves for another page, or a chain of them (signing in): cut from just
   * after the click until this is on screen and the page has settled.
   */
  until?: Locator;
}

export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** A stream (server-sent events, a socket, media) stays open for the whole visit; it is not the page loading. */
const isLongLived = (request: Request) =>
  (request.headers()["accept"] ?? "").includes("text/event-stream") ||
  ["eventsource", "websocket", "media"].includes(request.resourceType());

/**
 * Runs in the page: is a loading spinner showing? Tailwind's `animate-spin` is the usual one; an app
 * whose spinners look different can still be waited for with `d.click(target, { until })`.
 */
export const anySpinner = () =>
  [...document.querySelectorAll(".animate-spin")].some((node) => {
    const box = node.getBoundingClientRect();
    return box.width > 10 && box.height > 10 && getComputedStyle(node).visibility !== "hidden";
  });

/** A request still open after this long is a stream or a lost one, not the page loading. */
const STALE_MS = 15000;
/** The pause before a topic card: the last picture holds, with nothing over it. */
const BREAK_MS = 1000;
/** A card fades in over this long before its hold begins. */
const CARD_FADE_MS = 450;

/**
 * The extension points a director for another kind of screen (a phone-sized stage, say) would
 * build on are protected: the overlay state and how it is applied, the busy check, the pointer,
 * and the rectangle of the page the viewer can see.
 */
export class Director {
  readonly page: Page;
  protected readonly film: Film | null;
  protected readonly clock: Clock;
  protected readonly options: DirectorOptions;
  protected readonly fast: boolean;
  protected state: OverlayState;
  private readonly cues: Cue[] = [];
  private open: Cue | null = null;
  private chapterTitle = "";
  /** The current topic's index in `options.chapters`; -1 before the first. */
  private chapterIndex = -1;
  private stillCount = 0;
  /** Requests on their way, with when they left. */
  private readonly inflight = new Map<Request, number>();

  constructor(page: Page, film: Film | null, clock: Clock, options: DirectorOptions) {
    this.page = page;
    this.film = film;
    this.clock = clock;
    this.options = options;
    this.fast = !!options.stillsDir;
    if (options.stillsDir) mkdirSync(options.stillsDir, { recursive: true });
    this.state = {
      caption: null,
      chapter: null,
      card: null,
      spotlight: null,
      cursor: { x: 0, y: 0, visible: false },
      lapse: null,
      badge: options.badge,
      corner: options.corner,
      css: options.css,
      hide: options.hide,
    };

    page.on("request", (request) => {
      if (!isLongLived(request)) this.inflight.set(request, performance.now());
    });
    const done = (request: Request) => this.inflight.delete(request);
    page.on("requestfinished", done);
    page.on("requestfailed", done);
    page.on("load", () => void this.apply(true));
    page.on("dialog", (dialog) => void dialog.dismiss().catch(() => {}));
  }

  /* ----------------------------- overlay ----------------------------- */

  protected async apply(instant = this.fast) {
    await this.page
      .evaluate(([state, now]) => window.__tutor?.set(state, now), [this.state, instant] as const)
      .catch(() => {});
  }

  /* ------------------------------ camera ----------------------------- */

  roll() {
    if (this.film) this.film.roll();
    else this.clock.roll();
  }

  cut() {
    if (this.film) this.film.cut();
    else this.clock.cut();
  }

  /** Is the app still loading something? */
  protected async busy() {
    const stale = performance.now() - STALE_MS;
    if ([...this.inflight.values()].some((since) => since > stale)) return true;
    return this.spinning();
  }

  /** Is a loading spinner on screen? */
  protected spinning(): Promise<boolean> {
    return this.page.evaluate(anySpinner).catch(() => true);
  }

  /** Waits until the app has been quiet for a moment (or gives up after `maxMs`). */
  async settle(maxMs = 20000) {
    const giveUp = performance.now() + maxMs;
    let quietSince = performance.now();
    while (performance.now() < giveUp) {
      if (await this.busy()) quietSince = performance.now();
      else if (performance.now() - quietSince > 450) return;
      await sleep(80);
    }
  }

  /** Runs `work` with the camera cut, waits for the app to settle, and rolls again. */
  async offCamera(work?: () => Promise<unknown>) {
    const wasRolling = this.clock.rolling;
    this.cut();
    if (work) await work();
    await this.settle();
    await this.apply(true);
    await sleep(120);
    if (wasRolling) this.roll();
  }

  /**
   * Switches to another demo account, off camera: signs it in with the product's sign-in method
   * and opens the app as it, on the start page, as the video's own account was at the start.
   */
  async signInAs(account: Account) {
    const open = this.options.openAs;
    if (!open) throw new Error("This recorder cannot switch accounts.");
    this.closeCue();
    this.state.caption = null;
    this.state.spotlight = null;
    await this.offCamera(() => open(account));
  }

  /** Waits until `locator` is on screen, across page loads. */
  protected async waitFor(locator: Locator) {
    await locator.filter({ visible: true }).first().waitFor({ state: "visible", timeout: 45000 });
  }

  /** After an action: let a click land on camera, then cut out any loading it set off. */
  protected async afterAction(until?: Locator) {
    if (this.fast) {
      if (until) await this.waitFor(until);
      await this.settle();
      return;
    }
    if (until) {
      // Off to another page: the click stays on film, then the camera waits for the page.
      await sleep(120);
      const wasRolling = this.clock.rolling;
      this.cut();
      await this.waitFor(until);
      await this.settle();
      await this.apply(true);
      await sleep(120);
      if (wasRolling) this.roll();
      return;
    }
    // Keep the click itself on film, then watch for a moment: if it set off a load, wind the
    // film back to just after the click and cut, so the loading screen never shows.
    const keep = this.clock.now() + 120;
    const watchUntil = performance.now() + 420;
    while (performance.now() < watchUntil) {
      if (await this.busy()) {
        const wasRolling = this.clock.rolling;
        if (this.film) this.film.rewindTo(Math.min(keep, this.clock.now()));
        else this.clock.rewindTo(Math.min(keep, this.clock.now()));
        await this.settle();
        await this.apply(true);
        await sleep(120);
        if (wasRolling) this.roll();
        return;
      }
      await sleep(40);
    }
  }

  /**
   * Fast-forwards through a wait on the app, such as the AI answering on a slow machine. Nothing is
   * cut: the screen is kept as it changes, and each stretch (one per function, run in turn) is then
   * fitted into `ms[i]` of film, with a pill on screen saying the film is sped up. Returns how many
   * times faster than real time the film ran.
   */
  async lapse(stretches: Array<() => Promise<unknown>>, ms: number[], label: string) {
    if (this.fast || !this.film) {
      for (const stretch of stretches) await stretch();
      return 1;
    }
    this.state.lapse = { text: label };
    await this.apply();
    await sleep(150);
    this.film.startLapse();
    for (let i = 0; i < stretches.length; i++) {
      await stretches[i]();
      if (i < stretches.length - 1) this.film.markLapse();
    }
    await sleep(150);
    const speed = this.film.endLapse(ms);
    this.film.roll();
    this.state.lapse = null;
    await this.apply();
    return speed;
  }

  /** Holds the picture, camera rolling. */
  async pause(ms: number) {
    if (!this.fast) await sleep(ms);
  }

  /* ------------------------------ words ------------------------------ */

  private readingMs(text: string) {
    const words = text.trim().split(/\s+/).length;
    return Math.max(2200, (words / this.options.wordsPerMinute) * 60000 + 700);
  }

  /**
   * The narration for a cue, spoken with the camera cut (the first time a line is spoken takes a
   * moment; after that it comes from the cache). Nothing in stills, which have no sound.
   */
  private async speak(said: string, leadMs: number): Promise<Cue["voice"]> {
    if (!this.options.voice || this.fast) return undefined;
    const wasRolling = this.clock.rolling;
    this.cut();
    const clip = await this.options.voice.clip(said);
    if (wasRolling) this.roll();
    return { ...clip, leadMs, said };
  }

  /** How long a cue must stay up for its narration to be said, from the cue's start. */
  private static voiceHold(voice: Cue["voice"]) {
    return voice ? voice.leadMs + voice.ms + VOICE_TAIL_MS : 0;
  }

  private closeCue() {
    if (!this.open) return;
    this.open.end = this.clock.now();
    this.cues.push(this.open);
    this.open = null;
  }

  /** The agenda for a card: every topic, and how far the video has got. */
  private agenda(): Pick<Card, "agenda" | "at"> {
    const topics = this.options.chapters.map((c) => c.title);
    if (!topics.length) return {};
    // Past the last topic (the end card), every topic is ticked.
    const at = this.chapterIndex === topics.length - 1 ? topics.length : this.chapterIndex;
    return { agenda: topics, at };
  }

  /**
   * Opens the next topic, with a break before it: the caption and spotlight come down and the
   * picture holds for a moment, then a card names the topic, says what it is about and shows
   * where it sits among the others. The topic's label then stays in the corner until the next.
   * Straight after a title card, the title card turns into the topic card without the pause.
   */
  async chapter(title: string) {
    const chapters = this.options.chapters;
    const index = chapters.findIndex((c) => c.title === title);
    if (index < 0) throw new Error(`"${title}" is not one of this video's chapters`);
    const fromCard = !!this.state.card;
    this.closeCue();
    this.state.caption = null;
    this.state.spotlight = null;
    if (!fromCard) {
      await this.apply();
      await this.pause(BREAK_MS);
    }

    const voice = await this.speak(`Topic ${index + 1}: ${title}.`, CARD_VOICE_LEAD_MS);
    this.chapterIndex = index;
    this.chapterTitle = `${index + 1} · ${title}`;
    this.state.chapter = { index: String(index + 1), title };
    const kicker = `Topic ${index + 1} of ${chapters.length}`;
    const intro = chapters[index].intro;
    this.state.card = {
      kicker,
      title,
      subtitle: intro,
      agenda: chapters.map((c) => c.title),
      at: index,
    };
    await this.apply();
    const start = this.clock.now();
    const text = `${kicker} — ${title} — ${intro}`;
    this.open = { kind: "chapter", start, end: start, text, chapter: this.chapterTitle, voice };
    await this.pause(CARD_FADE_MS);
    await this.still(title);
    await this.pause(
      Math.max(3000, this.readingMs(`${title}. ${intro}`), Director.voiceHold(voice) - CARD_FADE_MS)
    );
    this.closeCue();
    this.state.card = null;
    await this.apply();
    await this.pause(700);
  }

  /**
   * One line of narration. The caption goes up, `action` runs while it is on
   * screen, and the line holds until it has had its reading time.
   */
  async say(text: string, action?: () => Promise<unknown>, options: SayOptions = {}) {
    const voice = await this.speak(text, VOICE_LEAD_MS);
    this.closeCue();
    const start = this.clock.now();
    this.open = { kind: "line", start, end: start, text, chapter: this.chapterTitle, voice };
    this.state.caption = { text, place: options.place ?? "bottom" };
    await this.apply();
    if (action) await action();
    await this.still(text);
    const hold = Math.max(this.readingMs(text), Director.voiceHold(voice));
    const left = hold + (options.extraMs ?? 0) - (this.clock.now() - start);
    if (left > 0) await this.pause(left);
  }

  /** Takes the caption down. */
  async quiet(holdMs = 0) {
    this.closeCue();
    this.state.caption = null;
    await this.apply();
    await this.pause(holdMs);
  }

  /**
   * A full-screen title card, held for its reading time (or `holdMs`). In a video with
   * chapters it lists them: before the first as what is coming, after the last all ticked.
   */
  async card(card: Card, holdMs?: number) {
    // Title and subtitle read as two sentences: "Does it work? No app needed.", not "work?. No".
    const said =
      card.say ??
      [card.title, card.subtitle]
        .filter((part): part is string => !!part)
        .map((part) => (/[.!?…:]$/.test(part.trim()) ? part.trim() : `${part.trim()}.`))
        .join(" ");
    const voice = await this.speak(said, CARD_VOICE_LEAD_MS);
    this.closeCue();
    this.state.caption = null;
    this.state.spotlight = null;
    const agenda = this.agenda();
    // The end card, past the last topic, carries the credits.
    const credit =
      agenda.agenda && agenda.at === agenda.agenda.length ? this.options.credit : undefined;
    this.state.card = { ...agenda, ...(credit ? { credit } : {}), ...card };
    await this.apply();
    const start = this.clock.now();
    const text = [card.kicker, card.title, card.subtitle].filter(Boolean).join(" — ");
    this.open = { kind: "card", start, end: start, text, chapter: this.chapterTitle, voice };
    await this.pause(CARD_FADE_MS);
    await this.still(card.title);
    await this.pause(
      Math.max(
        holdMs ?? Math.max(2600, this.readingMs(text) * 0.8),
        Director.voiceHold(voice) - CARD_FADE_MS
      )
    );
    this.closeCue();
  }

  /** Fades the title card out to the app underneath. */
  async uncard() {
    this.state.card = null;
    await this.apply();
    await this.pause(500);
  }

  /* ----------------------------- pointing ---------------------------- */

  /**
   * The element a locator means on screen. Many apps keep copies of their menus
   * in mobile drawers, parked off screen, which Playwright still calls visible;
   * the copy inside the viewport is the one a viewer sees.
   */
  async onScreen(locator: Locator): Promise<Locator> {
    const view = this.viewRect();
    const pick = async () => {
      const matches = await locator.filter({ visible: true }).all();
      for (const match of matches) {
        const box = await match.boundingBox();
        if (
          box &&
          box.x + box.width > view.x &&
          box.y + box.height > view.y &&
          box.x < view.x + view.width &&
          box.y < view.y + view.height
        ) {
          return match;
        }
      }
      return matches[0] ?? null;
    };
    const found = await pick();
    if (found) return found;
    await locator.filter({ visible: true }).first().waitFor({ state: "visible", timeout: 15000 });
    return (await pick()) ?? locator.first();
  }

  /** The part of the page the viewer sees, in page coordinates: here, the whole viewport. */
  protected viewRect(): Rect {
    const view = this.page.viewportSize() ?? { width: 1536, height: 864 };
    return { x: 0, y: 0, ...view };
  }

  /** Is there one on screen right now? (For lines that depend on the day's data.) */
  async has(locator: Locator) {
    return (await locator.filter({ visible: true }).count()) > 0;
  }

  /** Where a target is on screen; several targets give the box around all of them. */
  async box(target: Target | Target[]): Promise<Rect> {
    if (Array.isArray(target)) {
      const boxes = await Promise.all(target.map((t) => this.box(t)));
      const left = Math.min(...boxes.map((b) => b.x));
      const top = Math.min(...boxes.map((b) => b.y));
      const right = Math.max(...boxes.map((b) => b.x + b.width));
      const bottom = Math.max(...boxes.map((b) => b.y + b.height));
      return { x: left, y: top, width: right - left, height: bottom - top };
    }
    if (!("filter" in target)) {
      const r = target as Rect;
      return { x: r.x, y: r.y, width: r.width ?? 0, height: r.height ?? 0 };
    }
    const locator = await this.onScreen(target);
    await locator.scrollIntoViewIfNeeded().catch(() => {});
    const box = await locator.boundingBox();
    if (!box) throw new Error(`Nothing on screen for ${String(target)}`);
    return box;
  }

  /** Glides the pointer to the middle of `target` (or the fraction `at` across it). */
  async point(target: Target, options: ClickOptions = {}) {
    const box = await this.box(target);
    const at = options.at ?? { x: 0.5, y: 0.5 };
    await this.glide(
      { x: box.x + box.width * at.x, y: box.y + box.height * at.y },
      options.glideMs
    );
  }

  protected async glide(to: { x: number; y: number }, glideMs?: number) {
    const cursor = this.state.cursor;
    if (!cursor.visible) {
      // Enter from a little way off, so the first move reads as a hand arriving.
      const view = this.page.viewportSize() ?? { width: 1536, height: 864 };
      cursor.x = Math.min(view.width - 30, to.x + 160);
      cursor.y = Math.min(view.height - 20, to.y + 110);
      await this.page.mouse.move(cursor.x, cursor.y);
      cursor.visible = true;
      await this.apply();
    }
    const from = { x: cursor.x, y: cursor.y };
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const distance = Math.hypot(dx, dy);
    // A slight arc, the way a hand moves a mouse.
    const bend = { x: from.x + dx / 2 - dy * 0.12, y: from.y + dy / 2 + dx * 0.12 };
    const duration = this.fast
      ? 0
      : (glideMs ?? Math.min(1150, Math.max(420, 380 + distance * 0.55)));
    const began = performance.now();
    for (;;) {
      const t = duration === 0 ? 1 : Math.min(1, (performance.now() - began) / duration);
      const e = ease(t);
      const x = (1 - e) * (1 - e) * from.x + 2 * (1 - e) * e * bend.x + e * e * to.x;
      const y = (1 - e) * (1 - e) * from.y + 2 * (1 - e) * e * bend.y + e * e * to.y;
      await this.page.mouse.move(x, y);
      if (t >= 1) break;
      await sleep(12);
    }
    cursor.x = to.x;
    cursor.y = to.y;
  }

  async click(target: Target, options: ClickOptions = {}) {
    await this.point(target, options);
    await this.pause(160);
    await this.page.mouse.down();
    await sleep(this.fast ? 10 : 90);
    await this.page.mouse.up();
    await this.afterAction(options.until);
  }

  /** Clicks a field and types into it at typing speed (`delayMs` a key). */
  async type(target: Target, text: string, delayMs = 70) {
    await this.click(target);
    await this.page.keyboard.type(text, { delay: this.fast ? 0 : delayMs });
    await this.afterAction();
  }

  async press(key: string) {
    await this.page.keyboard.press(key);
    await this.afterAction();
  }

  /** Scrolls the page under the pointer, smoothly, by `dy` pixels. */
  async scroll(dy: number) {
    const step = Math.sign(dy) * 24;
    for (let moved = 0; Math.abs(moved) < Math.abs(dy); moved += step) {
      await this.page.mouse.wheel(0, step);
      await sleep(this.fast ? 0 : 16);
    }
    await this.afterAction();
  }

  /** Dims everything but `target` (or the box around several), or lifts the dimming with `null`. */
  async highlight(target: Target | Target[] | null, padding = 8) {
    this.state.spotlight = target ? { ...(await this.box(target)), padding } : null;
    await this.apply();
    await this.pause(target ? 350 : 250);
  }

  async hidePointer() {
    this.state.cursor.visible = false;
    await this.apply();
  }

  /* ------------------------------ output ----------------------------- */

  private async still(label: string) {
    const dir = this.options.stillsDir;
    if (!dir) return;
    await sleep(120);
    const slug = `${this.chapterTitle} ${label}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60);
    const name = `${String(++this.stillCount).padStart(3, "0")}-${slug}.png`;
    await this.page.screenshot({ path: join(dir, name) });
  }

  /** Closes the last line and hands back the timeline. */
  finish() {
    this.closeCue();
    return [...this.cues];
  }

  get filmSeconds() {
    return this.clock.now() / 1000;
  }
}
