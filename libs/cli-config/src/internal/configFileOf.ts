import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ICommand } from '@bemoje/cli/ICommand'
import { configOf } from './configOf'

/** The config file of the CLI of the command, which is there once its commands are complete. */
export function configFileOf(cmd: ICommand): ConfigFile<object> {
  // asked for in a tree with a config, once its commands are complete
  return configOf(cmd)!.file!
}
