import { Command } from '@bemoje/cli/Command'
import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { TSchema } from '@sinclair/typebox'
import { editConfig } from './internal/editConfig'
import { printConfigHistory } from './internal/printConfigHistory'
import { resetConfig } from './internal/resetConfig'
import { restoreConfig } from './internal/restoreConfig'

/**
 * Makes the command `config` of a CLI, for a config file that keeps a history: `edit` opens it in a text editor,
 * `path` prints where it is, `history` lists the copies of earlier configs, `restore` replaces it with one of them or
 * another file, and `reset` with the defaults. Add it to the CLI as a command made elsewhere, with subcommands of the
 * app's own when it has any. It then inherits the options and the logger of the CLI.
 *
 * @example
 * ```ts
 * const configFile = new ConfigFile(Schema, filepath, { history: { dirpath } })
 * const cli = new Command('app').addCommand(
 *   'config',
 *   configCommand(configFile).addCommand('types', (sub) => sub.setAction(printTypes))
 * )
 * ```
 * @throws {Error} For a config file that keeps no history.
 */
export function configCommand(configFile: ConfigFile<TSchema>) {
  const history = configFile.history
  if (!history) {
    throw new Error(`The config command needs a config file that keeps a history: ${configFile.filepath}`)
  }
  return new Command('config')
    .addAliases('c')
    .setSummary('The config file: edit it, see where it is, go back to an earlier one.')
    .addCommand('edit', (sub) => {
      return sub
        .addAliases('e')
        .setSummary('Edit the config file in a text editor.')
        .setAction((_opts, ctx) => {
          return editConfig(configFile, ctx.logger)
        })
    })
    .addCommand('path', (sub) => {
      return sub
        .addAliases('p')
        .setSummary('Print the path of the config file.')
        .setAction((_opts, ctx) => {
          return ctx.logger.log(configFile.filepath)
        })
    })
    .addCommand('history', (sub) => {
      return (
        sub
          .addAliases('h')
          .setSummary('Print where the copies of earlier configs are, and the newest of them.')
          // The command that restores one, as the user writes it: `app config restore <file>`
          .setAction((_opts, ctx) => {
            printConfigHistory(configFile, history, `${ctx.path.join(' ')} restore <file>`, ctx.logger)
          })
      )
    })
    .addCommand('restore', (sub) => {
      return sub
        .addAliases('r')
        .setSummary(
          'Replace the config with a file, such as a copy in the history. The current one is kept as a copy.'
        )
        .addArgument('<file>', { description: 'The path of the file, or the name of a copy in the history.' })
        .addOption('-y, --yes', { description: 'Do not ask before replacing the config.' })
        .setAction((file, opts, ctx) => {
          return restoreConfig(configFile, history, file, opts.yes, ctx.logger)
        })
    })
    .addCommand('reset', (sub) => {
      return sub
        .addAliases('R')
        .setSummary('Reset the config to the defaults. The current one is kept as a copy.')
        .addOption('-y, --yes', { description: 'Do not ask before resetting the config.' })
        .setAction((opts, ctx) => {
          return resetConfig(configFile, history, opts.yes, ctx.logger)
        })
    })
}
