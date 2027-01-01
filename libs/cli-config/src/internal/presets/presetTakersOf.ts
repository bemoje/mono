import type { ConfigState } from '../file/ConfigState'
import type { ICommand } from '@bemoje/cli/ICommand'
import { commandsOfTree } from '../defaults/commandsOfTree'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { takesPresets } from './takesPresets'

/** Each command of the tree that takes presets, by its key, the root first. */
export function presetTakersOf(cli: ICommand, state: ConfigState): ReadonlyMap<string, ICommand> {
  const takers = commandsOfTree(cli).filter((cmd) => {
    return takesPresets(cmd, state)
  })
  return new Map(
    takers.map((cmd) => {
      return [defaultsKeyOf(cmd), cmd]
    })
  )
}
