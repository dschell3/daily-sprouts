# Devpost submission draft

Copy what you want from here into the Devpost form. Plain text, short
sentences, your voice. Replace the bits in [brackets].

## Project name

Daily Sprouts

## Tagline (one line)

One Sprouts board a day for all of Reddit. Draw vines, beat the computer,
compare with the subreddit.

## Links

- App listing: https://developers.reddit.com/apps/daily-sprouts
- Test subreddit: https://www.reddit.com/r/daily_sprouts_dev/ (private;
  u/devvit-dev-bot is a moderator so Reddit admins can join)
- Demo post: [paste the post URL from the playtest]
- Source: https://github.com/dschell3/daily-sprouts
- Original game this was ported from: https://github.com/dschell3/sprouts
  (and https://dschell3.github.io/sprouts/)
- Video: [optional, under one minute, YouTube or Vimeo]

## Category

Best Ported Daily Game (an existing game, significantly updated for Reddit).

## Project story (the "About the project" field, Markdown)

## Inspiration

A math professor at Sacramento State asked me for a browser version of Sprouts for her classes. Sprouts is the pencil-and-paper game John Conway and Michael Paterson invented in 1967: a few dots, draw curves between them, every curve grows a new dot, and the player who can't move loses. It looks like doodling and turns into graph theory and topology fast. She wanted it mainly for a graduate topology course, which is why it plays on a torus and a Klein bottle as well as on a flat square, and it gets used for small in-class competitions too.

That version is a single web page, two players passing one phone back and forth. When I saw the Game of the Day hackathon I thought Sprouts was a natural daily: a board is small, a game takes a couple of minutes, and the same board for everyone makes the results worth comparing. So I ported it to Reddit.

## What it does

Every day at midnight UTC there is a new board, Daily Sprouts #N. The date picks the surface (square, torus or Klein bottle) and the number of seeds, so everyone on Reddit gets the same garden. You play it solo against a simple computer opponent, drawing vines with a finger or a mouse. When the game ends the post tells you how the subreddit is doing: how many Redditors finished today's board and how many beat the computer. It keeps your streak of days played, and a "Share my result" button posts your result as a comment under your own name. After the daily game, "Keep playing" opens free play: any surface, any seed count, against the computer or a friend on the same screen. On torus days a card under the board shows the garden wrapped onto a 3D donut, every vine where it is on the board, so you can see why a vine that goes off one edge comes back on the other.

## How I built it

Devvit Web, plain TypeScript, no framework. The original game logic moved into a module unchanged. The in-feed splash shows the day number, the seeds and the subreddit's numbers; the Play button opens the expanded view with the game. A small Node server has four routes: today's board, the stats, a result and a share. Redis holds the per-day numbers, the streaks and the id of the pinned prompt comment. The daily board is a pure function of the UTC date, so it is unit-tested. The stats store and the Reddit comment call sit behind small interfaces, so the server routes are tested with in-memory fakes. A Playwright suite drives real mouse strokes through the board, plays the computer against itself on every surface, checks the daily page with a stubbed server, and simulates midnight with a fake clock.

## Challenges

The computer opponent. A daily game needs to be playable alone, and the original had no opponent at all. The game already had a region analysis that decides when a game is over, built on a pixel raster of the vines. I reused it: the computer picks a random open region, finds a path through the free space with a breadth-first search, and then draws that path through the same stroke pipeline a finger uses. So it can't make an illegal move, and it works across the seams of a torus or a Klein bottle. Getting it to draw vines that pass the game's own clearance rules took several rounds: keeping a margin from walls, leaving a seed at an angle that doesn't overlap its existing vines, and rounding the grid path off so the vines don't look like circuit traces. In a cramped late game it can still fail to find room; then it concedes.

Reddit's rules for commenting on a user's behalf were a second one. Score comments have to be the player's explicit choice, posted as the player, and score-only comments have to reply to one pinned prompt rather than pile up at the top level. The app creates and pins that prompt itself the first time someone shares.

## Accomplishments

The whole daily loop works end to end in a real post: board, computer, shared stats, streaks, and a comment under your own username. The original game logic didn't change, and its gameplay test suite still passes alongside the new tests.

## What I learned

Devvit Web, from zero: how an interactive post is split into an in-feed view and an expanded view, how the client talks to the server, what Redis gives you, and why Reddit gates actions taken on a user's behalf. And that a random opponent that merely obeys the rules is already good enough to make a daily game feel like a game.

## What's next

Let the computer play Brussels Sprouts, the original's second game, so it can join the daily rotation. A smarter opponent for small boards. And, if the subreddit wants it, a weekly board on a surface nobody has played before.

## Description (older draft, reuse what you like)

### What it is

Sprouts is a pencil-and-paper game invented by John Conway and Michael
Paterson in 1967. You start with a few seeds. On your turn you draw a vine
from one seed to another, or loop it back to the same seed, and a new seed
sprouts in the middle of the vine. Vines can't cross, and a seed can hold at
most three vines. If you can't draw a vine on your turn, you lose.

I built a browser version of it for a math class at Sacramento State. It
plays on a flat square, on a torus (the edges wrap around) and on a Klein
bottle (one pair of edges wraps with a flip). Daily Sprouts is that game
ported to Reddit as a daily game.

### How a day works

Every day at midnight UTC a new board arrives: Daily Sprouts #N. The date
picks the surface and the number of seeds, so everyone on Reddit gets the
same garden. The post shows the day number, the board, and a countdown to
the next one.

You play solo against a computer opponent. It draws random legal vines. It
isn't clever, but it plays by the rules on every surface, seams included,
and it is enough to make you think. Your first finished game of the day
counts. Play again as often as you like.

After the game the post tells you how the subreddit is doing: "12 Redditors
have played today. 7 beat the computer." It also keeps your streak: days in
a row with a finished game. And you can tap "Share my result" to post your
result as a comment on the post, under your own name, with a note if you
want.

### How to play (in the post)

1. Tap Play. The game opens full screen.
2. Drag a vine from one seed to another with a finger or a mouse. The vine
   finishes by itself when it reaches a seed. Loops are allowed.
3. The green pips in a seed show how many vines it can still take.
4. On torus and Klein bottle days, drag to the edge. The vine stops and
   waits. A pulsing ring shows where it comes back in. Touch the ring to
   keep drawing.
5. The game spots the end and names the winner. Or switch to Challenge mode,
   where you tap "I'm stuck" when you think there is no move and the game
   checks your claim.

The rules and the surface notes sit right under the board, open, so nobody
has to hunt for them.

### What was significantly updated for the hackathon

The original is a single `index.html`, two players on one screen, no server,
no daily anything. Everything below was built between Dec 5 and Dec 8, 2026.

- Ported to Devvit Web: a TypeScript client, a Node server, Reddit's Bare
  template. The game runs inside an interactive post with an in-feed splash
  and an expanded full-screen view. Mouse and touch.
- The daily loop. A pure function of the UTC date picks the surface and the
  seed count. One shared board, a day number, a countdown.
- A computer opponent, so the daily board can be played solo. It picks a
  random open region from the game's own end-of-game analysis, finds a path
  through the free space with a breadth-first search, and draws it through
  the same stroke pipeline a finger uses. So it can't make an illegal move.
  Works on all three surfaces, including vines across a seam.
- Shared daily stats in Redis: Redditors who finished the board, how many
  beat the computer. Only a Redditor's first game of the day counts.
- Per-user streaks, with the best run.
- "Share my result": a comment on the post on the Redditor's behalf,
  following Reddit's user-action rules and its game-score comment guidance
  (explicit tap, score-only comments under one pinned prompt, a note makes
  it a top-level comment).
- A 3D view of the torus (three.js): a read-only mirror of the board on a
  donut, updated after every move, loaded only when its card is open. The
  Klein bottle gets a short note and diagram instead, since it cannot be
  built in 3D without passing through itself.
- How-to-play rewritten for solo play, plus notes for the wrapped surfaces,
  shown open on the daily board.
- A README for the Reddit version.

### How it was built

Devvit Web, plain TypeScript, no framework. The original game logic moved
into a module unchanged. The server has four routes: today's board, the
stats, a result, a share. Redis holds the per-day numbers, the streaks and
the pinned prompt comment id. Unit tests cover the daily function, the
stats store and routes with an in-memory Redis, the share flow with a fake
Reddit, and the sentences the game shows. A Playwright suite drives real
mouse strokes through the board, plays the computer against itself on every
surface, and checks the daily page with a stubbed server.

[If Devpost asks about AI tools: say what you want here. The README says
"made for the hackathon with coding assistance."]

### What I learned

[Your words. Ideas: first time with Devvit; the difference between the
in-feed splash and the expanded view; user actions and why Reddit gates
them; getting a random opponent to draw vines that obey the drawing rules
was harder than the rules themselves.]

### What's next

- Let the computer play Brussels Sprouts, the original's second game, so it
  can join the daily rotation.
- A smarter opponent for small boards.
- A free-play mode inside the post, any surface and seed count, for people
  who finished today's board.
