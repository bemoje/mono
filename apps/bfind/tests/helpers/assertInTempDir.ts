import { belowDirectory } from '../../src/util/belowDirectory'
import fs from 'node:fs'
import os from 'node:os'
import upath from 'upath'

/**
 * Throws for a directory that is not in the temp directory of the machine: a test of bfind walks no other, and
 * above all not the home directory of whoever runs it.
 */
export function assertInTempDir(dirpath: string): void {
  const tempDirpath = upath.toUnix(fs.realpathSync.native(os.tmpdir()))
  if (!belowDirectory(tempDirpath)(upath.toUnix(dirpath))) {
    throw new Error(`A test would walk ${dirpath}, which is not in the temp directory: ${tempDirpath}`)
  }
}
