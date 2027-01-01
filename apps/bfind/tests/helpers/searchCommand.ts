import '../../src/cli'
import type { Option } from '@bemoje/cli/Option'
import { config } from '../../src/config'

/**
 * The options that the prompt of a search reads, those that name presets among them: the command line of bfind gives
 * them to the presets as it is imported. The test keeps its app data in a temp directory.
 */
export function promptOptions(): Option[] {
  return config.presets.options
}
