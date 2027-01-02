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

/** Makes the command of the presets of a CLI: it lists them, and its subcommands set and remove one. */
export function presetsCommand(cli: ICommand, presetStore: PresetStore): Command {
  const command = new Command('presets')
  command
    .setSummary('The presets: list, set or remove them.')
    // A command with subcommands has no action: without one, this lists
    .addMiddleware((ctx, next) => {
      return ctx.cmd === command
        ? printPresets(presetStore.read(), [...ctx.path, ctx.name].join(' '), ctx.logger)
        : next()
    })
    .addCommand('s | set', (sub) => {
      return (
        addCommandOption(sub, cli)
          .setSummary('Save options as a preset, in place of one of that name.')
          .addArgument('<name>', { description: 'What it is named by, after -p.' })
          .addArgument('<words...>', { description: 'Options and their values, as they are typed.' })
          // The words are options of another command
          .setFirstArgumentEndsOptions()
          .setAction((name, argv, opts, ctx) => {
            const cmd = commandOfPresets(cli, presetStore, opts.command)
            // a preset may name itself only to be told that it does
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
