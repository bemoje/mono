import type { Argument } from '../../types/Argument'
import type { ParsedCommandLine } from './ParsedCommandLine'
import type { ICommand } from '../../types/ICommand'
import { choiceError } from '../values/choiceError'

/**
 * Checks a command line that was parsed for a command. It gives one message for each error, or undefined when the
 * command line is valid.
 *
 * An error is a value that is not valid, an unknown option, a missing option or argument, or an argument too many.
 */
export function findCommandLineErrors(cmd: ICommand, line: ParsedCommandLine): string[] | undefined {
  // when an input transform failed, the value that an option would have is not
  // known, so its choices and a missing option are not checked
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

// an option whose value has an error is not missing
function missingOptionErrors({ values, options, invalid }: ParsedCommandLine): string[] {
  return options
    .filter((option) => {
      return option.required && !invalid.has(option.name) && isEmpty(values[option.name])
    })
    .map((option) => {
      return `Missing option ${option.flags}`
    })
}

// a variadic argument takes every argument that is left
function unexpectedArgumentErrors(cmd: ICommand, args: readonly string[]): string[] {
  if (
    cmd.arguments.some((argument) => {
      return argument.variadic
    })
  ) {
    return []
  }
  const unexpected = args.slice(cmd.arguments.length)
  // a command with subcommands has no arguments of its own, so the first one
  // was meant as a subcommand, and the rest was meant for that
  const hasSubcommands = Object.keys(cmd.commands).length > 0
  return hasSubcommands
    ? unexpected.slice(0, 1).map((argument) => {
        return `Unknown command \`${argument}\``
      })
    : unexpected.map((argument) => {
        return `Unexpected argument \`${argument}\``
      })
}

// a variadic argument or option without values is an empty list
function isEmpty(value: unknown): boolean {
  return value === undefined || (Array.isArray(value) && value.length === 0)
}
