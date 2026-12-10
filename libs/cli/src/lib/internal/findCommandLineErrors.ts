import type { CommandLine } from './readCommandLine'
import type { ICommand } from '../../types/ICommand'
import { validateParsed } from './validateParsed'

/**
 * What is wrong with a command line that was read for a command, a message each: the value of an option, an argument
 * or an option that is missing or not allowed, and a word that the command does not take. Nothing when it is valid.
 */
export function findCommandLineErrors(cmd: ICommand, line: CommandLine): string[] | undefined {
  const { args, values, options, rawNames, invalid } = line
  const errors = [
    ...line.valueErrors,
    ...(validateParsed(args, values, cmd.arguments, options, rawNames, invalid) ?? []),
    ...unexpectedWordErrors(cmd, line.positionals),
  ]
  return errors.length ? errors : undefined
}

/** A message for the words after the arguments of the command, which takes any number when one is variadic. */
function unexpectedWordErrors(cmd: ICommand, positionals: string[]): string[] {
  if (cmd.arguments.some((argument) => argument.variadic)) {
    return []
  }
  const unexpected = positionals.slice(cmd.arguments.length)
  // a command with subcommands has no arguments of its own: the words after an unknown name were meant for it
  const hasSubcommands = Object.keys(cmd.commands).length > 0
  return hasSubcommands
    ? unexpected.slice(0, 1).map((word) => `Unknown command \`${word}\``)
    : unexpected.map((word) => `Unexpected argument \`${word}\``)
}
