/**
 * Mensa Trainer: a daily brain-training app for the Greek Mensa test (FRT Form A), a React + Vite
 * app by the same author (github.com/kitsorfan/MensaTraining). Check it out next to this repo and
 * start it with `npm run dev` there (port 5173), or set MENSA_TRAINER_APP_URL in .env.
 *
 * It has no sign-in and no accounts: progress lives in the browser's localStorage. So the
 * recorder opens it signed out and, off camera, writes a demo profile (see demo-profile.mts) into
 * the fresh recording browser, then reloads. Its features are described in the app's README.md;
 * there are no separate help docs.
 */
import type { Product } from "../../lib/product.mts";
import { SEEDED_RANDOM, writeDemoProfile } from "./demo-profile.mts";

const product: Product = {
  id: "mensa-trainer",
  name: "Mensa Trainer",
  appName: "Mensa Trainer",

  urls: { app: "http://localhost:5173" },

  signIn: { method: "none", startPath: "/" },

  // Not a real account: the demo profile written by afterOpen.
  accounts: {
    learner: { email: "alex@demo-profile.invalid", label: "Alex (demo profile, sample data)" },
  },

  timezoneId: "Europe/Athens",

  // The app's own colours (src/styles.css): its ink, its background, its violet as seen on dark,
  // and its blue. Its font is the system's Segoe UI.
  brand: {
    dark: "#1D1B2C",
    light: "#F5F3FB",
    accent: "#9887EF",
    highlight: "#257DE0",
    font: "'Segoe UI Variable Text', 'Segoe UI', system-ui, sans-serif",
  },

  badge: "Demo · sample data",

  // Off camera: the demo profile, and the same puzzles every time, then the app again.
  async afterOpen(page) {
    await page.addInitScript({ content: SEEDED_RANDOM });
    await page.evaluate(writeDemoProfile);
    await page.reload();
    await page.getByRole("navigation", { name: "Main" }).first().waitFor({ state: "visible", timeout: 30000 });
  },
};

export default product;
