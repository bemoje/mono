import type { Command } from '@bemoje/cli/Command'
import type { ConfigState } from '../file/ConfigState'
import type { CliWithConfig } from '../../types/CliWithConfig'
import type { KeptPresets } from './KeptPresets'
import { CommandLineError } from '@bemoje/cli/CommandLineError'
import { errorFor } from '../mistakes/errorFor'
import { expandOnCommand } from './expandOnCommand'
import { hideWherePresetsAreNotTaken } from './hideWherePresetsAreNotTaken'
import { keptPresetsOf } from './keptPresetsOf'
import { noPresetsProblem } from './noPresetsProblem'
import { presetMistakesOf } from './presetMistakesOf'
import { presetsCommand } from './presetsCommand'
import { saveCommandLine } from './saveCommandLine'
import { showPresetNames } from './showPresetNames'

/**
 * Adds the presets to the root of a CLI with a config: `-p, --presets <names...>` and `-s, --save-preset <name>`,
 * which every command that takes presets has, and the command of the presets.
 */
export function addPresets(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  cli: Command<any, any, any, any>,
  state: ConfigState
): void {
  // it has the plugin of the config
  const kept = keptPresetsOf(cli as CliWithConfig, state)
  addOptions(cli, state, kept)
  cli
    .expand((given, taking) => {
      return expandOnCommand(kept, given, taking, (cmd) => {
        return errorFor(cmd, state)
      })
    })
    .beforeRead(() => {
      const command = presetsCommand(cli, kept)
      cli.addCommand('p | presets', command)
      state.presets = {
        command,
        mistakesOf: (written) => {
          return presetMistakesOf(kept, written)
        },
      }
    })
    // after every command is there, and before the config is made of them
    .whenComplete(() => {
      hideWherePresetsAreNotTaken(cli, kept.takes)
    })
  showPresetNames(cli, kept)
}

function addOptions(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  cli: Command<any, any, any, any>,
  state: ConfigState,
  kept: KeptPresets
): void {
  cli
    .addOption('-p, --presets <names...>', {
      description: 'Presets of the config: their options are read where they are named.',
      required: false,
      // each command has a default of its own, as in the config
      variablePerCommand: true,
    })
    .addOption('-s, --save-preset <name>', {
      required: false,
      description: 'Save the command line as a preset, and run nothing.',
      // the preset is of the command that the command line runs
      runsOnDefaultCommand: true,
      action: (ctx) => {
        if (!kept.takes(ctx.cmd)) {
          throw new CommandLineError([noPresetsProblem(ctx.cmd)])
        }
        // no middleware runs for it
        const error = errorFor(ctx.cmd, state)
        if (error) {
          throw error
        }
        // it runs only when the option is given, and so with a value
        saveCommandLine(kept, ctx.cmd, ctx.opts.savePreset as string, ctx)
      },
    })
}
