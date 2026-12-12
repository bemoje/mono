import type { Config } from '../../config'
import { createMatcher } from '../../util/createMatcher'
import { getFileTypes } from '../../util/getFileTypes'
import { mapValues } from 'es-toolkit/object/mapValues'
import { sumBy } from 'es-toolkit/math/sumBy'

/**
 * How many of the files are of each file type (`getFileTypes`): those whose name matches a glob of the type, so a
 * file is counted for every type it is of, as a `.ts` file is for `ts` and `typescript`, and a type without files
 * has 0. Each name is matched once, however many files have it.
 */
export function countFileTypes(config: Config, fspaths: string[]): Record<string, number> {
  const filesByName = new Map<string, number>()
  for (const fspath of fspaths) {
    const name = fspath.slice(fspath.lastIndexOf('/') + 1)
    filesByName.set(name, (filesByName.get(name) ?? 0) + 1)
  }
  const countFilesOf = (globs: readonly string[]): number => {
    const isOfType = createMatcher([], [...globs], config.caseInsensitive)
    return sumBy([...filesByName], ([name, files]) => {
      return isOfType(name) ? files : 0
    })
  }
  return mapValues(getFileTypes(config), countFilesOf)
}
