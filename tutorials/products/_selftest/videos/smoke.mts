import type { Video } from "../../../lib/video.mts";
import product from "../product.mts";

/** A stand-in app: a header, two pages and a panel, enough to point at, click and highlight. */
const PAGE = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Self-test app</title>
<style>
  body { margin: 0; font: 16px system-ui, sans-serif; background: #f4f5f7; color: #1f2933; }
  header { display: flex; align-items: center; gap: 24px; padding: 16px 32px; background: #fff;
    box-shadow: 0 1px 3px rgba(0,0,0,.08); }
  header h1 { font-size: 20px; margin: 0 24px 0 0; }
  nav a { margin-right: 18px; color: #3b4a5a; text-decoration: none; font-weight: 600; }
  nav a[aria-current] { color: #2563a8; }
  main { padding: 40px 32px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; }
  .card { background: #fff; border-radius: 12px; padding: 24px; box-shadow: 0 1px 3px rgba(0,0,0,.08); }
  button { margin: 0 32px; padding: 10px 18px; border: 0; border-radius: 8px; background: #2563a8;
    color: #fff; font-weight: 600; cursor: pointer; }
  aside { position: fixed; top: 0; right: 0; bottom: 0; width: 360px; background: #fff; padding: 32px;
    box-shadow: -4px 0 16px rgba(0,0,0,.12); transform: translateX(100%); transition: transform .3s; }
  aside.open { transform: none; }
</style></head>
<body>
  <header><h1>Self-test app</h1>
    <nav><a href="#" aria-current="page">Overview</a><a href="#">Reports</a></nav></header>
  <main>
    <section class="card"><h2>Today</h2><p>Three things to do.</p></section>
    <section class="card"><h2>This week</h2><p>Eleven things to do.</p></section>
    <section class="card"><h2>Done</h2><p>Forty things done.</p></section>
  </main>
  <button type="button" onclick="document.querySelector('aside').classList.add('open')">Open details</button>
  <aside role="dialog" aria-label="Details"><h2>Details</h2><p>A side panel, like a real app's.</p>
    <button type="button" onclick="this.parentElement.classList.remove('open')">Close</button></aside>
</body></html>`;

/** About 25 seconds of everything the recorder does, on a page served inside the browser. */
const video: Video = {
  id: "smoke",
  title: "Recorder self-test",
  audience: "whoever is setting up the recorder",
  account: product.accounts.user,
  chapters: [
    { title: "The page", intro: "Captions, pointer and highlights." },
    { title: "A panel", intro: "Clicking, and a side panel." },
  ],
  async prepare(context) {
    await context.route(`${product.urls.app}/**`, (route) =>
      route.fulfill({ contentType: "text/html; charset=utf-8", body: PAGE })
    );
  },
  async run(d) {
    const p = d.page;
    await d.card({ kicker: "Self-test", title: "Does the recorder work?", subtitle: "No app needed." }, 1200);
    await d.chapter("The page");
    await d.say("If you can hear this and read it, the voice and captions work.", async () => {
      await d.highlight(p.getByRole("navigation"), 8);
      await d.point(p.getByRole("link", { name: "Reports" }));
    });
    await d.highlight(null);
    await d.chapter("A panel");
    await d.say("A click opens a panel, and the film follows it.", () =>
      d.click(p.getByRole("button", { name: "Open details" }))
    );
    await d.click(p.getByRole("dialog", { name: "Details" }).getByRole("button", { name: "Close" }));
    await d.quiet(500);
  },
};

export default video;
