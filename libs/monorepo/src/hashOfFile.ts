import { createHash } from 'node:crypto'
import fs from 'fs-extra'
import { getRepoRootDirpath } from './getRepoRootDirpath'
import upath from 'upath'

/**
 * The hash of the content of a file as it is on disk, with line ends as LF so that a checkout does not change it, or
 * 'deleted' when it is not there.
 *
 * @param file - A path from the repo root.
 */
export function hashOfFile(file: string): string {
  const path = upath.join(getRepoRootDirpath(), file)
  if (!fs.existsSync(path)) {
    return 'deleted'
  }
  const content = fs.readFileSync(path, 'utf8').replaceAll('\r\n', '\n')
  return createHash('sha256').update(content).digest('hex')
}
