import type { SearchOptions } from '../SearchOptions'
import type { ReadGlob } from '../../../util/readGlob'
import { hasWildcard } from '../../../util/hasWildcard'
import { readGlob } from '../../../util/readGlob'
import { splitNegation } from '../../../util/splitNegation'
import upath from 'upath'

/** A glob of the path of a search: as it is written, and as it is read. */
export type PathGlob = ReadGlob & {
  /** with forward slashes, without the `!` that leave it out */
  pattern: string
}

/** The globs of the path of a search: a path found has every one wanted, by any of its alternatives, and none ignored. */
export type PathGlobs = { wanted: PathGlob[][]; ignored: PathGlob[] }

type Side = keyof PathGlobs

// The `|` between alternatives. Within parentheses it is of the glob itself, as
// in `@(a|b)`
const ALTERNATIVE_SEPARATOR = /\|(?![^()]*\))/

const BRACKET_EXPRESSION = /\[[^\]]*\]/g

// Splits a glob into its texts of the path: the slashes of `**` are cut with it
const WILDCARDS = /(?:\/?\*\*\/?|[!+@]\(|[*?{}()|,])+/

/**
 * The globs that a search asks for: one that starts with `!` is ignored. A backslash is a slash, and a glob without
 * alternatives is left out.
 */
export function pathGlobsOf({ glob = [], caseInsensitive }: SearchOptions): PathGlobs {
  const sided = glob.map((written): { side: Side; alternatives: PathGlob[] } => {
    const { pattern: unnegated, isNegated } = splitNegation(written)
    const patterns = upath.toUnix(unnegated).split(ALTERNATIVE_SEPARATOR).filter(Boolean)
    return {
      side: isNegated ? 'ignored' : 'wanted',
      alternatives: patterns.map((pattern) => {
        return { ...readGlob(pattern, { nocase: caseInsensitive }), pattern }
      }),
    }
  })
  const alternativesOf = (side: Side) => {
    return sided
      .filter((written) => {
        return written.side === side && written.alternatives.length
      })
      .map((written) => {
        return written.alternatives
      })
  }
  return { wanted: alternativesOf('wanted'), ignored: alternativesOf('ignored').flat() }
}

/**
 * The texts that the globs wanted are written with: one without wildcards whole, and of one with them what is between.
 * A path found has them as they are, and how much there is of them says how narrow the search is.
 */
export function wantedLiteralsOf({ wanted }: PathGlobs): string[] {
  return wanted.flat().flatMap(({ pattern }) => {
    return hasWildcard(pattern)
      ? pattern.replaceAll(BRACKET_EXPRESSION, '*').split(WILDCARDS).filter(Boolean)
      : [pattern]
  })
}
