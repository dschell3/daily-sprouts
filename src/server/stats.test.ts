import assert from 'node:assert/strict'
import {test} from 'node:test'
import {
  isRecentDay,
  isResult,
  readStats,
  recordResult,
  type Store,
} from './stats.ts'

/** In-memory stand-in for Redis with the few calls the stats use. */
export function fakeStore(): Store & {data: Map<string, unknown>} {
  const data = new Map<string, unknown>()
  return {
    data,
    async get(key) {
      return data.get(key) as string | undefined
    },
    async set(key, value, options) {
      if (options?.nx && data.has(key)) return ''
      data.set(key, value)
      return 'OK'
    },
    async hIncrBy(key, field, value) {
      const hash = (data.get(key) ?? {}) as Record<string, string>
      hash[field] = String(Number(hash[field] ?? 0) + value)
      data.set(key, hash)
      return Number(hash[field])
    },
    async hSet(key, fieldValues) {
      const hash = (data.get(key) ?? {}) as Record<string, string>
      Object.assign(hash, fieldValues)
      data.set(key, hash)
      return Object.keys(fieldValues).length
    },
    async hGetAll(key) {
      return {...((data.get(key) ?? {}) as Record<string, string>)}
    },
    async expire() {},
    async del(...keys) {
      for (const k of keys) data.delete(k)
    },
  }
}

test('first result per user counts; a retry does not', async () => {
  const store = fakeStore()
  const one = {days: 1, best: 1}
  let s = await recordResult(store, 3, 't2_a', {winner: 1, moves: 7})
  assert.deepEqual(s, {
    day: 3,
    players: 1,
    wins: 1,
    you: {winner: 1, moves: 7},
    streak: one,
  })
  s = await recordResult(store, 3, 't2_a', {winner: 2, moves: 8})
  assert.deepEqual(s, {
    day: 3,
    players: 1,
    wins: 1,
    you: {winner: 1, moves: 7},
    streak: one,
  })
  s = await recordResult(store, 3, 't2_b', {winner: 2, moves: 8})
  assert.deepEqual(s, {
    day: 3,
    players: 2,
    wins: 1,
    you: {winner: 2, moves: 8},
    streak: one,
  })
})

test('streak: days in a row, win or lose; a gap resets it; best is kept', async () => {
  const store = fakeStore()
  const streak = async (day: number) =>
    (await readStats(store, day, 't2_a')).streak
  await recordResult(store, 1, 't2_a', {winner: 1, moves: 7})
  await recordResult(store, 2, 't2_a', {winner: 2, moves: 7})
  await recordResult(store, 3, 't2_a', {winner: 1, moves: 7})
  assert.deepEqual(await streak(3), {days: 3, best: 3})
  // Not played on day 4 yet: the run is still alive.
  assert.deepEqual(await streak(4), {days: 3, best: 3})
  // Day 5 without a game on day 4: the run is over.
  assert.deepEqual(await streak(5), {days: 0, best: 3})
  await recordResult(store, 5, 't2_a', {winner: 1, moves: 7})
  assert.deepEqual(await streak(5), {days: 1, best: 3})
  // A late result for yesterday's board doesn't move the streak backwards.
  await recordResult(store, 4, 't2_a', {winner: 1, moves: 7})
  assert.deepEqual(await streak(5), {days: 1, best: 3})
  // Someone else, anonymous: no streak.
  assert.equal((await readStats(store, 5, undefined)).streak, null)
})

test('days are kept apart; an anonymous result is not counted', async () => {
  const store = fakeStore()
  await recordResult(store, 3, 't2_a', {winner: 1, moves: 7})
  const s = await recordResult(store, 4, undefined, {winner: 1, moves: 7})
  assert.deepEqual(s, {day: 4, players: 0, wins: 0, you: null, streak: null})
})

test('validation', () => {
  assert.ok(isRecentDay(3, 3))
  assert.ok(isRecentDay(2, 3))
  assert.ok(!isRecentDay(4, 3))
  assert.ok(!isRecentDay(1, 3))
  assert.ok(!isRecentDay(2.5, 3))
  assert.ok(isResult({winner: 1, moves: 7}))
  assert.ok(isResult({winner: 2, moves: 0}))
  assert.ok(!isResult({winner: 3, moves: 7}))
  assert.ok(!isResult({winner: 1, moves: -1}))
  assert.ok(!isResult({winner: 1, moves: '7'}))
  assert.ok(!isResult(null))
})
