import type { CommandWithDefaults } from './CommandWithDefaults'
import type { ICommand } from '@bemoje/cli/ICommand'
import { commandsOfTree } from './commandsOfTree'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { getCommandOptions } from '@bemoje/cli/getCommandOptions'
import { isConfigurable } from '@bemoje/cli/isConfigurable'

/** Each command of the tree that has a configurable option, its own or an inherited one, by the key of the command. */
export function configurableCommandsOf(cli: ICommand): ReadonlyMap<string, CommandWithDefaults> {
  return new Map(
    commandsOfTree(cli).flatMap((cmd): [string, CommandWithDefaults][] => {
      const options = getCommandOptions(cmd).filter(isConfigurable)
      return options.length ? [[defaultsKeyOf(cmd), { cmd, options }]] : []
    })
  )
}
