import assert from 'node:assert/strict'
import {test} from 'node:test'
import {playersText, statsText} from './statsText.ts'

test('players line', () => {
  assert.match(
    playersText({day: 1, players: 0, wins: 0, you: null}),
    /Be the first/,
  )
  assert.match(
    playersText({day: 1, players: 1, wins: 1, you: null}),
    /^One Redditor .* beat/,
  )
  assert.match(
    playersText({day: 1, players: 1, wins: 0, you: null}),
    /computer won/,
  )
  assert.equal(
    playersText({day: 1, players: 12, wins: 7, you: null}),
    '12 Redditors have played today. 7 beat the computer.',
  )
  assert.match(
    playersText({day: 1, players: 3, wins: 0, you: null}),
    /None have/,
  )
  assert.match(
    playersText({day: 1, players: 3, wins: 3, you: null}),
    /All of them/,
  )
})

test('a retry says which game counted', () => {
  const first = {winner: 1 as const, moves: 7}
  const stats = {day: 1, players: 2, wins: 1, you: first}
  assert.equal(statsText(stats, first).length, 1)
  const lines = statsText(stats, {winner: 2, moves: 8})
  assert.equal(lines.length, 2)
  assert.match(lines[0] ?? '', /first game today counted: you won in 7 moves/)
  assert.match(
    statsText({...stats, you: {winner: 2, moves: 9}}, first)[0] ?? '',
    /computer won that one/,
  )
})
