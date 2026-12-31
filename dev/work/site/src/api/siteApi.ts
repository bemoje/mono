import type { SiteAgentTexts } from '../../../src/server/siteFacts'
import type { SiteAskedReport } from '../../../src/server/siteReports'
import type { SiteReports } from '../../../src/server/siteReports'
import type { StoredReport } from '../../../src/server/siteReports'
import type { SiteFacts } from '../../../src/server/siteFacts'
import type { SiteGateLog } from '../../../src/server/siteFacts'
import type { SiteFound } from '../../../src/server/siteFacts'
import type { SitePaperText } from '../../../src/server/siteFacts'
import { TOKEN_HEADER } from '../../../src/server/tokenHeader'
import { jsonOrThrow } from './jsonOrThrow'

/** How long a request waits for the server before it is given up; the change stream is not given up. */
export const REQUEST_TIMEOUT_MS = 10_000
// An asked report is a run of devkit: a few seconds
const ASK_TIMEOUT_MS = 60_000

// The token the server put into the page.
function pageToken(): string {
  return document.querySelector<HTMLMetaElement>('meta[name=work-token]')?.content ?? ''
}

/**
 * A request to the API, with the token, given up only when its signal aborts: the change stream reads it. The
 * token is sent only in a header: never in an address, where it would be kept in the history and in logs.
 */
export function requestWithToken(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers)
  headers.set(TOKEN_HEADER, pageToken())
  return fetch(path, { ...init, headers, cache: 'no-store' })
}

// A request to the API, given up when its signal aborts or after the time a
// request waits.
function timedRequest(path: string, init: RequestInit = {}, waitMs = REQUEST_TIMEOUT_MS): Promise<Response> {
  const timeout = AbortSignal.timeout(waitMs)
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

/**
 * The log of the gate that runs, or of the newest failed one, from where the last answer got to: `GET /api/gate-log`;
 * the first time from its start.
 */
export async function fetchGateLog(point: string | undefined, signal: AbortSignal): Promise<SiteGateLog> {
  const query = point === undefined ? '' : `?point=${encodeURIComponent(point)}`
  return jsonOrThrow<SiteGateLog>(await timedRequest(`/api/gate-log${query}`, { signal }))
}

/** Every report with its state: `GET /api/reports`. */
export async function fetchReports(): Promise<SiteReports> {
  return jsonOrThrow<SiteReports>(await timedRequest('/api/reports'))
}

/** What a stored report says: `GET /api/report`. */
export async function fetchStoredReport(name: string): Promise<StoredReport> {
  return jsonOrThrow<StoredReport>(await timedRequest(`/api/report?name=${encodeURIComponent(name)}`))
}

/** The rows of an asked report for the reader's input: `GET /api/reports/ask`. */
export async function fetchAskedReport(name: string, input: string): Promise<SiteAskedReport> {
  const query = new URLSearchParams({ name, input })
  return jsonOrThrow<SiteAskedReport>(await timedRequest(`/api/reports/ask?${query}`, {}, ASK_TIMEOUT_MS))
}

/** A write of the owner's. Throws with the server's reason when it refused. */
export async function postWrite(path: string, body: unknown): Promise<unknown> {
  const init = { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }
  return jsonOrThrow<unknown>(await timedRequest(path, init))
}
