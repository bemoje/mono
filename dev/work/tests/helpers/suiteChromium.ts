import type { Browser } from 'playwright-core'
import type { ChildProcess } from 'node:child_process'
import { chromium } from 'playwright-core'
import crypto from 'node:crypto'
import diagnostics from 'node:diagnostics_channel'
import { setTimeout } from 'node:timers/promises'
import { startWindowsTreeHolder } from './holdWindowsTree'
import type { WindowsTreeHolder } from './holdWindowsTree'

// Of the start of Chromium
const LAUNCH_MS = 120_000
// Of the end of a process group: under the limit of a stop in `browserSite`, so the step is named
const GROUP_MS = 60_000
const DOWNLOAD_COMMAND = 'yarn workspace @bemoje/work download-browser'
// Node tells here of each child process this process makes, before it starts it
const CHILD_PROCESSES = 'child_process'

type Launched = { readonly child: ChildProcess; readonly pid: number }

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
  let holder: WindowsTreeHolder | undefined
  let launched: Launched | undefined
  const follow = (message: unknown) => {
    const { process: child } = message as { process: ChildProcess }
    child.once('spawn', () => {
      if (child.spawnargs.includes(mark)) {
        // The cast holds because it has started
        launched = { child, pid: child.pid as number }
        holder?.hold(launched.pid)
        child.once('exit', () => {
          holder?.noteExit()
        })
      }
    })
  }
  return {
    start: async () => {
      holder = process.platform === 'win32' ? await startWindowsTreeHolder() : undefined
      diagnostics.subscribe(CHILD_PROCESSES, follow)
      try {
        return await launch(mark)
      } finally {
        diagnostics.unsubscribe(CHILD_PROCESSES, follow)
      }
    },
    stop: async () => {
      const wrong = holder ? await holder.end() : launched && (await endGroup(launched.pid))
      if (launched) {
        letGoOf(launched.child)
      }
      if (wrong !== undefined) {
        throw new Error(`the browser process ${launched?.pid} or what it started is not gone: ${wrong}`)
      }
    },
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

// Playwright starts it as the leader of a process group
async function endGroup(leader: number): Promise<string | undefined> {
  for (const end = Date.now() + GROUP_MS; Date.now() < end; await setTimeout(20)) {
    try {
      process.kill(-leader, 'SIGKILL')
    } catch (error) {
      const { code, message } = error as NodeJS.ErrnoException
      return code === 'ESRCH' ? undefined : message
    }
  }
  return `the process group ${leader} is not gone ${GROUP_MS} ms after its kill`
}

function letGoOf(child: ChildProcess): void {
  // By the handle node holds, also when the above could not
  child.kill('SIGKILL')
  // Its pipes may be held by others: closed from this side, Playwright hears that the browser has closed
  for (const pipe of child.stdio) {
    pipe?.destroy()
  }
}
