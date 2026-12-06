// The explainers under the board: a 3D mirror on the torus, a short note on the Klein bottle.
// Shown for whatever surface the board is on, in the daily game and in free play.
import {navigateTo} from '@devvit/web/client'
import type {BoardChange} from './sprouts.js'
import type {TorusView} from './torus3d.ts'

const $ = (id: string): HTMLElement => {
  const el = document.getElementById(id)
  if (!el) throw new Error(`missing #${id}`)
  return el
}

export type SurfaceViews = {
  /** Feed every board change here. */
  update(board: BoardChange): void
  /** Open the torus fold (the daily board does, so the view is not missed). */
  open(): void
}

export function initSurfaceViews(): SurfaceViews {
  const torusCard = $('torusCard')
  const kleinCard = $('kleinCard')
  const fold = $('torusFold') as HTMLDetailsElement
  const host = $('torusView')
  let view: TorusView | null = null
  let loading: Promise<void> | null = null
  let last: BoardChange | null = null

  // three.js is loaded the first time the fold is open on a torus board. If WebGL is
  // missing or the load fails, the fold says so and the game is not affected.
  const load = (): Promise<void> => {
    if (!loading) {
      loading = import('./torus3d.ts')
        .then(m => {
          view = m.mountTorus(host)
          if (last) view.update(last)
          view.setActive(fold.open && !torusCard.hidden)
        })
        .catch(() => {
          host.replaceChildren()
          const p = document.createElement('p')
          p.className = 'note'
          p.textContent = 'The 3D view isn’t available here.'
          host.append(p)
        })
    }
    return loading
  }
  const sync = (): void => {
    const on = fold.open && !torusCard.hidden
    if (on && !view) void load()
    view?.setActive(on)
  }
  fold.addEventListener('toggle', sync)
  // Links out of the post go through Devvit, which asks the Redditor before leaving.
  $('kleinLink').addEventListener('click', e => {
    e.preventDefault()
    navigateTo((e.currentTarget as HTMLAnchorElement).href)
  })

  return {
    update(board) {
      last = board
      torusCard.hidden = board.surface !== 'torus'
      kleinCard.hidden = board.surface !== 'klein'
      if (board.surface === 'torus') view?.update(board)
      sync()
    },
    open() {
      if (!fold.open)
        fold.open = true // fires toggle, which loads the view
      else sync()
    },
  }
}
