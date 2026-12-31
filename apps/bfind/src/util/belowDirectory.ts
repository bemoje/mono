import { isWindows } from '@bemoje/os/isWindows'

/**
 * Gives what a path has below the directory, as it is written in the path: empty for the directory itself, and nothing
 * for a path that is not in it. Both are absolute, with forward slashes. Windows paths ignore case.
 */
export function belowDirectory(dirpath: string): (fspath: string) => string | undefined {
  const cased = (fspath: string) => {
    return isWindows() ? fspath.toLowerCase() : fspath
  }
  // A root, as `C:/`, ends with the slash already. Not a sibling that starts
  // with the same name: /a/bc is not in /a/b
  const prefix = dirpath.endsWith('/') ? dirpath : `${dirpath}/`
  const casedDirpath = cased(dirpath)
  const casedPrefix = cased(prefix)
  return (fspath) => {
    const casedPath = cased(fspath)
    if (casedPath === casedDirpath) {
      return ''
    }
    return casedPath.startsWith(casedPrefix) ? fspath.slice(prefix.length) : undefined
  }
}
