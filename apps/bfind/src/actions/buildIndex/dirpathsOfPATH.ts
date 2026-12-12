import fs from 'fs-extra'
import path from 'node:path'
import upath from 'upath'

/**
 * The directories of the PATH environment variable that are there, each once, as written on disk and with forward
 * slashes. One that is not absolute is left out: which directory it is depends on where the index is built.
 */
export function dirpathsOfPATH(PATH: string = process.env.PATH ?? ''): string[] {
  const dirpaths = PATH.split(path.delimiter)
    .map((dirpath) => {
      return dirpath.trim().replace(/^"(.*)"$/, '$1')
    })
    .filter((dirpath) => {
      return upath.isAbsolute(dirpath) && fs.existsSync(dirpath) && fs.statSync(dirpath).isDirectory()
    })
    .map((dirpath) => {
      return upath.toUnix(fs.realpathSync.native(dirpath))
    })
  return [...new Set(dirpaths)]
}
