import { CheckFailedError } from './CheckFailedError'
import type { Command } from '@bemoje/cli/Command'
import { CommandLineError } from '@bemoje/cli/CommandLineError'
import type { RunContext } from '@bemoje/cli/RunContext'
import type { StepReport } from './steps/StepReport'
import { findCommand } from '@bemoje/cli/findCommand'
import stringArgv from 'string-argv'
import { terminalStepReport } from './steps/terminalStepReport'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyCommand = Command<any, any, any, any>

/**
 * Runs the command lines in order, in this process, and stops at the first that fails: one that throws or sets an exit
 * code. A line is a command of the command line given, with its subcommand and arguments, split as a shell does: a
 * quoted argument with a space is one argument. Every line is parsed before the first runs, so a command that is unknown
 * or a line that is wrong fails the whole. The report says what the steps do, by default with an `[OK]` line each and a
 * `[PASS]` line. When debugging, each step is run as if `--debug` were on its line, and it adds no start and done line of
 * its own.
 *
 * @throws When a line names no command of the command line given.
 * @throws When a line is not valid for its command.
 */
export async function runCommands(
  cli: AnyCommand,
  lines: readonly string[],
  options: { logger: RunContext['logger']; isDebug?: boolean; report?: StepReport }
): Promise<void> {
  const { logger, isDebug = false, report = terminalStepReport(logger) } = options
  const startedTotal = performance.now()
  const flags = isDebug ? ['--debug'] : []
  const prepared = lines.map((line) => {
    return prepare(cli, line, flags)
  })
  for (const { line, command, parsed } of prepared) {
    await report.step(line, () => {
      return executeWithoutParent(command, parsed)
    })
    if (process.exitCode) {
      return
    }
  }
  report.passed(startedTotal)
}

// Finds the command of a line and parses the line, with the flags after the
// command
function prepare(cli: AnyCommand, line: string, flags: readonly string[]) {
  const [name = '', ...args] = stringArgv(line)
  const command = findCommand<AnyCommand>(cli, name)
  if (!command) {
    throw new CheckFailedError(`Unknown command: ${name}`)
  }
  const parsed = cli.parseArgv([command.name, ...flags, ...args])
  if (parsed.errors) {
    throw new CommandLineError(parsed.errors)
  }
  return { line, command, parsed }
}

// Runs a parsed command line without the middleware of the root: the command
// that runs lines is inside it, and it ends the process
function executeWithoutParent(command: AnyCommand, parsed: { execute: () => Promise<unknown> }): Promise<unknown> {
  const parent = command.parent
  command.parent = undefined
  return parsed.execute().finally(() => {
    command.parent = parent
  })
}
