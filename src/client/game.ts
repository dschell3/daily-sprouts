import {navigateTo} from '@devvit/web/client'
import type {DailyRsp} from '../shared/api.ts'
import {countdownText, describeBoard} from '../shared/daily.ts'
import {statsText} from '../shared/statsText.ts'
import {fetchDaily, postResult, postShare} from './fetch.ts'
import {initSprouts} from './sprouts.js'
import {initSurfaceViews} from './surfaceViews.ts'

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
  const views = initSurfaceViews()
  const stats = $('stats')
  let day = 0
  // When a game ends, record it and show how the subreddit is doing today. Only this
  // Redditor's first game of the day counts (the server sees to that).
  const onEnd = async (end: {winner: 1 | 2; moves: number}): Promise<void> => {
    const endDay = day // the board this game was played on, even if the day flips now
    renderModeSwitch()
    if (!endDay || freePlay) return
    const rsp = await postResult({
      day: endDay,
      winner: end.winner,
      moves: end.moves,
    })
    if (!rsp) return
    stats.replaceChildren(
      ...statsText(rsp, end).map(text => {
        const p = document.createElement('p')
        p.textContent = text
        return p
      }),
    )
    // Logged in with a recorded result: offer to comment it, as a separate choice.
    if (rsp.you && !shared) stats.append(shareForm(endDay))
    stats.hidden = false
  }
  let shared = false
  const shareForm = (shareDay: number): HTMLFormElement => {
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
      const rsp = await postShare({day: shareDay, note: note.value.trim()})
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
    onChange: views.update,
    onEnd: end => void onEnd(end),
    onKeepPlaying: () => toFree(),
  })
  $('btnNew').addEventListener('click', () => {
    stats.hidden = true
    renderModeSwitch()
  })

  // Free play inside the post: any surface and seed count, the computer or a friend, as in
  // the original game. It follows a finished daily game ("Keep playing"), so nobody is led
  // off the daily board before playing it. The daily board is a tap away again.
  let freePlay = false
  const modeSwitch = $('modeSwitch')
  const switchButton = (
    text: string,
    onClick: () => void,
  ): HTMLButtonElement => {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'quiet inline'
    btn.textContent = text
    btn.addEventListener('click', onClick)
    return btn
  }
  const renderModeSwitch = (): void => {
    modeSwitch.replaceChildren()
    if (freePlay) {
      modeSwitch.append(
        switchButton(`Back to Daily Sprouts #${day}`, () => void toDaily()),
      )
      modeSwitch.lastElementChild?.setAttribute('id', 'btnDaily')
    } else if ((game.state() as {over: boolean}).over) {
      modeSwitch.append(
        switchButton('Play today\u2019s board again', () => {
          stats.hidden = true
          game.newGame()
          renderModeSwitch()
        }),
      )
      modeSwitch.lastElementChild?.setAttribute('id', 'btnAgain')
    }
  }
  const toFree = (): void => {
    freePlay = true
    delete document.body.dataset.daily
    stats.hidden = true
    game.setMode({fixedBoard: false, opponent: 'computer'})
    renderModeSwitch()
  }
  const toDaily = async (): Promise<void> => {
    freePlay = false
    document.body.dataset.daily = '1'
    game.setMode({fixedBoard: true, opponent: 'computer'})
    await loadToday()
  }

  // The server's clock, so a wrong device clock doesn't matter.
  let skew = 0
  let nextAt = new Date(0)
  let loading = false
  const applyBoard = (board: DailyRsp): void => {
    day = board.day
    skew = Date.parse(board.now) - Date.now()
    nextAt = new Date(board.nextAt)
    shared = false
    stats.hidden = true
    game.setup({variant: board.variant, surface: board.surface, n: board.n})
    $('title').textContent = `Daily Sprouts #${board.day}`
    $('sub').textContent = describeBoard(board)
    // Judges and first-timers should see the rules without hunting: open them, and on a
    // wrapped surface open the seam notes too.
    ;($('howSprouts') as HTMLDetailsElement).open = true
    const howSurface = $('howSurface') as HTMLDetailsElement
    howSurface.hidden = board.surface === 'square'
    howSurface.open = !howSurface.hidden
    if (board.surface === 'torus') views.open()
    renderModeSwitch()
  }
  const loadToday = async (): Promise<void> => {
    if (loading) return
    loading = true
    try {
      applyBoard(await fetchDaily())
    } finally {
      loading = false
    }
    tick()
  }
  // Every half minute: the countdown, and the switch to the next board when midnight UTC
  // passes. A board nobody has touched switches by itself. A game under way is left alone:
  // it stays playable and its result still counts for the day it belongs to. The player
  // moves on with a button.
  const tick = (): void => {
    if (freePlay) return // the game owns the header in free play
    const left = countdownText(nextAt, new Date(Date.now() + skew))
    const sw = $('switch')
    if (left !== 'a moment') {
      sw.textContent = `Next board in ${left}. Same board for everyone today.`
      return
    }
    const st = game.state() as {moveCount: number; over: boolean}
    if (st.moveCount === 0 && !st.over) {
      void loadToday()
      return
    }
    if (sw.querySelector('#btnToday')) return
    sw.textContent = st.over
      ? 'A new board is ready. '
      : 'A new board is ready. Finish this game first, or '
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'quiet inline'
    btn.id = 'btnToday'
    btn.textContent = st.over
      ? 'Play today\u2019s board'
      : 'skip to today\u2019s board'
    btn.addEventListener('click', () => void loadToday())
    sw.append(btn)
  }
  applyBoard(await fetchDaily())
  tick()
  setInterval(tick, 30000)
}

if (free) initSprouts({opponent, onChange: initSurfaceViews().update})
else void daily()
