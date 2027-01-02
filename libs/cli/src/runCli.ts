import type { Command } from './Command'
import type { Options } from './types/Options'
import colors from 'ansi-colors'
import { isAskedAtTab } from './internal/completion/isAskedAtTab'
import { isTerminalColorSupported } from '@bemoje/node/isTerminalColorSupported'
import { toError } from '@bemoje/fn/toError'
import type * as example from '../examples/runCli.example'

/**
 * Runs a command as the CLI that the process is: parses the command line, runs what it asks for and gives back what
 * that returned. An error, of a command line that is not valid or thrown by what ran, is logged in red with the
 * logger of the command that matched, that of `cli` when none did yet, and the exit code of the process is set to 1:
 * nothing is thrown, and the process is not ended, so what is still to be done is done. What `ansi-colors` colors, the
 * help too, has no color in a pipe or a file, nor where `NO_COLOR` is set and not empty; `FORCE_COLOR=1` keeps it.
 * Where the shell asks for the candidates of Tab completion, an error is no candidate: nothing is logged, and the exit
 * code stays 0.
 *
 * It is what the entry file of a CLI ends with. A program that calls a command as a function parses the words and
 * executes the result itself, and decides what an error means.
 *
 * @see {@link example}
 */
export async function runCli(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  cli: Command<any, any, any, any>,
  options: {
    /** the words to parse in place of those of the process, or what makes them of those: its error is logged too */
    argv?: string[] | ((argv: string[]) => string[])
    /**
     * tells, by the options parsed, whether to log an error whole, with its stack, as for a `--debug` option; only its
     * message is logged otherwise
     */
    stack?: (opts: Options) => boolean
  } = {}
): Promise<unknown> {
  // before the command line is parsed and anything is printed
  colors.enabled = colors.enabled && isTerminalColorSupported()
  // those of the CLI itself for an error of the parsing, which matched no
  // command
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
