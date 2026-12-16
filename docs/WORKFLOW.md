# Working in the repo

How to work here so that `main` always renders, any published video can be rebuilt, and nothing
private or unlicensed ends up on GitHub.

## A personal git identity

This is a personal project. If your global git config carries a work email, override it in this
repository:

```sh
git config user.name  "Your Name"
git config user.email "<id>+<username>@users.noreply.github.com"
```

- **Use your GitHub no-reply address** (GitHub > Settings > Emails, "Keep my email addresses
  private"). Commits still link to your account, and your real address stays out of public history.
- **Local config is not cloned.** Set it again after every fresh clone, and check with
  `git config user.email` before the first commit.
- **To make it automatic**, keep personal repositories in one folder and add this to `~/.gitconfig`:

  ```ini
  [includeIf "gitdir/i:~/code/personal/"]
      path = ~/.gitconfig-personal
  ```

  with the `[user]` block above in `~/.gitconfig-personal`. `gitdir/i` ignores case (useful on
  Windows); the trailing slash covers every repository under the folder.
- **Push with your personal GitHub account.** `gh auth status` shows which one is active.

## Branches and commits

- **`main` is always renderable:** the typecheck passes and `npm run episode:check` is clean for every
  finished episode.
- **Short-lived branches**, merged back quickly: `<channel>/<episode>` for an episode,
  `tutorial/<product>-<video>` for a tutorial, `feat/...` and `fix/...` for engine work.
- **Conventional Commits**, scoped by area or channel:

  ```text
  feat(explainers): add a timeline widget
  fix(captions): stop long words overflowing the glass
  feat(resilience-monitor): add the Donbas briefing and its Short
  docs(vocatorium): update sources after review
  chore(deps): bump remotion to 4.0.543
  ```

  The subject in the imperative, 72 characters at most; an optional body says *why*.
- **One logical change per commit.** Episode content and engine changes go in separate commits.
- **Open a pull request even when working alone.** CI runs on it, and its description records the
  decision.

## Tag what you publish

After uploading, tag the commit the video was rendered from:

```sh
git tag resilience-monitor/ep06-published
git push --tags
```

The exact script, engine, pronunciations and media behind every public video can then be checked out
and rendered again (`npm run episode:audio` rebuilds the narration, which is not in git).

## Before you push

| Check | Command | Why |
| --- | --- | --- |
| Tools | `npm run doctor` | Node, Python, ffmpeg and the voice environment are in order |
| Types | `npm run typecheck` | Also runs in CI |
| Definition of done | `npm run episode:check` | Audio fresh, media licensed, length in range |
| Episode quality | `npm run episode:audit -- <channel>/<id>` | Cue misses, caption overflow, guessed words |
| Eyes on it | `npm run episode:still` or `npm run tutorial:stills` | Layout problems before a long render |

CI ([.github/workflows/ci.yml](../.github/workflows/ci.yml)) runs the typecheck, compiles the Python
tools, and validates every JSON file under `channels/` plus the music catalogue and the pronunciations.
It cannot run `episode:check`, since narration audio is not in git: run that one locally.

## What belongs in git

| In git | Not in git |
| --- | --- |
| Code, tools, docs | `out/`: renders, stills, upload kits, the voice cache, saved sign-ins |
| `channels/<id>/`: `channel.json`, `SERIES.md`, episodes, `media.json` | `public/audio/`: narration, rebuilt by `npm run episode:audio` |
| Licensed media the videos use, kept small | `public/music/*.mp3`, `public/sfx/*.wav`: fetched or made by `npm run setup` |
| `voice/pronunciations.json`, `public/music/catalogue.json` | `voice/.venv/`, `node_modules/`, caches |
| `package-lock.json` | `.env`, `secrets/`, any credential |
| | A web app's licensed fonts (`tutorials/products/*/fonts/`) |

- **Never commit renders.** MP4 masters belong in cloud storage and on YouTube, not in the repo.
- **Keep media small** ([MEDIA.md](MEDIA.md#keep-media-small)). GitHub rejects files over 100 MB and
  warns above 50 MB. If the media grows past about 1 GB, move it to Git LFS.
- **A media file and its credit in `media.json` go in the same commit.**
- **Binary files are marked** in [.gitattributes](../.gitattributes), so git never diffs them or
  rewrites their line endings; text is stored with LF line endings.
- **Deleting a file does not remove it from history.** If something private, unlicensed or secret was
  committed, rewrite history (`git filter-repo`) *before* pushing. If it was already pushed, treat any
  secret in it as leaked and rotate it now.
- **Before making a private repository public**, read `git log -p` for anything personal: the whole
  history becomes public.

## Secrets

- **No tokens, API keys, OAuth client files or passwords** in the repo, in episode files, in commit
  messages or in issues. `.env` and `secrets/` are ignored by git.
- **YouTube:** `secrets/youtube-client.json` and the token the sign-in saves
  ([YOUTUBE.md](YOUTUBE.md#one-time-setup)).
- **Tutorials:** an app's password comes from an environment variable, never from a file, `.env`
  included ([tutorials/README.md](../tutorials/README.md)). Saved sign-in sessions under `out/` are
  secrets too: never print, copy or commit them.
- **Claude Code only sees environment variables that were set before it started.** Set the variable in
  a terminal, then start Claude Code (or VS Code, with `code .`) from that terminal. Never paste a
  password into the chat.
- **Claude Code sends what it reads to Anthropic**, screenshots included. One more reason why tutorials
  show sample data only.

## Dependencies

- **Install with `npm ci`** (exact versions from the lockfile), not `npm install`, unless you mean to
  change dependencies.
- **`remotion` and every `@remotion/*` package stay on the same exact version.** Upgrade them together
  in one commit, then draft-render a full episode before merging. Dependabot opens monthly grouped pull
  requests ([.github/dependabot.yml](../.github/dependabot.yml)); merge them only after CI passes and a
  draft render looks right.
- **Node 22.18 or newer**, for its built-in TypeScript support; `.npmrc` refuses an older one.
- **Python 3.12** for the voice: kokoro 0.9.x does not install on 3.13. Pin new Python packages in
  `voice/requirements.txt`.
- **ffmpeg** on `PATH`.
- After any upgrade: `npm run setup`, `npm run doctor`, and a short test video.

## Editorial hygiene

Content is code too.

- **Every factual claim has a source** in the episode file, and the "facts as of" date moves whenever
  the facts are checked again.
- **Quotes are exact and attributed; analysis is marked** ([PLAYBOOK.md](PLAYBOOK.md#11-accuracy-and-fairness)).
- **When news overtakes a published video, make a follow-up** (or pin a comment), rather than silently
  editing the old script. The `-published` tag keeps what went out. An updated version goes up as a new
  post; the earlier render stays in the upload folder's `old/`.
- **Write down direction and choices** in the channel's `SERIES.md`: the direction log, and each
  episode's editorial choices ([NEW-CHANNEL.md](NEW-CHANNEL.md#the-series-bible)).
- **Keep a tutorial's brief next to its video** in the repo, so anyone can see what was asked for.

## Editor setup

[.editorconfig](../.editorconfig) sets UTF-8, LF, a final newline, 2 spaces (4 for Python). VS Code needs
the EditorConfig extension.

## Working with Claude Code

The repository ships Claude Code skills for the common jobs. Each one's steps are in
`.claude/skills/<name>/SKILL.md`.

| Skill | Use it when |
| --- | --- |
| `/new-channel` | You start a channel: it walks the questions in [NEW-CHANNEL.md](NEW-CHANNEL.md) and writes the channel's files |
| `/write-episode` | You want a new episode, or its Short or Instagram version, from a topic or a brief |
| `/publish` | An episode is approved and ready to render, upload and tag |
| `/make-tutorial` | You have a tutorial brief, or feedback on a tutorial's stills or film |
| `/add-product` | You want to film a web app that isn't set up yet |

- **Review stills, not renders.** Ask for stills and a contact sheet first; Claude Code can open the
  PNGs and check each caption against its picture.
- **Give feedback by still number:** "07: say 'Settings', not 'Preferences'. 12: cut."
- **Decide the editorial questions yourself:** what is a fact, what is our reading, whose face appears.
  Claude Code checks sources and flags doubts; the call is yours.
- **Uploading and tagging are yours to approve.** Check the plan before anything goes public.
