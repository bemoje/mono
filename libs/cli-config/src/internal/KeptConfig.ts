import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ConfigMistake } from '../types/ConfigMistake'
import type { ConfigSettings } from '../types/ConfigSettings'
import type { DirectoryHistory } from '@bemoje/config/DirectoryHistory'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { ListedMistake } from '../types/ListedMistake'
import type { Option } from '@bemoje/cli/Option'
import type { TSchema } from '@sinclair/typebox'
import type { configCommand } from './configCommand'

type AddedSetting = {
  schema: TSchema
  /** the command that took its plugin */
  taker: ICommand
  /** the commands that read it */
  readers: ICommand[]
  /** what is wrong with it as written, beside what its schema says */
  check?: (written: unknown) => ListedMistake[]
}

/** What the plugin of a config keeps of one CLI. */
export type KeptConfig = {
  settings: ConfigSettings
  history: DirectoryHistory
  /** no mistake stops it, nor what is below it */
  command: ReturnType<typeof configCommand>
  /** the settings of plugins, by name */
  added: Map<string, AddedSetting>
  /** the default of the app, of each option whose default the config replaced */
  replacedDefaults: Map<Option, Option['defaultValue']>
  /** what is wrong with the config as it was last loaded, in the order of the file */
  mistakes: readonly ConfigMistake[]
  /** why the config could not be read */
  failure?: Error
  /** there once the commands are complete */
  file?: ConfigFile<object>
  /** reads the same file and writes nothing, there with it */
  reader?: ConfigFile<object>
  /** the configurable options by command, there with defaults once the commands are complete */
  commands?: ReadonlyMap<string, readonly Option[]>
}
