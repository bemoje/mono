import fs from 'node:fs'
import os from 'node:os'
import upath from 'upath'

/**
 * Makes a temp directory with the files in it, each a path below it and its text, and returns its path as it is on
 * disk, with forward slashes.
 */
export function makeTempDir(name: string, files: Record<string, string> = {}): string {
  const dirpath = upath.toUnix(fs.realpathSync.native(fs.mkdtempSync(upath.join(os.tmpdir(), `bfind-${name}-`))))
  for (const [filepath, text] of Object.entries(files)) {
    fs.mkdirSync(upath.dirname(upath.join(dirpath, filepath)), { recursive: true })
    fs.writeFileSync(upath.join(dirpath, filepath), text)
  }
  return dirpath
}
