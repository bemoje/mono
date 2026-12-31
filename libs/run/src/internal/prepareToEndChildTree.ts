import type { Options } from 'execa'
import type { ResultPromise } from 'execa'
import { platform } from './platform'
import { prepareMarkInEnvironmentToEndChildTree } from './prepareMarkInEnvironmentToEndChildTree'
import { prepareWindowsJobToEndChildTree } from './prepareWindowsJobToEndChildTree'

/**
 * Prepares, before the child is started, to end every process it starts, unless the caller set
 * `killDescendants: false`: on Windows by a job object, elsewhere by a mark in the environment of the child, where
 * there is no `/proc` not at all. It gives the options to start the child with, and what follows the subprocess once
 * started, until the run has settled.
 *
 * - The tree is ended once the child is gone, not before: the child may answer the signal (on Windows a Ctrl+C), and
 *   on Windows the job holds the child too. When the caller's kill, timeout or cancel signal came before the
 *   subprocess settled, also when the child answered by exiting with a code, and when a signal ended the child (also
 *   for too much output): execa ends only the child, or its process group.
 * - It is ended when this process ends, unless the child is detached or `cleanup: false`. On Windows `cleanup: false`
 *   does not keep it: node ends the child, and with it what the job holds.
 * - When the run settles otherwise, it is released: what the child left running lives on, on Windows until this
 *   process ends, unless the child was detached.
 */
export function prepareToEndChildTree(
  /** As the caller gave them. */
  options: Options,
  {
    orphansWhatItStarts,
  }: {
    /** Whether the processes the child starts lose their parent at once. */
    orphansWhatItStarts: boolean
  }
): { options: Options; followChild: (subprocess: Pick<ResultPromise, 'nodeChildProcess' | 'kill'>) => void } {
  const endsWithThisProcess = options.cleanup !== false && !options.detached
  const way =
    options.killDescendants === false
      ? undefined
      : platform.isWindows()
        ? prepareWindowsJobToEndChildTree(options, { orphansWhatItStarts, endsWithThisProcess })
        : prepareMarkInEnvironmentToEndChildTree(options, { endsWithThisProcess })
  if (!way) {
    return { options, followChild: () => {} }
  }
  return {
    options: way.options,
    followChild: (subprocess) => {
      const child = subprocess.nodeChildProcess
      const pid = child.pid
      // It did not start: there is no tree
      if (pid === undefined) {
        return
      }
      const tree = way.follow(child, pid)
      const stopEach = [tree.stopFollowing]
      let isEnded = false
      const endTreeOnceChildIsGone = () => {
        if (isEnded) {
          return
        }
        isEnded = true
        if (child.exitCode === null && child.signalCode === null) {
          child.once('exit', () => {
            return tree.end()
          })
        } else {
          tree.end()
        }
      }
      // The subprocess settles once the child has exited and its output has
      // ended, which can be before 'close'
      const endTreeUnlessSettled = () => {
        const hasSettled =
          (child.exitCode !== null || child.signalCode !== null) &&
          [child.stdout, child.stderr].every((output) => {
            return !output || output.readableEnded
          })
        if (!hasSettled) {
          endTreeOnceChildIsGone()
        }
      }
      child.once('exit', () => {
        if (child.signalCode !== null) {
          endTreeOnceChildIsGone()
        }
      })
      // The same on every system: off Windows execa signals the process group,
      // which does not mark the child killed
      const kill = subprocess.kill as (...args: unknown[]) => boolean
      subprocess.kill = ((...args: unknown[]) => {
        const isSent = kill(...args)
        if (args[0] !== 0) {
          endTreeUnlessSettled()
        }
        return isSent
      }) as typeof subprocess.kill
      // A cancel that the child handles itself (a graceful one) is the child's
      // to end on
      if (options.cancelSignal && !options.gracefulCancel) {
        const signal = options.cancelSignal
        signal.addEventListener('abort', endTreeUnlessSettled)
        stopEach.push(() => {
          return signal.removeEventListener('abort', endTreeUnlessSettled)
        })
      }
      if (options.timeout) {
        const timer = setTimeout(endTreeUnlessSettled, options.timeout)
        stopEach.push(() => {
          return clearTimeout(timer)
        })
      }
      const settle = () => {
        stopEach.forEach((stop) => {
          return stop()
        })
        if (!isEnded) {
          tree.release()
        }
      }
      // Not by the promise of the subprocess: a handler on it counts as the
      // caller's, so a failure that nobody awaits would no longer end this
      // process
      child.once('close', settle)
    },
  }
}
