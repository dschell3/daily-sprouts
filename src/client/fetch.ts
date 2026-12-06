import {
  type DailyRsp,
  Endpoint,
  type ResultReq,
  type ShareReq,
  type ShareRsp,
  type StatsRsp,
} from '../shared/api.ts'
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

/** Today's shared stats, or null when the server can't be reached. */
export async function fetchStats(day: number): Promise<StatsRsp | null> {
  return getJson<StatsRsp>(`${Endpoint.GetStats}?day=${day}`)
}

/** Record a finished daily game. Returns the day's stats, or null when the server is away. */
export async function postResult(req: ResultReq): Promise<StatsRsp | null> {
  return getJson<StatsRsp>(Endpoint.PostResult, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(req),
  })
}

async function getJson<T>(url: string, init?: RequestInit): Promise<T | null> {
  try {
    const rsp = await fetch(url, {
      ...init,
      headers: {Accept: 'application/json', ...init?.headers},
    })
    if (rsp.ok) return (await rsp.json()) as T
    console.error(`HTTP status ${rsp.status}: ${rsp.statusText}`)
  } catch (err) {
    console.error(`HTTP error: ${err instanceof Error ? err.message : err}`)
  }
  return null
}

/** Comment the recorded result on the post. The error text is meant for the screen. */
export async function postShare(
  req: ShareReq,
): Promise<{ok: true; url: string} | {ok: false; error: string}> {
  try {
    const rsp = await fetch(Endpoint.PostShare, {
      method: 'POST',
      headers: {Accept: 'application/json', 'Content-Type': 'application/json'},
      body: JSON.stringify(req),
    })
    const body = (await rsp.json()) as ShareRsp | {error?: string}
    if (rsp.ok && 'url' in body) return {ok: true, url: body.url}
    const error =
      'error' in body && body.error && rsp.status < 500
        ? body.error
        : 'Reddit did not take the comment. Try again in a moment.'
    return {ok: false, error}
  } catch (err) {
    console.error(`HTTP error: ${err instanceof Error ? err.message : err}`)
    return {
      ok: false,
      error: 'Reddit did not take the comment. Try again in a moment.',
    }
  }
}
