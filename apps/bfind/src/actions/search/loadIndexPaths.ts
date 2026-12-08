import { FILE_LIST_FILENAME } from '../../constants'
import fs from 'fs-extra'
import upath from 'upath'

/** The paths of the index in `indexDirpath`. */
export function loadIndexPaths(indexDirpath: string): string[] {
  return fs.readJsonSync(upath.join(indexDirpath, FILE_LIST_FILENAME)) as string[]
}
