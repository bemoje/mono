import type { ParsedInput } from '@bemoje/cli/ParsedInput'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { PresetStore } from './PresetStore'
import { isNamingPresets } from './isNamingPresets'
import { linesIfReadable } from './linesIfReadable'
import { presetsOnCommand } from './presetsOnCommand'

/**
 * Adds what the presets hold to the options and arguments that the user typed for a command. Nothing is added for a
 * command without the option `--presets`.
 */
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
  // only a command that the config does not stop uses the default of
  // `--presets`
  const lines = errorFor(cmd) ? undefined : linesIfReadable(presets)
  if (lines) {
    return presets.ofLines(lines).expand(input)
  }
  // otherwise only a typed `--presets` is expanded, which is an error when the
  // presets cannot be read. The middleware says why a command is stopped
  return input.options.some(isNamingPresets) ? presets.expand(input) : input
}
