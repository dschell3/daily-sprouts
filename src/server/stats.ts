import type {Result, StatsRsp, Streak} from '../shared/api.ts'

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
  hSet(key: string, fieldValues: Record<string, string>): Promise<number>
  hGetAll(key: string): Promise<Record<string, string>>
  expire(key: string, seconds: number): Promise<void>
  del(...keys: string[]): Promise<void>
}

/** Keep a day's stats for a week. Nobody looks at older boards. */
const KEEP_SECONDS = 7 * 24 * 3600
/** A streak that nobody extends for two months is gone anyway. */
const STREAK_KEEP_SECONDS = 60 * 24 * 3600

const dayKey = (day: number): string => `stats:${day}`
const userKey = (day: number, userId: string): string =>
  `result:${day}:${userId}`
const streakKey = (userId: string): string => `streak:${userId}`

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
      await extendStreak(store, day, userId)
    }
  }
  return readStats(store, day, userId)
}

/**
 * A streak counts days in a row with a finished game, win or lose. Called once per user
 * and day, when their first game is recorded. A result for yesterday's board that comes
 * in after today's is ignored, so a streak never goes backwards.
 */
async function extendStreak(
  store: Store,
  day: number,
  userId: string,
): Promise<void> {
  const key = streakKey(userId)
  const h = await store.hGetAll(key)
  const last = Number(h.last ?? 0)
  if (last >= day) return
  const days = last === day - 1 ? Number(h.days ?? 0) + 1 : 1
  const best = Math.max(days, Number(h.best ?? 0))
  await store.hSet(key, {
    days: String(days),
    best: String(best),
    last: String(day),
  })
  await store.expire(key, STREAK_KEEP_SECONDS)
}

/** The streak as seen on `day`: alive if the last game was on that day or the day before. */
export async function readStreak(
  store: Store,
  day: number,
  userId: string,
): Promise<Streak> {
  const h = await store.hGetAll(streakKey(userId))
  const last = Number(h.last ?? 0)
  const alive = last === day || last === day - 1
  return {days: alive ? Number(h.days ?? 0) : 0, best: Number(h.best ?? 0)}
}

/** This user's first result of the day, if any. */
export async function readResult(
  store: Store,
  day: number,
  userId: string,
): Promise<Result | null> {
  const you = await store.get(userKey(day, userId))
  return you ? (JSON.parse(you) as Result) : null
}

/** The day's stats and, if known, this user's first result of the day. */
export async function readStats(
  store: Store,
  day: number,
  userId: string | undefined,
): Promise<StatsRsp> {
  const hash = await store.hGetAll(dayKey(day))
  return {
    day,
    players: Number(hash.players ?? 0),
    wins: Number(hash.wins ?? 0),
    you: userId ? await readResult(store, day, userId) : null,
    streak: userId ? await readStreak(store, day, userId) : null,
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
