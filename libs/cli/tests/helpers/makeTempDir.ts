import fs from 'node:fs'
import os from 'node:os'
import upath from 'upath'

/** Makes a temp directory and returns its path, with its real name. */
export function makeTempDir(): string {
  return upath.toUnix(fs.realpathSync.native(fs.mkdtempSync(upath.join(os.tmpdir(), 'completion-'))))
}
