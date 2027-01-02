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

// A set of the separator or of a parenthesis is that character, and neither
const SET_OF_SEPARATING = /\[[|()]\]/g

// Stands for such a set while a glob is cut: no path has it
const SET_MARK = '\0'

// A set of one character, which is that character, any other set, or wildcards:
// the slashes of `**` are cut with it
const SET_OR_WILDCARDS = /\[([^\]!^])\]|\[[^\]]*\]|(?:\/?\*\*\/?|[!+@]\(|[*?{}()|,])+/g

// Between the texts of a glob: no path has it
const TEXT_END = '\0'

/**
 * The globs that a search asks for: one that starts with `!` is ignored. A backslash is a slash, and a glob without
 * alternatives is left out.
 */
export function pathGlobsOf({ glob = [], caseInsensitive }: SearchOptions): PathGlobs {
  const sided = glob.map((written): { side: Side; alternatives: PathGlob[] } => {
    const { pattern: unnegated, isNegated } = splitNegation(written)
    const patterns = alternativesOfGlob(upath.toUnix(unnegated))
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

function alternativesOfGlob(glob: string): string[] {
  const sets = glob.match(SET_OF_SEPARATING) ?? []
  let restored = 0
  return glob
    .replaceAll(SET_OF_SEPARATING, SET_MARK)
    .split(ALTERNATIVE_SEPARATOR)
    .filter(Boolean)
    .map((alternative) => {
      return alternative.replaceAll(SET_MARK, () => {
        return sets[restored++]
      })
    })
}

/**
 * The texts that the globs wanted are written with: one without wildcards whole, and of one with them what is between.
 * A path found has them as they are, and how much there is of them says how narrow the search is.
 */
export function wantedLiteralsOf({ wanted }: PathGlobs): string[] {
  return wanted.flat().flatMap(({ pattern }) => {
    return hasWildcard(pattern) ? textsOf(pattern) : [pattern]
  })
}

function textsOf(pattern: string): string[] {
  const cut = pattern.replaceAll(SET_OR_WILDCARDS, (_found, character: string | undefined) => {
    return character ?? TEXT_END
  })
  return cut.split(TEXT_END).filter(Boolean)
}
