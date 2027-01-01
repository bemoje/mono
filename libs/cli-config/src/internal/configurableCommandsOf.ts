import type { ICommand } from '@bemoje/cli/ICommand'
import type { Option } from '@bemoje/cli/Option'
import { commandsOfTree } from './commandsOfTree'
import { defaultsKeyOf } from '../defaultsKeyOf'
import { getOwnOptions } from '@bemoje/cli/getOwnOptions'
import { isConfigurable } from '@bemoje/cli/isConfigurable'

/** The configurable options of each command of the tree that has any of its own, by the key of the command. */
export function configurableCommandsOf(cli: ICommand): ReadonlyMap<string, readonly Option[]> {
  return new Map(
    commandsOfTree(cli).flatMap((cmd): [string, Option[]][] => {
      const options = getOwnOptions(cmd).filter(isConfigurable)
      return options.length ? [[defaultsKeyOf(cmd), options]] : []
    })
  )
}
