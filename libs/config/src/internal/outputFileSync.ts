import fs from 'node:fs'
import path from 'node:path'

/** Writes a file, and makes the directories it is in when they are not there. */
export function outputFileSync(filepath: string, text: string): void {
  const dirpath = path.dirname(filepath)
  if (!fs.existsSync(dirpath)) {
    assertNameable(dirpath)
    fs.mkdirSync(dirpath, { recursive: true })
  }
  fs.writeFileSync(filepath, text)
}

// Windows says only that there is no such directory
function assertNameable(dirpath: string): void {
  if (process.platform === 'win32' && /[<>:"|?*]/.test(dirpath.slice(path.parse(dirpath).root.length))) {
    throw Object.assign(new Error(`Path contains invalid characters: ${dirpath}`), { code: 'EINVAL' })
  }
}
