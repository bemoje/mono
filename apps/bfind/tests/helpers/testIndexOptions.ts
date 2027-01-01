import { Command } from '@bemoje/cli/Command'
import type { Option } from '@bemoje/cli/Option'
import { addIndexOptions } from '../../src/actions/buildIndex/addIndexOptions'
import { indexOptionsOf } from '../../src/indexStore/indexOptionsOf'

/** The options of `bfind index` that decide what the index holds, with the defaults of bfind. */
export function testIndexOptions(): Option[] {
  return indexOptionsOf(addIndexOptions(new Command('index')))
}
