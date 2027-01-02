import type { PathGlob } from './pathGlobs'
import type { SearchOptions } from '../SearchOptions'
import { alternativesOfGlob } from '../../../util/alternativesOfGlob'
import { hasStarOrQuestionMark } from '../../../util/hasStarOrQuestionMark'
import { readPathGlob } from './pathGlobs'
import { splitNegation } from '../../../util/splitNegation'
import upath from 'upath'

/**
 * One alternative of a glob that was typed without an option: a text that is found anywhere in a path, or a glob when it
 * has a `*` or a `?`.
 */
export type AnywhereAlternative = string | PathGlob

/**
 * The globs of a search that can be found anywhere in a path. A path is found when it matches an alternative of every
 * wanted glob, and no ignored alternative.
 */
export type PathAnywhereGlobs = { wanted: AnywhereAlternative[][]; ignored: AnywhereAlternative[] }

/**
 * Reads the globs of a search that can be found anywhere in a path. A glob that starts with `!` is for paths to leave
 * out. A backslash is a slash.
 *
 * Each alternative of `a|b` means what it means when it is written alone. An alternative with a `*` or a `?` means what
 * it means in `--glob`.
 */
export function pathAnywhereGlobsOf({ anywhereGlobs = [], caseInsensitive }: SearchOptions): PathAnywhereGlobs {
  const read = (alternative: string): AnywhereAlternative => {
    // in a text, `[|]` is the character too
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
