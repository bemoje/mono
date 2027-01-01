import type { AnyCommand } from './AnyCommand'
import type { Option } from '../../types/Option'
import { commandsWithin } from './commandsWithin'
import { findCommand } from '../../findCommand'
import { getCommandAndAncestors } from '../../getCommandAndAncestors'
import { getCommandOptions } from '../../getCommandOptions'
import { haveOneShortFlag } from '../options/haveOneShortFlag'
import { isArgumentRoute } from '../options/isArgumentRoute'
import { pluginNamesWithin } from './pluginNamesWithin'

/** Throws where a command that was made elsewhere cannot be a subcommand of the parent, under the name given. */
export function assertCanAdopt(parent: AnyCommand, name: string, made: AnyCommand): void {
  const problem =
    placeProblem(parent, made) ??
    optionProblem(parent, made) ??
    pluginProblem(parent, made) ??
    aliasProblem(parent, made)
  if (problem) {
    throw new Error(
      `Cannot add the command "${made.name}" as subcommand "${name}" of "${parent.name}": ${problem}`
    )
  }
}

function placeProblem(parent: AnyCommand, made: AnyCommand): string | undefined {
  if (made.parent) {
    return `it is a subcommand of "${made.parent.name}"`
  }
  return getCommandAndAncestors(parent).includes(made) ? `"${parent.name}" is below it` : undefined
}

function optionProblem(parent: AnyCommand, made: AnyCommand): string | undefined {
  const inherited = getCommandOptions(parent).filter(isOfUser)
  const route = inherited.find(isArgumentRoute)
  const commands = commandsWithin(made)
  const argument = commands.flatMap((command) => {
    return command.arguments
  })[0]
  if (route && argument) {
    return `it takes the argument ${argument.usage}, and arguments are routed to ${route.flags}`
  }
  const added = commands.flatMap(({ options }) => {
    return options.filter(isOfUser)
  })
  for (const option of added) {
    if (route && isArgumentRoute(option)) {
      return `arguments are routed to its option ${option.flags}, as to ${route.flags}`
    }
    const other = inherited.find((one) => {
      return one.long === option.long || haveOneShortFlag(option, one)
    })
    if (other) {
      return `its option ${option.flags} has the long name or the short flag of ${other.flags}`
    }
  }
  return undefined
}

function isOfUser(option: Option): boolean {
  return !option.builtin
}

function pluginProblem(parent: AnyCommand, made: AnyCommand): string | undefined {
  const taken = pluginNamesWithin(made).find((plugin) => {
    return plugin in parent.plugins
  })
  return taken === undefined
    ? undefined
    : `it or a command below it has a plugin "${taken}", as "${parent.name}" has`
}

function aliasProblem(parent: AnyCommand, made: AnyCommand): string | undefined {
  for (const alias of made.aliases) {
    const owner = findCommand(parent, alias)
    if (owner) {
      return `its alias "${alias}" is used by the command "${owner.name}"`
    }
  }
  return undefined
}
