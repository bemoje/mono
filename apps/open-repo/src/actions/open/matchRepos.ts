import { hasInName } from './hasInName'
import upath from 'upath'

/** The repos a search is for: the one named so, in any case, or else all with it in their names. */
export function matchRepos(dirpaths: readonly string[], search: string): string[] {
  const named = dirpaths.filter((dirpath) => {
    return upath.basename(dirpath).toLowerCase() === search.toLowerCase()
  })
  if (named.length === 1) {
    return named
  }
  return dirpaths.filter((dirpath) => {
    return hasInName(dirpath, search)
  })
}
