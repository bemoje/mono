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

// of a command that takes the config: the name is free
type PluginApisBefore = PluginApis & { config?: never }

// typed on the root, so that the opts of every command have them: only one that
// takes presets is given any
type WithPresetOptions<O> = WithOption<WithOption<O, 'presets', string[]>, 'savePreset', string>

/**
 * The plugin of the root of a CLI with a config file: the command that tends to the file, and, when the app takes the
 * defaults of the options from it, the value source that gives them. The file is read before the first command line is
 * parsed, and what loading changes is written when a command runs, never by the help or the version. It is used before
 * a command is added.
 *
 * When the app says so, each command that declares a configurable option takes presets of the config. Each of those
 * without subcommands has `-p, --presets <names...>`, read where they are named, and `-s, --save-preset <name>`, which
 * saves the options of the command line and runs nothing. It also adds the command of the presets to the root.
 *
 * A mistake in the config stops only the commands that it concerns, and never the help, the version or the config
 * commands, of which `config check` lists every one.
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
  // the options are those of the overload that the settings are of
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

// what loading changes is written once a command runs: not by config check, nor
// for help, as a command without an action prints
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

// of the command that takes the plugin, made anew each time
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
