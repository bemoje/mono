import type { ChildProcess } from 'node:child_process'
import type { Options } from 'execa'
import endChildTreeWhenThisProcessExits from './endChildTreeWhenThisProcessExits'
import platform from './platform'
import startWindowsJobHelper from './startWindowsJobHelper'

let helperOfThisProcess: ReturnType<typeof startWindowsJobHelper> | undefined

/**
 * Prepares, before the child is started, to end on Windows every process it starts, hidden, unless the caller set
 * `killDescendants: false`; the returned function follows the child once started, until the run has settled. A job
 * object of the job helper (started by the first run, which waits for it) holds the tree whatever its parent ids say:
 * msys starts a program by a process that exits, and a launcher may exit too.
 *
 * - The job is ended when execa ended the child (`kill()`, `timeout`, `cancelSignal`, `maxBuffer`), and when `timeout`
 *   or `cancelSignal` comes after the child exited: execa ends only the child, and with `killDescendants` not hidden.
 * - It is ended when this process ends in any way, unless the caller turned `cleanup` off or the child is `detached`.
 * - When the run settles otherwise, it is released: what the child left running lives on.
 *
 * Where the helper cannot run, the tree is ended only when this process exits, by taskkill, which finds it by parent
 * ids (`endChildTreeWhenThisProcessExits`).
 *
 * @param options - As the caller gave them.
 */
export default function prepareToEndChildTreeOnWindows(
  options: Options
): (subprocess: PromiseLike<unknown> & { nodeChildProcess: ChildProcess }) => void {
  if (!platform.isWindows() || options.killDescendants === false) {
    return () => {}
  }
  helperOfThisProcess ??= startWindowsJobHelper()
  const helper = helperOfThisProcess
  const startedAtMs = Date.now()
  const endsWithThisProcess = options.cleanup !== false && !options.detached
  return (subprocess) => {
    const child = subprocess.nodeChildProcess
    const pid = child.pid!
    helper.add(pid, startedAtMs, endsWithThisProcess)
    const stopEach: (() => void)[] = []
    if (helper.status() === 'failed' && endsWithThisProcess) {
      stopEach.push(endChildTreeWhenThisProcessExits(child))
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
    if (options.cancelSignal) {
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
    void subprocess.then(settle, settle)
  }
}
