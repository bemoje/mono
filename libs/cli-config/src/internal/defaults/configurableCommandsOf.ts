import type { CommandWithDefaults } from './CommandWithDefaults'
import type { ICommand } from '@bemoje/cli/ICommand'
import { commandsWithin } from './commandsWithin'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { getCommandOptions } from '@bemoje/cli/getCommandOptions'
import { isConfigurable } from '@bemoje/cli/isConfigurable'

/**
 * Finds every command of the app that has a configurable option, declared on it or inherited, and lists those options.
 * The key of each is the key that the command has in the config, such as `'app search'`.
 */
export function configurableCommandsOf(cli: ICommand): ReadonlyMap<string, CommandWithDefaults> {
  return new Map(
    commandsWithin(cli).flatMap((cmd): [string, CommandWithDefaults][] => {
      const options = getCommandOptions(cmd).filter(isConfigurable)
      return options.length ? [[defaultsKeyOf(cmd), { cmd, options }]] : []
    })
  )
}
