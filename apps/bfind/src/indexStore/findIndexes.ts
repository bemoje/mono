import { INDEX_CONFIG_FILENAME } from '../constants'
import { INDEX_DATA_DIRPATH } from '../constants'
import { INDEX_DIRNAME } from '../constants'
import fs from 'fs-extra'
import upath from 'upath'

/**
 * The directories of the indexes that are complete, the newest first: the first is the one to search. An index is
 * never changed once it is complete, so a search that has one open is not disturbed by a build.
 */
export function findIndexes(): string[] {
  return fs.existsSync(INDEX_DATA_DIRPATH)
    ? fs
        .readdirSync(INDEX_DATA_DIRPATH)
        .filter((name) => INDEX_DIRNAME.test(name))
        .sort((a, b) => Number(b) - Number(a))
        .map((name) => upath.join(INDEX_DATA_DIRPATH, name))
        .filter((dirpath) => fs.existsSync(upath.join(dirpath, INDEX_CONFIG_FILENAME)))
    : []
}
