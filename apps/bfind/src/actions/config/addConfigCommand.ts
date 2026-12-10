/* eslint-disable @typescript-eslint/no-explicit-any */
import { Command } from '@bemoje/cli/Command'
import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { TSchema } from '@sinclair/typebox'
import { editConfig } from './editConfig'
import { getCommandAncestors } from '@bemoje/cli/getCommandAncestors'
import { printConfigHistory } from './printConfigHistory'
import { resetConfig } from './resetConfig'
import { restoreConfig } from './restoreConfig'

/** The command `config` with the subcommands that every config file has: what `extend` of `addConfigCommand` is given. */
export type ConfigCommand = ReturnType<typeof createConfigCommand>

/** A command without arguments with one more subcommand: what `addCommand` of it returns for a command made elsewhere. */
type WithSubcommand<
  C extends Command<[], any, any, any>,
  Name extends string,
  Sub extends Command<any, any, any>,
> = C extends Command<[], infer O, any, infer R> ? Command<[], O, C['commands'] & { [K in Name]: Sub }, R> : never

/**
 * Adds the subcommand `config` to a command, for a config file that keeps a history: `edit`, `path`, `history`,
 * `restore` and `reset`. `extend` adds subcommands of the app's own to it. Returns the command, typed with `config`
 * as `cmd.addCommand('config', ...)` types it.
 */
export function addConfigCommand<
  C extends Command<[], any, any, any>,
  Config extends Command<any, any, any> = ConfigCommand,
>(
  cmd: C,
  configFile: ConfigFile<TSchema>,
  extend: (config: ConfigCommand) => Config = (config) => config as never
): WithSubcommand<C, 'config', Config> {
  return cmd.addCommand('config', extend(createConfigCommand(configFile))) as never
}

function createConfigCommand(configFile: ConfigFile<TSchema>) {
  return new Command('config')
    .addAliases('c')
    .setSummary('The config file: edit it, see where it is, go back to an earlier one.')
    .addCommand('edit', (sub) =>
      sub
        .addAliases('e')
        .setSummary('Edit the config file in a text editor.')
        .setAction(() => editConfig(configFile))
    )
    .addCommand('path', (sub) =>
      sub
        .addAliases('p')
        .setSummary('Print the path of the config file.')
        .setAction(() => console.log(configFile.filepath))
    )
    .addCommand('history', (sub) =>
      sub
        .addAliases('h')
        .setSummary('Print where the copies of earlier configs are, and the newest of them.')
        .setAction((_opts, ctx) => {
          // As the user writes it: `bfind config restore <file>`
          const config = getCommandAncestors(ctx.cmd).map((ancestor) => ancestor.name)
          printConfigHistory(configFile, `${config.reverse().join(' ')} restore <file>`)
        })
    )
    .addCommand('restore', (sub) =>
      sub
        .addAliases('r')
        .setSummary(
          'Replace the config with a file, such as a copy in the history. The current one is kept as a copy.'
        )
        .addArgument('<file>', { description: 'The path of the file, or the name of a copy in the history.' })
        .addOption('-y, --yes', { description: 'Do not ask before replacing the config.' })
        .setAction((file, opts) => restoreConfig(configFile, file, opts))
    )
    .addCommand('reset', (sub) =>
      sub
        .addAliases('R')
        .setSummary('Reset the config to the defaults. The current one is kept as a copy.')
        .addOption('-y, --yes', { description: 'Do not ask before resetting the config.' })
        .setAction((opts) => resetConfig(configFile, opts))
    )
}
