import type { Task } from '../types/Task'

/** The kinds of files a task declares. */
export type FilesKey = 'inputFiles' | 'configFiles' | 'outputFiles' | 'fixable.outputFiles'

/**
 * The globs of one kind of files of a task, a function of them called with the root; undefined when the task declares
 * none.
 *
 * @throws {TypeError} If the function does not give a list of strings.
 */
export default function resolveGlobs(task: Task, key: FilesKey, root: string): readonly string[] | undefined {
  const globs = key === 'fixable.outputFiles' ? task.fixable?.outputFiles : task[key]
  if (typeof globs !== 'function') {
    return globs
  }
  const given: unknown = globs({ root })
  if (
    !Array.isArray(given) ||
    !given.every((one) => {
      return typeof one === 'string'
    })
  ) {
    throw new TypeError(`The ${key} of ${task.name} must be a list of globs, got ${String(given)}`)
  }
  return given
}
