// The daily board. One board per UTC day, the same for everyone, picked by a pure function
// of the date so the client and the server always agree and nothing has to be stored.

export type Surface = 'square' | 'torus' | 'klein'
export type Variant = 'sprouts' | 'brussels'

export type DailyBoard = {
  /** Daily Sprouts #day. Day 1 is LAUNCH_DATE_UTC. */
  day: number
  /** The UTC date as YYYY-MM-DD. Used as the key for that day's stats. */
  date: string
  variant: Variant
  surface: Surface
  /** Seeds (Sprouts) or crosses (Brussels Sprouts). */
  n: number
}

/** Daily Sprouts #1. */
export const LAUNCH_DATE_UTC = '2026-12-06'

const DAY_MS = 24 * 60 * 60 * 1000

/** Start of the UTC day that holds `date`. */
export function utcDayStart(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  )
}

/** When the next board arrives: the next UTC midnight after `date`. */
export function nextBoardAt(date: Date): Date {
  return new Date(utcDayStart(date).getTime() + DAY_MS)
}

export function dateKey(date: Date): string {
  return utcDayStart(date).toISOString().slice(0, 10)
}

/** Days since launch, counting launch day as 1. Before launch the number is 0 or negative. */
/** The UTC start of Daily Sprouts #day. The inverse of dayNumber. */
export function dateOfDay(day: number): Date {
  return new Date(
    Date.parse(`${LAUNCH_DATE_UTC}T00:00:00Z`) + (day - 1) * 86400000,
  )
}

export function dayNumber(date: Date): number {
  const launch = Date.parse(`${LAUNCH_DATE_UTC}T00:00:00Z`)
  return Math.floor((utcDayStart(date).getTime() - launch) / DAY_MS) + 1
}

// A small integer hash (a step of the mulberry32 generator), so neighbouring days get
// unrelated boards. Deterministic across platforms: only 32-bit integer math.
function mix(seed: number): number {
  let t = (seed + 0x6d2b79f5) | 0
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return (t ^ (t >>> 14)) >>> 0
}

// Changing the salt reshuffles every day's board at once. Chosen so the first days after
// launch show all three surfaces.
const SALT = 7

/** Brussels Sprouts days are off until the computer opponent can play that variant. */
export const BRUSSELS_DAYS = false

export function getDailyBoard(date: Date): DailyBoard {
  const day = dayNumber(date)
  const h = mix(day * 1000 + SALT)
  // About one day in five is Brussels Sprouts. Its games are longer (5n - 2 moves on the
  // square), so it gets 2 or 3 crosses; Sprouts gets 3 to 6 seeds. Off until the computer
  // opponent can play it.
  const brussels = BRUSSELS_DAYS && h % 5 === 0
  const variant: Variant = brussels ? 'brussels' : 'sprouts'
  const n = brussels ? 2 + ((h >>> 3) % 2) : 3 + ((h >>> 3) % 4)
  const surfaces: Surface[] = ['square', 'torus', 'klein']
  const surface = surfaces[(h >>> 8) % 3] as Surface
  return {day, date: dateKey(date), variant, surface, n}
}

export const SURFACE_NAMES: {[s in Surface]: string} = {
  square: 'Square',
  torus: 'Torus',
  klein: 'Klein bottle',
}

/** "Torus · 4 seeds" or "Brussels Sprouts · Klein bottle · 2 crosses". */
export function describeBoard(b: DailyBoard): string {
  const parts = []
  if (b.variant === 'brussels') parts.push('Brussels Sprouts')
  parts.push(SURFACE_NAMES[b.surface])
  const unit =
    b.variant === 'brussels'
      ? b.n === 1
        ? 'cross'
        : 'crosses'
      : b.n === 1
        ? 'seed'
        : 'seeds'
  parts.push(`${b.n} ${unit}`)
  return parts.join(' · ')
}

/** "9h 12m" until `nextAt`, or "a moment" once it has passed. */
export function countdownText(nextAt: Date, now: Date): string {
  const ms = nextAt.getTime() - now.getTime()
  if (ms <= 0) return 'a moment'
  const mins = Math.ceil(ms / 60000)
  const h = Math.floor(mins / 60)
  const m = mins % 60
  if (h === 0) return `${m}m`
  return `${h}h ${m}m`
}
