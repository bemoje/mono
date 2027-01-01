import type { AskGh } from './pullRequestDesk'
import type { IncomingMessage } from 'node:http'
import type { Plugin } from 'vite'
import type { PageDesk } from './pageDesk'
import { pageDeskOf } from './pageDesk'
import { pullRequestDeskOf } from './pullRequestDesk'
import type { RunGit } from '../git/runGit'
import type { ServerResponse } from 'node:http'
import { TOKEN_HEADER } from './tokenHeader'
import { answerApiRequest } from './apiRoutes'
import { apiRefusal } from './guard'
import { createServer } from 'vite'
import { localHosts } from './guard'
import { LOOPBACK } from './guard'
import { reportDeskOf } from '../reports/reportDesk'
import { runGit } from '../git/runGit'
import { runGitWithin } from '../git/runGit'
import { pageRefusal } from './guard'
import path from 'node:path'
import { isProcessAlive } from '../gates/processAlive'
import { randomBytes } from 'node:crypto'
import type { ListenForChanges } from './changeWatcher'
import { changeListenerOf } from './changeWatcher'
import { secondsToMs } from '@bemoje/date/secondsToMs'
import { resolveWritable } from '@bemoje/devkit/src/repo/files/resolveWritable'
import { toError } from '@bemoje/fn/toError'
import { withoutMachinePaths } from '@bemoje/devkit/src/repo/files/withoutMachinePaths'
import vue from '@vitejs/plugin-vue'
import { WORK_APP_PATHS } from '@bemoje/devkit/src/repo/config/WORK_APP_PATHS'

// The site's own code
const SITE_DIRECTORY = path.join(import.meta.dirname, '../../site')
const REPO_ROOT = path.join(import.meta.dirname, '../../../..')
// Vite empties and writes it, from the root of the repo
const VITE_CACHE = `${WORK_APP_PATHS.workspace}/${WORK_APP_PATHS.nodeModules}/.vite`
const API_PREFIX = '/api/'
// The reads that take long enough that others are not to wait for them
const PAGE_ROUTES: ReadonlySet<string> = new Set(['/api/front', '/api/work', '/api/find'])
// The stream that tells the page when what it shows has changed
const CHANGES_ROUTE = `${API_PREFIX}changes`
const OK = 200
const BAD_REQUEST = 400
const FORBIDDEN = 403
const MAX_BODY_BYTES = 1024 * 1024
const TOKEN_BYTES = 32
const NONCE_BYTES = 16
// The server answers nobody while it waits for git
const GIT_WITHIN_MS = secondsToMs(60)

/** Whose stored reports the site shows, and whether it makes any. */
export type ReportSource = { readonly checkout: string; readonly isReadOnly?: boolean }

// Of the checkout this code is in, whose devkit has the command
const OWN_REPORTS: Readonly<ReportSource> = { checkout: REPO_ROOT }

/**
 * Starts the server of the site for `mainCheckout`, and gives its address and
 * how to stop it. It serves the site's own code, which Vite makes ready for the
 * browser as it is asked for, and answers the API. It listens on the loopback
 * address only, and lets in only its own page.
 *
 * By default the reports are those of the checkout this code is in, and are
 * made there; Vite keeps what it prepares in that checkout too, unless given an
 * absolute directory of its own. Given another git than the real one, every
 * answer is made with it, in the server's own process. By default pull requests
 * are asked of GitHub.
 *
 * @throws When the port is taken: it takes no other, so the address is the one
 *   the owner knows. When the cache of Vite is behind a link that leads out of the repo.
 */
export async function startSiteServer(
  mainCheckout: string,
  how: {
    readonly port: number
    readonly run: RunGit
    readonly reports?: ReportSource
    readonly viteCache?: string
    readonly askGh?: AskGh
  }
): Promise<{ url: string; stop: () => Promise<void> }> {
  const token = randomBytes(TOKEN_BYTES).toString('hex')
  const nonce = randomBytes(NONCE_BYTES).toString('base64')
  const pullRequests = pullRequestDeskOf(mainCheckout, how.askGh)
  const isRealGit = how.run === runGit
  const run = isRealGit ? runGitWithin(GIT_WITHIN_MS) : how.run
  // A process can be given no function: it runs the real git
  const pages = isRealGit ? pageDeskOf(mainCheckout, pullRequests) : undefined
  const server = await createServer({
    configFile: false,
    root: SITE_DIRECTORY,
    cacheDir: how.viteCache ?? resolveWritable(REPO_ROOT, VITE_CACHE),
    clearScreen: false,
    logLevel: 'warn',
    html: { cspNonce: nonce },
    server: {
      host: LOOPBACK,
      port: how.port,
      strictPort: true,
      headers: { 'content-security-policy': contentSecurityPolicy(nonce) },
    },
    plugins: [
      vue(),
      siteApiPlugin(
        { mainCheckout, pullRequests },
        { port: how.port, token, run, reports: how.reports ?? OWN_REPORTS, pages }
      ),
    ],
  })
  const stop = async () => {
    // First, so that no request the server waits out waits for a page
    await pages?.close()
    await server.close()
  }
  try {
    await server.listen()
  } catch (error) {
    // Vite watches from when it is made: left open, the process would not end
    await stop()
    throw toError(error)
  }
  return { url: `http://${LOOPBACK}:${how.port}/`, stop }
}

