import { alternativesOfGlob } from './alternativesOfGlob'
import { isAbsoluteGlob } from './isAbsoluteGlob'
import { isWindows } from '@bemoje/os/isWindows'

const ABSOLUTE_EXAMPLE = isWindows() ? 'C:/repos' : '/home/me/repos'

/**
 * What is wrong with includes that are set for good: each that is not absolute, as it would be another directory for
 * each search that builds the index.
 */
export function relativeIncludeProblems(includes: readonly string[]): string[] {
  return includes
    .flatMap(alternativesOfGlob)
    .filter((include) => {
      // one with `!` is told of as such
      return !include.startsWith('!') && !isAbsoluteGlob(include)
    })
    .map((include) => {
      return `Got \`${include}\`. Write it absolute, as ${ABSOLUTE_EXAMPLE}.`
    })
}
