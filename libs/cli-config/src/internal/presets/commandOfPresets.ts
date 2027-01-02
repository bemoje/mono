import type { ICommand } from '@bemoje/cli/ICommand'
import type { KeptPresets } from './KeptPresets'
import { findCommand } from '@bemoje/cli/findCommand'
import { findNamedCommand } from './findNamedCommand'
import { noPresetsProblem } from './noPresetsProblem'

/**
 * The command whose presets are asked for: that of the names, and without any the one that runs what names none. Throws when there is none, and for one that takes no presets.
 */
export function commandOfPresets(
  cli: ICommand,
  { takes }: KeptPresets,
  names: readonly string[] | undefined
): ICommand {
  const byDefault = cli.defaultCommand ? findCommand(cli, cli.defaultCommand) : cli
  const cmd = names ? findNamedCommand(cli, names) : byDefault
  if (!cmd) {
    // names were given: without any the command is there
    throw new Error(`There is no command "${[cli.name, ...names!].join(' ')}".`)
  }
  if (!takes(cmd)) {
    throw new Error(noPresetsProblem(cmd))
  }
  return cmd
}
