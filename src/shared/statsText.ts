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
  const streak = streakText(stats)
  if (streak) lines.push(streak)
  return lines
}

/** The streak line, or '' when there is nothing to say (not logged in, or no run alive). */
export function streakText(stats: StatsRsp): string {
  const s = stats.streak
  if (!s || s.days === 0) return ''
  if (!stats.you)
    return `Your streak is ${plural(s.days, 'day', 'days')}. Play today to keep it going.`
  if (s.days === 1)
    return s.best > 1
      ? `Day 1 of a new streak. Your best is ${s.best} days.`
      : 'Day 1 of your streak. Come back tomorrow to keep it going.'
  return `You have played ${s.days} days in a row.${
    s.best > s.days ? ` Your best is ${s.best}.` : ' That is your best.'
  }`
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
