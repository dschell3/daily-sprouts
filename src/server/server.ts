import type {IncomingMessage, ServerResponse} from 'node:http'
import {context, reddit, redis} from '@devvit/web/server'
import type {
  PartialJsonValue,
  TriggerResponse,
  UiResponse,
} from '@devvit/web/shared'
import {
  type DailyRsp,
  Endpoint,
  EndpointMethod,
  type ErrorRsp,
  type ResultReq,
  type ShareReq,
  type ShareRsp,
  type StatsRsp,
} from '../shared/api.ts'
import {dayNumber, getDailyBoard, nextBoardAt} from '../shared/daily.ts'
import {type Commenter, redditCommenter, shareResult} from './share.ts'
import {
  isRecentDay,
  isResult,
  readStats,
  recordResult,
  type Store,
} from './stats.ts'

type AnyRsp =
  | DailyRsp
  | StatsRsp
  | ShareRsp
  | UiResponse
  | TriggerResponse
  | ErrorRsp

/** Where the stats live. Redis on Reddit; the tests swap in a fake. */
let store: Store = redis
export function setStore(s: Store): void {
  store = s
}
let commenter: Commenter = redditCommenter
export function setCommenter(c: Commenter): void {
  commenter = c
}

export async function onReq(
  reqMsg: IncomingMessage,
  rspMsg: ServerResponse,
): Promise<void> {
  try {
    await route(reqMsg, rspMsg)
  } catch (err) {
    const msg = `server error; ${err instanceof Error ? err.stack : err}`
    console.error(msg)
    writeJson<ErrorRsp>(500, {error: msg, status: 500}, rspMsg)
  }
}

async function route(
  reqMsg: IncomingMessage,
  rspMsg: ServerResponse,
): Promise<void> {
  const [path, query] = reqMsg.url?.slice(1).split('?') ?? ['']
  const endpoint = path as Endpoint
  const method = EndpointMethod[endpoint]

  let rsp: AnyRsp
  if (method !== reqMsg.method) {
    rsp = {error: 'not found', status: 404}
  } else {
    switch (endpoint) {
      case Endpoint.GetDaily:
        rsp = routeDaily()
        break
      case Endpoint.GetStats:
        rsp = await routeStats(new URLSearchParams(query))
        break
      case Endpoint.PostResult:
        rsp = await routeResult(await readBody(reqMsg))
        break
      case Endpoint.PostShare:
        rsp = await routeShare(await readBody(reqMsg))
        break
      case Endpoint.OnMenuNewPost:
        rsp = await routeMenuNewPost()
        break
      case Endpoint.OnAppInstall:
        rsp = await routeAppInstall()
        break
      default:
        endpoint satisfies never
        rsp = {error: 'not found', status: 404}
        break
    }
  }

  writeJson<PartialJsonValue>('status' in rsp ? rsp.status : 200, rsp, rspMsg)
}

export function routeDaily(now: Date = new Date()): DailyRsp {
  return {
    ...getDailyBoard(now),
    now: now.toISOString(),
    nextAt: nextBoardAt(now).toISOString(),
  }
}

/** GET api/stats?day=N: the shared stats for a day (default today). */
async function routeStats(
  query: URLSearchParams,
): Promise<StatsRsp | ErrorRsp> {
  const today = dayNumber(new Date())
  const day = query.has('day') ? Number(query.get('day')) : today
  if (!isRecentDay(day, today)) return {error: 'bad day', status: 400}
  return readStats(store, day, context.userId)
}

/** POST api/result: the game the Redditor just finished. */
async function routeResult(body: string): Promise<StatsRsp | ErrorRsp> {
  let req: Partial<ResultReq>
  try {
    req = JSON.parse(body) as Partial<ResultReq>
  } catch {
    return {error: 'bad json', status: 400}
  }
  const today = dayNumber(new Date())
  const day = req?.day ?? Number.NaN
  if (!isRecentDay(day, today) || !isResult(req))
    return {error: 'bad result', status: 400}
  return recordResult(store, day, context.userId, {
    winner: req.winner,
    moves: req.moves,
  })
}

/** The longest note a share may carry. Reddit allows far more; this keeps the thread tidy. */
const NOTE_MAX = 280

/** POST api/share: comment the Redditor's recorded result on the post, as them. */
async function routeShare(body: string): Promise<ShareRsp | ErrorRsp> {
  let req: Partial<ShareReq>
  try {
    req = JSON.parse(body) as Partial<ShareReq>
  } catch {
    return {error: 'bad json', status: 400}
  }
  const today = dayNumber(new Date())
  const day = req?.day ?? Number.NaN
  const note = typeof req?.note === 'string' ? req.note.trim() : ''
  if (!isRecentDay(day, today) || note.length > NOTE_MAX)
    return {error: 'bad share', status: 400}
  const {postId, userId} = context
  if (!postId) return {error: 'not in a post', status: 400}
  if (!userId) return {error: 'Log in to share your result.', status: 401}
  return shareResult(store, commenter, {postId, userId, day, note})
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    req.on('data', (c: Buffer) => {
      chunks.push(c)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

const POST_TITLE = 'Daily Sprouts'

async function routeMenuNewPost(): Promise<UiResponse> {
  const post = await reddit.submitCustomPost({title: POST_TITLE})
  return {
    showToast: {text: `Post ${post.id} created.`, appearance: 'success'},
    navigateTo: post.url,
  }
}

async function routeAppInstall(): Promise<TriggerResponse> {
  await reddit.submitCustomPost({title: POST_TITLE})
  return {}
}

function writeJson<T extends PartialJsonValue>(
  status: number,
  json: Readonly<T>,
  rsp: ServerResponse,
): void {
  const body = JSON.stringify(json)
  const len = Buffer.byteLength(body)
  rsp.writeHead(status, {
    'Content-Length': len,
    'Content-Type': 'application/json',
  })
  rsp.end(body)
}

// Unused for now but kept so context typing stays exercised in the build.
export const appSlug = (): string => context.appSlug
