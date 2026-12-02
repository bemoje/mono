import type { TaskLog } from '../task/Task'

/** Where a run's lines go: a line, and the stream it is for. */
export type PrintLine = (line: string, stream: 'stdout' | 'stderr') => void

/** The log of one task: each line of what it prints, with `[<task name>]:` in front. */
export default function createTaskLog(name: string, print: PrintLine): TaskLog {
  const printLines = (message: string, stream: 'stdout' | 'stderr') => {
    for (const line of message.split(/\r?\n/)) {
      print(`[${name}]: ${line}`, stream)
    }
  }
  return {
    log: (message) => printLines(message, 'stdout'),
    error: (message) => printLines(message, 'stderr'),
    line: (line, stream) => printLines(line, stream),
  }
}
