import type { CliWithConfig } from './CliWithConfig'
import type { ConfigMistake } from './ConfigMistake'
import type { ConfigStore } from '@bemoje/config/ConfigStore'
import type { DefaultValues } from '../internal/defaults/DefaultValues'
import type { PresetsSettings } from './PresetsSettings'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { ConfigApi } from './ConfigApi'
import type { config } from '../config'

/**
 * The settings of the `config` plugin: where the config file is, what the user can set in it, and how the app checks
 * it.
 */
export type ConfigSettings = {
  /** The path of the config file. The file is created when something is first saved to it. */
  filepath: string
  /**
   * The directory for the copies of earlier configs, and how many copies are saved at most, which is 100 when the
   * number is left out.
   */
  history: { dirpath: string; max?: number }
  /**
   * Whether the user can set the defaults of options in the config file. An option with an action, a built-in option
   * and an option that is hidden from the config have no place in the file.
   */
  defaults?: boolean
  /**
   * Whether the user can save presets, which are options and arguments under a name. Set it to `true`, or to an object
   * that adds checks and hints of the app.
   */
  presets?: true | PresetsSettings
  /**
   * Changes how the config file is read and written. It gets the store that the plugin uses, and returns the store to
   * use in its place, such as one that adds a hint to the error of a file that is not JSON.
   */
  store?: (store: ConfigStore<object>) => ConfigStore<object>
  /**
   * Whether a run only prints help, although its command has an action, such as a search that prints its help when
   * nothing was typed. Nothing is written to the config file by such a run.
   *
   * Before the action of any other command but `config check`, the plugin saves what loading changed, such as a config
   * that was upgraded.
   */
  isHelpOnly?: (run: {
    cmd: ICommand
    argv: readonly string[]
    opts: Readonly<Record<string, unknown>>
  }) => boolean
  /**
   * Turns the content of a config from an earlier version of the app into the content of this version. It runs each
   * time the config is loaded or restored, before the content is checked, so return a content that needs no change as
   * it is.
   *
   * {@link ConfigApi} has two functions that help: one moves values to the defaults of a command, and one moves presets
   * to a command.
   *
   * When the content cannot be upgraded, throw an error with a `SyntaxError` as its cause. It stops the same commands
   * as a file that is not JSON. Any other error is taken for a bug, and reaches the code that parses the command line.
   */
  upgrade?: (content: unknown, app: { cli: CliWithConfig }) => unknown
  /**
   * Lists the mistakes that the types and the choices of the options do not show, such as a number that is too high.
   *
   * ```ts
   * check: ({ defaults }) => {
   *   const depth = Number(defaults?.['app search']?.depth ?? 0)
   *   return depth < 0 ? [{ place: ['defaults', 'app search', 'depth'], message: 'No number below zero.' }] : []
   * }
   * ```
   *
   * It gets the config without the sections that already have a mistake. A section is what the config holds for one
   * command.
   */
  check?: (config: { defaults?: DefaultValues }, app: { cli: CliWithConfig }) => ConfigMistake[]
}
