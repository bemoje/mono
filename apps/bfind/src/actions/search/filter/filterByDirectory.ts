import type { SearchOptions } from '../SearchOptions'
import { isWindows } from '@bemoje/os/isWindows'
import upath from 'upath'

export function filterByDirectory(results: string[], options: SearchOptions): string[] {
  // Windows paths ignore case: the drive letter of the cwd can be either
  const cased = (fspath: string) => (isWindows() ? fspath.toLowerCase() : fspath)
  const dir = cased(upath.resolve(options.dir || process.cwd()))
  // Not a sibling that starts with the same name: /a/bc is not in /a/b
  const prefix = dir.endsWith('/') ? dir : `${dir}/`
  return results.filter((fpath) => {
    const casedPath = cased(fpath)
    return casedPath === dir || casedPath.startsWith(prefix)
  })
}
