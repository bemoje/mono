import fs from 'node:fs'
import path from 'node:path'

/** Makes a directory, and those it is in, when they are not there. */
export function ensureDirectory(dirpath: string): void {
  // Windows says only that there is no such directory
  if (process.platform === 'win32' && /[<>:"|?*]/.test(dirpath.slice(path.parse(dirpath).root.length))) {
    throw Object.assign(new Error(`Path contains invalid characters: ${dirpath}`), { code: 'EINVAL' })
  }
  fs.mkdirSync(dirpath, { recursive: true })
}
