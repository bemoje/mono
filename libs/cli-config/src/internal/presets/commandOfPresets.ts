import type { ICommand } from '@bemoje/cli/ICommand'
import type { PresetStore } from './PresetStore'
import { findCommand } from '@bemoje/cli/findCommand'
import { findCommandByNames } from './findCommandByNames'
import { defaultsKeyOf } from '../../defaultsKeyOf'

/**
 * Finds the command whose presets the user wants to change. `name` is what the user typed for `--command`. Without it,
 * this is the default command of the root, or the root itself.
 *
 * @throws When there is no such command, and when the command takes no presets.
 */
export function commandOfPresets(cli: ICommand, { accepts }: PresetStore, name: string | undefined): ICommand {
  const byDefault = cli.defaultCommand ? findCommand(cli, cli.defaultCommand) : cli
  const cmd = name === undefined ? byDefault : findCommandByNames(cli, name.split(/\s+/))
  if (!cmd) {
    // a name was typed, because the default command is always there
    throw new Error(`There is no command "${name}".`)
  }
  if (!accepts(cmd)) {
    throw new Error(`"${defaultsKeyOf(cmd)}" takes no presets.`)
  }
  return cmd
}
