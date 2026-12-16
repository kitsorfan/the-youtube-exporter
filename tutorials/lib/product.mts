/**
 * A product is a web app videos are made of. Everything that differs from one app to the next
 * lives in its profile, `tutorials/products/<id>/product.mts`: where the app runs, how to sign in,
 * the accounts per role, what to hide from the film, its help docs and its colours. The recorder
 * itself (camera, voice, captions, sound) is the same for all of them.
 *
 * Settings come from the profile, and any of them can be overridden per machine in .env, with the
 * product's id in capitals: MENSA_TRAINER_APP_URL, MY_APP_DOCS, MY_APP_PASSWORD, ...
 */
import { existsSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { Page } from "@playwright/test";
import type { HideRule } from "./overlay.mts";
import { PRODUCTS_DIR, ROOT } from "./paths.mts";

export { PRODUCTS_DIR, ROOT };

/** Someone a video is shown as. */
export interface Account {
  /** Who it is, for the voice-over script: "Sam Lee (Editor, sample workspace)". */
  label: string;
  /** What they sign in with: usually an email. */
  email: string;
}

/** How the recorder gets signed in to the app before the camera rolls. */
export type SignIn =
  /**
   * A sign-in form in the app: the recorder fills it in. Fields are found by their label (or a
   * Playwright selector), `done` is something only a signed-in page shows.
   */
  | {
      method: "form";
      loginPath: string;
      username: string;
      password: string;
      submit: string;
      done: string;
      startPath: string;
    }
  /**
   * Anything else (single sign-on, MFA, magic links): sign in once by hand with
   * `npm run tutorial:login -- <product> --as <role>`; the recorder reuses the saved session until
   * it expires.
   */
  | { method: "saved-session"; startPath: string }
  /** No sign-in at all. */
  | { method: "none"; startPath: string };

/** The film's colours and type: the cards, captions, pointer and highlights. */
export interface Brand {
  /** Cards and caption background. */
  dark: string;
  /** Text on dark. */
  light: string;
  /** Kickers, ticks, accents. */
  accent: string;
  /** Pointer ring, focus, the "sped up" pill. */
  highlight: string;
  /** A CSS font-family list; the font must be one the app's pages load, or a system font. */
  font?: string;
}

export interface Product {
  /** The folder name under tutorials/products/, and the prefix for its .env overrides. */
  id: string;
  /** Its name in messages and on the voice-over script. */
  name: string;
  /** The app's name as its users know it, on the title and end cards. Default: `name`. */
  appName?: string;
  /** Where the app runs on the machine that records. Overridden by <ID>_APP_URL. */
  urls: { app: string };
  signIn: SignIn;
  /** The accounts videos are shown as, by role: what a brief's `role:` names. */
  accounts: Record<string, Account>;
  /** The time zone the app's "today" is in for these accounts. */
  timezoneId: string;
  /** The app's help docs (what each role can do), relative to the repo root. Overridden by <ID>_DOCS. */
  docs?: string;
  /** The label in the film's corner. Default "Demo · sample data". */
  badge?: string;
  /** Default: the recorder's own neutral colours (lib/overlay.mts). */
  brand?: Brand;
  /** Extra CSS for the app's pages: hide what real users never see. */
  css?: string;
  /** Elements to hide from the film, by their text. */
  hide?: HideRule[];
  /** Runs off camera after each sign-in, e.g. to close a first-visit pop-up. */
  afterOpen?(page: Page): Promise<void>;
  /** The soundtrack settings file, relative to tutorials/. Default "soundtrack.json". */
  soundtrack?: string;
}

/** `my-app` → "MY_APP_", `mensa-trainer` → "MENSA_TRAINER_". */
export const envPrefix = (id: string) => `${id.toUpperCase().replace(/[^A-Z0-9]+/g, "_")}_`;

/** A product setting from .env (MY_APP_APP_URL, ...), else the fallback. */
export function setting(product: Product, key: string, fallback?: string) {
  return process.env[envPrefix(product.id) + key] ?? fallback;
}

/** The password for the product's accounts: <ID>_PASSWORD, else TUTORIAL_PASSWORD. */
export function password(product: Product) {
  return setting(product, "PASSWORD") ?? process.env.TUTORIAL_PASSWORD;
}

/** The product's URLs, with .env overrides applied, and the command-line ones over those. */
export function urls(product: Product, override: Partial<Record<"app", string>> = {}) {
  return {
    app: override.app ?? setting(product, "APP_URL", product.urls.app)!,
  };
}

/** The product's help docs folder, absolute, or undefined if it has none. */
export function docsDir(product: Product) {
  const docs = setting(product, "DOCS", product.docs);
  return docs ? resolve(ROOT, docs) : undefined;
}

/** The ids of every product (folders under tutorials/products/ with a product.mts, not _template). */
export function productIds() {
  return readdirSync(PRODUCTS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith("_"))
    .filter((d) => existsSync(join(PRODUCTS_DIR, d.name, "product.mts")))
    .map((d) => d.name)
    .sort();
}

export async function loadProduct(id: string): Promise<Product> {
  const file = join(PRODUCTS_DIR, id, "product.mts");
  if (!existsSync(file)) {
    throw new Error(
      `There is no product "${id}". Products: ${productIds().join(", ") || "none yet"} (see tutorials/products/README.md).`
    );
  }
  return (await import(pathToFileURL(file).href)).default as Product;
}

/** The account for a role, with a clear error naming the roles there are. */
export function account(product: Product, role: string): Account {
  const found = product.accounts[role];
  if (!found) {
    const roles = Object.keys(product.accounts);
    throw new Error(
      roles.length
        ? `${product.name} has no "${role}" account. Roles: ${roles.join(", ")}.`
        : `${product.name} has no accounts yet: add them in tutorials/products/${product.id}/product.mts.`
    );
  }
  return found;
}

/**
 * Finds a video by "product/video", or by its bare name when only one product has it.
 * Returns the product id, the video id and the script's path.
 */
export function findVideo(name: string) {
  const [first, second] = name.split("/");
  const candidates = second ? [first] : productIds();
  const video = second ?? first;
  const found = candidates.filter((id) => existsSync(join(PRODUCTS_DIR, id, "videos", `${video}.mts`)));
  if (found.length === 1) {
    return { productId: found[0], videoId: video, file: join(PRODUCTS_DIR, found[0], "videos", `${video}.mts`) };
  }
  throw new Error(
    found.length
      ? `More than one product has a video "${video}": name it as ${found.map((id) => `${id}/${video}`).join(" or ")}.`
      : `No video "${name}". Videos are tutorials/products/<product>/videos/<video>.mts; record one as <product>/<video>.`
  );
}
