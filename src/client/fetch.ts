import {type DailyRsp, Endpoint} from '../shared/api.ts'
import {getDailyBoard, nextBoardAt} from '../shared/daily.ts'

/**
 * Today's board from the server. If the server can't be reached (the page opened outside
 * Reddit, say in the tests) the board is worked out from the device clock instead: it is
 * the same pure function.
 */
export async function fetchDaily(): Promise<DailyRsp> {
  try {
    const rsp = await fetch(Endpoint.GetDaily, {
      headers: {Accept: 'application/json'},
    })
    if (rsp.ok) return (await rsp.json()) as DailyRsp
    console.error(`HTTP status ${rsp.status}: ${rsp.statusText}`)
  } catch (err) {
    console.error(`HTTP error: ${err instanceof Error ? err.message : err}`)
  }
  const now = new Date()
  return {
    ...getDailyBoard(now),
    now: now.toISOString(),
    nextAt: nextBoardAt(now).toISOString(),
  }
}
