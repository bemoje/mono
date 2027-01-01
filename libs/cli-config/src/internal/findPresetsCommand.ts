import type { ICommand } from '@bemoje/cli/ICommand'
import { commandsOfTree } from './commandsOfTree'
import { defaultsKeyOf } from '../defaultsKeyOf'
import { presetSettingsByCommand } from './presetSettingsByCommand'

/** The command of the tree that took presets, if one did. Throws for two. */
export function findPresetsCommand(cli: ICommand): ICommand | undefined {
  const [command, other] = commandsOfTree(cli).filter((cmd) => {
    return presetSettingsByCommand.has(cmd)
  })
  if (other) {
    throw new Error(
      `The presets are those of one command: not of both ${defaultsKeyOf(command)} and ${defaultsKeyOf(other)}.`
    )
  }
  return command
}
