import type { Config } from './config'
import { Presets } from './actions/search/Presets'
import { configFile } from './config'
import { createSearchCommand } from './actions/search/createSearchCommand'

/**
 * The config that bfind runs by. Throws for a preset that cannot be read, so that it fails here and not where it is
 * used. What mends a config loads it as it is.
 */
export function loadConfig(): Config {
  const config = configFile.load()
  new Presets(config.presets, createSearchCommand().options, config.defaultPreset).assertValid()
  return config
}
