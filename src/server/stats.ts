import type {Result, StatsRsp} from '../shared/api.ts'

/**
 * The few Redis calls the stats need. `redis` from `@devvit/web/server` satisfies it; the
 * tests pass an in-memory fake.
 */
export type Store = {
  get(key: string): Promise<string | undefined>
  set(
    key: string,
    value: string,
    options?: {nx?: boolean; expiration?: Date},
  ): Promise<string>
  hIncrBy(key: string, field: string, value: number): Promise<number>
  hGetAll(key: string): Promise<Record<string, string>>
  expire(key: string, seconds: number): Promise<void>
}

/** Keep a day's stats for a week. Nobody looks at older boards. */
const KEEP_SECONDS = 7 * 24 * 3600

const dayKey = (day: number): string => `stats:${day}`
const userKey = (day: number, userId: string): string =>
  `result:${day}:${userId}`

/**
 * Record a finished game. Only a Redditor's first game of the day counts, so "7 of 12
 * players beat the computer" means players, not retries. Returns the day's stats and the
 * result that stands for this user.
 */
export async function recordResult(
  store: Store,
  day: number,
  userId: string | undefined,
  result: Result,
): Promise<StatsRsp> {
  if (userId) {
    const key = userKey(day, userId)
    const expiration = new Date(Date.now() + KEEP_SECONDS * 1000)
    const set = await store.set(key, JSON.stringify(result), {
      nx: true,
      expiration,
    })
    // Redis answers OK when it set the key, and nothing when NX stopped it.
    if (set === 'OK') {
      await store.hIncrBy(dayKey(day), 'players', 1)
      if (result.winner === 1) await store.hIncrBy(dayKey(day), 'wins', 1)
      await store.expire(dayKey(day), KEEP_SECONDS)
    }
  }
  return readStats(store, day, userId)
}

/** The day's stats and, if known, this user's first result of the day. */
export async function readStats(
  store: Store,
  day: number,
  userId: string | undefined,
): Promise<StatsRsp> {
  const hash = await store.hGetAll(dayKey(day))
  const you = userId ? await store.get(userKey(day, userId)) : undefined
  return {
    day,
    players: Number(hash.players ?? 0),
    wins: Number(hash.wins ?? 0),
    you: you ? (JSON.parse(you) as Result) : null,
  }
}

/** Only accept results for today's board or yesterday's (a game finished after midnight). */
export function isRecentDay(day: number, today: number): boolean {
  return Number.isInteger(day) && (day === today || day === today - 1)
}

/** True for a well-formed result from the client. */
export function isResult(v: unknown): v is Result {
  if (!v || typeof v !== 'object') return false
  const r = v as {[k: string]: unknown}
  return (
    (r.winner === 1 || r.winner === 2) &&
    typeof r.moves === 'number' &&
    Number.isInteger(r.moves) &&
    r.moves >= 0 &&
    r.moves <= 100
  )
}
