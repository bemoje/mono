import type { SearchOptions } from '../SearchOptions'
import picomatch from 'picomatch'
import upath from 'upath'

/** A glob of the path of a search, as it is matched (`createPathSearch`). */
export type PathGlob = {
  /** as it is written, with forward slashes */
  pattern: string
  /** without wildcards: found anywhere in a path. One with wildcards must match a path to its end */
  isPlain: boolean
}

/** The globs of the path of a search: a path found has every one wanted, by any of its alternatives, and none ignored. */
export type PathGlobs = { wanted: PathGlob[][]; ignored: PathGlob[] }

type Side = keyof PathGlobs

const OTHER_SIDE: Record<Side, Side> = { wanted: 'ignored', ignored: 'wanted' }

/** The `!` that a glob starts with, each of which moves it to the other side. Before `(`, it is of the glob itself. */
const NEGATIONS = /^!+(?!\()/

/** The `|` between the alternatives of a glob: within parentheses, it is of the glob itself (`@(a|b)`). */
const ALTERNATIVE_SEPARATOR = /\|(?![^()]*\))/

const BRACKET_EXPRESSION = /\[[^\]]*\]/g

/** What of a glob is not a text of the path: its wildcards, with the slashes of `**`. */
const WILDCARDS = /(?:\/?\*\*\/?|[!+@]\(|[*?{}()|,])+/

/** The globs of the path that the options ask for: those of `filepath`, and of `ignoreFilepath` (`globsOf`). */
export function pathGlobsOf(options: SearchOptions): PathGlobs {
  return globsOf(options.filepath, options.ignoreFilepath)
}

/** The globs of the name of a file that the options ask for: those of `basename`, and of `ignoreBasename` (`globsOf`). */
export function basenameGlobsOf(options: SearchOptions): PathGlobs {
  return globsOf(options.basename, options.ignoreBasename)
}

/**
 * The globs written to be wanted and to be ignored, but one that starts with `!` is of the other side. A backslash is
 * a slash. One without alternatives is left out.
 */
function globsOf(wantedWritten: string[] | undefined, ignoredWritten: string[] | undefined): PathGlobs {
  const sided = [...sidedGlobs(wantedWritten, 'wanted'), ...sidedGlobs(ignoredWritten, 'ignored')]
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

function sidedGlobs(written: string[] = [], side: Side): { side: Side; alternatives: PathGlob[] }[] {
  return written.map((glob) => {
    const negations = NEGATIONS.exec(glob)?.[0].length ?? 0
    const isMoved = negations % 2 === 1
    const patterns = upath.toUnix(glob.slice(negations)).split(ALTERNATIVE_SEPARATOR).filter(Boolean)
    return {
      side: isMoved ? OTHER_SIDE[side] : side,
      alternatives: patterns.map((pattern) => {
        return { pattern, isPlain: !picomatch.scan(pattern).isGlob }
      }),
    }
  })
}
