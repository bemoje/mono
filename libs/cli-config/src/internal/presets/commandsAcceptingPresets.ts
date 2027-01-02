import type { ConfigState } from '../file/ConfigState'
import type { ICommand } from '@bemoje/cli/ICommand'
import { commandsWithin } from '../defaults/commandsWithin'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { acceptsPresets } from './acceptsPresets'

/**
 * Finds every command of the app that takes presets, the root first. The key of each is the key that the command has in
 * the config, such as `'app search'`.
 */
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
