import type { Config } from './config'
import type { ICommand } from '@bemoje/cli/ICommand'
import { configFileOf } from '@bemoje/cli-config/configFileOf'
import { presetsOf } from '@bemoje/cli-config/presetsOf'

/**
 * The config that bfind runs by. Throws for a preset that cannot be read, so that it fails here and not where it is
 * used. What mends a config loads it as it is.
 */
export function loadConfig(cmd: ICommand): Config {
  // the config of bfind is made with its settings, and takes presets
  const loaded = configFileOf(cmd).load() as Config
  presetsOf(cmd, loaded.presets).assertValid()
  return loaded
}
