# What changed for the hackathon

Running list of what was added or changed during the submission period
(Nov 11 to Dec 8, 2026). The Devpost description must explain how an existing
project was "significantly updated"; this file is the source for that text.

The original game is https://github.com/dschell3/sprouts, a single
`index.html` played in a browser. It stays as it was.

## Dec 5, 2026

- Started the Reddit port in this repo (`dschell3/daily-sprouts`).
- Added the Devvit Web project skeleton from Reddit's Bare template: a
  TypeScript client (`src/client`), a Node server (`src/server`), shared
  types (`src/shared`), `devvit.json`, esbuild build, Biome lint, Node test
  runner.
- Removed the GitHub Pages deploy workflow. The game will run inside a
  Reddit post, not on a web page.

## Dec 5, 2026 (later)

- Moved the game into the Devvit post client. The one-file `index.html` became
  `src/client/sprouts.js` (game logic, unchanged, now a module with a small
  API), `public/game.html` (markup) and `public/sprouts.css`. The post's
  in-feed view is `public/splash.html` with a Play button that opens the game
  in Reddit's expanded (full-screen) web view.
- The original Playwright gameplay tests now run against the built page over
  a local http server. All of them pass.
