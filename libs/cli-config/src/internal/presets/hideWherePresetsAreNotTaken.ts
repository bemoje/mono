import type { Command } from '@bemoje/cli/Command'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { Option } from '@bemoje/cli/Option'
import { commandsOfTree } from '../defaults/commandsOfTree'
import { getCommandOptions } from '@bemoje/cli/getCommandOptions'

const NAMES = ['presets', 'savePreset'] as const

/**
 * Hides `--presets` and `--save-preset`, which every command inherits, from the help and the config of each command
 * that takes no presets. One below such a command has them as the app says.
 */
export function hideWherePresetsAreNotTaken(cli: ICommand, takes: (cmd: ICommand) => boolean): void {
  // all of them before any is hidden, which the commands below would inherit
  const asTheAppSays = commandsOfTree(cli).map((cmd) => {
    return { cmd, options: getCommandOptions(cmd) }
  })
  for (const { cmd, options } of asTheAppSays) {
    const isHidden = !takes(cmd)
    if (isHidden || (cmd.parent && !takes(cmd.parent))) {
      for (const name of NAMES) {
        override(cmd, options, name, { isHidden })
      }
    }
  }
}

function override(
  cmd: ICommand,
  options: readonly Option[],
  name: (typeof NAMES)[number],
  { isHidden }: { isHidden: boolean }
): void {
  // there is one: every command inherits it
  const said = options.find((option) => {
    return option.name === name
  })!
  // only a command is in the tree
  ;(cmd as Command).overrideOption(name as never, {
    hideFromHelp: isHidden || !!said.hideFromHelp,
    hideFromConfig: isHidden || !!said.hideFromConfig,
  })
}
