import assert from 'node:assert/strict'
import {test} from 'node:test'
import {
  BRUSSELS_DAYS,
  dateOfDay,
  dayNumber,
  getDailyBoard,
  LAUNCH_DATE_UTC,
  nextBoardAt,
} from './daily.ts'

const utc = (s: string) => new Date(`${s}Z`)

test('launch day is #1 and the day changes at UTC midnight', () => {
  assert.equal(dayNumber(utc(`${LAUNCH_DATE_UTC}T00:00:00`)), 1)
  assert.equal(dayNumber(utc(`${LAUNCH_DATE_UTC}T23:59:59`)), 1)
  assert.equal(dayNumber(utc('2026-12-07T00:00:00')), 2)
  assert.equal(dayNumber(utc('2026-12-08T18:00:00')), 3)
  assert.equal(dayNumber(utc('2026-12-05T12:00:00')), 0)
})

test('same day gives the same board, whatever the time', () => {
  const a = getDailyBoard(utc('2026-12-20T00:00:01'))
  const b = getDailyBoard(utc('2026-12-20T23:59:59'))
  assert.deepEqual(a, b)
  assert.equal(a.date, '2026-12-20')
  assert.notDeepEqual(a, getDailyBoard(utc('2026-12-21T12:00:00')))
})

test('boards stay inside the agreed ranges', () => {
  for (let d = 0; d < 400; d++) {
    const b = getDailyBoard(new Date(Date.UTC(2026, 11, 6 + d)))
    assert.equal(b.day, d + 1)
    assert.ok(['square', 'torus', 'klein'].includes(b.surface), b.surface)
    if (b.variant === 'brussels') assert.ok(b.n >= 2 && b.n <= 3, `${b.n}`)
    else assert.ok(b.n >= 3 && b.n <= 6, `${b.n}`)
  }
})

test('a month covers every surface and every seed count', () => {
  const seen = {surface: new Set(), n: new Set(), variant: new Set()}
  for (let d = 0; d < 31; d++) {
    const b = getDailyBoard(new Date(Date.UTC(2026, 11, 6 + d)))
    seen.surface.add(b.surface)
    seen.variant.add(b.variant)
    if (b.variant === 'sprouts') seen.n.add(b.n)
  }
  assert.equal(seen.surface.size, 3)
  assert.equal(seen.variant.size, BRUSSELS_DAYS ? 2 : 1)
  assert.equal(seen.n.size, 4)
})

test('the first three days show three different surfaces', () => {
  const s = [1, 2, 3].map(
    d => getDailyBoard(new Date(Date.UTC(2026, 11, 5 + d))).surface,
  )
  assert.equal(new Set(s).size, 3, s.join(','))
})

test('next board is the following UTC midnight', () => {
  assert.equal(
    nextBoardAt(utc('2026-12-08T18:00:00')).toISOString(),
    '2026-12-09T00:00:00.000Z',
  )
})

test('dateOfDay is the inverse of dayNumber', () => {
  assert.equal(dateOfDay(1).toISOString(), `${LAUNCH_DATE_UTC}T00:00:00.000Z`)
  for (const day of [1, 2, 3, 30, 400]) {
    assert.equal(dayNumber(dateOfDay(day)), day)
    assert.equal(getDailyBoard(dateOfDay(day)).day, day)
  }
})
