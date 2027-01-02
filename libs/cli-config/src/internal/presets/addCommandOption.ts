import type { Arguments } from '@bemoje/cli/Arguments'
import type { Command } from '@bemoje/cli/Command'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { Options } from '@bemoje/cli/Options'
import type { PluginApis } from '@bemoje/cli/PluginApis'
import type { SubCommands } from '@bemoje/cli/SubCommands'
import type { WithOption } from './WithOption'
import { getCommandOptions } from '@bemoje/cli/getCommandOptions'

/**
 * Adds the option `--command`, which names the command that a preset is saved for or removed from. Its short flag `-c`
 * is left out when an option of the root has that short flag.
 */
export function addCommandOption<
  A extends Arguments,
  O extends Options,
  S extends SubCommands,
  P extends PluginApis,
>(cmd: Command<A, O, S, P>, cli: ICommand): Command<A, WithOption<O, 'command', string>, S, P> {
  const settings = {
    description:
      'The command, by its names below the root, or the root by its own. Left out: the default command, else the root.',
    required: false,
    // only the user can say which command is meant, so neither the config nor a
    // preset sets this option
    hideFromConfig: true,
  } as const
  const isShortTaken = getCommandOptions(cli).some(({ short }) => {
    return short === 'c'
  })
  return isShortTaken
    ? cmd.addOption('--command <name>', settings)
    : cmd.addOption('-c, --command <name>', settings)
}
