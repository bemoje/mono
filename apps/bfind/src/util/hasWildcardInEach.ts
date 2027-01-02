import { alternativesOfGlob } from './alternativesOfGlob'
import { hasStarOrQuestionMark } from './hasStarOrQuestionMark'
import { splitNegation } from './splitNegation'

/** Whether `--glob` reads every alternative of a glob given without an option: none of them is found anywhere. */
export function hasWildcardInEach(written: string): boolean {
  return alternativesOfGlob(splitNegation(written).pattern).every(hasStarOrQuestionMark)
}
