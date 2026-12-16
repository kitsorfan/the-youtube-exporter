/**
 * A product that needs nothing: no app, no server, no password. Its one video serves a tiny page
 * inside the recording browser, so `npm run tutorial:record -- _selftest/smoke` checks the whole
 * toolchain (Chromium, the overlay, the voice, ffmpeg, the music) on a new machine before any real
 * app is set up. The "_" keeps it out of product lists.
 */
import type { Product } from "../../lib/product.mts";

const product: Product = {
  id: "_selftest",
  name: "Recorder self-test",
  appName: "Self-test app",
  // A reserved name that never resolves: the video's `prepare` answers it inside the browser.
  urls: { app: "http://selftest.invalid" },
  signIn: { method: "none", startPath: "/" },
  accounts: { user: { email: "nobody@selftest.invalid", label: "No account (self-test page)" } },
  timezoneId: "UTC",
  badge: "Self-test · no app",
  // Not the default colours on purpose: shows that each product's film takes its own brand.
  brand: { dark: "#123B34", light: "#F2F7F5", accent: "#E8B23A", highlight: "#1E8C7A", font: "system-ui, sans-serif" },
};

export default product;
