import type { RunContext } from '@bemoje/cli/RunContext'
import type { WorkspaceLog } from './WorkspaceLog'
import colors from 'ansi-colors'

/**
 * Prints each line with `[<name>]: ` in front, as `yarn workspaces foreach` does, so that the lines of builds that run
 * at the same time stay readable.
 */
export function createWorkspaceLog(name: string, logger: RunContext['logger']): WorkspaceLog {
  const prefix = colors.cyan(`[${name}]:`)
  const print = (write: (text: string) => void, message: string) => {
    for (const line of message.split(/\r?\n/)) {
      write(`${prefix} ${line}`)
    }
  }
  return {
    log: (message) => {
      return print((text) => {
        return logger.log(text)
      }, message)
    },
    error: (message) => {
      return print((text) => {
        return logger.error(text)
      }, message)
    },
    line: (line, stream) => {
      return print((text) => {
        return stream === 'stdout' ? logger.log(text) : logger.error(text)
      }, line)
    },
  }
}
