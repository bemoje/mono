import { Command } from '@bemoje/cli/Command'
import type { KeptPresets } from './KeptPresets'
import { presetOptionsOf } from './presetOptionsOf'
import { printPresets } from './printPresets'
import { readPresetWords } from './readPresetWords'
import { removePreset } from './removePreset'
import { writePreset } from './writePreset'

/** Makes the command of the presets of a CLI: it lists them, and its subcommands set and remove one. */
export function presetsCommand(kept: KeptPresets): Command {
  const command = new Command('presets')
  const load = () => {
    return kept.file().loadOrDefaults().presets
  }
  command
    .setSummary('The presets: list, set or remove them.')
    // A command with subcommands has no action: without one, this lists
    .addMiddleware((ctx, next) => {
      return ctx.cmd === command ? printPresets(load(), [...ctx.path, ctx.name].join(' '), ctx.logger) : next()
    })
    .addCommand('s | set', (sub) => {
      return (
        sub
          .setSummary('Save options as a preset, in place of one of that name.')
          .addArgument('<name>', { description: 'What it is named by, after -p.' })
          .addArgument('<words...>', { description: 'Options and their values, as they are typed.' })
          // The words are options of another command
          .setFirstArgumentEndsOptions()
          .setAction((name, words, _opts, ctx) => {
            // a preset may name itself only to be told that it does
            const names = [...new Set([...Object.keys(load()), name])]
            const settings = { options: presetOptionsOf(kept.command), hintFor: kept.hintFor }
            const given = readPresetWords(`The preset ${name}`, words, settings, names)
            writePreset(kept, name, given, ctx.logger)
          })
      )
    })
    .addCommand('r | remove', (sub) => {
      return sub
        .setSummary('Remove a preset.')
        .addArgument('<name>', { description: 'The name of the preset.' })
        .setAction((name, _opts, ctx) => {
          removePreset(kept, name, ctx.logger)
        })
    })
  return command
}
