import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import type {AddressInfo, Server} from 'node:net'
import {after, before, test} from 'node:test'
import {type Context, runWithContext} from '@devvit/web/server'
import {type DailyRsp, Endpoint, type ErrorRsp} from '../shared/api.ts'
import {getDailyBoard} from '../shared/daily.ts'
import {onReq, routeDaily} from './server.ts'

let server: Server
let serverURL: string

before(async () => {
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
