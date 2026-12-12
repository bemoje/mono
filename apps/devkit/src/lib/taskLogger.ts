import type { Logger } from '@bemoje/node/Logger'
import type { TaskLog } from '@bemoje/tasks/TaskLog'
import { format } from 'node:util'

/**
 * A `Logger` that prints to the log of a task, so that a devkit command run as a task (it takes a `Logger`) prints each
 * line with the task's name in front. The arguments are formatted as `console.log` formats them; a warning and an
 * error are printed as errors of the task.
 */
export function taskLogger(log: TaskLog): Logger {
  const out = (...args: unknown[]) => {
    return log.log(format(...args))
  }
  const err = (...args: unknown[]) => {
    return log.error(format(...args))
  }
  return { start: out, done: out, info: out, log: out, debug: out, warn: err, error: err }
}
