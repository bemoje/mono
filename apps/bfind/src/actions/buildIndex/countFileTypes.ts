import type { Config } from '../../config'
import { createMatcher } from '../../util/createMatcher'
import { getFileTypes } from '../../util/getFileTypes'

/**
 * How many of the files are of each file type (`getFileTypes`): those whose name matches a glob of the type, so a
 * file is counted for every type it is of, as a `.ts` file is for `ts` and `typescript`. A type without files is left
 * out. Each name is matched once, however many files have it.
 */
export function countFileTypes(config: Config, fspaths: string[]): Record<string, number> {
  const names = new Map<string, number>()
  for (const fspath of fspaths) {
    const name = fspath.slice(fspath.lastIndexOf('/') + 1)
    names.set(name, (names.get(name) ?? 0) + 1)
  }
  const counts: Record<string, number> = {}
  for (const [type, globs] of Object.entries(getFileTypes(config))) {
    const isOfType = createMatcher([], [...globs], config.caseInsensitive)
    let files = 0
    for (const [name, count] of names) {
      if (isOfType(name)) {
        files += count
      }
    }
    if (files) {
      counts[type] = files
    }
  }
  return counts
}
