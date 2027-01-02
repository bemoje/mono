import type { Command } from '@bemoje/cli/Command'
import type { ConfigState } from '../file/ConfigState'
import type { CliWithConfig } from '../../types/CliWithConfig'
import type { PresetStore } from './PresetStore'
import type { PluginBuilder } from '@bemoje/cli/PluginBuilder'
import { commandsWithin } from '../defaults/commandsWithin'
import { errorFor } from '../mistakes/errorFor'
import { expandOnCommand } from './expandOnCommand'
import { createPresetStore } from './createPresetStore'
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
  const presetStore = createPresetStore(cli as CliWithConfig, state)
  pluginBuilder
    .transformInput((input, cmd) => {
      return expandOnCommand(presetStore, input, cmd, (command) => {
        return errorFor(command, state)
      })
    })
    .onSetup(() => {
      const command = presetsCommand(cli, presetStore)
      cli.addCommand('p | presets', command)
      state.presets = {
        command,
        mistakesOf: (written) => {
          return presetMistakesOf(presetStore, written)
        },
      }
    })
    .onCommandsAdded(() => {
      // added now, it runs after the others: an option that another plugin adds
      // says too which commands take presets
      pluginBuilder.onCommandsAdded(() => {
        for (const cmd of commandsWithin(cli).filter(presetStore.hasOptions)) {
          // only a command is in the tree
          addOptions(cmd as AnyCommand, state, presetStore)
        }
      })
    })
  showPresetNames(cli, presetStore)
}

function addOptions(cmd: AnyCommand, state: ConfigState, presetStore: PresetStore): void {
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
        saveCommandLine(presetStore, ctx.cmd, ctx.opts.savePreset as string, ctx)
      },
    })
}
