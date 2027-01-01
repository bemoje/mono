import type { Command } from '@bemoje/cli/Command'
import type { ConfigSettings } from './types/ConfigSettings'
import { DirectoryHistory } from '@bemoje/config/DirectoryHistory'
import type { KeptConfig } from './internal/KeptConfig'
import type { Options } from '@bemoje/cli/Options'
import type { SubCommands } from '@bemoje/cli/SubCommands'
import { commandsWithoutConfig } from './internal/commandsWithoutConfig'
import { configCommand } from './internal/configCommand'
import { configFileOf } from './internal/configFileOf'
import { configsByCommand } from './internal/configsByCommand'
import { configurableCommandsOf } from './internal/configurableCommandsOf'
import { defaultValuesOf } from './internal/defaultValuesOf'
import { findPresetsCommand } from './internal/findPresetsCommand'
import { getCommandAndAncestors } from '@bemoje/cli/getCommandAndAncestors'
import { keptPresetsOf } from './internal/keptPresetsOf'
import { loadKeptConfig } from './internal/loadKeptConfig'
import { optionAsShown } from './internal/optionAsShown'
import { presetsCommand } from './internal/presetsCommand'
import upath from 'upath'
import { worksWithoutConfig } from './worksWithoutConfig'
import type * as example from '../examples/config.example'

/**
 * The plugin of the root of a CLI with a config file: the command that tends to the file, the defaults of the options
 * when the app takes them, and the command of the presets when a command below takes those. The file is loaded before
 * the first word is read.
 *
 * With one that is not valid, the help, the version, the config commands and those that work without it do, on the
 * defaults of the app, and every other command fails with what is wrong with it.
 *
 * @see {@link example}
 */
export function config(
  settings: ConfigSettings
): <O extends Options, S extends SubCommands>(
  cli: Command<[], O, S>
) => Command<[], O, (SubCommands extends S ? {} : S) & { config: ReturnType<typeof configCommand> }> {
  return <O extends Options, S extends SubCommands>(cli: Command<[], O, S>) => {
    const kept = keep(settings)
    configsByCommand.set(cli, kept)
    const command = configCommand({
      file: () => {
        return configFileOf(cli)
      },
      filepath: settings.filepath,
      history: kept.history,
      historyDirpath: settings.history.dirpath,
      defaults: settings.defaults
        ? () => {
            return defaultValuesOf(configurableCommandsOf(cli))
          }
        : undefined,
    })
    cli
      .extendHelp((help) => {
        const describe = help.optionDescription.bind(help)
        help.optionDescription = (option) => {
          return describe(optionAsShown(option, kept))
        }
      })
      .beforeRead(() => {
        kept.presetsCommand = findPresetsCommand(cli)
        if (kept.presetsCommand) {
          cli.addCommand('p | presets', presetsCommand(keptPresetsOf(cli)))
        }
        loadKeptConfig(cli, kept)
      })
      .addMiddleware((ctx, next) => {
        const needsConfig = !getCommandAndAncestors(ctx.cmd).some((cmd) => {
          return commandsWithoutConfig.has(cmd)
        })
        if (kept.failure && needsConfig) {
          throw kept.failure
        }
        return next()
      })
    return cli.addCommand('config', worksWithoutConfig(command))
  }
}

// what is kept by the command that takes the plugin, made anew each time
function keep(settings: ConfigSettings): KeptConfig {
  const { dirpath, max } = settings.history
  const history = new DirectoryHistory(dirpath, { max, extension: upath.extname(settings.filepath) })
  return { settings, history, replacedDefaults: new Map() }
}
