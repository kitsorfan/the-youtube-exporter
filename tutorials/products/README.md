# Products

A product is one web app videos are made of: yours, or any app you can run on your machine. Each
has a folder here:

```
tutorials/products/<id>/
  product.mts      its profile: where it runs, how to sign in, accounts per role, docs, colours
  videos/*.mts     its videos, recorded as <id>/<video>
```

The engine (`tutorials/record.mts` and `tutorials/lib/`) is the same for every app. Everything that
differs from one app to the next lives in its profile, never in the engine.

## The products here

| Product         | Sign-in | Status                                                                               |
| --------------- | ------- | ------------------------------------------------------------------------------------ |
| `mensa-trainer` | none    | The worked example: a demo profile instead of an account, one finished video          |
| `_selftest`     | none    | A fake app inside the browser, to check the tools on a new machine                   |
| `_template`     | (pick)  | The starting point for a new product                                                 |

Folders starting with `_` are not listed as products.

### mensa-trainer

[Mensa Trainer](https://github.com/kitsorfan/MensaTraining) is a React + Vite brain-training app
for the Greek Mensa test, by the same author. Check it out next to this repo, then:

```sh
cd ../MensaTraining && npm install && npm run dev        # http://localhost:5173
npm run tutorial:stills -- mensa-trainer/learner-one-minute-tour
npm run tutorial:record -- mensa-trainer/learner-one-minute-tour
```

It shows two things worth copying:

- **No accounts, but still sample data.** The app keeps everything in the browser's
  `localStorage`, so its profile signs in with `none` and, in `afterOpen`, writes a made-up
  learner, "Alex", into the fresh recording browser ([demo-profile.mts](mensa-trainer/demo-profile.mts)):
  three weeks of practice dated back from today, so the streak and the countdown are always current.
- **The same picture every time.** The app draws its puzzles with `Math.random`, so the profile
  seeds it before every page load (`SEEDED_RANDOM`): the puzzle in the stills is the puzzle in the
  film, and the wrong tile the video picks is always wrong.

Its video sets `corner: "right"`, because the app keeps a streak box in its own bottom-left corner.

## Add a product

With Claude Code, run `/add-product` and answer its questions. By hand:

1. **Copy `_template/` to `tutorials/products/<id>/`** (lowercase, dashes: `my-app`, `my-app-admin`).
2. **Fill in `product.mts`.** Each field is explained in the template. The one choice that matters
   is `signIn`:

   | Method          | For                                                     | Needs                                              |
   | --------------- | ------------------------------------------------------- | -------------------------------------------------- |
   | `form`          | an app with its own email + password page               | the field labels; `<ID>_PASSWORD`                  |
   | `saved-session` | single sign-on, MFA, anything a script can't fill in    | `npm run tutorial:login -- <id> --as <role>` once  |
   | `none`          | a public app, or one that keeps everything in the browser | nothing (seed sample data in `afterOpen` if needed) |

   A saved session keeps the browser's cookies and localStorage. An app that keeps its session in
   sessionStorage or IndexedDB comes back signed out: use `form` for it if you can. When a saved
   session expires, the recorder stops and says to run `npm run tutorial:login` again.

3. **Accounts, one per role** a video can be shown as: the `role:` a brief names. Use accounts whose
   data is sample data. Whoever records is responsible for what their local database shows.
4. **`docs`**: the app's help docs or user guide in markdown, if it has them. Claude checks every
   feature against them, for the role, before it writes a line about it. Without docs, the brief's
   owner answers those questions.
5. **`brand`**: the film's colours and font, so the cards look like the app. Leave it out for the
   recorder's neutral colours.
6. **Copy `_template/videos/smoke.mts`** into `videos/`, then:

   ```sh
   npm run doctor -- <id>                      # app reachable, accounts, a real sign-in
   npm run tutorial:inspect -- <id>            # the start page as the first account: does it look right?
   npm run tutorial:stills -- <id>/smoke       # pictures, in out/tutorials/<id>/smoke/stills/
   npm run tutorial:record -- <id>/smoke       # a real, short video
   ```

7. **Hide what users never see.** Look at the stills: debug labels, dev tools, cookie banners,
   "loaded" toasts, first-visit pop-ups. Hide them with `css` and `hide`, or close them in
   `afterOpen`. (Tailwind's `screen: xl` debug label and Next.js's dev tools bubble are hidden in
   every product already.)

## Per-machine settings

A profile's defaults are your local setup. Anyone can override them in `.env` with the product's id
in capitals, dashes as underscores: `MENSA_TRAINER_APP_URL`, `MY_APP_DOCS`. Passwords come from
`<ID>_PASSWORD` (`MY_APP_PASSWORD`), else `TUTORIAL_PASSWORD`, set in the terminal and never written
to a file.
