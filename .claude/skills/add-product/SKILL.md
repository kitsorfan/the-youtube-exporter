---
name: add-product
description: Set up a new web app (a "product") so screen tutorial videos can be made of it, or finish a product whose profile still has TO DO notes. Use when the user wants tutorial videos of an app that has no folder in tutorials/products/, or asks to set one up.
---

# Add a product

The goal: `tutorials/products/<id>/product.mts` filled in, and
`npm run tutorial:record -- <id>/smoke` producing a clean, short video.
`tutorials/products/README.md` explains every field; `tutorials/products/_template/` is the
starting point; `tutorials/products/mensa-trainer/` is a finished example. All commands run from the
repo root.

Hard rules, as in `/make-tutorial`: sample data and sample accounts only (stop and point out
anything that looks like real personal data); passwords never in a file and never asked for in chat;
leave the app's data as you found it; product differences in the profile, never in
`tutorials/record.mts` or `tutorials/lib/`.

## 1. Ask what only the user knows

Ask in one message, and skip anything you can find yourself (step 2):

- the app's name as its users know it, and a short id for the folder (lowercase, dashes);
- where it runs locally (URL), and how to start it, if that's not in its repo;
- **how people sign in**: an email + password page, single sign-on/MFA/magic link, or none;
- the roles videos will be shown as, and a sample account for each. Remind them that whoever
  records is responsible for using a local database with sample data, never a copy of real users';
- where its help docs or user guide are, if it has any;
- its brand colours, if they want the cards to match (dark, light, accent, highlight; a font its
  pages load).

## 2. Look for yourself

If the app's repo is on this machine, read it: the dev/start port in `package.json`, the login
page, the routes (`src/app/` for Next.js, the router for others), `docs/` or other markdown help,
first-visit pop-ups, cookie banners, debug overlays, and where it keeps its data (an app with no
accounts may keep everything in `localStorage`, like Mensa Trainer: then the profile signs in with
`none` and writes a made-up sample profile in `afterOpen`).

## 3. Write the profile

Copy `tutorials/products/_template/` to `tutorials/products/<id>/` and fill in `product.mts`: `id`
equal to the folder name, `urls`, `signIn`, `accounts`, `timezoneId`, `docs`, `brand`, `badge`.
Put nothing about this product in `tutorials/record.mts` or `tutorials/lib/`. Run
`npm run typecheck`.

For a `form` sign-in, `npm run tutorial:inspect` can't help until sign-in works. Open the login page
in a browser or read its source to get the field labels and the button's name.

## 4. Prove it

```sh
npm run doctor -- <id>
```

- App not reachable: ask the user to start it, or to set `<ID>_APP_URL` in `.env`.
- Password missing: running it again won't help, since your shell only has what was set before
  Claude Code started. Tell the user once: set `<ID>_PASSWORD` (or `TUTORIAL_PASSWORD`) in a
  terminal and start Claude Code again from it ("The password" in tutorials/README.md), or run the
  doctor in their own terminal and tell you what it says. Never ask for the password itself.
- `saved-session`: the user runs `npm run tutorial:login -- <id> --as <role>` and signs in by hand.
- The sign-in check failing "not in the app" means the session was refused: check the method,
  the URL and the account.

Then:

```sh
npm run tutorial:inspect -- <id>            # open the PNG: is it the app's start page, signed in?
npm run tutorial:stills -- <id>/smoke       # open every PNG in out/tutorials/<id>/smoke/stills/
```

Look for what users never see (debug labels, dev tools, banners, toasts, pop-ups) and hide it with
`css`, `hide` or `afterOpen`. Check that the cards show the right name and colours, and that
nothing on screen looks like real people's data. Then `npm run tutorial:record -- <id>/smoke`.

## 5. Report

Report the video's path, anything you guessed (mark guesses `TO DO` in the profile), and add the
product to the table in `tutorials/products/README.md`. Its first real video starts from a brief
with `product: <id>` (copy `tutorials/briefs/TEMPLATE.md`) and `/make-tutorial`.
