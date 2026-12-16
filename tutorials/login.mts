/**
 * Signs in to a product by hand, once, and saves the session for the recorder: for apps whose
 * sign-in a script can't do (single sign-on, MFA, magic links), set `signIn: { method:
 * "saved-session" }` in the product's profile and run
 *
 *   npm run tutorial:login -- <product> --as <role>
 *
 * A browser opens on the app. Sign in as that role's account, wait until the app's first page has
 * loaded, then press Enter here. The session goes to out/auth/<product>/<account>.json, which is
 * never committed. Treat it like a password: anyone with the file is signed in as that account.
 * When it expires, the recorder says so; run this again.
 */
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { createInterface } from "node:readline/promises";
import { chromium } from "@playwright/test";
import { account, loadProduct, productIds, urls as productUrls } from "./lib/product.mts";
import { runMain } from "./lib/redact.mts";
import { desktopUserAgent, savedSessionFile } from "./lib/signin.mts";

const argv = process.argv.slice(2);
const option = (name: string) => {
  const at = argv.indexOf(`--${name}`);
  return at >= 0 && argv[at + 1] ? argv[at + 1] : undefined;
};

async function main() {
  const productId = argv.find((arg, i) => !arg.startsWith("--") && argv[i - 1] !== "--as");
  if (!productId) {
    throw new Error(
      `Name the product, e.g. npm run tutorial:login -- my-app --as user. Products: ${productIds().join(", ")}.`
    );
  }
  const product = await loadProduct(productId);
  const role = option("as") ?? Object.keys(product.accounts)[0] ?? "";
  const shownAs = account(product, role);
  const { app } = productUrls(product);
  const file = savedSessionFile(product, shownAs);

  const browser = await chromium.launch({ headless: false });
  try {
    // The same User-Agent the recorder sends, for apps that tie a session to the browser.
    const context = await browser.newContext({
      userAgent: desktopUserAgent(browser),
      viewport: null,
      locale: "en-US",
      timezoneId: product.timezoneId,
    });
    const page = await context.newPage();
    await page.goto(new URL(product.signIn.startPath, app).href);
    const terminal = createInterface({ input: process.stdin, output: process.stdout });
    await terminal.question(
      `\nSign in to ${product.name} in the browser as ${shownAs.label} (${shownAs.email}).\n` +
        "When the app's first page has loaded, press Enter here... "
    );
    terminal.close();
    mkdirSync(dirname(file), { recursive: true });
    await context.storageState({ path: file });
    process.stdout.write(`Saved the session to ${file}\nRecord with it now; run this again when it expires.\n`);
  } finally {
    await browser.close();
  }
}

runMain(main);
