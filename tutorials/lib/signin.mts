/**
 * Opens a product's app signed in as one of its accounts, whatever its sign-in method (see SignIn in
 * product.mts). Used before the camera rolls, by `d.signInAs` part-way through a video, by
 * inspect.mts and by the doctor.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Browser, BrowserContext, Locator, Page } from "@playwright/test";
import { AUTH } from "./paths.mts";
import { envPrefix, password, type Account, type Product, type urls } from "./product.mts";

export interface Opener {
  product: Product;
  page: Page;
  context: BrowserContext;
  urls: ReturnType<typeof urls>;
}

/**
 * The User-Agent of every browser the tools open: an ordinary desktop Chrome. Headless Chromium
 * calls itself "HeadlessChrome", which some apps treat differently, and some tie a session to the
 * browser that started it, so `npm run tutorial:login` and the recorder present the same one.
 */
export function desktopUserAgent(browser: Browser) {
  return (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) " +
    `Chrome/${browser.version()} Safari/537.36`
  );
}

/** Where `npm run tutorial:login` keeps an account's session (under out/, so never committed). */
export function savedSessionFile(product: Product, account: Account) {
  return join(AUTH, product.id, `${account.email.replace(/[^\w.@-]+/g, "_")}.json`);
}

/** Whether the product's sign-in needs the password from the environment. */
export const needsPassword = (product: Product) => product.signIn.method === "form";

/** The name of the product's own password variable: MY_APP_PASSWORD. */
export const passwordVariable = (product: Product) => `${envPrefix(product.id)}PASSWORD`;

/** The password for the product's accounts, or an error that says how to provide it. */
export function requirePassword(product: Product) {
  const found = password(product);
  if (!found) {
    throw new Error(
      `Set ${passwordVariable(product)} (or TUTORIAL_PASSWORD) to the password of ${product.name}'s accounts, in ` +
        `the terminal this runs from; never put it in a file. Claude Code only sees variables set before it ` +
        `started: set it, then start Claude Code from that terminal (see "The password" in tutorials/README.md).`
    );
  }
  return found;
}

/** A Playwright selector ("role=…", "text=…", "#id", "[name=…]", "//xpath") rather than a label. */
const isSelector = (spec: string) => /^(role=|text=|css=|xpath=|internal:|#|\.|\[|\/\/)/.test(spec);
const field = (page: Page, spec: string): Locator => (isSelector(spec) ? page.locator(spec) : page.getByLabel(spec));
const button = (page: Page, spec: string): Locator =>
  isSelector(spec) ? page.locator(spec) : page.getByRole("button", { name: spec });
const shown = (page: Page, spec: string): Locator => (isSelector(spec) ? page.locator(spec) : page.getByText(spec));

interface StorageState {
  cookies: Parameters<BrowserContext["addCookies"]>[0];
  origins?: { origin: string; localStorage?: { name: string; value: string }[] }[];
}

/**
 * Signs `account` in and opens `path` (default: the product's start page), then runs the
 * product's `afterOpen` (closing first-visit pop-ups and the like).
 */
export async function openAs(opener: Opener, account: Account, path?: string) {
  const { product, page, context, urls } = opener;
  const method = product.signIn;
  const start = path ?? method.startPath;
  const at = (p: string) => new URL(p, urls.app).href;

  switch (method.method) {
    case "form": {
      const secret = requirePassword(product);
      await context.clearCookies();
      await page.goto(at(method.loginPath));
      await field(page, method.username).fill(account.email);
      await field(page, method.password).fill(secret);
      await button(page, method.submit).click();
      await shown(page, method.done).first().waitFor({ state: "visible", timeout: 30000 });
      if (new URL(page.url()).pathname !== new URL(at(start)).pathname) await page.goto(at(start));
      break;
    }
    case "saved-session": {
      const file = savedSessionFile(product, account);
      if (!existsSync(file)) {
        throw new Error(
          `No saved session for ${account.label}: run  npm run tutorial:login -- ${product.id} --as ${roleOf(product, account)}`
        );
      }
      const state = JSON.parse(readFileSync(file, "utf8")) as StorageState;
      await context.clearCookies();
      await context.addCookies(state.cookies);
      for (const origin of state.origins ?? []) {
        if (!origin.localStorage?.length) continue;
        await page.goto(origin.origin);
        if (new URL(page.url()).origin !== origin.origin) continue; // sent elsewhere: the session has expired
        await page.evaluate((items) => {
          for (const { name, value } of items) localStorage.setItem(name, value);
        }, origin.localStorage);
      }
      await page.goto(at(start));
      break;
    }
    case "none":
      await page.goto(at(start));
      break;
  }
  await page.waitForLoadState("networkidle").catch(() => {});
  // A refused sign-in or an expired saved session ends on a sign-in page somewhere else: stop
  // here, rather than roll the camera on it and fail at the first click.
  const landed = new URL(page.url());
  if (landed.origin !== new URL(urls.app).origin) {
    const fix =
      method.method === "saved-session"
        ? `the saved session has probably expired: run  npm run tutorial:login -- ${product.id} --as ${roleOf(product, account)}`
        : `the sign-in was refused: check the account, the password and the URL (npm run doctor -- ${product.id})`;
    throw new Error(`Signing in as ${account.label} ended on ${landed.origin}${landed.pathname}, not in the app: ${fix}`);
  }
  await product.afterOpen?.(page);
}

/** The role an account is listed under in its product, for the commands we suggest. */
function roleOf(product: Product, account: Account) {
  return Object.entries(product.accounts).find(([, a]) => a.email === account.email)?.[0] ?? "<role>";
}
