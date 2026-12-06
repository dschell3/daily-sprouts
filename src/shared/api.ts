import type {DailyBoard} from './daily.ts'

/** Generic error detail for all responses. */
export type ErrorRsp = {error: string; status: number}

/** Today's board, with the server's clock so the client can count down. */
export type DailyRsp = DailyBoard & {
  /** Server time, ISO string. */
  now: string
  /** When the next board arrives, ISO string (the next UTC midnight). */
  nextAt: string
}

/** How a daily game ended. Player 1 is the Redditor, Player 2 the computer. */
export type Result = {winner: 1 | 2; moves: number}

/** Body of POST api/result. */
export type ResultReq = Result & {day: number}

/** A day's shared stats. Each Redditor's first finished game of the day counts once. */
export type StatsRsp = {
  day: number
  /** Redditors who finished a game that day. */
  players: number
  /** How many of them beat the computer. */
  wins: number
  /** This Redditor's first result of the day, if any. */
  you: Result | null
}

export type Endpoint = (typeof Endpoint)[keyof typeof Endpoint]
export const Endpoint = {
  GetDaily: 'api/daily',
  GetStats: 'api/stats',
  PostResult: 'api/result',
  OnAppInstall: 'internal/on/app/install',
  OnMenuNewPost: 'internal/on/menu/new-post',
} as const

export const EndpointMethod = {
  [Endpoint.GetDaily]: 'GET',
  [Endpoint.GetStats]: 'GET',
  [Endpoint.PostResult]: 'POST',
  [Endpoint.OnAppInstall]: 'POST',
  [Endpoint.OnMenuNewPost]: 'POST',
} as const satisfies {[endpoint: string]: 'GET' | 'POST'}
