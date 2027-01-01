import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ConfigSettings } from '../types/ConfigSettings'
import type { DirectoryHistory } from '@bemoje/config/DirectoryHistory'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { Option } from '@bemoje/cli/Option'

/** What the add-on of a config keeps of one CLI. What is optional is there once the commands are complete. */
export type KeptConfig = {
  settings: ConfigSettings
  history: DirectoryHistory
  /** the command that took presets, if one did */
  presetsCommand?: ICommand
  /** those of the config as it was first read */
  presetNames?: string[]
  file?: ConfigFile<object>
  /** why the config is not valid */
  failure?: Error
  /** the default of the app, of each option whose default the config replaced */
  replacedDefaults: Map<Option, Option['defaultValue']>
}
