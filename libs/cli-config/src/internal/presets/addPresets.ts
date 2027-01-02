import type { Command } from '@bemoje/cli/Command'
import type { ConfigState } from '../file/ConfigState'
import type { CliWithConfig } from '../../types/CliWithConfig'
import type { KeptPresets } from './KeptPresets'
import type { PluginBuilder } from '@bemoje/cli/PluginBuilder'
import { commandsOfTree } from '../defaults/commandsOfTree'
import { errorFor } from '../mistakes/errorFor'
import { expandOnCommand } from './expandOnCommand'
import { keptPresetsOf } from './keptPresetsOf'
import { presetMistakesOf } from './presetMistakesOf'
import { presetsCommand } from './presetsCommand'
import { saveCommandLine } from './saveCommandLine'
import { showPresetNames } from './showPresetNames'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyCommand = Command<any, any, any, any>

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyPluginBuilder = PluginBuilder<any, any, any, any>

/**
 * Adds the presets to a CLI with a config: the command of the presets to the root, and `-p, --presets <names...>` and
 * `-s, --save-preset <name>` to each command that has them.
 */
export function addPresets(cli: AnyCommand, pluginBuilder: AnyPluginBuilder, state: ConfigState): void {
  // it has the plugin of the config
  const kept = keptPresetsOf(cli as CliWithConfig, state)
  pluginBuilder
    .transformInput((given, taking) => {
      return expandOnCommand(kept, given, taking, (cmd) => {
        return errorFor(cmd, state)
      })
    })
    .onSetup(() => {
      const command = presetsCommand(cli, kept)
      cli.addCommand('p | presets', command)
      state.presets = {
        command,
        mistakesOf: (written) => {
          return presetMistakesOf(kept, written)
        },
      }
    })
    .onCommandsAdded(() => {
      // added now, it runs after the others: an option that another plugin adds
      // says too which commands take presets
      pluginBuilder.onCommandsAdded(() => {
        for (const cmd of commandsOfTree(cli).filter(kept.hasOptions)) {
          // only a command is in the tree
          addOptions(cmd as AnyCommand, state, kept)
        }
      })
    })
  showPresetNames(cli, kept)
}

function addOptions(cmd: AnyCommand, state: ConfigState, kept: KeptPresets): void {
  cmd
    .addOption('-p, --presets <names...>', {
      description: 'Presets of the config: their options are read where they are named.',
      required: false,
    })
    .addOption('-s, --save-preset <name>', {
      required: false,
      description: 'Save the command line as a preset, and run nothing.',
      action: (ctx) => {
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
