import type { SearchOptions } from '../SearchOptions'
import { splitNegation } from '../../../util/splitNegation'
import upath from 'upath'

/** The bare globs without a wildcard of a search: a path found has every one wanted, and none ignored. */
export type PathBareGlobs = { wanted: string[]; ignored: string[] }

/** The bare globs that a search finds anywhere: one that starts with `!` is ignored. A backslash is a slash. */
export function pathBareGlobsOf({ bareGlobs = [] }: SearchOptions): PathBareGlobs {
  const sided = bareGlobs
    .map(splitNegation)
    .map(({ pattern, isNegated }) => {
      return { text: upath.toUnix(pattern), isNegated }
    })
    .filter(({ text }) => {
      return text
    })
  const textsOf = (isNegated: boolean) => {
    return sided
      .filter((written) => {
        return written.isNegated === isNegated
      })
      .map(({ text }) => {
        return text
      })
  }
  return { wanted: textsOf(false), ignored: textsOf(true) }
}
