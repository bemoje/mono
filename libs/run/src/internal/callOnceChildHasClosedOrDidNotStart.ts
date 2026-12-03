import type { ChildProcess } from 'node:child_process'

/**
 * Calls back once the run of a child is over: when it has closed, or at once when it did not start (it has no pid).
 * By the child's events, not by the promise of the subprocess: a handler on that promise counts as the caller's, so a
 * failure that nobody awaits would no longer end this process as an unhandled rejection.
 */
export default function callOnceChildHasClosedOrDidNotStart(child: ChildProcess, callback: () => void): void {
  if (child.pid === undefined) {
    callback()
  } else {
    child.once('close', callback)
  }
}
