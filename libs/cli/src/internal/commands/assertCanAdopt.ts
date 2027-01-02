import type { AnyCommand } from './AnyCommand'
import type { Option } from '../../types/Option'
import { commandsWithin } from './commandsWithin'
import { findCommand } from '../../findCommand'
import { getCommandAndAncestors } from '../../getCommandAndAncestors'
import { getCommandOptions } from '../../getCommandOptions'
import { haveOneShortFlag } from '../options/haveOneShortFlag'
import { apiNamesWithin } from './apiNamesWithin'

/**
 * Checks that a command that was created on its own can become a subcommand of the `parent`, under this `name`.
 *
 * @throws When the command is a subcommand already, when the `parent` is below it, or when the name of one of its
 * options, plugins or aliases is taken.
 */
export function assertCanAdopt(parent: AnyCommand, name: string, made: AnyCommand): void {
  const error =
    placeError(parent, made) ?? optionError(parent, made) ?? pluginError(parent, made) ?? aliasError(parent, made)
  if (error) {
    throw new Error(`Cannot add the command "${made.name}" as subcommand "${name}" of "${parent.name}": ${error}`)
  }
}

function placeError(parent: AnyCommand, made: AnyCommand): string | undefined {
  if (made.parent) {
    return `it is a subcommand of "${made.parent.name}"`
  }
  return getCommandAndAncestors(parent).includes(made) ? `"${parent.name}" is below it` : undefined
}

function optionError(parent: AnyCommand, made: AnyCommand): string | undefined {
  const inherited = getCommandOptions(parent).filter(isOfUser)
  const added = commandsWithin(made).flatMap(({ options }) => {
    return options.filter(isOfUser)
  })
  for (const option of added) {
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

function pluginError(parent: AnyCommand, made: AnyCommand): string | undefined {
  const taken = apiNamesWithin(made).find((plugin) => {
    return plugin in parent.plugins
  })
  return taken === undefined
    ? undefined
    : `it or a command below it has a plugin "${taken}", as "${parent.name}" has`
}

function aliasError(parent: AnyCommand, made: AnyCommand): string | undefined {
  for (const alias of made.aliases) {
    const owner = findCommand(parent, alias)
    if (owner) {
      return `its alias "${alias}" is used by the command "${owner.name}"`
    }
  }
  return undefined
}
