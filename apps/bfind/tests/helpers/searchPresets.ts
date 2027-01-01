import type { PresetsPlugin } from '@bemoje/cli-config/PresetsPlugin'
import { cli } from '../../src/cli'

/** The presets of the search of bfind. The test keeps its app data in a temp directory. */
export function searchPresets(): PresetsPlugin {
  return cli.plugins.config.presetsOf(cli.commands.search)
}
