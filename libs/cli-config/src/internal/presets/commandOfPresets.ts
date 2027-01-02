import type { ICommand } from '@bemoje/cli/ICommand'
import type { PresetStore } from './PresetStore'
import { findCommand } from '@bemoje/cli/findCommand'
import { findCommandByNames } from './findCommandByNames'
import { defaultsKeyOf } from '../../defaultsKeyOf'

/**
 * The command whose presets are asked for: the one named, by its names below the root, and without a name the one that
 * runs what names none. Throws when there is none, and for one that takes no presets.
 */
export function commandOfPresets(cli: ICommand, { accepts }: PresetStore, name: string | undefined): ICommand {
  const byDefault = cli.defaultCommand ? findCommand(cli, cli.defaultCommand) : cli
  const cmd = name === undefined ? byDefault : findCommandByNames(cli, name.split(/\s+/))
  if (!cmd) {
    // a name was given: without one the command is there
    throw new Error(`There is no command "${name}".`)
  }
  if (!accepts(cmd)) {
    throw new Error(`"${defaultsKeyOf(cmd)}" takes no presets.`)
  }
  return cmd
}
