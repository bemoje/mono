import { isWindows } from '@bemoje/os/isWindows'
import upath from 'upath'

/** The paths in the directory or below it. */
export function filterByDirectory(results: string[], dirpath: string): string[] {
  // Windows paths ignore case: the drive letter of the cwd can be either
  const cased = (fspath: string) => (isWindows() ? fspath.toLowerCase() : fspath)
  const dir = cased(upath.resolve(dirpath))
  // Not a sibling that starts with the same name: /a/bc is not in /a/b
  const prefix = dir.endsWith('/') ? dir : `${dir}/`
  return results.filter((fpath) => {
    const casedPath = cased(fpath)
    return casedPath === dir || casedPath.startsWith(prefix)
  })
}
