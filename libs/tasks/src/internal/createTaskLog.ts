import type { PrintLine } from './PrintLine'
import type { TaskLog } from '../types/TaskLog'

/**
 * The log of one task: each line of what it prints, with what `formatPrefix` gives for the task in front (by default
 * `[<task name>]:`), and a space.
 */
export function createTaskLog(
  name: string,
  print: PrintLine,
  formatPrefix: (name: string) => string = (one) => {
    return `[${one}]:`
  }
): TaskLog {
  const prefix = formatPrefix(name)
  const printLines = (message: string, stream: 'stdout' | 'stderr') => {
    for (const line of message.split(/\r?\n/)) {
      print(`${prefix} ${line}`, stream)
    }
  }
  return {
    log: (message) => {
      return printLines(message, 'stdout')
    },
    error: (message) => {
      return printLines(message, 'stderr')
    },
    line: (line, stream) => {
      return printLines(line, stream)
    },
  }
}
