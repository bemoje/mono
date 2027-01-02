import { afterBarOfBefore } from './util/afterBarOfBefore'
import { cutAtBars } from './util/cutAtBars'
import { escapedAsGlob } from './util/escapedAsGlob'
import { hasWildcard } from './util/hasWildcard'
import { isBarReadAsText } from './util/isBarReadAsText'
import { readGlob } from './util/readGlob'
import { splitNegation } from './util/splitNegation'
import upath from 'upath'
import { withoutGroups } from './util/withoutGroups'

const TRAILING_SLASHES = /\/*$/

// A set with a `|` and other characters. A glob is cut at that `|` now, so it
// is taken out of the set. No file on Windows has a `|` in its name
const SET_WITH_BAR = /\[([^\]|]+)\|([^\]|]*)\]|\[\|([^\]|]+)\]/g

/**
 * Rewrites a glob that `--ignore` had in an earlier version, so that it still ignores the same paths.
 *
 * In that version, a glob was not cut at a `|`. Without wildcards, it was the name or the path exactly as it was
 * written. With wildcards, the slashes in the whole glob decided whether it was for a name or for a path.
 */
export function ignoreGlobOfBefore(written: string): string {
  const { pattern, isNegated } = splitNegation(written)
  const glob = upath.toUnix(pattern)
  const moved = cutAtBars(glob).length < 2 ? withWildcardsOfNow(glob) : movedWithBar(glob)
  return moved === glob ? written : `${isNegated ? '!' : ''}${moved}`
}

function withWildcardsOfNow(glob: string): string {
  return hasWildcard(glob) ? withoutGroups(glob) : glob
}

function movedWithBar(glob: string): string {
  if (!hasWildcard(glob)) {
    return escapedAsGlob(glob)
  }
  const [slashes] = TRAILING_SLASHES.exec(glob)!
  const whole = glob.slice(0, glob.length - slashes.length)
  const alternatives = cutAtBars(withoutGroups(whole).replaceAll(SET_WITH_BAR, '[$1$2$3]'))
  if (!whole.includes('/')) {
    return alternatives.join(isBarReadAsText(whole) ? '[|]' : `${slashes}|`) + slashes
  }
  // the first alternative was for a path below any directory, and each of the
  // others was for a whole path
  const [first, ...others] = alternatives
  const ofWholePaths = others.map(afterBarOfBefore).filter((alternative) => {
    return readGlob(alternative).isAbsolute
  })
  return [first, ...ofWholePaths]
    .filter((alternative) => {
      return alternative && !alternative.endsWith('/')
    })
    .map((alternative) => {
      return `${alternative}${slashes}`
    })
    .join('|')
}
