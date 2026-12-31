import type { Argument } from '../../types/Argument'
import type { CommandLine } from './CommandLine'
import type { ICommand } from '../../types/ICommand'

/**
 * What is wrong with a command line that was read for a command, a message each: the value of an option, an argument
 * or an option that is missing or not allowed, and a word that the command does not take. Nothing when it is valid.
 */
export function findCommandLineErrors(cmd: ICommand, line: CommandLine): string[] | undefined {
  const errors = [
    ...line.valueErrors,
    ...argumentErrors(cmd.arguments, line.args),
    ...givenOptionErrors(line),
    ...missingOptionErrors(line),
    ...unexpectedWordErrors(cmd, line.positionals),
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

function givenOptionErrors({ values, options, rawNames }: CommandLine): string[] {
  return Object.entries(values).flatMap(([name, value]) => {
    const option = options.find((o) => {
      return o.name === name
    })
    if (!option) {
      return [`Unknown option ${rawNames[name] ?? `--${name}`}`]
    }
    const problem = choiceProblem(value, option.choices)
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

// each value of a variadic one has to be among the choices
function choiceProblem(value: unknown, choices: readonly string[] | undefined): string | undefined {
  const isAllowed =
    !choices ||
    value === undefined ||
    [value].flat().every((one) => {
      return choices.includes(one as string)
    })
  return isAllowed
    ? undefined
    : `Got \`${value}\`. Accepted values: [${choices
        .map((c) => {
          return `\`${c}\``
        })
        .join(',')}]`
}
