import assert from 'node:assert/strict'
import {test} from 'node:test'
import {playersText, statsText, streakText} from './statsText.ts'

test('players line', () => {
  assert.match(
    playersText({day: 1, players: 0, wins: 0, you: null, streak: null}),
    /Be the first/,
  )
  assert.match(
    playersText({day: 1, players: 1, wins: 1, you: null, streak: null}),
    /^One Redditor .* beat/,
  )
  assert.match(
    playersText({day: 1, players: 1, wins: 0, you: null, streak: null}),
    /computer won/,
  )
  assert.equal(
    playersText({day: 1, players: 12, wins: 7, you: null, streak: null}),
    '12 Redditors have played today. 7 beat the computer.',
  )
  assert.match(
    playersText({day: 1, players: 3, wins: 0, you: null, streak: null}),
    /None have/,
  )
  assert.match(
    playersText({day: 1, players: 3, wins: 3, you: null, streak: null}),
    /All of them/,
  )
})

test('a retry says which game counted', () => {
  const first = {winner: 1 as const, moves: 7}
  const stats = {day: 1, players: 2, wins: 1, you: first, streak: null}
  assert.equal(statsText(stats, first).length, 1)
  const lines = statsText(stats, {winner: 2, moves: 8})
  assert.equal(lines.length, 2)
  assert.match(lines[0] ?? '', /first game today counted: you won in 7 moves/)
  assert.match(
    statsText({...stats, you: {winner: 2, moves: 9}}, first)[0] ?? '',
    /computer won that one/,
  )
})

test('streak line', () => {
  const won = {winner: 1 as const, moves: 7}
  const base = {day: 3, players: 2, wins: 1}
  assert.equal(streakText({...base, you: won, streak: null}), '')
  assert.equal(streakText({...base, you: won, streak: {days: 0, best: 4}}), '')
  assert.match(
    streakText({...base, you: won, streak: {days: 1, best: 1}}),
    /^Day 1 of your streak/,
  )
  assert.match(
    streakText({...base, you: won, streak: {days: 1, best: 4}}),
    /new streak. Your best is 4 days/,
  )
  assert.equal(
    streakText({...base, you: won, streak: {days: 3, best: 3}}),
    'You have played 3 days in a row. That is your best.',
  )
  assert.equal(
    streakText({...base, you: won, streak: {days: 3, best: 5}}),
    'You have played 3 days in a row. Your best is 5.',
  )
  // Before playing today (the splash): the run from yesterday is still alive.
  assert.equal(
    streakText({...base, you: null, streak: {days: 2, best: 2}}),
    'Your streak is 2 days. Play today to keep it going.',
  )
  assert.equal(
    statsText({...base, you: won, streak: {days: 2, best: 2}}, won).length,
    2,
  )
})
