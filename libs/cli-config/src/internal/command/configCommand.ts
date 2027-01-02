import { Command } from '@bemoje/cli/Command'
import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { DefaultValues } from '../defaults/DefaultValues'
import type { SavedHistory } from './SavedHistory'
import { editConfig } from './editConfig'
import { printConfigHistory } from './printConfigHistory'
import { printMistakes } from './printMistakes'
import { resetConfig } from './resetConfig'
import { restoreConfig } from './restoreConfig'
import type { config } from '../../config'

type Plain = Command<[], { help?: boolean }, {}>
type Confirmed = { yes?: boolean | undefined; help?: boolean | undefined }

type Subcommands = { edit: Plain } & { path: Plain } & { check: Plain } & { history: Plain } & {
  restore: Command<[string], Confirmed, {}>
} & { reset: Command<[], Confirmed, {}> }

/**
 * Creates the command `config` of an app. Its subcommands open the file in a text editor, print its path, list its
 * mistakes, list the copies of earlier configs, replace it with a copy or another file, and reset it. With `defaults`,
 * a subcommand also prints the defaults of the options.
 */
export function configCommand({
  file,
  filepath,
  history,
  historyDirpath,
  mistakeLines,
  defaults,
}: SavedHistory & {
  /** Gives the config file. It throws before the app has all its commands and options. */
  file: () => ConfigFile<unknown>
  filepath: string
  /** Gives one line for each mistake of the config. */
  mistakeLines: () => string[]
  /** Gives the default that each configurable option has now. */
  defaults?: () => DefaultValues | undefined
}): Command<[], { help?: boolean }, Subcommands> {
  const savedHistory = { history, historyDirpath }
  const command = new Command('config')
    .addAliases('c')
    .setSummary('The config file: edit it, see where it is, go back to an earlier one.')
    .addCommand('e | edit', (sub) => {
      return sub.setSummary('Edit the config file in a text editor.').setAction((_opts, ctx) => {
        return editConfig(file(), filepath, ctx.logger)
      })
    })
    .addCommand('p | path', (sub) => {
      return sub.setSummary('Print the path of the config file.').setAction((_opts, ctx) => {
        return ctx.logger.log(filepath)
      })
    })
    .addCommand('c | check', (sub) => {
      return sub
        .setSummary('List every mistake of the config file, and the commands that each stops.')
        .setAction((_opts, ctx) => {
          const lines = mistakeLines()
          printMistakes(lines, filepath, ctx.logger)
          if (lines.length) {
            process.exitCode = 1
          }
        })
    })
    .addCommand('h | history', (sub) => {
      return (
        sub
          .setSummary('Print where the copies of earlier configs are, and the newest of them.')
          // the action needs the command line that restores a copy, as the user
          // types it
          .setAction((_opts, ctx) => {
            printConfigHistory(file(), savedHistory, `${ctx.path.join(' ')} restore <file>`, ctx.logger)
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
        .setAction((source, opts, ctx) => {
          return restoreConfig(file(), savedHistory, source, ctx.logger, { yes: opts.yes })
        })
    })
    .addCommand('R | reset', (sub) => {
      return sub
        .setSummary('Reset the config to the defaults. The current one is kept as a copy.')
        .addOption('-y, --yes', { description: 'Do not ask before resetting the config.' })
        .setAction((opts, ctx) => {
          return resetConfig(file(), historyDirpath, ctx.logger, { yes: opts.yes })
        })
    })
  if (defaults) {
    command.addCommand('d | defaults', (sub) => {
      return sub
        .setSummary('Print the defaults of the options that hold now, as the config writes them.')
        .setAction((_opts, ctx) => {
          return ctx.logger.log(JSON.stringify(defaults(), null, 2))
        })
    })
  }
  return command
}
