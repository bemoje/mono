import type { Argument } from '../../types/Argument'
import type { CommandLine } from './readCommandLine'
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

/** A message for each argument that is required and missing, or that is none of its choices. */
function argumentErrors(args: Argument[], values: unknown[]): string[] {
  return args.flatMap((argument, index) => {
    const place = `[${index}] ${argument.usage}`
    if (argument.required && isEmpty(values[index])) {
      return [`Missing argument ${place}`]
    }
    const problem = choiceProblem(values[index], argument.choices)
    return problem ? [`Invalid argument ${place}: ${problem}`] : []
  })
}

/** A message for each option with a value that the command does not have, or whose value is none of its choices. */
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

/** A message for each required option without a value, unless its value already has an error (`invalid`). */
function missingOptionErrors({ values, options, invalid }: CommandLine): string[] {
  return options
    .filter((option) => {
      return option.required && !invalid.has(option.name) && isEmpty(values[option.name])
    })
    .map((option) => {
      return `Missing option ${option.flags}`
    })
}

/** A message for the words after the arguments of the command, which takes any number when one is variadic. */
function unexpectedWordErrors(cmd: ICommand, positionals: string[]): string[] {
  if (
    cmd.arguments.some((argument) => {
      return argument.variadic
    })
  ) {
    return []
  }
  const unexpected = positionals.slice(cmd.arguments.length)
  // a command with subcommands has no arguments of its own: the words after an unknown name were meant for it
  const hasSubcommands = Object.keys(cmd.commands).length > 0
  return hasSubcommands
    ? unexpected.slice(0, 1).map((word) => {
        return `Unknown command \`${word}\``
      })
    : unexpected.map((word) => {
        return `Unexpected argument \`${word}\``
      })
}

/** Whether there is no value: none at all, or none of a variadic argument or option. */
function isEmpty(value: unknown): boolean {
  return value === undefined || (Array.isArray(value) && value.length === 0)
}

/** What a value is and what it may be, when it has choices and is not of them (not each of them, when variadic). */
function choiceProblem(value: unknown, choices: string[] | undefined): string | undefined {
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
