import type { AddressInfo } from 'node:net'
import type { Browser } from 'playwright-core'
import type { BrowserContext } from 'playwright-core'
import type { BrowserServer } from 'playwright-core'
import { LAW_BOOK } from './fixtures'
import { LAW_BOOK_FILE } from '../../src/laws/lawBookFile'
import type { Page } from 'playwright-core'
import { SPEC_FILE_NAME } from '../../src/works/workNames'
import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { beforeAll } from 'vitest'
import { beforeEach } from 'vitest'
import { chromium } from 'playwright-core'
import { findRepoState } from '../../src/reports/findRepoState'
import { directoryOfHandle } from '../../src/works/workNames'
import fs from 'node:fs'
import { hoursToMs } from '@bemoje/date/hoursToMs'
import { initGitRepo } from './gitRepo'
import { lawBookJson } from '../../src/laws/lawBookFile'
import net from 'node:net'
import { newEvent } from './fixtures'
import os from 'node:os'
import path from 'node:path'
import { removeDirectoryMeanwhile } from './tempRepo'
import { runGit } from '../../src/git/runGit'
import { saveAgentStep } from '../../src/database/liveTable'
import { secondsToMs } from '@bemoje/date/secondsToMs'
import { startSiteServer } from '../../src/server/siteServer'
import { storedReportPath } from '@bemoje/devkit/src/lib/report/storedReportPath'
import { toError } from '@bemoje/fn/toError'
import { vi } from 'vitest'
import { writeEvents } from './tempRepo'
import { writeFileIn } from './tempRepo'
import { worktreePathOf } from '../../src/git/worktrees'

/** What the seeded checkout holds, as the site shows it; a `name` is what an address and a row go by. */
export const SEEDED = {
  /** Open, of the running work: its options as they were asked, the first recommended. */
  question: {
    name: 'Q1',
    text: 'Is the seeded question answered?',
    options: ['It is', 'It is not', 'Ask me later'],
    says: ['yes', 'no', 'later'],
  },
  /** Running: it has a worktree with a changed file, and an agent on its first subtask. */
  work: {
    name: 'w-1',
    handle: 'w-1-seeded-work',
    title: 'Seeded work',
    subtask: 'Build the seeded thing',
    file: 'seeded.txt',
    step: 'Bash: Run the seeded check',
  },
  held: { name: 'w-2', handle: 'w-2-seeded-held-work', title: 'Seeded held work' },
  done: { name: 'w-3', handle: 'w-3-seeded-done-work', title: 'Seeded done work' },
  queued: { name: 'b-1', handle: 'b-1-seeded-queued-item', title: 'Seeded queued item' },
  leftOpen: 'A seeded thing put off',
  /** Of no work. */
  note: 'A seeded note',
  law: LAW_BOOK.laws[0].law,
  /** Stored, its rows not in the order of any column. */
  report: {
    name: 'todo-tests',
    rows: [
      { filepath: 'b.test.ts', line: 2, name: 'should come second' },
      { filepath: 'a.test.ts', line: 1, name: 'should come first' },
    ],
  },
} as const

const LOOPBACK = '127.0.0.1'
// Generous: the first wait of a suite also pays for Vite making the page from nothing, while other gates may run.
// Shorter than a test's own, so what was waited for is named
const WAIT_MS = 20_000
// Shorter than the hook that starts it, for the same reason
const LAUNCH_MS = 20_000
// The whole start, and the whole stop: the checkout, the server and the browser, on a busy machine
const SITE_HOOK_MS = 60_000
// Of a test, and of the hooks around it
const TEST_MS = 30_000
// Shorter than a hook too: what has not closed by then hangs
const CLOSE_MS = 10_000
// Of each stop: longer than CLOSE_MS, so that a kill has its time, and the three of a suite end within its hook
const STOP_MS = 15_000
const DOWNLOAD_COMMAND = 'yarn workspace @bemoje/work download-browser'
// A 304 is no failure: the page has the file already
const FIRST_ERROR_STATUS = 400
// Nor is a request the page gave up itself, as it does when another row is chosen
const CANCELLED = 'net::ERR_ABORTED'

/** The site of a seeded checkout, open in a browser. */
export type BrowserSite = {
  /** The main checkout the site serves, a temp directory. */
  readonly checkout: string
  /** A page of its own for each test. */
  readonly page: Page
  /** The errors of the page's console and code, and its requests that failed. */
  readonly faults: readonly string[]
  /** Goes to a place by its address: `#/w-1`. */
  readonly open: (address: string) => Promise<void>
}

