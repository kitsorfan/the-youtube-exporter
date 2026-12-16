import type { BrowserContext } from "@playwright/test";
import type { Chapter, Director } from "./director.mts";
import type { Account } from "./product.mts";

/**
 * One tutorial video: who it is for, whose account it is shown on, and its script. It lives in
 * tutorials/products/<product>/videos/<id>.mts and is recorded as <product>/<id>.
 */
export interface Video {
  /** File name of the outputs, e.g. "learner-one-minute-tour". */
  id: string;
  title: string;
  /** Who the video is for; printed at the top of the voice-over script. */
  audience: string;
  /**
   * The account the video is recorded on, usually one of the product's (`product.accounts.user`).
   * Whoever records is responsible for it being sample data. The password comes from the
   * environment (<PRODUCT>_PASSWORD or TUTORIAL_PASSWORD), never from the repo.
   */
  account: Account;
  /** The time zone "today" on screen is in. Default: the product's. */
  timezoneId?: string;
  /**
   * The topics, in order. Each one opens with a card that names it, after a short pause, and
   * the cards list them all, so the viewer always knows where they are.
   */
  chapters: Chapter[];
  /**
   * Runs once on the recording browser before the app opens: routes and scripts the video needs,
   * such as a stand-in for a service the local stack cannot run at a watchable speed. Every route it
   * adds answers the recording browser only; nothing changes in the backends or the database.
   */
  prepare?(context: BrowserContext): Promise<void>;
  /** The corner for the chapter label and the badge, when the app's bottom-left matters. */
  corner?: "left" | "right";
  run(director: Director): Promise<void>;
}

/** An account a video signs in with, at the start or part-way through (`d.signInAs`). */
export type DemoAccount = Account;
