import type { ConfigState } from '../file/ConfigState'
import type { ICommand } from '@bemoje/cli/ICommand'
import { commandsWithin } from '../defaults/commandsWithin'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { acceptsPresets } from './acceptsPresets'

/** Each command of the tree that takes presets, by its key, the root first. */
export function commandsAcceptingPresets(cli: ICommand, state: ConfigState): ReadonlyMap<string, ICommand> {
  const accepting = commandsWithin(cli).filter((cmd) => {
    return acceptsPresets(cmd, state)
  })
  return new Map(
    accepting.map((cmd) => {
      return [defaultsKeyOf(cmd), cmd]
    })
  )
}
