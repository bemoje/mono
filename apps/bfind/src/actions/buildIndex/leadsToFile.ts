import fs from 'fs-extra'

/** Whether a link leads to a file: not to a directory, to nothing, or to what cannot be read. */
export function leadsToFile(linkpath: string): boolean {
  try {
    return fs.statSync(linkpath).isFile()
  } catch {
    return false
  }
}
