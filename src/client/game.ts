import {countdownText, describeBoard} from '../shared/daily.ts'
import {statsText} from '../shared/statsText.ts'
import {fetchDaily, postResult} from './fetch.ts'
import {initSprouts} from './sprouts.js'

// `game.html?free` is free play: every surface and seed count, as in the original game,
// two players on one screen. Add `&cpu` to play the computer. Without `free`, the page is
// today's Daily Sprouts board against the computer.
const params = new URLSearchParams(location.search)
const free = params.has('free')
const opponent = !free || params.has('cpu') ? 'computer' : undefined

const $ = (id: string): HTMLElement => {
  const el = document.getElementById(id)
  if (!el) throw new Error(`missing #${id}`)
  return el
}

async function daily(): Promise<void> {
  document.body.dataset.daily = '1'
  const stats = $('stats')
  let day = 0
  // When a game ends, record it and show how the subreddit is doing today. Only this
  // Redditor's first game of the day counts (the server sees to that).
  const onEnd = async (end: {winner: 1 | 2; moves: number}): Promise<void> => {
    if (!day) return
    const rsp = await postResult({day, winner: end.winner, moves: end.moves})
    if (!rsp) return
    stats.replaceChildren(
      ...statsText(rsp, end).map(text => {
        const p = document.createElement('p')
        p.textContent = text
        return p
      }),
    )
    stats.hidden = false
  }
  const game = initSprouts({
    fixedBoard: true,
    opponent,
    onEnd: end => void onEnd(end),
  })
  $('btnNew').addEventListener('click', () => {
    stats.hidden = true
  })
  const board = await fetchDaily()
  day = board.day
  game.setup({variant: board.variant, surface: board.surface, n: board.n})

  $('title').textContent = `Daily Sprouts #${board.day}`
  // Judges and first-timers should see the rules without hunting: open them, and on a
  // wrapped surface open the seam notes too.
  ;($('howSprouts') as HTMLDetailsElement).open = true
  const howSurface = $('howSurface') as HTMLDetailsElement
  howSurface.hidden = board.surface === 'square'
  howSurface.open = !howSurface.hidden
  $('sub').textContent = describeBoard(board)
  // Count down from the server's clock, so a wrong device clock doesn't matter.
  const skew = Date.parse(board.now) - Date.now()
  const nextAt = new Date(board.nextAt)
  const tick = (): void => {
    const left = countdownText(nextAt, new Date(Date.now() + skew))
    $('switch').textContent =
      left === 'a moment'
        ? 'A new board is ready. Reload to play it.'
        : `Next board in ${left}. Same board for everyone today.`
  }
  tick()
  setInterval(tick, 30000)
}

if (free) initSprouts({opponent})
else void daily()
