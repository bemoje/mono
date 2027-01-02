import type { ICommand } from '@bemoje/cli/ICommand'
import type { PresetStore } from './PresetStore'
import { Command } from '@bemoje/cli/Command'
import { addCommandOption } from './addCommandOption'
import { commandOfPresets } from './commandOfPresets'
import { presetOptionsOf } from './presetOptionsOf'
import { presetsOnCommand } from './presetsOnCommand'
import { printPresets } from './printPresets'
import { parsePresetArgv } from './parsePresetArgv'
import { removePreset } from './removePreset'
import { writePreset } from './writePreset'

/**
 * Creates the command `app presets`, for an app of any name. It lists the presets, and its subcommands set and remove
 * one.
 */
export function presetsCommand(cli: ICommand, presetStore: PresetStore): Command {
  const command = new Command('presets')
  command
    .setSummary('The presets: list, set or remove them.')
    // a command with subcommands cannot have an action, so the middleware
    // prints the list
    .addMiddleware((ctx, next) => {
      return ctx.cmd === command
        ? printPresets(presetStore.read(), [...ctx.path, ctx.name].join(' '), ctx.logger)
        : next()
    })
    .addCommand('s | set', (sub) => {
      return (
        addCommandOption(sub, cli)
          .setSummary('Save a preset, or replace the one with that name.')
          .addArgument('<name>', { description: 'The name to use after -p.' })
          .addArgument('<words...>', { description: 'The options and arguments of the preset, as you type them.' })
          // the items after the name are options of another command
          .setFirstArgumentEndsOptions()
          .setAction((name, argv, opts, ctx) => {
            const cmd = commandOfPresets(cli, presetStore, opts.command)
            // the name itself is added, so that a preset that names itself gets
            // the error for that, and not the error of an unknown name
            const names = [...new Set([...Object.keys(presetsOnCommand(presetStore, cmd).lines), name])]
            const settings = {
              command: cmd,
              options: presetOptionsOf(cmd),
              hintFor: (item: string) => {
                return presetStore.settings.hintFor?.(item, cmd)
              },
            }
            const input = parsePresetArgv(`The preset ${name}`, argv, settings, names)
            writePreset(presetStore, cmd, name, input, ctx.logger)
          })
      )
    })
    .addCommand('r | remove', (sub) => {
      return addCommandOption(sub, cli)
        .setSummary('Remove a preset.')
        .addArgument('<name>', { description: 'The name of the preset.' })
        .setAction((name, opts, ctx) => {
          removePreset(presetStore, commandOfPresets(cli, presetStore, opts.command), name, ctx.logger)
        })
    })
  return command
}
