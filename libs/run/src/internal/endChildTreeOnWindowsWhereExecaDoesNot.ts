import type { ChildProcess } from 'node:child_process'
import type { Options } from 'execa'
import endChildTreeWhenThisProcessExits from './endChildTreeWhenThisProcessExits'
import endWhatExitedChildLeftRunningOnWindows from './endWhatExitedChildLeftRunningOnWindows'
import platform from './platform'

/**
 * On Windows, unless the caller set `killDescendants: false`, ends every process the child started where execa ends
 * only the child, hidden, until the run has settled:
 *
 * - When execa ended the child (`cancelSignal`, `timeout`, `maxBuffer`, `kill()`), and when `cancelSignal` or
 *   `timeout` comes after the child exited: what it left running, which also holds its output open so that the run
 *   would not end. Execa ends nothing of a child that has exited, and with `killDescendants` its taskkill is not hidden.
 * - When this process exits, unless the caller turned `cleanup` off or the child is `detached`: execa's `cleanup` (off
 *   on Windows, `endWholeTreeByDefault`) starts its taskkill without waiting for it, so it dies with this process.
 *
 * @param options - As the caller gave them.
 */
export default function endChildTreeOnWindowsWhereExecaDoesNot(
  subprocess: PromiseLike<unknown> & { nodeChildProcess: ChildProcess },
  options: Options
): void {
  if (!platform.isWindows() || options.killDescendants === false) {
    return
  }
  const child = subprocess.nodeChildProcess
  const startedAt = Date.now()
  let exitedAt: number | undefined
  let isEnded = false
  const endWhatChildLeftRunning = () => {
    if (exitedAt !== undefined && !isEnded) {
      isEnded = true
      void endWhatExitedChildLeftRunningOnWindows(child.pid!, startedAt + 1, exitedAt)
    }
  }
  child.once('exit', () => {
    exitedAt = Date.now()
    if (child.killed) {
      endWhatChildLeftRunning()
    }
  })

  const stopEach: (() => void)[] = []
  if (options.cleanup !== false && !options.detached) {
    stopEach.push(endChildTreeWhenThisProcessExits(child))
  }
  if (options.cancelSignal) {
    const signal = options.cancelSignal
    signal.addEventListener('abort', endWhatChildLeftRunning)
    stopEach.push(() => signal.removeEventListener('abort', endWhatChildLeftRunning))
  }
  if (options.timeout) {
    const timer = setTimeout(endWhatChildLeftRunning, options.timeout)
    stopEach.push(() => clearTimeout(timer))
  }
  const stopAll = () => stopEach.forEach((stop) => stop())
  void subprocess.then(stopAll, stopAll)
}
