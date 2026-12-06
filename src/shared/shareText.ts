import type {Result, Streak} from './api.ts'
import {type DailyBoard, describeBoard} from './daily.ts'

/** The comment a Redditor posts with "Share my result". Short, so it reads well in a thread. */
export function shareText(
  board: DailyBoard,
  result: Result,
  streak: Streak | null,
): string {
  const moves = `${result.moves} ${result.moves === 1 ? 'move' : 'moves'}`
  const how =
    result.winner === 1
      ? `I beat the computer in ${moves}.`
      : `The computer beat me in ${moves}.`
  const run = streak && streak.days > 1 ? ` ${streak.days} days in a row.` : ''
  return `Daily Sprouts #${board.day} (${describeBoard(board)}): ${how}${run}`
}
