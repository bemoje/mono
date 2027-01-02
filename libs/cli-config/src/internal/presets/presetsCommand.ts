import type { ICommand } from '@bemoje/cli/ICommand'
import type { KeptPresets } from './KeptPresets'
import { Command } from '@bemoje/cli/Command'
import { addCommandOption } from './addCommandOption'
import { commandOfPresets } from './commandOfPresets'
import { presetOptionsOf } from './presetOptionsOf'
import { presetsPluginOf } from './presetsPluginOf'
import { printPresets } from './printPresets'
import { readPresetWords } from './readPresetWords'
import { removePreset } from './removePreset'
import { writePreset } from './writePreset'

/** Makes the command of the presets of a CLI: it lists them, and its subcommands set and remove one. */
export function presetsCommand(cli: ICommand, kept: KeptPresets): Command {
  const command = new Command('presets')
  command
    .setSummary('The presets: list, set or remove them.')
    // A command with subcommands has no action: without one, this lists
    .addMiddleware((ctx, next) => {
      return ctx.cmd === command
        ? printPresets(kept.read(), [...ctx.path, ctx.name].join(' '), ctx.logger)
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
          .setAction((name, words, opts, ctx) => {
            const cmd = commandOfPresets(cli, kept, opts.command)
            // a preset may name itself only to be told that it does
            const names = [...new Set([...Object.keys(presetsPluginOf(kept, cmd).lines), name])]
            const settings = {
              command: cmd,
              options: presetOptionsOf(cmd),
              hintFor: (word: string) => {
                return kept.settings.hintFor?.(word, cmd)
              },
            }
            const input = readPresetWords(`The preset ${name}`, words, settings, names)
            writePreset(kept, cmd, name, input, ctx.logger)
          })
      )
    })
    .addCommand('r | remove', (sub) => {
      return addCommandOption(sub, cli)
        .setSummary('Remove a preset.')
        .addArgument('<name>', { description: 'The name of the preset.' })
        .setAction((name, opts, ctx) => {
          removePreset(kept, commandOfPresets(cli, kept, opts.command), name, ctx.logger)
        })
    })
  return command
}
