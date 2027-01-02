import type { PathGlob } from './pathGlobs'
import type { SearchOptions } from '../SearchOptions'
import { alternativesOfGlob } from '../../../util/alternativesOfGlob'
import { hasStarOrQuestionMark } from '../../../util/hasStarOrQuestionMark'
import { readPathGlob } from './pathGlobs'
import { splitNegation } from '../../../util/splitNegation'
import upath from 'upath'

/** An alternative of a glob without an option: a text that is found anywhere in a path, or one with `*` or `?`. */
export type AnywhereAlternative = string | PathGlob

/**
 * The globs of a search of which an alternative is found anywhere in a path: a path found has every one wanted, by any
 * of its alternatives, and none ignored.
 */
export type PathAnywhereGlobs = { wanted: AnywhereAlternative[][]; ignored: AnywhereAlternative[] }

/**
 * The globs that a search finds anywhere: one that starts with `!` is ignored. A backslash is a slash, and each
 * alternative of `a|b` is read as if it were written alone: one with `*` or `?` as `--glob` reads it.
 */
export function pathAnywhereGlobsOf({ anywhereGlobs = [], caseInsensitive }: SearchOptions): PathAnywhereGlobs {
  const read = (alternative: string): AnywhereAlternative => {
    // a set of the separator is that character in a text too
    return hasStarOrQuestionMark(alternative)
      ? readPathGlob(alternative, { nocase: caseInsensitive })
      : alternative.replaceAll('[|]', '|')
  }
  const sided = anywhereGlobs.map(splitNegation).map(({ pattern, isNegated }) => {
    return { alternatives: alternativesOfGlob(pattern).map(upath.toUnix).map(read), isNegated }
  })
  const alternativesOf = (isNegated: boolean) => {
    return sided
      .filter((written) => {
        return written.isNegated === isNegated && written.alternatives.length
      })
      .map(({ alternatives }) => {
        return alternatives
      })
  }
  return { wanted: alternativesOf(false), ignored: alternativesOf(true).flat() }
}
