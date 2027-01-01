import type { PageAsk } from './pageDesk'
import type { PageSaid } from './pageDesk'
import { fileURLToPath } from 'node:url'
import { runFile } from '@bemoje/run/runFile'

const PROCESS_FILE = fileURLToPath(new URL('./pageProcess.ts', import.meta.url))

/** The process that makes the pages, as its desk holds it. */
export type PageProcess = {
  readonly ask: (asked: PageAsk) => void
  /** Ends it at once, whatever it does, and resolves when it is gone. */
  readonly end: () => Promise<void>
}

/** Starts the process that makes the pages of `mainCheckout`, and tells what it says, and once that it has ended. */
export type StartPageProcess = (
  mainCheckout: string,
  hear: { readonly said: (said: PageSaid) => void; readonly ended: () => void }
) => PageProcess

/**
 * Starts it as a process, not as a thread. On Windows a process gets every pipe that is open to inherit when it starts,
 * also that of a git which another thread of the same process is starting, and a wait for that git then lasts as long as
 * the process that got its pipe. So all that a process of the site starts is started by its one thread.
 *
 * It does not keep this process running, and ends with it. What it prints, this process prints.
 */
export const startPageProcess: StartPageProcess = (mainCheckout, { said, ended }) => {
  const running = runFile(PROCESS_FILE, [mainCheckout], {
    ipc: true,
    stdout: 'inherit',
    stderr: 'inherit',
    // Every message would be kept
    buffer: false,
    reject: false,
    // It starts only git that reads: tracking it would cost a helper process
    killDescendants: false,
  })
  const child = running.nodeChildProcess
  child.on('message', (message) => {
    // The cast holds because that file says nothing else
    said(message as PageSaid)
  })
  child.unref()
  child.channel?.unref()
  const gone = running.then(() => {
    ended()
  })
  return {
    ask: (asked) => {
      // One that cannot be told has ended, or is ending
      child.send(asked, () => {})
    },
    end: async () => {
      child.ref()
      child.kill('SIGKILL')
      await gone
    },
  }
}
