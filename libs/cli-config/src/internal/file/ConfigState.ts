import type { CommandWithDefaults } from '../defaults/CommandWithDefaults'
import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ConfigMistake } from '../../types/ConfigMistake'
import type { ConfigSettings } from '../../types/ConfigSettings'
import type { DefaultValues } from '../defaults/DefaultValues'
import type { DirectoryHistory } from '@bemoje/config/DirectoryHistory'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { ListedMistake } from '../mistakes/ListedMistake'
import type { configCommand } from '../command/configCommand'
import type { config } from '../../config'

/**
 * What the `config` plugin knows about the config of one app. The `config` function creates it, and the moments of the
 * plugin fill it in.
 */
export type ConfigState = {
  /** What the app passed to the plugin. */
  settings: ConfigSettings
  /** The copies of earlier configs. */
  history: DirectoryHistory
  /** The command `config`. No mistake in the config stops it, or a command below it. */
  command: ReturnType<typeof configCommand>
  /** The presets of the app. It is set once the plugin has added its commands, and only when the app has presets. */
  presets?: {
    /** The command that lists, sets and removes presets. It reads the presets of every command. */
    command: ICommand
    /**
     * Lists the mistakes that the schema of the presets does not find. `written` is what the config file has for the
     * presets.
     */
    mistakesOf: (written: unknown) => ListedMistake[]
  }
  /** The commands that take presets, by their keys. It is set when the config is loaded. */
  commandsAcceptingPresets?: ReadonlyMap<string, ICommand>
  /**
   * The defaults that the config sets, without the sections that have a mistake. It is set when the config is loaded.
   */
  defaults?: DefaultValues
  /** The mistakes that the config had when it was last loaded, in the order of the file. */
  mistakes: readonly ConfigMistake[]
  /** Why the config could not be read when it was last loaded, such as a file that is not JSON. */
  failure?: Error
  /** What needs every command and option of the app. It is set once the app is ready. */
  ready?: {
    /** The config file that a command saves. */
    file: ConfigFile<object>
    /** The same file, for reading only. It writes nothing. */
    reader: ConfigFile<object>
    /**
     * The commands that have a configurable option, by their keys. It is undefined for an app without defaults in its
     * config.
     */
    commands?: ReadonlyMap<string, CommandWithDefaults>
  }
}
