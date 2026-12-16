import type { Video } from "../../../lib/video.mts";
import product from "../product.mts";

/**
 * A one-minute tour of Mensa Trainer for someone preparing for the Greek Mensa test: the daily
 * plan, a Pattern Matrices puzzle at test pace (with a wrong answer and the rule it broke), the
 * Mensa Greece mock exam and the Progress page. Shown on the demo profile (demo-profile.mts).
 *
 * It saves nothing: the puzzle is left before the session ends, and the demo profile lives only
 * in the recording browser.
 */
const video: Video = {
  id: "learner-one-minute-tour",
  title: "Mensa Trainer in one minute",
  audience: "people preparing for the Greek Mensa test",
  account: product.accounts.learner,
  // The app's sidebar keeps a streak box in its bottom-left corner.
  corner: "right",
  chapters: [
    { title: "Your day", intro: "A short plan, every day." },
    { title: "Practise at test pace", intro: "Against the clock." },
    { title: "Mock exams and progress", intro: "See where you stand." },
  ],

  async run(d) {
    const p = d.page;
    const nav = (name: string) => p.getByRole("navigation", { name: "Main" }).getByRole("link", { name });
    /** A card on the page, found by its heading. */
    const card = (heading: string | RegExp) =>
      p.locator("section, article").filter({ has: p.getByRole("heading", { name: heading }) });

    await d.card(
      {
        kicker: "For Greek Mensa test candidates · 1-minute tour",
        title: "Meet Mensa Trainer",
        subtitle: "Your daily brain gym for the Greek Mensa test.",
        say: "Meet Mensa Trainer, your daily brain gym.",
      },
      2800
    );

    /* ------------------------------ 1 Your day ------------------------------ */
    await d.chapter("Your day");
    await d.say("Each day brings three short workouts, all figure puzzles, like the real test.", async () => {
      await d.highlight(card("Today’s workout"), 6);
      await d.point(p.getByRole("list").filter({ hasText: "Pattern Matrices" }));
    });
    await d.highlight(null);
    const streak = p.getByText("current streak").locator("xpath=ancestor::div[contains(@class, 'hero-chip')][1]");
    await d.say("Your streak, test countdown and readiness score keep you on track.", async () => {
      await d.highlight([streak, card(/Mensa goal/)], 8);
      await d.point(streak);
      await d.pause(800);
      await d.point(p.getByText(/days? until your test/));
      await d.pause(700);
      await d.point(p.getByRole("meter", { name: "Readiness" }));
    });
    await d.highlight(null);

    /* ------------------------- 2 Practise at test pace ------------------------- */
    await d.chapter("Practise at test pace");
    const pace = p.getByTitle(/^Target: 27 s per question/);
    await d.say(
      "Pattern Matrices are the heart of the test: aim to find each missing tile in 27 seconds.",
      async () => {
        await d.click(p.getByRole("button", { name: /^▶ Start: .*Pattern Matrices/ }));
        await d.pause(500);
        await d.click(p.getByRole("button", { name: /^Start .*▶$/ }));
        await d.point(p.locator(".q-body"));
        await d.pause(500);
        await d.highlight(pace, 8);
        await d.point(pace);
      }
    );
    await d.highlight(null);
    // The puzzles are the same every time (the profile seeds the page's random numbers), and this
    // tile is a wrong one: the line is about what a wrong answer shows.
    const feedback = p.getByRole("status");
    await d.say("A wrong tile? You see the right one, and the rule yours broke.", async () => {
      await d.click(p.getByRole("button", { name: "Option A", exact: true }));
      if (!(await d.has(p.getByText("Rule you missed")))) {
        throw new Error("Option A was not a wrong tile that broke a rule: pick another option.");
      }
      // The answer opens below the tiles: scroll until both are clear of the caption.
      const below = ((await feedback.boundingBox())?.y ?? 0) + ((await feedback.boundingBox())?.height ?? 0) - 700;
      if (below > 0) await d.scroll(below);
      await d.highlight([p.locator(".opt-grid"), feedback], 8);
      await d.point(p.getByText(/Rules? you missed/));
    });
    await d.highlight(null);

    /* ------------------------ 3 Mock exams and progress ------------------------ */
    await d.chapter("Mock exams and progress");
    const greekMock = card("Mensa Greece test");
    await d.say("Once a week, take the Mensa Greece mock: 45 puzzles in 20 minutes.", async () => {
      await d.click(nav("Mock exam"));
      await d.highlight(greekMock, 6);
      await d.point(greekMock.getByRole("heading", { name: "Mensa Greece test" }));
    });
    await d.highlight(null);
    const rules = card(/Matrix rules/);
    await d.say("Progress shows the rules you miss most, each with its own drill.", async () => {
      await d.click(nav("Progress"));
      await d.pause(500);
      // Measured without scrolling (d.box would jump there), then a smooth scroll to it.
      const top = (await rules.boundingBox())?.y ?? 0;
      await d.scroll(top - 28);
      await d.highlight(rules, 6);
      await d.point(rules.getByRole("button", { name: /^Drill / }).first());
    });
    await d.highlight(null);
    await d.quiet(300);
    await d.hidePointer();

    await d.card(
      {
        kicker: "That’s the tour",
        title: "A few focused minutes a day",
        subtitle: "Start today’s workout.",
        say: "A few focused minutes a day.",
      },
      2400
    );
  },
};

export default video;
