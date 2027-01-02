import type { SearchOptions } from '../SearchOptions'
import { splitNegation } from '../../../util/splitNegation'
import upath from 'upath'

/** The globs of a search that are found anywhere in a path: a path found has every one wanted, and none ignored. */
export type PathAnywhereGlobs = { wanted: string[]; ignored: string[] }

/** The globs that a search finds anywhere: one that starts with `!` is ignored. A backslash is a slash. */
export function pathAnywhereGlobsOf({ anywhereGlobs = [] }: SearchOptions): PathAnywhereGlobs {
  const sided = anywhereGlobs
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
