import type { SiteAgentTexts } from '../../../src/server/siteTypes'
import type { SiteAskedReport } from '../../../src/server/siteReports'
import type { SiteFound } from '../../../src/server/siteTypes'
import type { SiteFront } from '../../../src/server/siteTypes'
import type { SiteGateLog } from '../../../src/server/siteTypes'
import type { SiteLaws } from '../../../src/server/siteTypes'
import type { SitePaperText } from '../../../src/server/siteTypes'
import type { SiteReports } from '../../../src/server/siteReports'
import type { SiteShell } from '../../../src/server/siteTypes'
import type { SiteThings } from '../../../src/server/siteTypes'
import type { SiteWorkAnswer } from '../../../src/server/siteTypes'
import type { StoredReport } from '../../../src/server/siteReports'
import { TOKEN_HEADER } from '../../../src/server/tokenHeader'
import { jsonOrThrow } from './jsonOrThrow'

/** How long a request waits for the server before it is given up; the change stream is not given up. */
export const REQUEST_TIMEOUT_MS = 10_000
// An asked report is a run of devkit: a few seconds
const ASK_TIMEOUT_MS = 60_000

/**
 * A request to the API, with the token, given up only when its signal aborts: the change stream reads it. The
 * token is sent only in a header: never in an address, where it would be kept in the history and in logs.
 */
export function requestWithToken(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers)
  headers.set(TOKEN_HEADER, pageToken())
  return fetch(path, { ...init, headers, cache: 'no-store' })
}

// The token the server put into the page.
function pageToken(): string {
  return document.querySelector<HTMLMetaElement>('meta[name=work-token]')?.content ?? ''
}

/** What every page needs: `GET /api/shell`. */
export function fetchShell(): Promise<SiteShell> {
  return answerTo('/api/shell')
}

// What a GET answers, given up when `signal` aborts
async function answerTo<Body>(path: string, signal?: AbortSignal): Promise<Body> {
  return jsonOrThrow<Body>(await timedRequest(path, signal ? { signal } : {}))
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

/** What the front page shows: `GET /api/front`. */
export function fetchFront(): Promise<SiteFront> {
  return answerTo('/api/front')
}

/** What the page of a work or a task shows, by its short name: `GET /api/work`. */
export function fetchWork(name: string): Promise<SiteWorkAnswer> {
  return answerTo(`/api/work?name=${encodeURIComponent(name)}`)
}

/** The law book, with what is open about it: `GET /api/laws`. */
export function fetchLaws(): Promise<SiteLaws> {
  return answerTo('/api/laws')
}

/** What Search ranks: `GET /api/things`. */
export function fetchThings(): Promise<SiteThings> {
  return answerTo('/api/things')
}

/** A paper's text, by the path its page lists it at: `GET /api/paper`. */
export function fetchPaper(path: string, signal: AbortSignal): Promise<SitePaperText> {
  return answerTo(`/api/paper?path=${encodeURIComponent(path)}`, signal)
}

/** An agent's brief, what it was told and its report, those that are kept: `GET /api/agent`. */
export function fetchAgentTexts(id: string, signal: AbortSignal): Promise<SiteAgentTexts> {
  return answerTo(`/api/agent?id=${encodeURIComponent(id)}`, signal)
}

/** Where words stand in the papers and in the paths of changed files: `GET /api/find`, given up when `signal` aborts. */
export function searchPapersAndFiles(words: string, signal: AbortSignal): Promise<SiteFound> {
  return answerTo(`/api/find?q=${encodeURIComponent(words)}`, signal)
}

/**
 * The log of one run of a gate, from where the last answer got to, its end the first time: `GET /api/gate`.
 */
export function fetchGateLog(run: number, point: string | undefined, signal: AbortSignal): Promise<SiteGateLog> {
  const query = point === undefined ? '' : `&point=${encodeURIComponent(point)}`
  return answerTo(`/api/gate?run=${run}${query}`, signal)
}

/** Every report with its state: `GET /api/reports`. */
export function fetchReports(): Promise<SiteReports> {
  return answerTo('/api/reports')
}

/** What a stored report says: `GET /api/report`. */
export function fetchStoredReport(name: string): Promise<StoredReport> {
  return answerTo(`/api/report?name=${encodeURIComponent(name)}`)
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
