import type { ICommand } from '@bemoje/cli/ICommand'
import type { KeptConfig } from './KeptConfig'
import { configsByCommand } from './configsByCommand'
import { getCommandAndAncestors } from '@bemoje/cli/getCommandAndAncestors'

/** The config of the command: that of the nearest of it and the commands above it that took one. */
export function configOf(cmd: ICommand): KeptConfig | undefined {
  const taker = getCommandAndAncestors(cmd).find((command) => {
    return configsByCommand.has(command)
  })
  return taker && configsByCommand.get(taker)
}
