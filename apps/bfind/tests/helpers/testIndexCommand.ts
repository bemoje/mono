import { Command } from '@bemoje/cli/Command'
import type { ICommand } from '@bemoje/cli/ICommand'
import { addIndexOptions } from '../../src/actions/buildIndex/addIndexOptions'
import { assertInTempDir } from './assertInTempDir'
import { getHomeDirectory } from '@bemoje/os/getHomeDirectory'

/**
 * `bfind index`, with the defaults of bfind. Throws unless the home directory, which it includes by default, is a temp
 * directory: the test calls `useTempAppData` first.
 */
export function testIndexCommand(): ICommand {
  assertInTempDir(getHomeDirectory())
  return addIndexOptions(new Command('index'))
}
