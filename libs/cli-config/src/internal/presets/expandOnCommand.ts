import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { KeptPresets } from './KeptPresets'
import { isNamingPresets } from './isNamingPresets'
import { linesIfReadable } from './linesIfReadable'
import { noPresetsProblem } from './noPresetsProblem'
import { presetsPluginOf } from './presetsPluginOf'

/**
 * The options given on a command line of the command, with what its presets hold. Throws for a preset that is asked
 * for or saved on a command that takes none.
 */
export function expandOnCommand(
  kept: KeptPresets,
  given: readonly GivenOption[],
  cmd: ICommand,
  errorFor: (cmd: ICommand) => Error | undefined
): GivenOption[] {
  if (!kept.takes(cmd)) {
    const isOfPresets = given.some(({ option }) => {
      return option.long === 'presets' || option.long === 'save-preset'
    })
    if (isOfPresets) {
      throw new Error(noPresetsProblem(cmd))
    }
    return [...given]
  }
  const presets = presetsPluginOf(kept, cmd)
  // one that is not stopped may have a default of --presets of its own
  const lines = errorFor(cmd) ? undefined : linesIfReadable(presets)
  if (lines) {
    return presets.ofLines(lines).expand(given)
  }
  // else only a preset that is named has to be read, and the middleware tells
  // why a command is stopped
  return given.some(isNamingPresets) ? presets.expand(given) : [...given]
}
