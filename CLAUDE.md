# CLAUDE.md — Daily Sprouts (Reddit Game of the Day port)

This repo is a copy of `dschell3/sprouts`, ported to Reddit's Developer Platform (Devvit Web) for **Reddit's Game of the Day Hackathon** on Devpost.

The original repo stays as-is. A CSUS math class still uses it. **Never push to or change the original repo.**

Game architecture notes from the original repo live in `docs/GAME_NOTES.md` (the original CLAUDE.md, moved):
@docs/GAME_NOTES.md

---

## 1. Working with Darren

### How I like to work
- Ask clarifying questions before big changes. Small, obvious fixes: just do them.
- Plain language. Short sentences. Explain new Devvit/Reddit concepts briefly — I know Python, Java, web basics, and QA testing, but I'm new to Devvit.
- Don't guess Devvit APIs. Check the template's own README, `devvit.json`, installed type definitions, or the docs at developers.reddit.com. If unsure, say so.
- Keep me posted on what changed and why, in a few lines. No long recaps.
- Time zone: Pacific. Deadline is hard (see section 2).

### Git rules (important)
- **Author and committer must be me.** Before the first commit in any session, run:
  ```
  git config user.name
  git config user.email
  ```
  Expected: name = `Darren Schell`, email = `dschell2@csus.edu`. If either is wrong or empty, **stop and tell me.** Don't commit.
- **No commit signing from this environment.** A signing key that isn't mine shows as "Unverified" on GitHub. Before committing:
  ```
  git config commit.gpgsign false
  git config tag.gpgsign false
  ```
  Never pass `-S`. After the first commit, check with `git log --show-signature -1` that there's no signature.
- **No Co-Authored-By or session trailers** in commit messages unless I ask.
- **Never commit directly to `main`.** Work on a branch per task (e.g. `feat/devvit-setup`, `feat/daily-board`).
- **Never push without my OK.** Commit locally, show me a short summary of the diff, and wait. I review before anything reaches `main`.
- Never force-push. Never merge into `main` yourself. Never rewrite published history.
- Small, focused commits with clear messages (e.g. `Add daily board seeded by UTC date`).

### Devvit commands
- OK to run: `npm install`, `npm run build`, `npm test` (types + lint + unit + build).
- `npm run dev` / `npm run playtest` and `npx devvit init` need a Reddit login and a browser, so they run on Darren's laptop, not in the cloud session. Steps: `docs/LAPTOP_SETUP.md`.
- `devvit upload`: **ask me first.**
- **Never run `devvit publish`** (or `npm run publish`). Hackathon rules say keep the app private and playtest only.
- Node **24** (template requires `>=24`; `.nvmrc` pins 24.18.0). In the cloud session Node 24 may have to be downloaded to the scratchpad and put on `PATH`.
- Template: Reddit's **Bare** template (`reddit/devvit-template-bare`): plain TypeScript client, Node http server, esbuild, Biome, Node test runner. No React. Client talks to the server with `fetch('api/...')`; server reads `context.postId` / `context.userId` and uses `redis` from `@devvit/web/server`.
- Don't guess Devvit APIs. Sources, in order: `node_modules/@devvit/web` type definitions, the template code, and developers.reddit.com/docs (reachable from the cloud session with curl).

---

## 2. Hackathon rules (summary of official rules)

- **Deadline: Tue Dec 8, 2026, 6:00 PM PT.** No changes after that. Target: submit by Tue noon.
- **Challenge:** a new daily game for Reddit, built with Devvit Web using Interactive Posts.
- **Existing projects allowed only if significantly updated** during the submission period (Nov 11 – Dec 8, 2026). The submission must explain what changed. Keep a running list in `CHANGES_FOR_HACKATHON.md` as we go.
- **Must be my original work.** Coding help is allowed; I must own everything. No third-party assets I don't have rights to.
- **Prizes:** Best Daily Game ($15k), **Best Ported Daily Game ($6k) ← our target**, 10 × $1k honorable mentions. One prize max per project.
- **Judging (equal weight):** Delightful UX · Polish (close to publishable, follows Devvit Rules) · Reddit-y (community-minded, own identity) · Daily Content (recurring, fresh). Stage One is pass/fail: fits the theme and uses Devvit.
- **Judges may score from the description, images, and video alone.** Screenshots matter.
- **Discouraged:** AI-looking UI, surface-level Reddit theming.

