import { DELETED_FILE_HASH } from './DELETED_FILE_HASH'
import { createHash } from 'node:crypto'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '../workspaces/getRepoRootDirpath'
import upath from 'upath'

/**
 * The hash of the content of a file as it is on disk, with line ends as LF so that a checkout does not change it, or
 * `DELETED_FILE_HASH` when no file is there (nothing, or a folder).
 *
 * @param file - A path from the repo root.
 */
export function hashOfFile(file: string): string {
  const path = upath.join(getRepoRootDirpath(), file)
  if (!fs.statSync(path, { throwIfNoEntry: false })?.isFile()) {
    return DELETED_FILE_HASH
  }
  const content = fs.readFileSync(path, 'utf8').replaceAll('\r\n', '\n')
  return createHash('sha256').update(content).digest('hex')
}
