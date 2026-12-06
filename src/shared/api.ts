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

export type Endpoint = (typeof Endpoint)[keyof typeof Endpoint]
export const Endpoint = {
  GetDaily: 'api/daily',
  OnAppInstall: 'internal/on/app/install',
  OnMenuNewPost: 'internal/on/menu/new-post',
} as const

export const EndpointMethod = {
  [Endpoint.GetDaily]: 'GET',
  [Endpoint.OnAppInstall]: 'POST',
  [Endpoint.OnMenuNewPost]: 'POST',
} as const satisfies {[endpoint: string]: 'GET' | 'POST'}