// What the page may load and run: only its own files. A style element needs the
// nonce of the run, which Vite's client puts on the ones it makes. `'self'`
// takes in Vite's websocket on the same address
function contentSecurityPolicy(nonce: string): string {
  return [
    "default-src 'self'",
    "script-src 'self'",
    `style-src 'self' 'nonce-${nonce}'`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
  ].join('; ')
}

// The part of the server that is the work's own: the guard in front of
// everything, the API, and the token in the page
function siteApiPlugin(
  {
    mainCheckout,
    pullRequests,
  }: { readonly mainCheckout: string; readonly pullRequests: ReturnType<typeof pullRequestDeskOf> },
  served: { port: number; token: string; run: RunGit; reports: ReportSource; pages: PageDesk | undefined }
): Plugin {
  const hosts = localHosts(served.port)
  const reports = reportDeskOf(served.reports.checkout, { run: served.run, isReadOnly: served.reports.isReadOnly })
  const { pages } = served
  const listen = changeListenerOf(mainCheckout, isProcessAlive, () => {
    return `${reports.changeMark()} ${pullRequests.mark()} ${pages?.mark() ?? ''}`
  })
  const answer = async (request: IncomingMessage, response: ServerResponse, url: URL): Promise<void> => {
    if (url.pathname === CHANGES_ROUTE) {
      streamChanges(listen, request, response)
      return
    }
    try {
      if (pages && request.method === 'GET' && PAGE_ROUTES.has(url.pathname)) {
        const answered = await pages.ask(url.pathname, url.searchParams)
        sendJson(response, answered.status, answered.body)
        return
      }
      const body = await readJsonBody(request)
      const answered = await answerApiRequest(
        { method: request.method ?? 'GET', path: url.pathname, query: url.searchParams, body },
        mainCheckout,
        { run: served.run, reports, pullRequests }
      )
      sendJson(response, answered.status, answered.body)
    } catch (error) {
      sendJson(response, BAD_REQUEST, { error: withoutMachinePaths(toError(error).message, mainCheckout) })
    }
  }
  return {
    name: 'work',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const headers = {
          host: headerOf(request, 'host'),
          origin: headerOf(request, 'origin'),
          token: headerOf(request, TOKEN_HEADER),
        }
        const url = new URL(request.url ?? '/', `http://${LOOPBACK}`)
        const isApi = url.pathname.startsWith(API_PREFIX)
        const refusal = isApi ? apiRefusal(headers, { hosts, token: served.token }) : pageRefusal(headers, hosts)
        if (refusal) {
          sendJson(response, FORBIDDEN, { error: refusal })
          return
        }
        if (isApi) {
          void answer(request, response, url)
          return
        }
        next()
      })
    },
    transformIndexHtml() {
      // Only the server's own page is given the token: another page cannot read
      // this one
      return [{ tag: 'meta', attrs: { name: 'work-token', content: served.token }, injectTo: 'head' }]
    },
  }
}

// Keeps the response open, and writes a line to it each time what the site
// shows has changed
function streamChanges(listen: ListenForChanges, request: IncomingMessage, response: ServerResponse): void {
  response.writeHead(OK, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' })
  response.write('data: listening\n\n')
  const stop = listen(() => {
    response.write('data: changed\n\n')
  })
  request.on('close', stop)
}

function sendJson(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
  response.end(JSON.stringify(body))
}

// The body of a request as JSON; nothing for a request with none. Throws on a
// body that is too large or no JSON
async function readJsonBody(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of request) {
    // The cast holds because a request whose encoding is not set gives its body
    // as Buffers
    const bytes = chunk as Buffer
    size += bytes.length
    if (size > MAX_BODY_BYTES) {
      throw new Error('the body of the request is too large')
    }
    chunks.push(bytes)
  }
  return size === 0 ? undefined : (JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown)
}

function headerOf(request: IncomingMessage, name: string): string | undefined {
  const value = request.headers[name]
  return typeof value === 'string' ? value : undefined
}
