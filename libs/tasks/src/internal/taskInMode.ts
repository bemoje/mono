import type { FilesKey } from './resolveGlobs'
import type { Task } from '../types/Task'
import globMatcher from './globMatcher'
import resolveGlobs from './resolveGlobs'

/** What holds for a task in a run with fix on or off. */
export type TaskInMode = {
  /** The run has fix on and the task is fixable. */
  readonly isFix: boolean
  readonly after: readonly Task[]
  readonly isSafeToKill: boolean
  /** The globs of what it writes, one list for each option: a `!` excludes from its own list only. */
  readonly outputGlobs: (root: string) => (readonly string[])[]
  /** Whether it writes a file, from the root or absolute: the globs are compiled once for each call. */
  readonly writesOf: (root: string) => (file: string) => boolean
}

/**
 * What holds for a task in a run with fix on or off: a fixable task with fix on also writes `fixable.outputFiles`, also
 * starts after `fixable.after`, and is not safe to kill. Any other task is the same in both.
 */
export default function taskInMode(task: Task, isFixRun: boolean): TaskInMode {
  const fixable = isFixRun ? task.fixable : undefined
  const keys: FilesKey[] = fixable ? ['outputFiles', 'fixable.outputFiles'] : ['outputFiles']
  const outputGlobs = (root: string) => {
    return keys.flatMap((key) => {
      const globs = resolveGlobs(task, key, root)
      return globs ? [globs] : []
    })
  }
  return {
    isFix: fixable !== undefined,
    after: fixable ? [...task.after, ...fixable.after] : task.after,
    isSafeToKill: task.isSafeToKill && !fixable,
    outputGlobs,
    writesOf: (root) => {
      const matchers = outputGlobs(root).map((globs) => {
        return globMatcher(globs, root)
      })
      return (file) => {
        return matchers.some((matches) => {
          return matches(file)
        })
      }
    },
  }
}
