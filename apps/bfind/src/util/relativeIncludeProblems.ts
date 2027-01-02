import { alternativesOfGlob } from './alternativesOfGlob'
import { isAbsoluteGlob } from './isAbsoluteGlob'
import { isWindows } from '@bemoje/os/isWindows'

const ABSOLUTE_EXAMPLE = isWindows() ? 'C:/repos' : '/home/me/repos'

/**
 * Gives a message for each include that is not absolute. Use it for includes in a config or a variable: a relative one
 * would name another directory each time a search builds the index.
 */
export function relativeIncludeProblems(includes: readonly string[]): string[] {
  return includes
    .flatMap(alternativesOfGlob)
    .filter((include) => {
      // an include with a `!` has an error of its own
      return !include.startsWith('!') && !isAbsoluteGlob(include)
    })
    .map((include) => {
      return `Got \`${include}\`. Write an absolute path, such as ${ABSOLUTE_EXAMPLE}.`
    })
}
