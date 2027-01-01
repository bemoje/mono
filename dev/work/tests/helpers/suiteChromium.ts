import type { Browser } from 'playwright-core'
import type { ChildProcess } from 'node:child_process'
import { chromium } from 'playwright-core'
import crypto from 'node:crypto'
import diagnostics from 'node:diagnostics_channel'
import { endWindowsTree } from './endWindowsTree'
import { setTimeout } from 'node:timers/promises'

// Of the start of Chromium
const LAUNCH_MS = 120_000
// Of each step of a stop: together they are under the limit of a stop in `browserSite`, so the step is named
const TREE_MS = 60_000
const EXIT_MS = 30_000
const DOWNLOAD_COMMAND = 'yarn workspace @bemoje/work download-browser'
// Node tells here of each child process this process makes
const CHILD_PROCESSES = 'child_process'

type Followed = {
  readonly child: ChildProcess
  readonly startedAfterMs: number
  /** When the process was gone, in ms. */
  readonly exited: Promise<number>
}

/**
 * The Chromium of Playwright for one suite. `stop` ends the process that `start` launched, also when the start failed,
 * and every process it started. Start it while no other thread starts a process: on Windows a process gets every handle
 * that is open to inherit at that moment, the pipes of one that another thread is starting too.
 *
 * Not by Playwright's `kill()`, which can hang: its taskkill blocks the thread with no limit and is not checked, and it
 * waits for the removal of the profile, minutes when a file of it stays busy. Playwright still removes the profile once the
 * browser has closed; nothing waits for it.
 */
export function makeSuiteChromium(): { start: () => Promise<Browser>; stop: () => Promise<void> } {
  // Chromium ignores an argument it does not know: it tells this launch from what else this process starts meanwhile
  const mark = `--suite-of-work-tests=${crypto.randomUUID()}`
  const followed: Followed[] = []
  const follow = (message: unknown) => {
    followed.push(followChild((message as { process: ChildProcess }).process))
  }
  return {
    start: async () => {
      diagnostics.subscribe(CHILD_PROCESSES, follow)
      try {
        return await launch(mark)
      } finally {
        diagnostics.unsubscribe(CHILD_PROCESSES, follow)
      }
    },
    stop: async () => {
      const launched = followed.find(({ child }) => {
        return child.pid !== undefined && child.spawnargs.includes(mark)
      })
      if (launched) {
        await endTree(launched)
      }
    },
  }
}

function followChild(child: ChildProcess): Followed {
  return {
    child,
    startedAfterMs: Date.now(),
    exited: new Promise((resolve) => {
      child.once('exit', () => {
        resolve(Date.now())
      })
    }),
  }
}

async function launch(mark: string): Promise<Browser> {
  try {
    return await chromium.launch({ headless: true, timeout: LAUNCH_MS, args: [mark] })
  } catch (error) {
    const advice = `if it is not there, run this, not what Playwright says: ${DOWNLOAD_COMMAND}`
    throw new Error(`the Chromium of Playwright did not start; ${advice}`, { cause: error })
  }
}

async function endTree({ child, startedAfterMs, exited }: Followed): Promise<void> {
  // Node holds the process, so its id stays its own, until it has told of the exit
  const hasExited = child.exitCode !== null || child.signalCode !== null
  const root = { pid: child.pid!, startedAfterMs, ownIdUntilMs: hasExited ? await exited : Date.now() }
  const wrong = process.platform === 'win32' ? await endWindowsTree(root, TREE_MS) : await endGroup(root.pid)
  // By the handle node holds, also when the above could not
  child.kill('SIGKILL')
  if (!(await comesInTime(exited))) {
    throw new Error(`the browser process ${child.pid} is not gone ${EXIT_MS} ms after its kill; ${wrong}`)
  }
  // Its pipes may be held by others: closed from this side, Playwright hears that the browser has closed
  for (const pipe of child.stdio) {
    pipe?.destroy()
  }
  if (wrong !== undefined) {
    throw new Error(`the browser process ${child.pid} is gone, what it started may not be: ${wrong}`)
  }
}

// Playwright starts it as the leader of a process group
async function endGroup(leader: number): Promise<string | undefined> {
  for (const end = Date.now() + EXIT_MS; Date.now() < end; await setTimeout(20)) {
    try {
      process.kill(-leader, 'SIGKILL')
    } catch (error) {
      const { code, message } = error as NodeJS.ErrnoException
      return code === 'ESRCH' ? undefined : message
    }
  }
  return `the process group ${leader} is not gone ${EXIT_MS} ms after its kill`
}

async function comesInTime(event: Promise<unknown>): Promise<boolean> {
  const overdue = new AbortController()
  const came = event.then(() => {
    return true
  })
  try {
    return await Promise.race([came, setTimeout(EXIT_MS, false, { signal: overdue.signal })])
  } finally {
    overdue.abort()
  }
}
