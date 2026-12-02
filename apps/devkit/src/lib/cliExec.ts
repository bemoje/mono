import type { Logger } from '@bemoje/node/createLogger'
import { execa } from 'execa'
import { parseCommandString } from 'execa'

export interface CliExecOptions {
  /** The directory to run the command in. Defaults to the current working directory. */
  cwd?: string
  /** Log the command instead of running it. */
  dryRun?: boolean
  /** Hide the output of the command. If the command fails, the output is still part of the error. */
  quiet?: boolean
  /** Hide the output of the command and log nothing. */
  silent?: boolean
  /** Log the command before running it and always show its output, also when `quiet` or `silent` is set. */
  debug?: boolean
}

/**
 * Runs a command line, e.g. 'yarn install', and waits for it to finish.
 * Binaries of locally installed packages can be run by name.
 *
 * The command is split into arguments on spaces and run without a shell, so quotes are not interpreted.
 *
 * @throws If the command fails.
 */
export async function cliExec(
  command: string,
  options: CliExecOptions = {},
  { logger }: { logger: Pick<Logger, 'log' | 'debug'> } = { logger: console }
): Promise<void> {
  const { cwd, dryRun, quiet, silent, debug } = options

  if (dryRun) {
    if (debug || (!quiet && !silent)) {
      logger.log(`dryRun. Command skipped: ${command}`)
    }
    return
  }

  if (debug) {
    logger.debug(`Executing command: ${command}`)
  }

  const output = debug ? 'inherit' : silent ? 'ignore' : quiet ? 'pipe' : 'inherit'

  const [file, ...args] = parseCommandString(command)

  await execa(file, args, {
    ...(cwd && { cwd }),
    env: { FORCE_COLOR: 'true' },
    preferLocal: true,
    stdin: 'inherit',
    stdout: output,
    stderr: output,
  })
}
