import type { ParsedInput } from '@bemoje/cli/ParsedInput'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { PresetStore } from './PresetStore'
import { isNamingPresets } from './isNamingPresets'
import { linesIfReadable } from './linesIfReadable'
import { presetsOnCommand } from './presetsOnCommand'

/** The options and arguments given on a command line of the command, with what its presets hold. */
export function expandOnCommand(
  presetStore: PresetStore,
  input: ParsedInput,
  cmd: ICommand,
  errorFor: (cmd: ICommand) => Error | undefined
): ParsedInput {
  if (!presetStore.hasOptions(cmd)) {
    return input
  }
  const presets = presetsOnCommand(presetStore, cmd)
  // one that is not stopped may have a default of --presets of its own
  const lines = errorFor(cmd) ? undefined : linesIfReadable(presets)
  if (lines) {
    return presets.ofLines(lines).expand(input)
  }
  // else only a preset that is named has to be read, and the middleware tells
  // why a command is stopped
  return input.options.some(isNamingPresets) ? presets.expand(input) : input
}
