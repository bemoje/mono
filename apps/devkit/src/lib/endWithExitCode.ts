import { CheckFailedError } from './CheckFailedError'
import { ExecaError } from '@bemoje/run/ExecaError'
import type { Middleware } from '@bemoje/cli/Middleware'
import { describeFailedRun } from '@bemoje/monorepo/describeFailedRun'
import { exitCodeOfRun } from '@bemoje/monorepo/exitCodeOfRun'
import { toError } from '@bemoje/object/toError'
import colors from 'ansi-colors'

/** How much of the command line of a tool that failed is printed: that of vitest names every test file. */
const MAX_COMMAND_CHARS = 75

/**
 * A middleware that ends the process with the exit code of what failed, and prints it in one line: a tool that a
 * command ran (`ExecaError`) with its own exit code, a check (`CheckFailedError`) with its own. Any other error is
 * passed on.
 */
export const endWithExitCode: Middleware = async (ctx, next) => {
  try {
    await next()
  } catch (error) {
    if (error instanceof ExecaError) {
      ctx.logger.error(colors.red(shorten(error.command)))
      ctx.logger.error(colors.red(describeFailedRun(error)))
      process.exitCode = exitCodeOfRun(error)
    } else if (error instanceof CheckFailedError) {
      ctx.logger.error(colors.red(error.message))
      process.exitCode = error.exitCode
    } else {
      throw toError(error)
    }
  }
}

function shorten(command: string): string {
  return command.length > MAX_COMMAND_CHARS ? `${command.slice(0, MAX_COMMAND_CHARS)}...` : command
}
