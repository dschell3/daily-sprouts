import {requestExpandedMode} from '@devvit/web/client'
import {describeBoard} from '../shared/daily.ts'
import {playersText, streakText} from '../shared/statsText.ts'
import {fetchDaily, fetchStats} from './fetch.ts'

const startBtn = document.getElementById('start-btn') as HTMLButtonElement
startBtn.addEventListener('click', ev => requestExpandedMode(ev, 'game'))

async function showToday(): Promise<void> {
  const board = await fetchDaily()
  const day = document.getElementById('day')
  const desc = document.getElementById('board')
  const seeds = document.getElementById('seeds')
  if (day) day.textContent = `#${board.day}`
  if (desc) desc.textContent = describeBoard(board)
  if (seeds) {
    seeds.replaceChildren(
      ...Array.from({length: board.n}, () => document.createElement('i')),
    )
  }
  const stats = await fetchStats(board.day)
  const line = document.getElementById('stats')
  if (stats && line) {
    line.textContent = [playersText(stats), streakText(stats)]
      .filter(Boolean)
      .join(' ')
    line.hidden = false
  }
}

void showToday()