type Chromium = { readonly server: BrowserServer; readonly browser: Browser }
type Served = { readonly checkout: string; readonly url: string; readonly chromium: Chromium }
type Visit = { readonly context: BrowserContext; readonly page: Page; readonly faults: string[] }
type Closer = { readonly what: string; readonly close: () => unknown }

// What a test does on the site is done for real: only these are served, by their real paths, so no link leads elsewhere
const madeCheckouts = new Set<string>()

/**
 * The site of a seeded temp checkout for the suite that calls it, in the Chromium of Playwright: one server and one
 * browser for the suite, a fresh page for each test.
 */
export function useBrowserSite(): BrowserSite {
  const closers: Closer[] = []
  let starting: Promise<Served> | undefined
  let served: Served | undefined
  let visit: Visit | undefined
  vi.setConfig({ testTimeout: TEST_MS, hookTimeout: TEST_MS })
  beforeAll(async () => {
    starting = serveSeededSite(closers)
    served = await starting
  }, SITE_HOOK_MS)
  beforeEach(async () => {
    visit = await visitWith(requireThere(served).chromium.browser)
  })
  afterEach(async () => {
    const over = visit
    visit = undefined
    if (over) {
      await stopWithin('the context of the page', () => {
        return closeOrKill(requireThere(served).chromium.server, () => {
          return over.context.close()
        })
      })
    }
  })
  afterAll(async () => {
    served = undefined
    // A start that outlasted its hook still goes on, and would open what nothing closes
    await Promise.allSettled([starting])
    await closeAll(closers)
  }, SITE_HOOK_MS)
  return {
    get checkout() {
      return requireThere(served).checkout
    },
    get page() {
      return requireThere(visit).page
    },
    get faults() {
      return requireThere(visit).faults
    },
    open: async (address) => {
      await requireThere(visit).page.goto(`${requireThere(served).url}${address}`)
    },
  }
}

// A checkout of '' would be the real one of the working directory
function requireThere<Value>(value: Value | undefined): Value {
  if (value === undefined) {
    throw new Error('useBrowserSite: the site is there inside a test only')
  }
  return value
}

// Each thing started adds how it is closed, so a start that fails half way leaves nothing behind
async function serveSeededSite(closers: Closer[]): Promise<Served> {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'work-site-'))
  closers.push({
    what: 'the removal of the temp checkout',
    close: () => {
      return removeDirectoryMeanwhile(directory)
    },
  })
  const checkout = makeSeededCheckout(path.join(directory, 'checkout'))
  // A cache of its own: the one in the repo is of the site the owner may be running
  const site = await startSiteOf(checkout, path.join(directory, 'vite'))
  closers.push({ what: 'the server of the site', close: site.stop })
  const server = await launchChromium()
  closers.push({
    what: 'the browser',
    close: () => {
      return closeOrKill(server, () => {
        return server.close()
      })
    },
  })
  const browser = await chromium.connect(server.wsEndpoint(), { timeout: LAUNCH_MS })
  return { checkout, url: site.url, chromium: { server, browser } }
}

async function startSiteOf(checkout: string, viteCache: string): ReturnType<typeof startSiteServer> {
  if (!madeCheckouts.has(fs.realpathSync.native(checkout))) {
    throw new Error(`${checkout} is not a checkout made for a test: no site is started on it`)
  }
  return await startSiteServer(checkout, {
    port: await findFreePort(),
    run: runGit,
    reports: { checkout, isReadOnly: true },
    viteCache,
    askGh: refuseGh,
  })
}

// No test asks GitHub anything
async function refuseGh(): Promise<string> {
  throw new Error('a test calls no gh')
}

async function closeAll(closers: Closer[]): Promise<void> {
  const failures: Error[] = []
  for (const { what, close } of closers.splice(0).reverse()) {
    try {
      await stopWithin(what, close)
    } catch (error) {
      failures.push(toError(error))
    }
  }
  if (failures.length) {
    throw new AggregateError(failures, 'the browser site did not close')
  }
}

// What has not stopped by then is named, before the hook that waits for it fails with no name
async function stopWithin(what: string, stop: () => unknown): Promise<void> {
  let limit: ReturnType<typeof setTimeout> | undefined
  const overdue = new Promise<never>((_resolve, reject) => {
    limit = setTimeout(() => {
      reject(new Error(`${what} did not stop in ${STOP_MS / secondsToMs(1)} s`))
    }, STOP_MS)
  })
  try {
    await Promise.race([stop(), overdue])
  } finally {
    clearTimeout(limit)
  }
}

