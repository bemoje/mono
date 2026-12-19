/**
 * How the site talks to its server. The token of the run is sent only in a header: never in an address, where it
 * would be kept in the history and in logs.
 */
import type { SiteAgentTexts } from '../../../src/server/siteFacts'
import type { SiteFacts } from '../../../src/server/siteFacts'
import type { SiteGateLog } from '../../../src/server/siteFacts'
import type { SiteFound } from '../../../src/server/siteFacts'
import type { SitePaperText } from '../../../src/server/siteFacts'
import { TOKEN_HEADER } from '../../../src/server/tokenHeader'
import { jsonOrThrow } from './jsonOrThrow'

/** How long a request waits for the server before it is given up; the change stream is not given up. */
export const REQUEST_TIMEOUT_MS = 10_000

/** The token the server put into the page. */
function pageToken(): string {
  return document.querySelector<HTMLMetaElement>('meta[name=work-token]')?.content ?? ''
}

/** A request to the API, with the token, given up only when `init.signal` aborts: the change stream reads it. */
export function requestWithToken(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers)
  headers.set(TOKEN_HEADER, pageToken())
  return fetch(path, { ...init, headers, cache: 'no-store' })
}

/** A request to the API, given up when `init.signal` aborts or after `REQUEST_TIMEOUT_MS`. */
function timedRequest(path: string, init: RequestInit = {}): Promise<Response> {
  const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS)
  return requestWithToken(path, {
    ...init,
    signal: init.signal ? AbortSignal.any([init.signal, timeout]) : timeout,
  })
}

/** What the console shows: `GET /api/site`. */
export async function fetchSiteFacts(): Promise<SiteFacts> {
  return jsonOrThrow<SiteFacts>(await timedRequest('/api/site'))
}

/** A paper's text, by its path as `/api/site` lists it: `GET /api/paper`. */
export async function fetchPaper(path: string, signal: AbortSignal): Promise<SitePaperText> {
  return jsonOrThrow<SitePaperText>(await timedRequest(`/api/paper?path=${encodeURIComponent(path)}`, { signal }))
}

/** An agent's brief and whole report, those that are kept: `GET /api/agent`. */
export async function fetchAgentTexts(id: string, signal: AbortSignal): Promise<SiteAgentTexts> {
  return jsonOrThrow<SiteAgentTexts>(await timedRequest(`/api/agent?id=${encodeURIComponent(id)}`, { signal }))
}

/** Where words stand in the papers and in the paths of changed files: `GET /api/find`, given up when `signal` aborts. */
export async function searchPapersAndFiles(words: string, signal: AbortSignal): Promise<SiteFound> {
  return jsonOrThrow<SiteFound>(await timedRequest(`/api/find?q=${encodeURIComponent(words)}`, { signal }))
}

/** The newest gate log from where the last answer got to: `GET /api/gate-log`; the first time from its start. */
export async function fetchGateLog(point: string | undefined, signal: AbortSignal): Promise<SiteGateLog> {
  const query = point === undefined ? '' : `?point=${encodeURIComponent(point)}`
  return jsonOrThrow<SiteGateLog>(await timedRequest(`/api/gate-log${query}`, { signal }))
}

/** A write of the owner's. Throws an `ApiError` with the server's reason when it refused. */
export async function postWrite(path: string, body: unknown): Promise<unknown> {
  const init = { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }
  return jsonOrThrow<unknown>(await timedRequest(path, init))
}
