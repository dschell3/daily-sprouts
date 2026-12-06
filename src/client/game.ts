import {countdownText, describeBoard} from '../shared/daily.ts'
import {fetchDaily} from './fetch.ts'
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
  const game = initSprouts({fixedBoard: true, opponent})
  const board = await fetchDaily()
  game.setup({variant: board.variant, surface: board.surface, n: board.n})

  $('title').textContent = `Daily Sprouts #${board.day}`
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
