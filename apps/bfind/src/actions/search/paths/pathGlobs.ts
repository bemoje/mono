import type { SearchOptions } from '../SearchOptions'
import type { ReadGlob } from '../../../util/readGlob'
import { alternativesOfGlob } from '../../../util/alternativesOfGlob'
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
    // each alternative is converted on its own, because a path on a network
    // share starts with two slashes
    const patterns = alternativesOfGlob(unnegated).map(upath.toUnix)
    return {
      side: isNegated ? 'ignored' : 'wanted',
      alternatives: patterns.map((pattern) => {
        return readPathGlob(pattern, { nocase: caseInsensitive })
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

/** Reads one alternative of a glob for a path. The `pattern` has forward slashes, and no `!` before it. */
export function readPathGlob(pattern: string, { nocase }: { nocase?: boolean } = {}): PathGlob {
  return { ...readGlob(pattern, { nocase }), pattern }
}

/**
 * The texts that the globs wanted are written with: one without wildcards whole, and of one with them what is between.
 * A path found has them as they are, and how much there is of them says how narrow the search is.
 */
export function wantedLiteralsOf({ wanted }: PathGlobs): string[] {
  return wanted.flat().flatMap(literalsOf)
}

/** Lists the texts in a glob that a path has to have: the pattern itself, or the texts between its wildcards. */
export function literalsOf({ pattern }: PathGlob): string[] {
  return hasWildcard(pattern) ? textsOf(pattern) : [pattern]
}

function textsOf(pattern: string): string[] {
  const cut = pattern.replaceAll(SET_OR_WILDCARDS, (_found, character: string | undefined) => {
    return character ?? TEXT_END
  })
  return cut.split(TEXT_END).filter(Boolean)
}
