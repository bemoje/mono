import colors from 'ansi-colors'

/** Prints for one workspace of a run that handles several at once: each line with the workspace's name in front. */
export interface WorkspaceLog {
  log(message: string): void
  error(message: string): void
  /** A line that a child process wrote, to the stream it wrote it to. */
  line(line: string, stream: 'stdout' | 'stderr'): void
}

/**
 * Prints each line with `[<name>]: ` in front, as `yarn workspaces foreach` does, so that the lines of builds that run
 * at the same time stay readable.
 */
export function createWorkspaceLog(name: string): WorkspaceLog {
  const prefix = colors.cyan(`[${name}]:`)
  const print = (write: (text: string) => void, message: string) => {
    for (const line of message.split(/\r?\n/)) {
      write(`${prefix} ${line}`)
    }
  }
  return {
    log: (message) => print(console.log, message),
    error: (message) => print(console.error, message),
    line: (line, stream) => print(stream === 'stdout' ? console.log : console.error, line),
  }
}
