import type { Command } from '@bemoje/cli/Command'

/** Adds the option that names presets, which has the names there are as its choices, if any. */
export function addNamesOption(cmd: Command, names: readonly string[]): void {
  cmd.addOption('-p, --presets <names...>', {
    description: 'Presets of the config: their options are read where they are named.',
    required: false,
    choices: names.length ? [...names] : undefined,
  })
}
