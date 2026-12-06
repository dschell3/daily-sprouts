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

## Dec 6, 2026

- **Daily Sprouts #N.** One shared board per UTC day, the same for everyone.
  A pure function of the date (`src/shared/daily.ts`) picks the surface
  (square, torus or Klein bottle) and the seed count (3 to 6). Day 1 is
  Dec 6, 2026. Unit-tested: same day gives the same board, the ranges hold,
  a month covers every surface and every seed count. (Brussels Sprouts days
  are built in but switched off until the computer can play them.)
- The server serves today's board at `api/daily` with its clock; the post
  shows "Daily Sprouts #N", the board description and a countdown to the
  next board. The in-feed splash shows the day number and today's seeds.
- The game's surface and seed pills are hidden on the daily board.
  `game.html?free` keeps the original free-play mode for the tests.

## Dec 6, 2026 (later)

- **Solo play against the computer.** The original is pass-and-play on one
  device. The daily board is now played alone against a simple computer
  opponent (random play, no strategy). After the human's vine the computer
  picks a random open face from the game's own region analysis, finds a path
  through the free space with a breadth-first search on the analysis raster
  (keeping a margin from other vines where there is room, and loops around
  a seed when it has to join a seed to itself), and draws that path through
  the same stroke pipeline a finger uses, so it can never make an illegal
  move. It works on the square, the torus and the Klein bottle, including
  vines across a seam. If it can't find room late in a cramped game it
  concedes and the player wins.
- The turn and win messages read "Your turn" / "Computer's turn", "You win!"
  / "The computer wins." The player can't draw during the computer's turn.
- Tests: a self-play check (the computer plays both sides on every surface,
  the game ends within 3n − 1 moves, no page errors) and a solo-mode check
  (the computer answers the human's move on its own).
- Removed the `npm run publish` script. The hackathon wants the app
  unpublished, playtest only.

## Dec 6, 2026 (evening)

- **Shared daily stats in Redis.** When a daily game ends, the client posts
  the result to `api/result`. The server keeps, per day, how many Redditors
  finished the board and how many of them beat the computer. Only a
  Redditor's first finished game of the day counts, so a retry can't pad
  the numbers; the server tells you which game counted. Keys expire after
  a week. The win box then says, for example, "12 Redditors have played
  today. 7 beat the computer." and the in-feed splash shows the same line
  before you tap Play.
- The Redis calls sit behind a small store interface, so the server routes
  are unit-tested with an in-memory fake. The Playwright suite stubs the
  API to check the end-of-game box, the splash line and that a result is
  posted exactly once.
- `devvit.json` now asks for the Redis permission, and the subreddit menu
  item reads "[Daily Sprouts] New post" (it still had the template's
  placeholder).

## Dec 6, 2026 (night)

- **How to play, rewritten for solo play.** The rules now say "You go first.
  The computer plays after you", mention the green pips, and end with the
  daily loop ("a new board every day, the same for everyone on Reddit").
  On the daily board the rules card comes first in the sidebar and starts
  open, so a first-time player sees them without hunting. A new "Torus and
  Klein bottle" section explains the wrapped gardens and the seam pick-up;
  it appears, open, only on days with a wrapped surface.
- Solo wording elsewhere: the hint under the board reads "Drag from a seed
  to another seed to grow a vine. Then the computer plays." and the win box
  ends with "Play again and try a different path." The session scoreboard
  (Player 1 vs Player 2 per seed count) is hidden on the daily board; the
  shared stats replace it.

## Dec 6, 2026 (late)

- **Streaks.** Days in a row with a finished daily game, win or lose, kept
  per Redditor in Redis with the best run. The win box says "You have
  played 3 days in a row. Your best is 5." and the splash reminds you to
  play today to keep a run alive. Only the first game of a day moves the
  streak, and a late result for yesterday's board never moves it backwards.
  Unit-tested (consecutive days, a gap, best kept, anonymous users).

## Dec 6, 2026 (later still)

- **Share my result.** After a game the win box offers a separate "Share my
  result" button with an optional note. It posts a comment on the post on
  the Redditor's behalf (Devvit user action, `SUBMIT_COMMENT`), for example
  "Daily Sprouts #3 (Torus · 3 seeds): I beat the computer in 7 moves. 3
  days in a row." Following Reddit's game-score guidance: nothing is posted
  without the tap; a score-only comment replies to one pinned prompt that
  the app makes on the post the first time it is needed; a comment with a
  note is a top-level comment of the player's own; once per day. The
  server composes the text from the recorded result, so the comment can't
  claim a score that wasn't played. Unit-tested with a fake Reddit; the
  Playwright suite checks the button posts once with the note.

## Dec 7, 2026

- **Midnight handled while the post is open.** When the UTC day flips, an
  untouched board switches to the new one by itself. A game under way is
  left alone: it stays playable, its result still counts for the day it
  belongs to, and a "skip to today's board" button moves on. Simulated in
  the Playwright suite with a fake clock, both cases.

## Dec 7, 2026 (free play)

- **Keep playing.** After a finished daily game the button reads "Keep
  playing" and opens free play inside the post: any surface, any seed
  count, Sprouts or Brussels Sprouts, against the computer or a friend on
  the same screen (the original pass-and-play). A small link replays today's
  board; another leads back to Daily Sprouts #N. Free play only follows a
  finished daily game, so nobody is led off the daily board before playing
  it.
- New **Opponent** setting (Computer / A friend). The computer pill is
  disabled for Brussels Sprouts, which it can't play yet; the choice is
  remembered across games.
- Test harness: the stroke helper scrolls the board into view first (a
  taller settings card had scrolled the top edge off screen), and the daily
  game loops cope with the computer conceding a cramped random game.

## Dec 7, 2026 (rounder vines)

- The computer's vines are rounder. Its path comes from a search on a pixel
  grid, which drew right angles. Where there is room the path is now
  sampled more coarsely and averaged more before it is drawn, so corners
  melt into curves; in tight spots it falls back to the raw path. Self-play
  over 24 games on all three surfaces ends as often as before.

## Dec 7, 2026 (the torus in 3D)

- **See it on the torus.** On torus days a card under the board shows the
  garden wrapped onto a 3D donut (three.js), with the seeds and vines where
  they are on the board, updated after every move. The whole donut fits the
  frame, and after each move it turns so the middle of the seeds faces you
  (eased, or at once with reduced motion). Drag to spin it yourself. It is a
  read-only mirror: drawing stays on the square. The middle of the board
  faces out, the glued edges meet on the inside. Colours follow light and
  dark mode.
- three.js is bundled as its own chunk (esbuild code splitting) and loaded
  only when the card is open, so the game bundle is unchanged (34 KB). If
  WebGL is missing the card says so and nothing else is affected.
- On Klein bottle days the card is a short note instead, with a small
  diagram of the flip and a link to a fuller explanation, since a Klein
  bottle cannot be built in 3D without passing through itself.
- Both cards also follow the surface pills in free play.
- Tests: unit tests for the square-to-donut mapping (glued edges meet), and
  Playwright checks that the torus card renders into a canvas on a torus
  day, that the Klein note replaces it on the Klein bottle, and that neither
  shows on the square.
