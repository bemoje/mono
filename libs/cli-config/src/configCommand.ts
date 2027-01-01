import { Command } from '@bemoje/cli/Command'
import type { ConfigFile } from '@bemoje/config/ConfigFile'
import { editConfig } from './internal/editConfig'
import { printConfigHistory } from './internal/printConfigHistory'
import { resetConfig } from './internal/resetConfig'
import { restoreConfig } from './internal/restoreConfig'
import type * as example from '../examples/configCommand.example'

type Plain = Command<[], { help?: boolean }, {}, void>
type Confirmed = { yes?: boolean | undefined; help?: boolean | undefined }

type Subcommands = { edit: Plain } & { path: Plain } & { history: Plain } & {
  restore: Command<[string], Confirmed, {}, void>
} & { reset: Command<[], Confirmed, {}, void> }

/**
 * Makes the config command of a CLI, for a config file that keeps a history: its subcommands open the file in a text
 * editor, print where it is, list the copies of earlier configs, replace it with one of them or another file, and reset
 * it to the defaults. Add it to the CLI as a command made elsewhere, with subcommands of the app's own when it has any.
 * It then inherits the options and the logger of the CLI.
 *
 * `filepath` is that of the config file, and `historyDirpath` the directory of its history.
 *
 * @throws Error for a config file that keeps no history.
 * @see {@link example}
 */
export function configCommand(
  configFile: ConfigFile<unknown>,
  { filepath, historyDirpath }: { filepath: string; historyDirpath: string }
): Command<[], { help?: boolean }, Subcommands> {
  const history = configFile.history
  if (!history) {
    throw new Error(`The config command needs a config file that keeps a history: ${filepath}`)
  }
  const kept = { history, historyDirpath }
  return new Command('config')
    .addAliases('c')
    .setSummary('The config file: edit it, see where it is, go back to an earlier one.')
    .addCommand('e | edit', (sub) => {
      return sub.setSummary('Edit the config file in a text editor.').setAction((_opts, ctx) => {
        return editConfig(configFile, filepath, ctx.logger)
      })
    })
    .addCommand('p | path', (sub) => {
      return sub.setSummary('Print the path of the config file.').setAction((_opts, ctx) => {
        return ctx.logger.log(filepath)
      })
    })
    .addCommand('h | history', (sub) => {
      return (
        sub
          .setSummary('Print where the copies of earlier configs are, and the newest of them.')
          // The command that restores one, as the user writes it
          .setAction((_opts, ctx) => {
            printConfigHistory(configFile, kept, `${ctx.path.join(' ')} restore <file>`, ctx.logger)
          })
      )
    })
    .addCommand('r | restore', (sub) => {
      return sub
        .setSummary(
          'Replace the config with a file, such as a copy in the history. The current one is kept as a copy.'
        )
        .addArgument('<file>', { description: 'The path of the file, or the name of a copy in the history.' })
        .addOption('-y, --yes', { description: 'Do not ask before replacing the config.' })
        .setAction((file, opts, ctx) => {
          return restoreConfig(configFile, kept, file, ctx.logger, { yes: opts.yes })
        })
    })
    .addCommand('R | reset', (sub) => {
      return sub
        .setSummary('Reset the config to the defaults. The current one is kept as a copy.')
        .addOption('-y, --yes', { description: 'Do not ask before resetting the config.' })
        .setAction((opts, ctx) => {
          return resetConfig(configFile, historyDirpath, ctx.logger, { yes: opts.yes })
        })
    })
}
