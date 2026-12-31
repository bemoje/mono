import type { SearchOptions } from '../SearchOptions'
import picomatch from 'picomatch'
import upath from 'upath'

/** A glob of the path of a search, as it is matched. */
export type PathGlob = {
  /** as it is written, with forward slashes */
  pattern: string
  /** without wildcards: found anywhere in a path. One with wildcards must match a path to its end */
  isPlain: boolean
}

/** The globs of the path of a search: a path found has every one wanted, by any of its alternatives, and none ignored. */
export type PathGlobs = { wanted: PathGlob[][]; ignored: PathGlob[] }

type Side = keyof PathGlobs

// An odd number of `!` at the start makes a glob ignored. One before `(` is of
// the glob itself
const NEGATIONS = /^!+(?!\()/

// The `|` between alternatives. Within parentheses it is of the glob itself, as
// in `@(a|b)`
const ALTERNATIVE_SEPARATOR = /\|(?![^()]*\))/

const BRACKET_EXPRESSION = /\[[^\]]*\]/g

// Splits a glob into its texts of the path: the slashes of `**` are cut with it
const WILDCARDS = /(?:\/?\*\*\/?|[!+@]\(|[*?{}()|,])+/

/** The globs of the path that the options ask for. */
export function pathGlobsOf(options: SearchOptions): PathGlobs {
  return globsOf(options.filepath)
}

/** The globs of the name of a file that the options ask for. */
export function basenameGlobsOf(options: SearchOptions): PathGlobs {
  return globsOf(options.basename)
}

// Wanted, but one that starts with `!` is ignored. A backslash is a slash, and
// a glob without alternatives is left out
function globsOf(written: readonly string[] | undefined): PathGlobs {
  const sided = sidedGlobs(written)
  const alternativesOf = (side: Side) => {
    return sided
      .filter((glob) => {
        return glob.side === side && glob.alternatives.length
      })
      .map((glob) => {
        return glob.alternatives
      })
  }
  return { wanted: alternativesOf('wanted'), ignored: alternativesOf('ignored').flat() }
}

/**
 * The texts that the globs wanted are written with: a plain one whole, and of one with wildcards what is between
 * them. A path found has them as they are, and how much there is of them says how narrow the search is.
 */
export function wantedLiteralsOf({ wanted }: PathGlobs): string[] {
  return wanted.flat().flatMap(({ pattern, isPlain }) => {
    return isPlain ? [pattern] : pattern.replaceAll(BRACKET_EXPRESSION, '*').split(WILDCARDS).filter(Boolean)
  })
}

function sidedGlobs(written: readonly string[] = []): { side: Side; alternatives: PathGlob[] }[] {
  return written.map((glob) => {
    const negations = NEGATIONS.exec(glob)?.[0].length ?? 0
    const isIgnored = negations % 2 === 1
    const patterns = upath.toUnix(glob.slice(negations)).split(ALTERNATIVE_SEPARATOR).filter(Boolean)
    return {
      side: isIgnored ? 'ignored' : 'wanted',
      alternatives: patterns.map((pattern) => {
        return { pattern, isPlain: !picomatch.scan(pattern).isGlob }
      }),
    }
  })
}
