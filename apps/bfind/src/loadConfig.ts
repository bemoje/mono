import type { Config } from './config'
import { configFile } from './config'
import { presets } from './presets'

/**
 * The config that bfind runs by. Throws for a preset that cannot be read, so that it fails here and not where it is
 * used. What mends a config loads it as it is.
 */
export function loadConfig(): Config {
  const config = configFile.load()
  presets.assertValid(config)
  return config
}
