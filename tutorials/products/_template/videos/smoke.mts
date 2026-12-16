import { account } from "../../../lib/product.mts";
import type { Video } from "../../../lib/video.mts";
import product from "../product.mts";

/**
 * Fifteen seconds that check a product is set up: the sign-in, a card, a spoken caption, the pointer
 * and a highlight, on the product's start page, as its first account. Works for any product as it
 * is: copy it into a new product's videos/ and record it as <product>/smoke.
 */
const role = Object.keys(product.accounts)[0] ?? "";
const shownAs = account(product, role);

const video: Video = {
  id: "smoke",
  title: `${product.name}: recorder check`,
  audience: "whoever is setting up this product",
  account: shownAs,
  chapters: [{ title: "The start page", intro: "Signed in, as the recorder sees it." }],
  async run(d) {
    await d.card(
      { kicker: "Recorder check", title: product.name, subtitle: "Sign-in, caption, pointer, highlight." },
      1500
    );
    await d.chapter("The start page");
    const heading = d.page.getByRole("heading").first();
    await d.say(`This is ${product.name}, signed in as ${shownAs.label}.`, async () => {
      if (await d.has(heading)) {
        await d.highlight(heading);
        await d.point(heading);
      }
    });
    await d.highlight(null);
    await d.quiet(600);
  },
};

export default video;
