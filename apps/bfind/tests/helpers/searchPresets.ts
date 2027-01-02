import type { CommandPresets } from '@bemoje/cli-config/CommandPresets'
import { cli } from '../../src/cli'

/** The presets of the search of bfind. The test keeps its app data in a temp directory. */
export function searchPresets(): CommandPresets {
  return cli.plugins.config.presetsOf(cli.commands.search)
}
