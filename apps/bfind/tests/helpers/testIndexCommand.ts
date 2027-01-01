import { Command } from '@bemoje/cli/Command'
import type { ICommand } from '@bemoje/cli/ICommand'
import { addIndexOptions } from '../../src/actions/buildIndex/addIndexOptions'

/** `bfind index`, with the defaults of bfind. */
export function testIndexCommand(): ICommand {
  return addIndexOptions(new Command('index'))
}
