/**
 * How the site talks to its server. The token of the run is sent only in a header: never in an address, where it
 * would be kept in the history and in logs.
 */
import type { SiteData } from '../../../src/server/siteData'
import type { SiteFacts } from '../../../src/server/siteFacts'
import type { SiteSettled } from '../../../src/server/siteFacts'

/** As `TOKEN_HEADER` of `src/server/guard.ts`, which cannot run in the browser. */
const TOKEN_HEADER = 'x-work-token'
const FORBIDDEN = 403

/** The token the server put into the page. */
const token = document.querySelector<HTMLMetaElement>('meta[name=work-token]')?.content ?? ''

/** The server refused a request: its reason, and its status. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    /** What settled the thing a write would settle, when the server refused it with a 409. */
    readonly settled?: SiteSettled
  ) {
    super(message)
    this.name = 'ApiError'
  }

  /** The server refused the token: it was started again, with a new one. */
  get isRestarted(): boolean {
    return this.status === FORBIDDEN
  }
}

/** A request to the API, with the token. The answer as it comes: the change stream reads its body itself. */
export function request(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers)
  headers.set(TOKEN_HEADER, token)
  return fetch(path, { ...init, headers, cache: 'no-store' })
}

/** The answer's JSON. Throws an `ApiError` with the server's reason when it refused. */
async function answerOf(response: Response): Promise<unknown> {
  const body = (await response.json().catch(() => {
    return {}
  })) as { error?: string; settled?: SiteSettled }
  if (!response.ok) {
    throw new ApiError(body.error ?? `the server answered ${response.status}`, response.status, body.settled)
  }
  return body
}

export async function getStatus(): Promise<SiteData> {
  return (await answerOf(await request('/api/status'))) as SiteData
}

/** What the console shows: `GET /api/site`. */
export async function getSite(): Promise<SiteFacts> {
  return (await answerOf(await request('/api/site'))) as SiteFacts
}

/** A write of the owner's, given up when `signal` aborts. Throws an `ApiError` with the server's reason when it refused. */
export async function post(path: string, body: unknown, signal?: AbortSignal): Promise<unknown> {
  const init = {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    ...(signal ? { signal } : {}),
  }
  return answerOf(await request(path, init))
}
