import type { Browser } from 'playwright-core'
import type { ChildProcess } from 'node:child_process'
import { chromium } from 'playwright-core'
import cp from 'node:child_process'
import crypto from 'node:crypto'
import diagnostics from 'node:diagnostics_channel'

// Of the start of Chromium
const LAUNCH_MS = 120_000
// Of each step of a stop: the three together are under the limit of a stop in `browserSite`, so the step is named
const STEP_MS = 30_000
const DOWNLOAD_COMMAND = 'yarn workspace @bemoje/work download-browser'
// Node tells here of each child process this process makes
const CHILD_PROCESSES = 'child_process'

type Followed = {
  readonly child: ChildProcess
  /** The process is gone. */
  readonly exited: Promise<void>
  /** Its pipes are closed too, which the processes it started inherit: none of them is left. */
  readonly closed: Promise<void>
}

/**
 * The Chromium of Playwright for one suite. `stop` ends the process that `start` launched, also when the start failed,
 * and every process it started.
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
    exited: new Promise((resolve) => {
      child.once('exit', () => {
        resolve()
      })
    }),
    closed: new Promise((resolve) => {
      child.once('close', () => {
        resolve()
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

async function endTree({ child, exited, closed }: Followed): Promise<void> {
  let treeKill = 'it had ended by itself'
  if (child.exitCode === null && child.signalCode === null) {
    // The tree first, while it is whole: a Chromium process that is stuck outlives the one that started it
    treeKill = await killTree(child.pid!)
    // By the handle node holds, which needs no other program
    child.kill('SIGKILL')
  }
  if (!(await comesInTime(exited))) {
    throw new Error(`the browser process ${child.pid} is not gone; the kill of its tree: ${treeKill}`)
  }
  if (!(await comesInTime(closed))) {
    throw new Error(
      `the browser process ${child.pid} is gone, one that it started is not; the kill of its tree: ${treeKill}`
    )
  }
}

// How it went, for the error of the step that fails: the kill by handle follows whatever it says. The pid is still of
// that process: node holds its handle until it has told of the exit
async function killTree(pid: number): Promise<string> {
  if (process.platform !== 'win32') {
    // Playwright starts it as the leader of a process group
    process.kill(-pid, 'SIGKILL')
    return 'SIGKILL to its process group'
  }
  const taskkill = cp.spawn('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true })
  let outcome = `taskkill did not end in ${STEP_MS} ms`
  const ended = new Promise<void>((resolve) => {
    taskkill.once('error', (error) => {
      outcome = error.message
      resolve()
    })
    taskkill.once('exit', (code) => {
      outcome = `taskkill ended with exit code ${code}`
      resolve()
    })
  })
  if (!(await comesInTime(ended))) {
    taskkill.kill('SIGKILL')
  }
  return outcome
}

async function comesInTime(event: Promise<void>): Promise<boolean> {
  let limit: ReturnType<typeof setTimeout> | undefined
  const overdue = new Promise<boolean>((resolve) => {
    limit = setTimeout(() => {
      resolve(false)
    }, STEP_MS)
  })
  const came = event.then(() => {
    return true
  })
  try {
    return await Promise.race([came, overdue])
  } finally {
    clearTimeout(limit)
  }
}
