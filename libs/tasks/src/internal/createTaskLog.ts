import type { TaskLog } from '../types/TaskLog'

/** Where a run's lines go: a line, and the stream it is for. */
export type PrintLine = (line: string, stream: 'stdout' | 'stderr') => void

/**
 * The log of one task: each line of what it prints, with what `formatPrefix` gives for the task in front (by default
 * `[<task name>]:`), and a space.
 */
export default function createTaskLog(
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
