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
import type { config } from '../../config'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyCommand = Command<any, any, any, any>

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyPluginBuilder = PluginBuilder<any, any, any, any>

/**
 * Adds presets to an app that uses the `config` plugin: the command that lists, sets and removes them, and the options
 * `--presets` and `--save-preset` of each command that takes presets and has no subcommands.
 */
export function addPresets(cli: AnyCommand, pluginBuilder: AnyPluginBuilder, state: ConfigState): void {
  // the root has the plugin by now, which its type does not say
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
      // a callback that is added here runs after the callbacks of the other
      // plugins. An option that another plugin adds also decides which commands
      // take presets
      pluginBuilder.onCommandsAdded(() => {
        for (const cmd of commandsWithin(cli).filter(presetStore.hasOptions)) {
          // each command of the app is of this class, which its type does not
          // say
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
        // middleware does not run for the action of an option, so this checks
        // the config
        const error = errorFor(ctx.cmd, state)
        if (error) {
          throw error
        }
        // the action runs only when the option is typed, and the option needs a
        // value
        saveCommandLine(presetStore, ctx.cmd, ctx.opts.savePreset as string, ctx)
      },
    })
}
