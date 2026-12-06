import assert from 'node:assert/strict'
import {test} from 'node:test'
import {getDailyBoard} from './daily.ts'
import {shareText} from './shareText.ts'

test('share text', () => {
  const board = getDailyBoard(new Date('2026-12-08T12:00:00Z'))
  assert.equal(
    shareText(board, {winner: 1, moves: 7}, {days: 3, best: 5}),
    'Daily Sprouts #3 (Torus · 3 seeds): I beat the computer in 7 moves. 3 days in a row.',
  )
  assert.equal(
    shareText(board, {winner: 2, moves: 8}, {days: 1, best: 1}),
    'Daily Sprouts #3 (Torus · 3 seeds): The computer beat me in 8 moves.',
  )
  assert.match(shareText(board, {winner: 2, moves: 1}, null), /in 1 move\./)
})
