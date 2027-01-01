import type { Option } from '@bemoje/cli/Option'
import { indexOptionsOf } from '../../src/indexStore/indexOptionsOf'
import { testIndexCommand } from './testIndexCommand'

/** The options of `bfind index` that decide what the index holds, with the defaults of bfind. */
export function testIndexOptions(): Option[] {
  return indexOptionsOf(testIndexCommand())
}
