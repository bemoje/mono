import type { ICommand } from '@bemoje/cli/ICommand'
import type { Option } from '@bemoje/cli/Option'
import { defaultsKeyOf } from '../defaultsKeyOf'
import { isConfigurable } from './isConfigurable'

/** The configurable options of each command of the tree that has any of its own, by the key of the command. */
export function configurableCommandsOf(cli: ICommand): ReadonlyMap<string, readonly Option[]> {
  return new Map(
    commandsOf(cli).flatMap((cmd): [string, Option[]][] => {
      const options = cmd.options.filter(isConfigurable)
      return options.length ? [[defaultsKeyOf(cmd), options]] : []
    })
  )
}

function commandsOf(cmd: ICommand): ICommand[] {
  return [cmd, ...Object.values(cmd.commands).flatMap(commandsOf)]
}
