import type { Command } from './Command'
import type { Options } from './types/Options'
import colors from 'ansi-colors'
import { isAskedAtTab } from './internal/completion/isAskedAtTab'
import { isTerminalColorSupported } from '@bemoje/node/isTerminalColorSupported'
import { toError } from '@bemoje/fn/toError'
import type * as example from '../examples/runCli.example'

/**
 * Run an app from its entry file: parse the command line of the process, run the command, and log an error. It gives
 * back what the action of the command returned.
 *
 * An error is logged in red by the logger of the command, and the exit code of the process is set to 1. Nothing is
 * thrown, and the process is not ended, so that work that is still going on can finish.
 *
 * Text has no color in a pipe or a file, or when `NO_COLOR` is set and not empty. `FORCE_COLOR=1` keeps the color. When
 * the script of Tab completion calls the app, an error is not logged, and the exit code stays 0.
 *
 * A program that uses a command as a function calls the methods of the {@link Command} itself, and decides what an
 * error means.
 *
 * @see {@link example}
 */
export async function runCli(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  cli: Command<any, any, any, any>,
  options: {
    /**
     * What to parse in place of the command line of the process, or a function that changes that command line. What the
     * function throws is logged too.
     */
    argv?: string[] | ((argv: string[]) => string[])
    /**
     * Whether to log an error with its stack, such as for an option `--debug`. It gets the parsed options, which are
     * empty when the command line could not be parsed. By default only the message is logged.
     */
    stack?: (opts: Options) => boolean
  } = {}
): Promise<unknown> {
  // this is set before anything is parsed or printed
  colors.enabled = colors.enabled && isTerminalColorSupported()
  // the logger of the app logs an error that comes before a command is found
  let matched: Pick<Command, 'logger'> = cli
  let opts: Options = {}
  const { argv, stack } = options
  const initialArgv = Array.isArray(argv) ? argv : process.argv.slice(2)
  try {
    const parsed = cli.parseArgv(typeof argv === 'function' ? argv(initialArgv) : initialArgv)
    matched = parsed.cmd
    opts = parsed.opts
    return await parsed.execute()
  } catch (error) {
    if ('completion' in cli.plugins && isAskedAtTab(initialArgv)) {
      return undefined
    }
    matched.logger.error(stack?.(opts) ? error : colors.red(toError(error).message))
    process.exitCode = 1
    return undefined
  }
}
