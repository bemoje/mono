import type { Command } from '@bemoje/cli/Command'
import type { ConfigApi } from './types/ConfigApi'
import type { ConfigSettings } from './types/ConfigSettings'
import type { ConfigState } from './internal/file/ConfigState'
import { DirectoryHistory } from '@bemoje/config/DirectoryHistory'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { Options } from '@bemoje/cli/Options'
import type { PluginBuilder } from '@bemoje/cli/PluginBuilder'
import type { PluginApis } from '@bemoje/cli/PluginApis'
import type { SubCommands } from '@bemoje/cli/SubCommands'
import type { isConfigurable } from '@bemoje/cli/isConfigurable'
import type { WithOption } from './internal/presets/WithOption'
import { addPresets } from './internal/presets/addPresets'
import { readyStateOf } from './internal/file/readyStateOf'
import { configCommand } from './internal/command/configCommand'
import { createConfigApi } from './internal/file/createConfigApi'
import { configSourceOf } from './internal/defaults/configSourceOf'
import { defaultValuesOf } from './internal/defaults/defaultValuesOf'
import { errorFor } from './internal/mistakes/errorFor'
import { loadAsFarAsValid } from './internal/file/loadAsFarAsValid'
import { loadConfig } from './internal/file/loadConfig'
import { mistakeLinesOf } from './internal/mistakes/mistakeLinesOf'
import upath from 'upath'
import type * as example from '../examples/config.example'

// the root has no plugin of this name yet
type PluginApisBefore = PluginApis & { config?: never }

// this types the two options on the root, so that the actions of every command
// have them in their options. Only a command that takes presets gets a value
// for them
type WithPresetOptions<O> = WithOption<WithOption<O, 'presets', string[]>, 'savePreset', string>

/**
 * The plugin that gives an app a config file, in which the user sets the defaults of options and saves presets. Use it
 * on the root, before you add a command.
 *
 * ```ts
 * const cli = new Command('app')
 *   .use(config({ filepath, history: { dirpath }, defaults: true, presets: true }))
 *   .addCommand('search', (cmd) => cmd.addOption('-e, --ext [exts...]').setAction((opts) => search(opts)))
 * ```
 *
 * The plugin adds the command `config`, which opens, checks, restores and resets the file.
 *
 * When the app lets the user set defaults, an option that the user does not type gets its value from the file. The
 * plugin adds a value source for this.
 *
 * When the app has presets, the user saves the options and the arguments of a command line under a name with
 * `-s, --save-preset <name>`, and uses them again with `-p, --presets <names...>`. Every command that declares a
 * configurable option and has no subcommands gets these two options. The function {@link isConfigurable} says which
 * options are configurable. The command `app presets` lists, sets and removes presets.
 *
 * What the user types wins over a preset, a preset over the config, and the config over the default of the app.
 * Environment variables win over the config too, when the plugin for them is used before this one.
 *
 * The file is read when the app has all its commands and options, before the first command line is parsed. What loading
 * changes, such as a config that is upgraded, is written when a command runs, and never for the help or the version.
 *
 * A mistake in the config stops only the commands that it concerns. The help, the version and the command `config`
 * always run, and `config check` lists every mistake.
 *
 * @see {@link example}
 */
export function config(
  settings: ConfigSettings & { presets: NonNullable<ConfigSettings['presets']> }
): <O extends Options, P extends PluginApisBefore>(
  cli: Command<[], O, SubCommands, P>,
  pluginBuilder: PluginBuilder<[], O, SubCommands, P>
) => Command<[], WithPresetOptions<O>, SubCommands, P & { config: ConfigApi }>
export function config(
  settings: ConfigSettings
): <O extends Options, P extends PluginApisBefore>(
  cli: Command<[], O, SubCommands, P>,
  pluginBuilder: PluginBuilder<[], O, SubCommands, P>
) => Command<[], O, SubCommands, P & { config: ConfigApi }>
export function config(settings: ConfigSettings): <O extends Options, P extends PluginApisBefore>(
  cli: Command<[], O, SubCommands, P>,
  pluginBuilder: PluginBuilder<[], O, SubCommands, P>
  // the overloads above say which options the result has. The type of this
  // signature cannot
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
) => Command<[], any, SubCommands, P & { config: ConfigApi }> {
  return <O extends Options, P extends PluginApisBefore>(
    cli: Command<[], O, SubCommands, P>,
    pluginBuilder: PluginBuilder<[], O, SubCommands, P>
  ) => {
    const state = stateOf(settings, cli)
    const withConfig = pluginBuilder.mount('config', createConfigApi(cli, state))
    if (settings.defaults) {
      pluginBuilder.addValueSource(configSourceOf(state))
    }
    pluginBuilder
      .onSetup(() => {
        cli.addCommand('config', state.command)
      })
      .onReady(() => {
        loadConfig(withConfig, state)
      })
    if (settings.presets) {
      addPresets(cli, pluginBuilder, state)
    }
    return withConfig.addMiddleware((ctx, next) => {
      writeLoadedChanges(cli, ctx, state)
      const error = errorFor(ctx.cmd, state)
      if (error) {
        throw error
      }
      return next()
    })
  }
}

// this saves what loading changed, once a command runs. `config check` saves
// nothing, and neither does a command that only prints help, such as one
// without an action
function writeLoadedChanges(
  cli: ICommand,
  run: { cmd: ICommand & { action?: unknown }; argv: readonly string[]; opts: Readonly<Record<string, unknown>> },
  state: ConfigState
): void {
  const { cmd } = run
  if (cmd.action && cmd !== state.command.commands.check && !state.settings.isHelpOnly?.(run)) {
    loadAsFarAsValid(state, readyStateOf(cli, state).file)
  }
}

// each app that uses the plugin has a state of its own
function stateOf(settings: ConfigSettings, cli: ICommand): ConfigState {
  const { dirpath, max } = settings.history
  const history = new DirectoryHistory(dirpath, { max, extension: upath.extname(settings.filepath) })
  const command = configCommand({
    file: () => {
      return readyStateOf(cli, state).file
    },
    filepath: settings.filepath,
    history,
    historyDirpath: dirpath,
    mistakeLines: () => {
      return mistakeLinesOf(cli, state)
    },
    defaults: settings.defaults
      ? () => {
          const { commands } = readyStateOf(cli, state)
          return commands && defaultValuesOf(commands, state.defaults)
        }
      : undefined,
  })
  const state: ConfigState = {
    settings,
    history,
    command,
    mistakes: [],
  }
  return state
}
