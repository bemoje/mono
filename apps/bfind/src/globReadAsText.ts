import { cutAtBars } from './util/cutAtBars'
import { escapedAsGlob } from './util/escapedAsGlob'
import { hasWildcard } from './util/hasWildcard'
import { splitNegation } from './util/splitNegation'

/**
 * An ignore glob of before as that of now, which is of the same: one without wildcards was the name or path as it is
 * written, also with a `|`, which now parts two globs. It is written so that each character stands for itself.
 */
export function globReadAsText(written: string): string {
  const { pattern, isNegated } = splitNegation(written)
  const isReadAlike = cutAtBars(pattern).length < 2 || hasWildcard(pattern)
  return isReadAlike ? written : `${isNegated ? '!' : ''}${escapedAsGlob(pattern)}`
}
