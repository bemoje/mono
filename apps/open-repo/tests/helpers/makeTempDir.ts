import { afterAll } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import upath from 'upath'

/** A temp directory with these directories, as its path is written on disk, which is deleted after the tests of the file. */
export function makeTempDir(directories: readonly string[]): string {
  const root = upath.toUnix(fs.realpathSync.native(fs.mkdtempSync(upath.join(os.tmpdir(), 'open-repo-'))))
  for (const directory of directories) {
    fs.mkdirSync(upath.join(root, directory), { recursive: true })
  }
  afterAll(() => {
    return fs.rmSync(root, { recursive: true, force: true, maxRetries: 3 })
  })
  return root
}
