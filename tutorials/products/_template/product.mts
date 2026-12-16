/**
 * The starting point for a new product: any web app you want to make videos of. Copy this folder
 * to tutorials/products/<id>/ (lowercase, dashes), fill in every field, then run
 * `npm run doctor -- <id>`. Or ask Claude Code: /add-product.
 *
 * Folders starting with "_" are not products, so this one is never listed or recorded.
 */
import type { Product } from "../../lib/product.mts";

const product: Product = {
  // The folder name. Its .env overrides are <ID>_APP_URL, <ID>_PASSWORD, ... (MY_PRODUCT_APP_URL here).
  id: "my-product",
  name: "My Product",
  // The name users know the app by, on the title and end cards. Default: name.
  appName: "My Product",

  // Where the app runs on the machine that records. Each person can override it in .env.
  urls: { app: "http://localhost:3000" },

  // How the recorder signs in. Pick one:
  //   { method: "form", loginPath: "/login", username: "Email", password: "Password",
  //     submit: "Sign in", done: "role=navigation", startPath: "/" }
  //       a sign-in form: fields by their label (or a Playwright selector), the button's name, and
  //       something only a signed-in page shows. The password comes from <ID>_PASSWORD.
  //   { method: "saved-session", startPath: "/" }
  //       single sign-on, MFA, anything else: sign in by hand once with
  //       `npm run tutorial:login -- <id> --as <role>`, and the recorder reuses that session.
  //   { method: "none", startPath: "/" }
  //       a public app, or one that keeps everything in the browser.
  signIn: {
    method: "form",
    loginPath: "/login",
    username: "Email",
    password: "Password",
    submit: "Sign in",
    done: "role=navigation",
    startPath: "/",
  },

  // One account per role a video can be shown as. Use sample data only: whoever records is
  // responsible for what is on screen.
  accounts: {
    user: { email: "demo.user@example.com", label: "Demo User (User)" },
  },

  timezoneId: "Europe/Athens",

  // The app's help docs or user guide (markdown), relative to the repo root: Claude checks what each
  // role can do there before writing a line. Leave out if there are none. Point it at the app's
  // repo checked out next to this one, not at your own folders: anyone else sets <ID>_DOCS in .env.
  // docs: "../my-product/docs",

  // The film's colours: cards, captions, pointer. Leave out for the recorder's neutral colours.
  brand: {
    dark: "#1B1F3B",
    light: "#F5F6FA",
    accent: "#E4572E",
    highlight: "#2E86DE",
    font: "system-ui, sans-serif",
  },

  // The label in the film's corner.
  badge: "Demo · sample data",

  // What real users never see but a local build shows: debug labels, dev tools, "loaded" toasts.
  css: "",
  hide: [],

  // Off camera, after every sign-in: close first-visit pop-ups, cookie banners and the like.
  // async afterOpen(page) {
  //   await page.getByRole("button", { name: "Accept cookies" }).click().catch(() => {});
  // },
};

export default product;
