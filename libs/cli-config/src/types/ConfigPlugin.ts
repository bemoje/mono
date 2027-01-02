import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { PresetsPlugin } from './PresetsPlugin'
import type { configCommand } from '../internal/command/configCommand'

/** What the plugin of a config puts on the root. */
export type ConfigPlugin = {
  /** the config command, for the app to add its own to */
  readonly command: ReturnType<typeof configCommand>
  /** the config file, which refuses any mistake. Throws before the commands are complete */
  readonly file: ConfigFile<object>
  /** the presets that the command has, read at each call. Throws where the config takes none */
  presetsOf: (cmd: ICommand) => PresetsPlugin
  /** why the command cannot run with the config as it is, if it cannot */
  errorFor: (cmd: ICommand) => Error | undefined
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
  /**
   * The content of a config with its presets under the command, where they are one list by name, as they were when one
   * command of the app took them. Any other content is as it is.
   */
  withPresetsOf: (content: unknown, cmd: ICommand) => unknown
}
