import type { ChildProcess } from 'node:child_process'
import type { Options } from 'execa'
import endChildTreeWhenThisProcessExits from './endChildTreeWhenThisProcessExits'
import platform from './platform'
import startWindowsJobHelper from './startWindowsJobHelper'

let helperOfThisProcess: ReturnType<typeof startWindowsJobHelper> | undefined

// Ready in 0.4 s, 0.6 s with five starting at once: once out, what is sent still waits for it
const WAIT_FOR_HELPER_AT_MOST_MS = 2000

/**
 * Prepares, before the child is started, to end on Windows every process it starts, hidden, unless the caller set
 * `killDescendants: false`; the returned function follows the child once started, until the run has settled. A job
 * object of the job helper holds the tree whatever its parent ids say: msys starts a program by a process that exits,
 * and a launcher may exit too. The first run starts the helper, and waits for it only for a child that
 * `orphansWhatItStarts`; any other the helper takes when ready, with what it has started by then, by parent ids.
 *
 * - The job is ended when execa ended the child (`kill()`, `timeout`, `cancelSignal`, `maxBuffer`), and when `timeout`
 *   or `cancelSignal` comes after the child exited: execa ends only the child, and with `killDescendants` not hidden.
 * - It is ended when this process ends in any way, unless the caller turned `cleanup` off or the child is `detached`.
 * - When the run settles otherwise, it is released: what the child left running lives on.
 *
 * Not held: what a first child that is not msys starts by a process that exits before the helper is ready. While the
 * helper is not ready, and where it cannot run, the tree is ended when this process exits by taskkill, which finds it
 * by parent ids (`endChildTreeWhenThisProcessExits`).
 *
 * @param options - As the caller gave them.
 * @param orphansWhatItStarts - Whether the processes the child starts lose their parent at once.
 */
export default function prepareToEndChildTreeOnWindows(
  options: Options,
  orphansWhatItStarts: boolean
): (child: ChildProcess) => void {
  if (!platform.isWindows() || options.killDescendants === false) {
    return () => {}
  }
  helperOfThisProcess ??= startWindowsJobHelper()
  const helper = helperOfThisProcess
  if (orphansWhatItStarts) {
    helper.waitWhileStarting(WAIT_FOR_HELPER_AT_MOST_MS)
  }
  const startedAtMs = Date.now()
  const endsWithThisProcess = options.cleanup !== false && !options.detached
  return (child) => {
    const pid = child.pid
    // It did not start: there is no tree
    if (pid === undefined) {
      return
    }
    helper.add(pid, startedAtMs, endsWithThisProcess)
    const stopEach: (() => void)[] = []
    if (helper.status() !== 'ready' && endsWithThisProcess) {
      stopEach.push(endChildTreeWhenThisProcessExits(child, () => helper.status() === 'ready'))
    }
    let isEnded = false
    const endTree = () => {
      isEnded = true
      helper.end(pid)
    }
    child.once('exit', () => {
      if (child.killed) {
        endTree()
      }
    })
    // A cancel that the child handles itself (`gracefulCancel`) is the child's to end on
    if (options.cancelSignal && !options.gracefulCancel) {
      const signal = options.cancelSignal
      signal.addEventListener('abort', endTree)
      stopEach.push(() => signal.removeEventListener('abort', endTree))
    }
    if (options.timeout) {
      const timer = setTimeout(endTree, options.timeout)
      stopEach.push(() => clearTimeout(timer))
    }
    const settle = () => {
      stopEach.forEach((stop) => stop())
      if (!isEnded) {
        helper.release(pid)
      }
    }
    // Not by the promise of the subprocess: see callOnceChildHasClosedOrDidNotStart
    child.once('close', settle)
  }
}