### Submission checklist
- [ ] App uploaded → app listing link: `developers.reddit.com/apps/{app-name}`
- [ ] **Detailed `README.md` in repo root**: what the game is and how to play (Reddit version)
- [ ] Devpost text description: features + what was significantly updated
- [ ] Demo post: link to test subreddit + link to a post running the game. Subreddit must be **public with < 200 members**, OR install `developers.reddit.com/apps/devvit-dev-bot` so admins can join
- [ ] App NOT published (private, playtest only)
- [ ] Optional: video < 1 minute, public on YouTube/Vimeo, showing it running on Reddit
- [ ] Optional: public repo link (this repo)
- [ ] Optional: developer feedback survey ($200 Feedback Award)

---

## 3. The plan

### Goal
Get the existing 2D Sprouts game running inside a Reddit post, add a daily loop, and submit on time. Polish over features.

### Must ship (in order)
1. **Devvit Web setup.** Template app running in a test subreddit via `npm run dev`.
2. **Game in a post.** Move the game from `index.html` into the client. Fit the post size. Mouse and touch both work. Pull game logic into its own module(s) where it's cheap to do so — don't rewrite what works.
3. **Daily Sprouts #N.** One shared board per day, same for everyone.
   - Day boundary: **UTC midnight.** N = days since launch date. **Launch date: 2026-12-06 UTC = Daily Sprouts #1** (so the Dec 8 demo post shows #3). One constant; easy to change.
   - The date deterministically picks surface (square / torus / Klein bottle) and seed count (keep it 3–6 for quick games). Possibly Brussels Sprouts on some days.
   - Pure function, e.g. `getDailyBoard(dateUTC) → { n, surface, variant, seeds }`. Unit-test it.
   - Show "Daily Sprouts #N", today's surface, and a countdown to the next board.
4. **Shared stats (Redis, server side).** Per day: games played, Player 1 wins, Player 2 wins. Show them after a game ends.
5. **How-to-play** inside the post. Judges must get it without help.
6. **README.md** for the Reddit version.

### Stretch (only if must-ship is done by Mon night)
- Per-user streaks (Redis, keyed by Reddit username).
- "Share my result" → comment on the post.
- Free-play mode (any surface/seeds) alongside the daily board.
- Three.js 3D torus view (read-only mirror of the board). **Done Sun night** (`src/client/torus3d.ts`, lazy chunk); Klein days get a text note instead, since a Klein bottle has no self-free 3D model.

### Decided (Sun): solo daily against the computer
The daily board is played solo against a simple **random-play** computer (Player 2). The original pass-and-play stays as free play (`game.html?free`). The computer picks a random legal face from `analyze()`, finds a path with a BFS over the free raster pixels and draws it through the normal stroke pipeline, so it obeys the same rules as a human. If it can't draw a vine in a cramped late-game face, it concedes and the human wins. Brussels Sprouts days are off (`BRUSSELS_DAYS = false` in `src/shared/daily.ts`) until the computer can play crosses. No strategy; keep it simple.

### Not now
3D drawing, new surfaces.

### Schedule
| When | Work |
|---|---|
| Sat Dec 5 | Repo set up. Node 24. Bare template in the repo, `npm test` green. Darren: `npx devvit init` + first playtest (see `docs/LAPTOP_SETUP.md`). |
| Sun Dec 6 | Game playable inside the post (done Sat night). Daily board (done). Darren: playtest on desktop + phone, report sizing/touch issues. Decide the two-player question. |
| Mon Dec 7 | Daily board, Redis stats, how-to-play, README. |
| Tue Dec 8 | Polish. Upload (with my OK). Demo post. Screenshots. Submit by noon. |

---

## 4. Testing
- Keep the original Playwright suite (`tests/test_sprouts.py`) passing where it still applies to the game logic. It needs a build first and Python Playwright:
  ```
  npm run build
  pip install playwright
  CHROME=/path/to/chrome python3 tests/test_sprouts.py   # CHROME optional; in the cloud session use /opt/pw-browsers/chromium-*/chrome-linux64/chrome
  ```
  It serves `public/` over a local http server and opens `game.html`. Screenshots land in `tests/mobile.png` and `tests/desktop_over.png`.
- Add unit tests for `getDailyBoard` (same date → same board; covers all surfaces) and for any logic moved into modules.
- Manually check in the playtest post: desktop + phone size, every surface on the daily board, game end, stats update.
- Report what you tested and what you couldn't.

---

## 5. Side notes
- This also counts as my CSC 193A final project (hackathon option, due Fri Dec 11). Keep a few good screenshots of the work in progress for my reflection.