// A server of its own, not a plain launch: only a server can be killed
async function launchChromium(): Promise<BrowserServer> {
  try {
    return await chromium.launchServer({ headless: true, host: LOOPBACK, timeout: LAUNCH_MS })
  } catch (error) {
    const advice = `if it is not there, run this, not what Playwright says: ${DOWNLOAD_COMMAND}`
    throw new Error(`the Chromium of Playwright did not start; ${advice}`, { cause: error })
  }
}

// Playwright sets no limit to the close of a context, and kills a Chromium that does not exit only after 30 s, when the
// hook that waits for it has failed
async function closeOrKill(server: BrowserServer, close: () => Promise<void>): Promise<void> {
  let isKilled = false
  const killing = setTimeout(() => {
    isKilled = true
    void server.kill()
  }, CLOSE_MS)
  try {
    await close()
  } catch (error) {
    // The close of what was killed may fail
    if (!isKilled) {
      throw toError(error)
    }
  } finally {
    clearTimeout(killing)
  }
}

async function visitWith(browser: Browser): Promise<Visit> {
  const context = await browser.newContext()
  context.setDefaultTimeout(WAIT_MS)
  const page = await context.newPage()
  return { context, page, faults: faultsOf(page) }
}

function faultsOf(page: Page): string[] {
  const faults: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') {
      faults.push(message.text())
    }
  })
  page.on('pageerror', (error) => {
    faults.push(error.message)
  })
  page.on('requestfailed', (request) => {
    const why = request.failure()?.errorText
    if (why !== CANCELLED) {
      faults.push(`${request.url()}: ${why}`)
    }
  })
  page.on('response', (response) => {
    if (response.status() >= FIRST_ERROR_STATUS) {
      faults.push(`${response.url()}: ${response.status()}`)
    }
  })
  return faults
}

function findFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = net.createServer().on('error', reject)
    probe.listen(0, LOOPBACK, () => {
      // The cast holds because a server that listens on a port has its address as an object
      const { port } = probe.address() as AddressInfo
      probe.close(() => {
        resolve(port)
      })
    })
  })
}

function makeSeededCheckout(checkout: string): string {
  fs.mkdirSync(checkout)
  madeCheckouts.add(fs.realpathSync.native(checkout))
  const repo = initGitRepo(checkout)
  repo.write('.gitignore', '.work/\n.dist/\n.claude/worktrees/\n')
  writeFileIn(checkout, LAW_BOOK_FILE, lawBookJson(LAW_BOOK))
  repo.commit()
  const { handle, file } = SEEDED.work
  const worktree = worktreePathOf(checkout, handle)
  repo.git('worktree', 'add', '--quiet', '-b', handle, worktree, 'dev')
  writeFileIn(worktree, file, 'seeded\n')
  seedEvents(checkout)
  seedReport(checkout)
  return checkout
}

function seedEvents(checkout: string): void {
  const openedAt = new Date(Date.now() - hoursToMs(1)).toISOString()
  const { work, held, done, queued, question } = SEEDED
  const spec = [
    `# ${work.title}`,
    `### Subtask 1: ${work.subtask} (build, sonnet)`,
    '### Subtask 2: Review (review, opus)',
  ].join('\n\n')
  writeFileIn(checkout, `${directoryOfHandle(openedAt, work.handle)}/${SPEC_FILE_NAME}`, `${spec}\n`)
  const opened = [work, held, done].map(({ handle, title }) => {
    return newEvent('work-opened', { work: handle, title })
  })
  writeEvents(
    checkout,
    openedAt,
    ...opened,
    newEvent('agent-joined', { work: work.handle, agent: 'seeded-agent', role: 'subtask-1' }),
    newEvent('awaiting-owner', {
      work: work.handle,
      question: question.text,
      options: [...question.options],
      says: [...question.says],
      pick: question.says[0],
    }),
    newEvent('held', { work: held.handle, until: 'the test', starts: 'on-word' }),
    newEvent('queued', { queued: queued.handle, title: queued.title, start: '/work seeded' }),
    newEvent('deferred', { what: SEEDED.leftOpen, until: 'later' }),
    newEvent('note', { text: SEEDED.note })
  )
  // Now, so that it is done today and its agent runs
  const now = new Date().toISOString()
  writeEvents(checkout, now, newEvent('work-closed', { work: done.handle, outcome: 'done' }))
  saveAgentStep(checkout, 'seeded-agent', { isStart: true, call: 'c1', what: work.step, at: now })
}

// Of the state the checkout is in, so the site does not show it as stale
function seedReport(checkout: string): void {
  const { name, rows } = SEEDED.report
  const report = {
    ...findRepoState(checkout, runGit),
    name,
    title: 'Todo tests',
    madeAt: new Date().toISOString(),
    tookMs: 1,
    rows,
  }
  writeFileIn(checkout, storedReportPath(name), JSON.stringify(report))
}
