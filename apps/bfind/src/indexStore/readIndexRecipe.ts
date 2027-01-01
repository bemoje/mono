import { INDEX_CONFIG_FILENAME } from '../constants'
import type { IndexRecipe } from './IndexRecipe'
import { readJsonFile } from '../util/readJsonFile'
import upath from 'upath'

/** What the complete index in `dirpath` was built by. An index of an earlier shape has none of it. */
export function readIndexRecipe(dirpath: string): Partial<IndexRecipe> {
  return readJsonFile(upath.join(dirpath, INDEX_CONFIG_FILENAME)) as Partial<IndexRecipe>
}
