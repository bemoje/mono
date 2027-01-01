import type { Command } from '@bemoje/cli/Command'
import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ConfigSetting } from './ConfigSetting'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { TSchema } from '@sinclair/typebox'
import type { configCommand } from '../internal/command/configCommand'

/** What the plugin of a config puts on the root. */
export type ConfigPlugin = {
  /** the command that took it, for a plugin that adds to the root */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly cli: Command<any, any, any, any>
  /** the config command, for the app to add its own to */
  readonly command: ReturnType<typeof configCommand>
  /** the config file, which refuses any mistake. Throws before the commands are complete */
  readonly file: ConfigFile<object>
  /** has the file keep one more setting, of the command that took it. Throws for a name that is taken */
  addSetting: <T extends object>(name: string, schema: TSchema, taker: ICommand) => ConfigSetting<T>
  /** why the command cannot run with the config as it is, if it cannot */
  errorFor: (cmd: ICommand) => Error | undefined
  /** the default that the file sets of the option of the name, as it is written, also where there is a mistake */
  writtenDefaultOf: (cmd: ICommand, name: string) => unknown
  /**
   * The content of a config with the values as defaults of the options of the command, as a setting of an earlier shape
   * is moved to the option that took its place. A value that is undefined is left out, as is the default of the app of
   * an option that the command declares, and one that the content has already wins. A wrong value is moved as it is, and
   * defaults that are no object are left: the check of the config tells of both.
   */
  withDefaultsOf: (
    content: Record<string, unknown>,
    cmd: ICommand,
    /** by the names of the options */
    values: Record<string, unknown>
  ) => Record<string, unknown>
}
