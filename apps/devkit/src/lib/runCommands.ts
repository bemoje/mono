import { CheckFailedError } from './CheckFailedError'
import type { Command } from '@bemoje/cli/Command'
import { CommandLineError } from '@bemoje/cli/CommandLineError'
import type { RunContext } from '@bemoje/cli/RunContext'
import colors from 'ansi-colors'
import { findCommand } from '@bemoje/cli/findCommand'
import stringArgv from 'string-argv'
import { withStartLine } from './withStartLine'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyCommand = Command<any, any, any>

/**
 * Runs the command lines in order, in this process, and stops at the first that fails. A line is a command of `cli`
 * with its subcommand and arguments, split as a shell does: a quoted argument with a space is one argument. Every line
 * is parsed before the first runs, so a command that is unknown or a line that is wrong fails the whole.
 * Each step gives an `[OK]` line when done, the run a `[PASS]` line ([withStartLine](./withStartLine.ts) says what a terminal shows).
 *
 * @throws {CheckFailedError} When a line names no command of `cli`.
 * @throws {CommandLineError} When a line is not valid for its command.
 */
export async function runCommands(cli: AnyCommand, lines: string[], logger: RunContext['logger']): Promise<void> {
  const startedTotal = performance.now()
  const prepared = lines.map((line) => {
    return prepare(cli, line)
  })
  for (const { line, command, parsed } of prepared) {
    const started = performance.now()
    await withStartLine(line, () => {
      return executeWithoutParent(command, parsed)
    })
    logger.log(colors.cyan(line), colors.green('[OK]'), ...took(started))
  }
  logger.log(colors.green('[PASS]'), ...took(startedTotal))
}

function took(since: number) {
  return [colors.gray(((performance.now() - since) / 1000).toFixed(1)), colors.gray('s')]
}

function prepare(cli: AnyCommand, line: string) {
  const [name = '', ...args] = stringArgv(line)
  const command = findCommand<AnyCommand>(cli, name)
  if (!command) {
    throw new CheckFailedError(`Unknown command: ${name}`)
  }
  const parsed = cli.parseArgv([command.name, ...args])
  if (parsed.errors) {
    throw new CommandLineError(parsed.errors)
  }
  return { line, command, parsed }
}

/** Runs a parsed command line without the middleware of the root: `run` is inside it, and it ends the process. */
function executeWithoutParent(command: AnyCommand, parsed: { execute: () => Promise<unknown> }): Promise<unknown> {
  const parent = command.parent
  command.parent = undefined
  return parsed.execute().finally(() => {
    command.parent = parent
  })
}
