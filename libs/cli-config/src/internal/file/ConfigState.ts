import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ConfigMistake } from '../../types/ConfigMistake'
import type { ConfigSettings } from '../../types/ConfigSettings'
import type { CommandWithDefaults } from '../defaults/CommandWithDefaults'
import type { DefaultValues } from '../defaults/DefaultValues'
import type { DirectoryHistory } from '@bemoje/config/DirectoryHistory'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { ListedMistake } from '../../types/ListedMistake'
import type { TSchema } from '@sinclair/typebox'
import type { configCommand } from '../command/configCommand'

type AddedSetting = {
  schema: TSchema
  /** the command that took its plugin */
  taker: ICommand
  /** the commands that read it */
  readers: ICommand[]
  /** what is wrong with it as written, beside what its schema says */
  check?: (written: unknown) => ListedMistake[]
}

/** The state of the plugin of a config, of one CLI. */
export type ConfigState = {
  settings: ConfigSettings
  history: DirectoryHistory
  /** no mistake stops it, nor what is below it */
  command: ReturnType<typeof configCommand>
  /** the settings of plugins, by name */
  added: Map<string, AddedSetting>
  /** what the defaults of the config set, without what has a mistake: there once the file is loaded */
  defaults?: DefaultValues
  /** what is wrong with the config as it was last loaded, in the order of the file */
  mistakes: readonly ConfigMistake[]
  /** why the config could not be read */
  failure?: Error
  /** there once the commands are complete */
  file?: ConfigFile<object>
  /** reads the same file and writes nothing, there with it */
  reader?: ConfigFile<object>
  /** the commands with configurable options by key, there with defaults once the commands are complete */
  commands?: ReadonlyMap<string, CommandWithDefaults>
}
