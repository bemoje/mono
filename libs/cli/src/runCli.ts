import type { Command } from './Command'
import type { Options } from './types/Options'
import colors from 'ansi-colors'

/**
 * Runs a command as the CLI that the process is: parses the command line, runs what it asks for and gives back what
 * that returned. An error, of a command line that is not valid (`CommandLineError`) or thrown by what ran, is logged
 * in red with the logger of the command that matched, and the exit code of the process is set to 1: nothing is
 * thrown, and the process is not ended, so what is still to be done is done. `stack` tells, by the options parsed,
 * whether to log an error whole, with its stack, as for a `--debug` option; only its message otherwise.
 *
 * It is what the entry file of a CLI ends with. A program that calls a command as a function calls
 * `parseArgv(argv).execute()` itself, and decides what an error means.
 *
 * @example
 * ```ts
 * void runCli(cli, { stack: (opts) => !!opts.debug })
 * ```
 */
export async function runCli<
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  Cli extends Command<any, any, any, any>,
>(
  cli: Cli,
  options: { argv?: string[]; stack?: (opts: Options) => boolean } = {}
): Promise<Awaited<ReturnType<ReturnType<Cli['parseArgv']>['execute']>> | undefined> {
  const parsed = cli.parseArgv(options.argv ?? process.argv.slice(2))
  try {
    return (await parsed.execute()) as never
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    parsed.cmd.logger.error(options.stack?.(parsed.opts) ? error : colors.red(message))
    process.exitCode = 1
    return undefined
  }
}
