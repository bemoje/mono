import type { AddressInfo } from 'node:net'
import type { Browser } from 'playwright-core'
import type { BrowserContext } from 'playwright-core'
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
import { folderOfHandle } from '../../src/works/workNames'
import fs from 'node:fs'
import { hoursToMs } from '@bemoje/date/hoursToMs'
import { initGitRepo } from './gitRepo'
import { lawBookJson } from '../../src/laws/lawBookFile'
import net from 'node:net'
import { newEvent } from './fixtures'
import os from 'node:os'
import path from 'node:path'
import type { NewEvent } from '../../src/events/writtenEvent'
import { runGit } from '../../src/git/runGit'
import { startSiteServer } from '../../src/server/siteServer'
import { storedReportPath } from '@bemoje/devkit/src/lib/report/storedReportPath'
import { toError } from '@bemoje/fn/toError'
import { writeEvents } from './tempRepo'
import { writeFileIn } from './tempRepo'

/** What the seeded checkout holds, as the site shows it; a `name` is what an address and a row go by. */
export const SEEDED = {
  /** Open, of the task that waits: in the Inbox. */
  question: { name: 'Q1', text: 'Is the seeded question answered?', says: ['yes', 'no'] },
  work: { name: 'w-1', handle: 'w-1-seeded-work', title: 'Seeded work' },
  /** One thing of each group of the Tasks list; all but `backlog`, a queued item, are tasks. */
  items: {
    backlog: { name: 'b-1', handle: 'b-1-seeded-queued-item', title: 'Seeded queued item' },
    inProgress: { name: 't-1', handle: 't-1-seeded-running-task', title: 'Seeded running task' },
    paused: { name: 't-2', handle: 't-2-seeded-paused-task', title: 'Seeded paused task' },
    waiting: { name: 't-3', handle: 't-3-seeded-waiting-task', title: 'Seeded waiting task' },
    done: { name: 't-4', handle: 't-4-seeded-done-task', title: 'Seeded done task' },
  },
  /** In Activity. */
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
const BROWSER_CHANNELS = ['chrome', 'msedge'] as const
// Shorter than a test's own, so what was waited for is named
const WAIT_MS = 10_000

/** The site of a seeded checkout, open in a browser. */
export type BrowserSite = {
  /** The main checkout the site serves, a temp folder. */
  readonly checkout: string
  /** A page of its own for each test. */
  readonly page: Page
  /** The errors of the page's console and code, and its requests that failed. */
  readonly faults: readonly string[]
  /** Goes to a place by its address: `#/inbox`. */
  readonly open: (address: string) => Promise<void>
}

type Served = { readonly checkout: string; readonly url: string; readonly browser: Browser }
type Visit = { readonly context: BrowserContext; readonly page: Page; readonly faults: string[] }
type Closer = () => unknown

// What a test does on the site is done for real: only these are served
const madeCheckouts = new Set<string>()

/**
 * The site of a seeded temp checkout for the suite that calls it, in the installed Chrome or Edge: one server and one
 * browser for the suite, a fresh page for each test.
 */
export function useBrowserSite(): BrowserSite {
  const closers: Closer[] = []
  let served: Served | undefined
  let visit: Visit | undefined
  beforeAll(async () => {
    served = await serveSeededSite(closers)
  })
  beforeEach(async () => {
    visit = await visitWith(requireThere(served).browser)
  })
  afterEach(async () => {
    const over = visit
    visit = undefined
    await over?.context.close()
  })
  afterAll(async () => {
    served = undefined
    await closeAll(closers)
  })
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
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'work-site-'))
  closers.push(() => {
    fs.rmSync(folder, { recursive: true, force: true, maxRetries: 5 })
  })
  const checkout = makeSeededCheckout(path.join(folder, 'checkout'))
  // A cache of its own: the one in the repo is of the site the owner may be running
  const site = await startSiteOf(checkout, path.join(folder, 'vite'))
  closers.push(site.stop)
  const browser = await launchInstalledBrowser()
  closers.push(() => {
    return browser.close()
  })
  return { checkout, url: site.url, browser }
}

async function startSiteOf(checkout: string, viteCache: string): ReturnType<typeof startSiteServer> {
  if (!madeCheckouts.has(checkout)) {
    throw new Error(`${checkout} is not a checkout made for a test: no site is started on it`)
  }
  return await startSiteServer(checkout, {
    port: await findFreePort(),
    run: runGit,
    reports: { checkout, isMaking: false },
    viteCache,
  })
}

async function closeAll(closers: Closer[]): Promise<void> {
  const failures: Error[] = []
  for (const close of closers.splice(0).reverse()) {
    try {
      await close()
    } catch (error) {
      failures.push(toError(error))
    }
  }
  if (failures.length) {
    throw new AggregateError(failures, 'the browser site did not close')
  }
}

async function launchInstalledBrowser(): Promise<Browser> {
  const failures: Error[] = []
  for (const channel of BROWSER_CHANNELS) {
    try {
      return await chromium.launch({ channel, headless: true })
    } catch (error) {
      failures.push(toError(error))
    }
  }
  const why = failures.map(({ message }) => {
    return message
  })
  throw new Error(`a browser test needs Chrome or Edge installed:\n${why.join('\n')}`)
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
    faults.push(`${request.url()}: ${request.failure()?.errorText}`)
  })
  page.on('response', (response) => {
    if (!response.ok()) {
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
  madeCheckouts.add(checkout)
  const repo = initGitRepo(checkout)
  repo.write('.gitignore', '.work/\n.dist/\n')
  writeFileIn(checkout, LAW_BOOK_FILE, lawBookJson(LAW_BOOK))
  repo.commit()
  seedEvents(checkout)
  repo.commit(`Task: ${SEEDED.items.paused.handle}`)
  seedReport(checkout)
  return checkout
}

const SPEC = [
  `# ${SEEDED.work.title}`,
  '### Subtask 1: Build (build, sonnet)',
  '### Subtask 2: Review (review, opus)',
  '### Subtask 3: Prepush (gate: yarn prepush)',
].join('\n\n')

function seedEvents(checkout: string): void {
  // Before the commits, which are read only since a work or task was opened
  const openedAt = new Date(Date.now() - hoursToMs(1)).toISOString()
  const { handle: work, title } = SEEDED.work
  const { backlog } = SEEDED.items
  writeFileIn(checkout, `${folderOfHandle(openedAt, work)}/${SPEC_FILE_NAME}`, `${SPEC}\n`)
  writeEvents(
    checkout,
    openedAt,
    newEvent('work-opened', { work, title }),
    ...taskEvents(),
    newEvent('queued', { queued: backlog.handle, title: backlog.title, start: '/work seeded' }),
    newEvent('note', { text: SEEDED.note })
  )
}

function taskEvents(): NewEvent[] {
  const { inProgress, paused, waiting, done } = SEEDED.items
  const [yes, no] = SEEDED.question.says
  const opened = [inProgress, paused, waiting, done].map(({ handle, title }) => {
    return newEvent('task-opened', { task: handle, title })
  })
  return [
    ...opened,
    newEvent('awaiting-owner', {
      task: waiting.handle,
      question: SEEDED.question.text,
      options: ['It is', 'It is not'],
      says: [yes, no],
      pick: yes,
    }),
    newEvent('held', { task: paused.handle, until: 'the test', starts: 'on-word' }),
    newEvent('task-closed', { task: done.handle, outcome: 'done' }),
  ]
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
