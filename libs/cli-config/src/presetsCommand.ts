import { Command } from '@bemoje/cli/Command'
import type { Presets } from './Presets'
import { printPresets } from './internal/printPresets'
import { readPresetWords } from './internal/readPresetWords'
import { removePreset } from './internal/removePreset'
import { writeDefaultPreset } from './internal/writeDefaultPreset'
import { writePreset } from './internal/writePreset'

/**
 * Makes the command of the presets of a CLI: it lists them, and its subcommands set and remove one, and set, clear or
 * print the default preset. Add it to the CLI as a command made elsewhere.
 */
export function presetsCommand(presets: Presets): Command {
  const command = new Command('presets')
  const namesNow = () => {
    return Object.keys(presets.configFile.load().presets)
  }
  command
    .setSummary('The presets: list, set or remove them, and the defaultPreset.')
    // A command with subcommands has no action: without one, this lists
    .addMiddleware((ctx, next) => {
      return ctx.cmd === command ? printPresets(presets, ctx.logger) : next()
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
            const names = [...new Set([...namesNow(), name])]
            const given = readPresetWords(`The preset ${name}`, words, presets.settings, names)
            writePreset(presets, name, given, ctx.logger)
          })
      )
    })
    .addCommand('r | remove', (sub) => {
      return sub
        .setSummary('Remove a preset.')
        .addArgument('<name>', { description: 'The name of the preset.' })
        .setAction((name, _opts, ctx) => {
          removePreset(presets, name, ctx.logger)
        })
    })
    .addCommand('d | default', (sub) => {
      return (
        sub
          .setSummary('Set, clear or print the defaultPreset, which every run starts from.')
          .addArgument('[words...]', { description: 'Options and their values. Without any, it is printed.' })
          .addOption('--clear', { description: 'Empty it.' })
          // The words are options of another command
          .setUnknownOptionsAsArguments()
          .setFirstArgumentEndsOptions()
          .setAction((words, { clear }, ctx) => {
            if (clear && words.length) {
              throw new Error('--clear empties the defaultPreset: it takes no words.')
            }
            if (clear || words.length) {
              const given = readPresetWords('The defaultPreset', words, presets.settings, namesNow())
              writeDefaultPreset(presets, given, ctx.logger)
              return
            }
            const { defaultPreset } = presets.configFile.load()
            ctx.logger.log(
              defaultPreset ||
                `There is no defaultPreset. Set one with: ${presets.settings.command} default <words...>`
            )
          })
      )
    })
  return command
}
