import type {StatsRsp} from './api.ts'

const plural = (k: number, one: string, many: string): string =>
  `${k} ${k === 1 ? one : many}`

/**
 * The shared-stats lines shown when a daily game ends. `justPlayed` is the game that just
 * finished, if it was this Redditor's first of the day it is also `stats.you`.
 */
export function statsText(
  stats: StatsRsp,
  justPlayed: {winner: 1 | 2; moves: number},
): string[] {
  const lines: string[] = []
  const you = stats.you
  if (
    you &&
    (you.winner !== justPlayed.winner || you.moves !== justPlayed.moves)
  ) {
    lines.push(
      you.winner === 1
        ? `Your first game today counted: you won in ${plural(you.moves, 'move', 'moves')}.`
        : 'Your first game today counted: the computer won that one.',
    )
  }
  lines.push(playersText(stats))
  return lines
}

/** One line for the splash and the win box: how the subreddit is doing today. */
export function playersText(stats: StatsRsp): string {
  if (stats.players === 0)
    return 'Nobody has finished today’s board yet. Be the first!'
  if (stats.players === 1)
    return stats.wins === 1
      ? 'One Redditor has played today and beat the computer.'
      : 'One Redditor has played today. The computer won.'
  return `${stats.players} Redditors have played today. ${
    stats.wins === 0
      ? 'None have beaten the computer yet.'
      : stats.wins === stats.players
        ? 'All of them beat the computer.'
        : `${stats.wins} beat the computer.`
  }`
}
