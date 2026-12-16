/**
 * Looks at one screen of a product's running app as one of its accounts, so a video script can be
 * written against what is really there: the buttons, links, headings and fields by their accessible
 * names, which is what Playwright's getByRole / getByText locators match.
 *
 *   npm run tutorial:inspect -- mensa-trainer --as learner --path /
 *   npm run tutorial:inspect -- mensa-trainer --as learner --click 'role=link[name="Progress"]' --name progress
 *   npm run tutorial:inspect -- my-app --as editor --path /projects --click 'role=button[name="Filters"]'
 *
 * Writes out/tutorials/inspect/<product>/<name>.png (what the screen looks like) and .aria.yml (its
 * accessibility tree), and prints the tree. Nothing is filmed. It only looks, unless a --click
 * itself sends something: click only what opens, never what saves.
 *
 * Options:
 *   --as <role>          one of the product's accounts (tutorials/products/<product>/product.mts); default: the first
 *   --path <path>        the page to open (default: the product's start page)
 *   --click <selector>   a Playwright selector to click once the page is open; repeat it to click
 *                        several things in turn, e.g. 'role=button[name="Add"]', 'text=Settings'
 *   --name <name>        the output files' name (default: from the role, the path and the clicks)
 *   --phone              a phone-width window (390 x 844, touch)
 *   --headed             show the browser
 *   --app <url>          as in record.mts
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import { INSPECTIONS } from "./lib/paths.mts";
import { account, loadProduct, productIds, urls as productUrls } from "./lib/product.mts";
import { redact, runMain } from "./lib/redact.mts";
import { desktopUserAgent, openAs } from "./lib/signin.mts";

const argv = process.argv.slice(2);
const valued = new Set(["--as", "--path", "--click", "--name", "--app"]);
const flag = (name: string) => argv.includes(`--${name}`);
const option = (name: string) => {
  const at = argv.indexOf(`--${name}`);
  return at >= 0 && argv[at + 1] ? argv[at + 1] : undefined;
};
const options = (name: string) =>
  argv.flatMap((arg, i) => (arg === `--${name}` && argv[i + 1] ? [argv[i + 1]] : []));
const log = (line: string) => process.stdout.write(`${line}\n`);

async function main() {
  const productId = argv.find((arg, i) => !arg.startsWith("--") && !valued.has(argv[i - 1]));
  if (!productId) {
    throw new Error(
      `Name the product first, e.g. npm run tutorial:inspect -- mensa-trainer --as learner. Products: ${productIds().join(", ")}.`
    );
  }
  const product = await loadProduct(productId);
  const role = option("as") ?? Object.keys(product.accounts)[0] ?? "";
  const shownAs = account(product, role);
  const urls = productUrls(product, { app: option("app") });
  const path = option("path");
  const clicks = options("click");
  const phone = flag("phone");
  const slug = (path ?? product.signIn.startPath).replace(/^\/+|\/+$/g, "").replace(/[^\w-]+/g, "-") || "home";
  const name = option("name") ?? [role, slug, clicks.length ? `${clicks.length}-clicks` : ""].filter(Boolean).join("_");

  const outDir = join(INSPECTIONS, product.id);
  mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch({ headless: !flag("headed") });
  try {
    const context = await browser.newContext({
      userAgent: desktopUserAgent(browser),
      viewport: phone ? { width: 390, height: 844 } : { width: 1536, height: 864 },
      hasTouch: phone,
      locale: "en-US",
      timezoneId: product.timezoneId,
      colorScheme: "light",
    });
    const page = await context.newPage();
    log(`Signing in to ${product.name} as ${shownAs.label}...`);
    await openAs({ product, page, context, urls }, shownAs, path);

    for (const selector of clicks) {
      log(`Clicking ${selector}`);
      await page.locator(selector).filter({ visible: true }).first().click({ timeout: 15000 });
      await page.waitForLoadState("networkidle").catch(() => {});
      await page.waitForTimeout(600);
    }

    // Masked: link URLs in the tree can carry tokens too.
    const tree = redact(await page.locator("body").ariaSnapshot());
    const png = join(outDir, `${name}.png`);
    const yml = join(outDir, `${name}.aria.yml`);
    await page.screenshot({ path: png });
    // The path only: a sign-in redirect can carry a session token in its query string.
    writeFileSync(yml, `# ${product.name} · ${shownAs.label} · ${new URL(page.url()).pathname}\n${tree}\n`);
    log(tree);
    log(`\nSaved ${png}\n  and ${yml}`);
  } finally {
    await browser.close();
  }
}

runMain(main);
