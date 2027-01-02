import type { ICommand } from '@bemoje/cli/ICommand'
import type { PresetStore } from './PresetStore'
import type { RunContext } from '@bemoje/cli/RunContext'
import { CommandLineError } from '@bemoje/cli/CommandLineError'
import { typedInputOf } from './typedInputOf'
import { writePreset } from './writePreset'

/**
 * Saves the options and the arguments of a command line as the preset `name` of the command `cmd`. This is what
 * `--save-preset` does.
 *
 * @throws When there is no option and no argument to save, when the command line cannot be parsed, and when it has
 * something that a preset cannot hold.
 */
export function saveCommandLine(
  presetStore: PresetStore,
  cmd: ICommand,
  name: string,
  { argv, logger }: Pick<RunContext, 'argv' | 'logger'>
): void {
  const input = typedInputOf(presetStore, cmd, argv)
  if (!input.options.length && !input.args.length) {
    throw new CommandLineError([
      `There is nothing to save as the preset ${name}: type its options or arguments too.`,
    ])
  }
  writePreset(presetStore, cmd, name, input, logger)
}
