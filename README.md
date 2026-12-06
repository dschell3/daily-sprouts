# Daily Sprouts

A daily game for Reddit, built with Devvit Web for Reddit's Game of the Day
Hackathon. It is a port of my browser game
[Sprouts](https://github.com/dschell3/sprouts), the pencil-and-paper graph
theory game by John Conway and Michael Paterson (1967), which a CSUS math
class plays on a web page. On Reddit it becomes one shared board a day,
played solo against the computer, with the subreddit's results shown after
every game.

- App: https://developers.reddit.com/apps/daily-sprouts (private, playtest only)
- Test subreddit: https://www.reddit.com/r/daily_sprouts_dev/
- What changed for the hackathon: [CHANGES_FOR_HACKATHON.md](CHANGES_FOR_HACKATHON.md)

## What the game is

Every day at midnight UTC a new board arrives: **Daily Sprouts #N**. The date
picks the surface (square, torus or Klein bottle) and the number of seeds
(3 to 6), so everyone on Reddit gets the same garden. The post shows the day
number, the board, a countdown to the next one, and how the subreddit is
doing today: "12 Redditors have played today. 7 beat the computer."

You play against a computer opponent that draws random legal vines. It is
not clever, but it plays by the rules on every surface, seams included.
Only your first finished game of the day counts, so a retry can't pad the
numbers. You can play again as often as you like.

## How to play

1. Tap **Play** on the post. The game opens full screen.
2. The garden starts with a few seeds. You go first. The computer plays
   after you.
3. On your turn, drag a vine from one seed to another seed with a finger or
   a mouse. Or loop it back to the same seed. The vine finishes by itself
   when it reaches a seed.
4. A new seed sprouts in the middle of your vine.
5. Vines can't cross each other or themselves. They can't pass through a
   seed. A vine that is too close to another is rejected and you try again.
6. A seed can hold at most 3 vines. A loop counts as 2. The green pips in a
   seed show how many it has left. Full seeds turn grey.
7. If you can't grow a vine on your turn, you lose. The last player to move
   wins. The game spots the end for you (Auto). In **Challenge** mode it
   stays quiet until you tap "I'm stuck", then checks your claim and offers
   a hint if you were wrong.

### Torus and Klein bottle days

On these gardens the bed wraps around. A vine that leaves one edge comes
back in on the opposite edge. Arrows on the frame show which edges are
joined. On the Klein bottle the top and bottom are joined with a flip:
leave the top at the left and you come back in at the bottom on the right.

Drag your vine to the edge. It stops there and waits, drawn dashed. A
pulsing ring shows where it comes back in. Touch the ring to keep drawing
from there. Starting a new vine from a seed drops the waiting one.

A loop around the torus fences nothing off. Both sides of it are the same
patch of soil. That changes who wins.

On torus days a card under the board, **See it on the torus**, shows the
same garden wrapped onto a 3D donut, with every seed and vine where it is on
the board. It updates after each move and turns to keep the seeds in front;
drag to spin it yourself. It answers
the question the torus raises: a vine that leaves one edge is just going
round the donut. The Klein bottle has no honest 3D picture (any model of it
passes through itself), so on Klein days the card is a short note on the
flip, with a link to a fuller explanation.

### After the game

The win box names the winner and how long the game took. With *n* seeds a
game can never go past 3*n* − 1 moves; the box asks why. Under it, the
shared stats say how many Redditors finished today's board and how many beat
the computer, and how many days in a row you have played. **Share my
result** posts your result as a comment on the post, under your own name,
with a note if you add one. Nothing is posted unless you tap it. Tap **Keep
playing** for free play: any surface, any seed count, Sprouts or Brussels
Sprouts, against the computer or a friend on the same screen, as in the
original game. A small link replays today's board (it won't change your
recorded result). Or come back tomorrow for a new one.

The side cards hold the rules, notes on the surfaces, a move log, settings
(Auto or Challenge, helpers on or off) and, for the curious, some of the
math behind the game.

## How it is built

The app uses Reddit's Devvit Web platform: an interactive post whose client
is a plain web page and whose server is a small Node http server.

- `public/splash.html` is the in-feed view: title, today's seed count, the
  subreddit's numbers and a Play button that opens the expanded view.
- `public/game.html` plus `src/client/sprouts.js` and `public/sprouts.css`
  are the game. The JS is the original game logic, unchanged except for a
  small API and the computer opponent. `src/client/game.ts` wires the daily
  board, the countdown and the stats into it.
- `src/shared/daily.ts` is the pure function from a UTC date to the day's
  board. `src/shared/statsText.ts` turns the numbers into sentences.
- `src/server/server.ts` serves `api/daily` (today's board and the server
  clock), `api/stats`, `api/result` and `api/share`. `src/server/stats.ts`
  keeps the per-day numbers and the streaks in Redis behind a small store
  interface, and `src/server/share.ts` posts the result comment through a
  one-method Reddit interface, so the routes are unit-tested with in-memory
  fakes.
- `src/client/torus3d.ts` is the read-only 3D mirror of the board on torus
  days, built with three.js. `src/shared/torusMap.ts` is the mapping from the
  square to the donut (unit-tested: glued edges meet). three.js is bundled as
  its own chunk and loaded only when the card is open, so the game itself
  stays small. `src/client/surfaceViews.ts` shows the torus card or the Klein
  note for whatever surface is on the board.
- The computer opponent lives in `src/client/sprouts.js`. It picks a random
  open face from the game's own region analysis, finds a path through the
  free space with a breadth-first search on the analysis raster, and feeds
  that path through the same stroke pipeline a finger uses. So it can't
  make an illegal move. If it can't find room late in a cramped game it
  concedes and you win.

Game internals (coordinates, the drawing pipeline, the raster analysis that
detects the end of a game) are described in [docs/GAME_NOTES.md](docs/GAME_NOTES.md).

`game.html?free` opens the page straight into free play; the tests use it.
Brussels Sprouts, the original's second game, is playable there against a
friend but not on the daily rotation yet, because the computer can't play
crosses.

## Development

Needs Node 24. Playtesting needs a Reddit account logged in to the Devvit
CLI, so that part runs on a laptop; see [docs/LAPTOP_SETUP.md](docs/LAPTOP_SETUP.md).

```bash
npm install
```

```bash
npm test
```

`npm test` runs the type check, Biome lint, the Node unit tests (daily
board, stats store and routes, stats text) and the esbuild build.

```bash
npm run playtest
```

uploads a development version and installs it on the test subreddit.

The gameplay tests drive real mouse strokes through the board with
Playwright. They need a build first:

```bash
npm run build
pip install playwright
python -m playwright install chromium
python3 tests/test_sprouts.py
```

They play scripted games on every surface, check the rejections, the seam
pick-up, end detection in hand-built positions, the computer in self-play
and solo mode, and the daily board with a stubbed stats server. Screenshots
land in `tests/`.

## Credits

Sprouts was invented by John Conway and Michael Paterson in 1967. Everything
in this repository is my own work, made for the hackathon with coding
assistance. No third-party assets.
