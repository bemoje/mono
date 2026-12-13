/**
 * The server of the site: `yarn work serve`. It serves the site's own code, which Vite makes
 * ready for the browser as it is asked for, and answers the API. It listens on the loopback address only, and lets in
 * only its own page (./guard.ts).
 */
import type { IncomingMessage } from 'node:http'
import type { Plugin } from 'vite'
import type { RunGit } from '../git/runGit'
import type { ServerResponse } from 'node:http'
import { TOKEN_HEADER } from './guard'
import { answerApi } from './api'
import { apiRefusal } from './guard'
import { createServer } from 'vite'
import { localHosts } from './guard'
import { pageRefusal } from './guard'
import path from 'node:path'
import { randomBytes } from 'node:crypto'
import { sharedChangeWatch } from './changes'
import vue from '@vitejs/plugin-vue'

/** The site's own code: `apps/work/site`. */
const SITE_DIR = path.join(import.meta.dirname, '../../site')
const LOOPBACK = '127.0.0.1'
const API = '/api/'
/** The stream that tells the page when what it shows has changed. */
const CHANGES = '/api/changes'
const FORBIDDEN = 403
const MOST_BODY_BYTES = 1024 * 1024
const TOKEN_BYTES = 32
const NONCE_BYTES = 16

/**
 * What the page may load and run: only its own files. A style element needs the nonce of the run, which Vite's client
 * puts on the ones it makes. `'self'` takes in Vite's websocket on the same address.
 */
function contentPolicy(nonce: string): string {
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

function send(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
  response.end(JSON.stringify(body))
}

function headerOf(request: IncomingMessage, name: string): string | undefined {
  const value = request.headers[name]
  return typeof value === 'string' ? value : undefined
}

/** The body of a request as JSON; nothing for a request with none. Throws on a body that is too large or no JSON. */
async function bodyOf(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of request) {
    size += (chunk as Buffer).length
    if (size > MOST_BODY_BYTES) {
      throw new Error('the body of the request is too large')
    }
    chunks.push(chunk as Buffer)
  }
  return size === 0 ? undefined : (JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown)
}

/** Keeps the response open, and writes a line to it each time what the site shows has changed. */
function streamChanges(
  listen: ReturnType<typeof sharedChangeWatch>,
  request: IncomingMessage,
  response: ServerResponse
): void {
  response.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' })
  response.write('data: listening\n\n')
  const stop = listen(() => {
    response.write('data: changed\n\n')
  })
  request.on('close', stop)
}

/** The part of the server that is the work's own: the guard in front of everything, the API, and the token in the page. */
function workPlugin(main: string, served: { port: number; token: string; run: RunGit }): Plugin {
  const hosts = localHosts(served.port)
  const listen = sharedChangeWatch(main)
  const answer = async (request: IncomingMessage, response: ServerResponse, url: URL): Promise<void> => {
    if (url.pathname === CHANGES) {
      streamChanges(listen, request, response)
      return
    }
    try {
      const body = await bodyOf(request)
      const answered = await answerApi(
        { method: request.method ?? 'GET', path: url.pathname, query: url.searchParams, body },
        main,
        served
      )
      send(response, answered.status, answered.body)
    } catch (error) {
      send(response, 400, { error: error instanceof Error ? error.message : String(error) })
    }
  }
  return {
    name: 'work',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const facts = {
          host: headerOf(request, 'host'),
          origin: headerOf(request, 'origin'),
          token: headerOf(request, TOKEN_HEADER),
        }
        const url = new URL(request.url ?? '/', `http://${LOOPBACK}`)
        const isApi = url.pathname.startsWith(API)
        const refusal = isApi ? apiRefusal(facts, { hosts, token: served.token }) : pageRefusal(facts, hosts)
        if (refusal) {
          send(response, FORBIDDEN, { error: refusal })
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
      // Only the server's own page is given the token: another page cannot read this one
      return [{ tag: 'meta', attrs: { name: 'work-token', content: served.token }, injectTo: 'head' }]
    },
  }
}

/**
 * Starts the server of the site for the main checkout `main`, and gives its address and how to stop it.
 *
 * @throws {Error} When the port is taken: it takes no other, so the address is the one the owner knows.
 */
export async function startWorkServer(
  main: string,
  how: { readonly port: number; readonly run: RunGit }
): Promise<{ url: string; stop: () => Promise<void> }> {
  const token = randomBytes(TOKEN_BYTES).toString('hex')
  const nonce = randomBytes(NONCE_BYTES).toString('base64')
  const server = await createServer({
    configFile: false,
    root: SITE_DIR,
    clearScreen: false,
    logLevel: 'warn',
    html: { cspNonce: nonce },
    server: {
      host: LOOPBACK,
      port: how.port,
      strictPort: true,
      headers: { 'content-security-policy': contentPolicy(nonce) },
    },
    plugins: [vue(), workPlugin(main, { port: how.port, token, run: how.run })],
  })
  await server.listen()
  return {
    url: `http://${LOOPBACK}:${how.port}/`,
    stop: async () => {
      await server.close()
    },
  }
}
