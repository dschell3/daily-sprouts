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

## Description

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
