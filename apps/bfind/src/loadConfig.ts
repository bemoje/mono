import type { Config } from './config'
import { config } from './config'

/**
 * The config that bfind runs by. Throws for a preset that cannot be read, so that it fails here and not where it is
 * used. What mends a config loads it as it is.
 */
export function loadConfig(): Config {
  const loaded = config.file.load()
  config.presets.assertValid(loaded)
  return loaded
}
