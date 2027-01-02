import { alternativesOfGlob } from './alternativesOfGlob'
import { hasStarOrQuestionMark } from './hasStarOrQuestionMark'
import { splitNegation } from './splitNegation'

/**
 * Whether every alternative of a glob that was typed without an option has a `*` or a `?`. Such a glob means what it
 * means in `--glob`. An alternative without them is a text that is found anywhere in a path.
 */
export function hasWildcardInEach(written: string): boolean {
  return alternativesOfGlob(splitNegation(written).pattern).every(hasStarOrQuestionMark)
}
