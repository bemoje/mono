import type { ChildProcess } from 'node:child_process'
import type { Options } from 'execa'
import platform from './platform'
import prepareMarkInEnvironmentToEndChildTree from './prepareMarkInEnvironmentToEndChildTree'
import prepareWindowsJobToEndChildTree from './prepareWindowsJobToEndChildTree'

/**
 * Prepares, before the child is started, to end every process it starts, unless the caller set `killDescendants:
 * false`: on Windows by a job object (`prepareWindowsJobToEndChildTree`), elsewhere by a mark in the environment of the
 * child (`prepareMarkInEnvironmentToEndChildTree`), where there is no `/proc` not at all. It gives the options to start
 * the child with, and what follows the child once started, until the run has settled.
 *
 * - The tree is ended when execa ended the child (`kill()`, `timeout`, `cancelSignal`, `maxBuffer`), and when `timeout`
 *   or `cancelSignal` comes after the child exited, before the subprocess settled: execa ends only the child, or its
 *   process group.
 * - It is ended when this process ends, unless the caller turned `cleanup` off or the child is `detached`.
 * - When the run settles otherwise, it is released: what the child left running lives on.
 *
 * @param options - As the caller gave them.
 * @param orphansWhatItStarts - Whether the processes the child starts lose their parent at once.
 */
export default function prepareToEndChildTree(
  options: Options,
  orphansWhatItStarts: boolean
): { options: Options; followChild: (child: ChildProcess) => void } {
  const endsWithThisProcess = options.cleanup !== false && !options.detached
  const way =
    options.killDescendants === false
      ? undefined
      : platform.isWindows()
        ? prepareWindowsJobToEndChildTree(options, orphansWhatItStarts, endsWithThisProcess)
        : prepareMarkInEnvironmentToEndChildTree(options, endsWithThisProcess)
  if (!way) {
    return { options, followChild: () => {} }
  }
  return {
    options: way.options,
    followChild: (child) => {
      const pid = child.pid
      // It did not start: there is no tree
      if (pid === undefined) {
        return
      }
      const tree = way.follow(child, pid)
      const stopEach = [tree.stopFollowing]
      let isEnded = false
      const endTree = () => {
        isEnded = true
        tree.end()
      }
      // The subprocess settles once the child has exited and its output has ended, which can be before 'close'
      const endTreeUnlessSettled = () => {
        const hasSettled =
          (child.exitCode !== null || child.signalCode !== null) &&
          [child.stdout, child.stderr].every((output) => !output || output.readableEnded)
        if (!hasSettled) {
          endTree()
        }
      }
      child.once('exit', () => {
        // Off Windows execa signals the process group of the child, which does not mark the child killed
        if (child.killed || child.signalCode !== null) {
          endTree()
        }
      })
      // A cancel that the child handles itself (`gracefulCancel`) is the child's to end on
      if (options.cancelSignal && !options.gracefulCancel) {
        const signal = options.cancelSignal
        signal.addEventListener('abort', endTreeUnlessSettled)
        stopEach.push(() => signal.removeEventListener('abort', endTreeUnlessSettled))
      }
      if (options.timeout) {
        const timer = setTimeout(endTreeUnlessSettled, options.timeout)
        stopEach.push(() => clearTimeout(timer))
      }
      const settle = () => {
        stopEach.forEach((stop) => stop())
        if (!isEnded) {
          tree.release()
        }
      }
      // Not by the promise of the subprocess: see callOnceChildHasClosedOrDidNotStart
      child.once('close', settle)
    },
  }
}
