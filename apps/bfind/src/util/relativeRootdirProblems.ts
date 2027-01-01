import { isAbsoluteGlob } from './isAbsoluteGlob'
import { isWindows } from '@bemoje/os/isWindows'

const ABSOLUTE_EXAMPLE = isWindows() ? 'C:/repos' : '/home/me/repos'

/**
 * What is wrong with root directories that are set for good: each that is not absolute, as it would be another
 * directory for each search that builds the index.
 */
export function relativeRootdirProblems(rootdirs: readonly string[]): string[] {
  return rootdirs
    .filter((rootdir) => {
      return !isAbsoluteGlob(rootdir)
    })
    .map((rootdir) => {
      return `Got \`${rootdir}\`. Write it absolute, as ${ABSOLUTE_EXAMPLE}.`
    })
}
