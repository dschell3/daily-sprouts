import {navigateTo} from '@devvit/web/client'
import {countdownText, describeBoard} from '../shared/daily.ts'
import {statsText} from '../shared/statsText.ts'
import {fetchDaily, postResult, postShare} from './fetch.ts'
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
    // Logged in with a recorded result: offer to comment it, as a separate choice.
    if (rsp.you && !shared) stats.append(shareForm())
    stats.hidden = false
  }
  let shared = false
  const shareForm = (): HTMLFormElement => {
    const form = document.createElement('form')
    form.className = 'share'
    form.innerHTML = `
      <input id="shareNote" type="text" maxlength="280" placeholder="Add a note (optional)" aria-label="Note for your comment">
      <button class="btn" type="submit" id="btnShare">Share my result</button>
      <p class="share-msg" id="shareMsg" aria-live="polite"></p>`
    const note = form.querySelector('input') as HTMLInputElement
    const btn = form.querySelector('button') as HTMLButtonElement
    const msg = form.querySelector('p') as HTMLParagraphElement
    form.addEventListener('submit', async ev => {
      ev.preventDefault()
      btn.disabled = true
      msg.textContent = 'Posting\u2026'
      const rsp = await postShare({day, note: note.value.trim()})
      if (rsp.ok) {
        shared = true
        note.hidden = true
        btn.hidden = true
        msg.textContent = 'Posted in the comments. '
        const view = document.createElement('button')
        view.type = 'button'
        view.className = 'quiet inline'
        view.textContent = 'View it'
        view.addEventListener('click', () => navigateTo(rsp.url))
        msg.append(view)
      } else {
        msg.textContent = rsp.error
        btn.disabled = false
      }
    })
    return form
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
