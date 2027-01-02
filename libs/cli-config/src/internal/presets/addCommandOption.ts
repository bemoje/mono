import type { Arguments } from '@bemoje/cli/Arguments'
import type { Command } from '@bemoje/cli/Command'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { Options } from '@bemoje/cli/Options'
import type { Plugins } from '@bemoje/cli/Plugins'
import type { SubCommands } from '@bemoje/cli/SubCommands'
import type { WithOption } from './WithOption'
import { findNamedCommand } from './findNamedCommand'
import { getCommandOptions } from '@bemoje/cli/getCommandOptions'

/** Adds the option that names the command whose preset is set or removed, by its names. */
export function addCommandOption<A extends Arguments, O extends Options, S extends SubCommands, P extends Plugins>(
  cmd: Command<A, O, S, P>,
  cli: ICommand
): Command<A, WithOption<O, 'command', string[]>, S, P> {
  const settings = {
    description:
      'The command, by its names below the root, or the root by its own. Left out: the default command, else the root.',
    required: false,
    // no config nor preset says it, and the command takes no presets
    hideFromConfig: true,
    // the words after the names of a command are the arguments
    listEndsBefore: (word: string, names: readonly string[]) => {
      return !findNamedCommand(cli, [...names, word])
    },
  } as const
  const isShortTaken = getCommandOptions(cli).some(({ short }) => {
    return short === 'c'
  })
  return isShortTaken
    ? cmd.addOption('--command <names...>', settings)
    : cmd.addOption('-c, --command <names...>', settings)
}
