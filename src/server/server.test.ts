import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import type {AddressInfo, Server} from 'node:net'
import {after, before, test} from 'node:test'
import {type Context, runWithContext} from '@devvit/web/server'
import {
  type DailyRsp,
  Endpoint,
  type ErrorRsp,
  type ShareRsp,
  type StatsRsp,
} from '../shared/api.ts'
import {dayNumber, getDailyBoard} from '../shared/daily.ts'
import {onReq, routeDaily, setCommenter, setStore} from './server.ts'
import {fakeCommenter} from './share.test.ts'
import {fakeStore} from './stats.test.ts'

let server: Server
let serverURL: string

const reddit = fakeCommenter()

before(async () => {
  setStore(fakeStore())
  setCommenter(reddit)
  server = createServer(async (req, rsp) => {
    await runWithContext(
      {
        appName: 'daily-sprouts',
        postId: 't3_123',
        userId: 't2_123',
        username: 'username',
      } as unknown as Context,
      () => onReq(req, rsp),
    )
  })
  await new Promise<void>(resolve => {
    server.listen(0, '127.0.0.1', () => resolve())
  })
  const info = server.address() as AddressInfo
  serverURL = `http://127.0.0.1:${info.port}`
})

after(async () => {
  if (!server.listening) return
  await new Promise<void>((resolve, reject) => {
    server.close(err => (err ? reject(err) : resolve()))
  })
})

test('daily board matches the pure function and carries the clock', () => {
  const now = new Date('2026-12-08T18:00:00Z')
  const rsp = routeDaily(now)
  assert.deepEqual(rsp, {
    ...getDailyBoard(now),
    now: '2026-12-08T18:00:00.000Z',
    nextAt: '2026-12-09T00:00:00.000Z',
  })
  assert.equal(rsp.day, 3)
})

test('GET api/daily', async () => {
  const rsp = await fetch(`${serverURL}/${Endpoint.GetDaily}`)
  assert.equal(rsp.status, 200)
  assert.equal(rsp.headers.get('Content-Type'), 'application/json')
  const body = (await rsp.json()) as DailyRsp
  assert.deepEqual(body, routeDaily(new Date(body.now)))
})

test('wrong method', async () => {
  const rsp = await fetch(`${serverURL}/${Endpoint.GetDaily}`, {method: 'POST'})
  assert.equal(rsp.status, 404)
  assert.deepEqual<ErrorRsp>(await rsp.json(), {
    error: 'not found',
    status: 404,
  })
})

test('404', async () => {
  const rsp = await fetch(serverURL)
  assert.equal(rsp.status, 404)
  assert.deepEqual<ErrorRsp>(await rsp.json(), {
    error: 'not found',
    status: 404,
  })
})

test('POST api/result then GET api/stats', async () => {
  const day = dayNumber(new Date())
  const post = (body: unknown): Promise<Response> =>
    fetch(`${serverURL}/${Endpoint.PostResult}`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(body),
    })
  let rsp = await post({day, winner: 1, moves: 7})
  assert.equal(rsp.status, 200)
  assert.deepEqual<StatsRsp>(await rsp.json(), {
    day,
    players: 1,
    wins: 1,
    you: {winner: 1, moves: 7},
    streak: {days: 1, best: 1},
  })
  // The same Redditor again: nothing changes.
  rsp = await post({day, winner: 2, moves: 8})
  assert.deepEqual<StatsRsp>(await rsp.json(), {
    day,
    players: 1,
    wins: 1,
    you: {winner: 1, moves: 7},
    streak: {days: 1, best: 1},
  })
  rsp = await fetch(`${serverURL}/${Endpoint.GetStats}?day=${day}`)
  assert.equal(rsp.status, 200)
  assert.deepEqual<StatsRsp>(await rsp.json(), {
    day,
    players: 1,
    wins: 1,
    you: {winner: 1, moves: 7},
    streak: {days: 1, best: 1},
  })
  rsp = await fetch(`${serverURL}/${Endpoint.GetStats}`)
  assert.equal(((await rsp.json()) as StatsRsp).day, day)
})

test('bad results are refused', async () => {
  const day = dayNumber(new Date())
  for (const body of [
    {day: day + 1, winner: 1, moves: 7},
    {day, winner: 3, moves: 7},
    {day, winner: 1, moves: 'x'},
    'not json',
  ]) {
    const rsp = await fetch(`${serverURL}/${Endpoint.PostResult}`, {
      method: 'POST',
      body: typeof body === 'string' ? body : JSON.stringify(body),
    })
    assert.equal(rsp.status, 400, JSON.stringify(body))
  }
  const rsp = await fetch(`${serverURL}/${Endpoint.GetStats}?day=${day + 5}`)
  assert.equal(rsp.status, 400)
})

test('POST api/share', async () => {
  const day = dayNumber(new Date())
  const post = (body: unknown): Promise<Response> =>
    fetch(`${serverURL}/${Endpoint.PostShare}`, {
      method: 'POST',
      body: JSON.stringify(body),
    })
  // The result test above recorded a win for t2_123 today.
  let rsp = await post({day, note: '  Loops!  '})
  assert.equal(rsp.status, 200)
  assert.deepEqual<ShareRsp>(await rsp.json(), {
    url: 'https://reddit.com/c/t1_1',
  })
  assert.equal(reddit.posted.length, 1)
  assert.equal(reddit.posted[0]?.id, 't3_123')
  assert.equal(reddit.posted[0]?.runAs, 'USER')
  assert.match(
    reddit.posted[0]?.text ?? '',
    /^Daily Sprouts #\d+ \(.*\): I beat the computer in 7 moves\.\n\nLoops!$/,
  )
  rsp = await post({day})
  assert.equal(rsp.status, 409)
  rsp = await post({day, note: 'x'.repeat(281)})
  assert.equal(rsp.status, 400)
  rsp = await post({day: day + 1})
  assert.equal(rsp.status, 400)
})
