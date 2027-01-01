import type { Arguments } from '@bemoje/cli/Arguments'
import type { Command } from '@bemoje/cli/Command'
import type { Options } from '@bemoje/cli/Options'
import type { PresetsSettings } from './types/PresetsSettings'
import type { SubCommands } from '@bemoje/cli/SubCommands'
import type { WithOption } from './internal/WithOption'
import { addNamesOption } from './internal/addNamesOption'
import { configOf } from './internal/configOf'
import { defaultsKeyOf } from './defaultsKeyOf'
import { isNamingPresets } from './internal/isNamingPresets'
import { keptPresetsOf } from './internal/keptPresetsOf'
import { presetSettingsByCommand } from './internal/presetSettingsByCommand'
import { presetsOf } from './presetsOf'
import { saveCommandLine } from './internal/saveCommandLine'

/**
 * The plugin of the command whose options the presets hold: `-p, --presets <names...>`, whose presets are read where
 * they are named, and `-s, --save-preset <name>`, which saves the options of the command line and runs nothing. A preset
 * may name others, and the default of `--presets` names those that a run starts from when none is named.
 *
 * One command of a CLI takes it, and the root takes the config.
 */
export function presets(
  settings: PresetsSettings = {}
): <A extends Arguments, O extends Options, S extends SubCommands>(
  cmd: Command<A, O, S>
) => Command<A, WithOption<WithOption<O, 'presets', string[]>, 'savePreset', string>, S> {
  return <A extends Arguments, O extends Options, S extends SubCommands>(cmd: Command<A, O, S>) => {
    presetSettingsByCommand.set(cmd, settings)
    return addNamesOption(cmd)
      .addOption('-s, --save-preset <name>', {
        required: false,
        description: 'Save the command line as a preset, and run nothing.',
        action: (ctx) => {
          // it runs only when the option is given, and so with a value
          saveCommandLine(keptPresetsOf(ctx.cmd), ctx.opts.savePreset as string, ctx)
        },
      })
      .expand((given) => {
        // a command that needs no config runs without presets when it is not
        // valid: only one that is named has to be read
        const isConfigValid = !configOf(cmd)?.failure
        return isConfigValid || given.some(isNamingPresets) ? presetsOf(cmd).expand(given) : [...given]
      })
      .beforeRead(() => {
        if (!configOf(cmd)) {
          throw new Error(`The presets of \`${defaultsKeyOf(cmd)}\` need a config: use(config(...)) on the root.`)
        }
      })
  }
}
