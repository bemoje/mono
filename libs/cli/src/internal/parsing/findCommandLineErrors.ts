import type { Argument } from '../../types/Argument'
import type { ParsedCommandLine } from './ParsedCommandLine'
import type { ICommand } from '../../types/ICommand'
import { choiceError } from '../values/choiceError'

/**
 * What is wrong with a command line that was read for a command, a message each: the value of an option, an argument
 * or an option that is missing or not allowed, and a word that the command does not take. Nothing when it is valid.
 */
export function findCommandLineErrors(cmd: ICommand, line: ParsedCommandLine): string[] | undefined {
  // what an option has cannot be told when an input transform failed: its
  // choices and whether it is missing are not checked
  const isTransformed = line.inputTransformError === undefined
  const errors = [
    ...line.valueErrors,
    ...argumentErrors(cmd.arguments, line.argumentValues),
    ...optionValueErrors(line),
    ...(isTransformed ? missingOptionErrors(line) : []),
    ...unexpectedArgumentErrors(cmd, line.args),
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
    const error = choiceError(values[index], argument.choices)
    return error ? [`Invalid argument ${place}: ${error}`] : []
  })
}

function optionValueErrors({
  values,
  options,
  unknownMessages,
  inputTransformError,
}: ParsedCommandLine): string[] {
  return Object.entries(values).flatMap(([name, value]) => {
    const option = options.find((o) => {
      return o.name === name
    })
    if (!option) {
      return [unknownMessages[name] ?? `Unknown option --${name}`]
    }
    const error = inputTransformError === undefined ? choiceError(value, option.choices) : undefined
    return error ? [`Invalid option value ${option.flags}: ${error}`] : []
  })
}

// not for one whose value already has an error
function missingOptionErrors({ values, options, invalid }: ParsedCommandLine): string[] {
  return options
    .filter((option) => {
      return option.required && !invalid.has(option.name) && isEmpty(values[option.name])
    })
    .map((option) => {
      return `Missing option ${option.flags}`
    })
}

// a variadic argument takes any number of words
function unexpectedArgumentErrors(cmd: ICommand, args: readonly string[]): string[] {
  if (
    cmd.arguments.some((argument) => {
      return argument.variadic
    })
  ) {
    return []
  }
  const unexpected = args.slice(cmd.arguments.length)
  // a command with subcommands has no arguments of its own: the words after an
  // unknown name were meant for it
  const hasSubcommands = Object.keys(cmd.commands).length > 0
  return hasSubcommands
    ? unexpected.slice(0, 1).map((argument) => {
        return `Unknown command \`${argument}\``
      })
    : unexpected.map((argument) => {
        return `Unexpected argument \`${argument}\``
      })
}

// an empty list is a variadic argument or option without values
function isEmpty(value: unknown): boolean {
  return value === undefined || (Array.isArray(value) && value.length === 0)
}
