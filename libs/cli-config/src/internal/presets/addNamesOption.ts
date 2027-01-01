import type { Arguments } from '@bemoje/cli/Arguments'
import type { Command } from '@bemoje/cli/Command'
import type { Plugins } from '@bemoje/cli/Plugins'
import type { Options } from '@bemoje/cli/Options'
import type { SubCommands } from '@bemoje/cli/SubCommands'
import type { WithOption } from './WithOption'

/** Adds the option that names presets, which has the names there are as its choices, if any. */
export function addNamesOption<A extends Arguments, O extends Options, S extends SubCommands, P extends Plugins>(
  cmd: Command<A, O, S, P>,
  names: readonly string[] = []
): Command<A, WithOption<O, 'presets', string[]>, S, P> {
  return cmd.addOption('-p, --presets <names...>', {
    description: 'Presets of the config: their options are read where they are named.',
    required: false,
    choices: names.length ? [...names] : undefined,
  })
}
