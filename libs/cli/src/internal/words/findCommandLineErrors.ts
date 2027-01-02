import type { Argument } from '../../types/Argument'
import type { CommandLine } from './CommandLine'
import type { ICommand } from '../../types/ICommand'
import { choiceProblem } from '../values/choiceProblem'

/**
 * What is wrong with a command line that was read for a command, a message each: the value of an option, an argument
 * or an option that is missing or not allowed, and a word that the command does not take. Nothing when it is valid.
 */
export function findCommandLineErrors(cmd: ICommand, line: CommandLine): string[] | undefined {
  // what an option has cannot be told when an input transform failed: its
  // choices and whether it is missing are not checked
  const isTransformed = line.inputTransformError === undefined
  const errors = [
    ...line.valueErrors,
    ...argumentErrors(cmd.arguments, line.args),
    ...givenOptionErrors(line),
    ...(isTransformed ? missingOptionErrors(line) : []),
    ...unexpectedWordErrors(cmd, line.positionals),
    ...(isTransformed ? [] : [line.inputTransformError!]),
  ]
  return errors.length ? errors : undefined
}

function argumentErrors(args: readonly Argument[], values: readonly unknown[]): string[] {
  return args.flatMap((argument, index) => {
    const place = `[${index}] ${argument.usage}`
    if (argument.required && isEmpty(values[index])) {
      return [`Missing argument ${place}`]
    }
    const problem = choiceProblem(values[index], argument.choices)
    return problem ? [`Invalid argument ${place}: ${problem}`] : []
  })
}

function givenOptionErrors({ values, options, unknownMessages, inputTransformError }: CommandLine): string[] {
  return Object.entries(values).flatMap(([name, value]) => {
    const option = options.find((o) => {
      return o.name === name
    })
    if (!option) {
      return [unknownMessages[name] ?? `Unknown option --${name}`]
    }
    const problem = inputTransformError === undefined ? choiceProblem(value, option.choices) : undefined
    return problem ? [`Invalid option value ${option.flags}: ${problem}`] : []
  })
}

// not for one whose value already has an error
function missingOptionErrors({ values, options, invalid }: CommandLine): string[] {
  return options
    .filter((option) => {
      return option.required && !invalid.has(option.name) && isEmpty(values[option.name])
    })
    .map((option) => {
      return `Missing option ${option.flags}`
    })
}

// a variadic argument takes any number of words
function unexpectedWordErrors(cmd: ICommand, positionals: readonly string[]): string[] {
  if (
    cmd.arguments.some((argument) => {
      return argument.variadic
    })
  ) {
    return []
  }
  const unexpected = positionals.slice(cmd.arguments.length)
  // a command with subcommands has no arguments of its own: the words after an
  // unknown name were meant for it
  const hasSubcommands = Object.keys(cmd.commands).length > 0
  return hasSubcommands
    ? unexpected.slice(0, 1).map((word) => {
        return `Unknown command \`${word}\``
      })
    : unexpected.map((word) => {
        return `Unexpected argument \`${word}\``
      })
}

// an empty list is a variadic argument or option without values
function isEmpty(value: unknown): boolean {
  return value === undefined || (Array.isArray(value) && value.length === 0)
}
