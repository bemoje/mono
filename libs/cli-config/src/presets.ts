import type { Arguments } from '@bemoje/cli/Arguments'
import type { Command } from '@bemoje/cli/Command'
import type { ConfigPlugin } from './types/ConfigPlugin'
import type { ConfigSetting } from './types/ConfigSetting'
import type { KeptPresets } from './internal/presets/KeptPresets'
import type { Options } from '@bemoje/cli/Options'
import type { Plugins } from '@bemoje/cli/Plugins'
import type { PresetsPlugin } from './types/PresetsPlugin'
import type { PresetsSettings } from './types/PresetsSettings'
import type { SubCommands } from '@bemoje/cli/SubCommands'
import type { WithOption } from './internal/presets/WithOption'
import { addNamesOption } from './internal/presets/addNamesOption'
import { commandsOfTree } from './internal/defaults/commandsOfTree'
import { defaultsKeyOf } from './defaultsKeyOf'
import { findDeclaringCommand } from '@bemoje/cli/findDeclaringCommand'
import { isNamingPresets } from './internal/presets/isNamingPresets'
import { isConfigFailure } from './internal/file/isConfigFailure'
import { once } from 'es-toolkit/function/once'
import { presetMistakesOf } from './internal/presets/presetMistakesOf'
import { presetSettings } from './internal/presets/presetSettings'
import { presetsCommand } from './internal/presets/presetsCommand'
import { presetsOfLines } from './internal/presets/presetsOfLines'
import { saveCommandLine } from './internal/presets/saveCommandLine'
import { toError } from '@bemoje/fn/toError'

// of a command that takes the presets: they need the config, and the name is
// free
type PluginsBefore = Plugins & { config: ConfigPlugin; presets?: never }

/**
 * The plugin of the command whose options the presets hold: `-p, --presets <names...>`, whose presets are read where
 * they are named, and `-s, --save-preset <name>`, which saves the options of the command line and runs nothing. A preset
 * may name others, and the default of `--presets` names those that a run starts from when none is named. It also adds
 * the command of the presets to the root.
 *
 * It needs the config, and one command of a CLI takes it.
 */
export function presets(
  settings: PresetsSettings = {}
): <A extends Arguments, O extends Options, S extends SubCommands, P extends PluginsBefore>(
  cmd: Command<A, O, S, P>
) => Command<
  A,
  WithOption<WithOption<O, 'presets', string[]>, 'savePreset', string>,
  S,
  P & { presets: PresetsPlugin }
> {
  return <A extends Arguments, O extends Options, S extends SubCommands, P extends PluginsBefore>(
    cmd: Command<A, O, S, P>
  ) => {
    const { config } = cmd.plugins
    const kept: KeptPresets = {
      ...settings,
      command: cmd,
      setting: config.addSetting('presets', presetSettings.presets, cmd),
      writtenDefaults: () => {
        return commandsOfTree(cmd).map((holder) => {
          return { key: defaultsKeyOf(holder), written: config.writtenDefaultOf(holder, 'presets') }
        })
      },
      ofLines: (lines) => {
        return presetsOfLines({ command: cmd, hintFor: settings.hintFor, lines })
      },
    }
    const plugin = pluginOf(kept)
    // on the root
    config.cli.beforeRead(() => {
      const command = presetsCommand(kept)
      config.cli.addCommand('p | presets', command)
      kept.setting.addReader(command)
      kept.setting.addCheck((written) => {
        return presetMistakesOf(kept, written)
      })
    })
    showNames(config.cli, kept)
    return addNamesOption(cmd)
      .addOption('-s, --save-preset <name>', {
        required: false,
        description: 'Save the command line as a preset, and run nothing.',
        action: (ctx) => {
          // no middleware runs for it
          const error = config.errorFor(ctx.cmd)
          if (error) {
            throw error
          }
          // it runs only when the option is given, and so with a value
          saveCommandLine(kept, ctx.opts.savePreset as string, ctx)
        },
      })
      .expand((given, taking) => {
        // one that is not stopped may have a default of --presets of its own
        const lines = config.errorFor(taking) ? undefined : linesIn(kept.setting)
        if (lines) {
          return kept.ofLines(lines).expand(given, taking)
        }
        // else only a preset that is named has to be read, and the middleware
        // tells why a command is stopped
        return given.some(isNamingPresets) ? plugin.expand(given, taking) : [...given]
      })
      .addPlugin('presets', plugin)
  }
}

// each call reads the file
function pluginOf({ setting, ofLines }: KeptPresets): PresetsPlugin {
  const now = () => {
    return ofLines(setting.read())
  }
  return {
    get lines() {
      return setting.read()
    },
    expand: (given, taking) => {
      return now().expand(given, taking)
    },
    read: (what, line) => {
      return now().read(what, line)
    },
    assertValid: () => {
      now().assertValid()
    },
    ofLines,
  }
}

// as the choices of --presets in the help
function showNames(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  cli: Command<any, any, any, any>,
  { command, setting }: KeptPresets
): void {
  const names = once(() => {
    return Object.keys(linesIn(setting) ?? {})
  })
  cli.extendHelp((help) => {
    const asShown = help.optionAsShown.bind(help)
    help.optionAsShown = (option) => {
      const shown = asShown(option)
      // not by identity: an overridden option is a copy
      const isOfPresets =
        option.long === 'presets' && findDeclaringCommand(option, help.takingCommand()) === command
      const hasNames = isOfPresets && names().length
      return hasNames ? { ...shown, choices: names() } : shown
    }
  })
}

// none of a config that cannot be read
function linesIn(setting: ConfigSetting<Record<string, string>>): Record<string, string> | undefined {
  try {
    return setting.read()
  } catch (error) {
    const failure = toError(error)
    if (!isConfigFailure(failure)) {
      throw failure
    }
    return undefined
  }
}
