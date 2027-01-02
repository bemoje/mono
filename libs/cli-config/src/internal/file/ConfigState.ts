import type { CommandWithDefaults } from '../defaults/CommandWithDefaults'
import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ConfigMistake } from '../../types/ConfigMistake'
import type { ConfigSettings } from '../../types/ConfigSettings'
import type { DefaultValues } from '../defaults/DefaultValues'
import type { DirectoryHistory } from '@bemoje/config/DirectoryHistory'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { ListedMistake } from '../mistakes/ListedMistake'
import type { configCommand } from '../command/configCommand'

/** The state of the plugin of a config, of one CLI. */
export type ConfigState = {
  settings: ConfigSettings
  history: DirectoryHistory
  /** no mistake stops it, nor what is below it */
  command: ReturnType<typeof configCommand>
  /** of an app that takes presets: there once the commands are added */
  presets?: {
    /** the command of the presets, which reads them all */
    command: ICommand
    /** what is wrong with the presets as written, beside what their schema says */
    mistakesOf: (written: unknown) => ListedMistake[]
  }
  /** the commands that take presets, by key: there once the file is loaded */
  commandsAcceptingPresets?: ReadonlyMap<string, ICommand>
  /** what the defaults of the config set, without what has a mistake: there once the file is loaded */
  defaults?: DefaultValues
  /** what is wrong with the config as it was last loaded, in the order of the file */
  mistakes: readonly ConfigMistake[]
  /** why the config could not be read */
  failure?: Error
  /** there once the commands are complete */
  ready?: {
    file: ConfigFile<object>
    /** reads the same file and writes nothing */
    reader: ConfigFile<object>
    /** the commands with configurable options by key, there with defaults */
    commands?: ReadonlyMap<string, CommandWithDefaults>
  }
}
