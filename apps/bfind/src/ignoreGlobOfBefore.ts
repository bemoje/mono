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

// A set with a `|` and other characters, which a glob is cut at now. It goes
// without: no name on Windows has one
const SET_WITH_BAR = /\[([^\]|]+)\|([^\]|]*)\]|\[\|([^\]|]+)\]/g

/**
 * A glob of `--ignore` of before as that of now, which is of the same. One with a `|` was read whole: without
 * wildcards it was the name or path as it is written, and with them its slashes said what all of it was of.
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
  // the first was of a path below any directory, each after it of a whole one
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
