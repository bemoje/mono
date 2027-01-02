import type { ICommand } from '@bemoje/cli/ICommand'
import type { KeptPresets } from './KeptPresets'
import type { RunContext } from '@bemoje/cli/RunContext'
import { CommandLineError } from '@bemoje/cli/CommandLineError'
import { typedOptionsOf } from './typedOptionsOf'
import { writePreset } from './writePreset'

/**
 * Saves the command line of a run as the preset of the name of the command, its options in the order they are typed.
 * Throws for a command line that cannot be read, for one without options, and for a word or an option that a preset
 * cannot hold.
 */
export function saveCommandLine(
  kept: KeptPresets,
  cmd: ICommand,
  name: string,
  { argv, logger }: Pick<RunContext, 'argv' | 'logger'>
): void {
  const input = typedOptionsOf(kept, cmd, argv)
  if (!input.options.length && !input.args.length) {
    throw new CommandLineError([`There is nothing to save as the preset ${name}: type its options too.`])
  }
  writePreset(kept, cmd, name, input, logger)
}
