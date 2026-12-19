import type { LintRun } from './types/LintRun'
import type { LintStamps } from './types/LintStamps'

/**
 * The stamps to store after a run: a file it did not lint keeps the one stored, and one that came out clean gets its
 * stamp as it is on disk after the fixes, unless a fix changed another of its dependencies, or a global file: then it
 * was linted against what is no longer there. A file that is not there any more is left out, and so is one with a
 * message, which is linted again by the next run.
 *
 * @param after - The stamps made from the files as they are after the run.
 * @param stored - The stamps the run started from (`LintCache`).
 */
export function getLintStampsAfterRun(
  after: LintStamps,
  stored: Readonly<Record<string, string>>,
  run: LintRun
): Record<string, string> {
  const linted = new Set(run.linted)
  const clean = new Set(run.clean)
  const fixed = new Set(run.fixed)
  const global = new Set(after.global)
  const stampOf = (file: string, dependencies: readonly string[], stamp: string): string | undefined => {
    if (!linted.has(file)) {
      return stored[file]
    }
    const isLintedAgainstDisk = dependencies.every((dependency) => {
      return !fixed.has(dependency) || (dependency === file && !global.has(file))
    })
    return clean.has(file) && isLintedAgainstDisk ? stamp : undefined
  }
  return Object.fromEntries(
    [...after.files].flatMap(([file, { dependencies, stamp }]) => {
      const kept = stampOf(file, dependencies, stamp)
      return kept === undefined ? [] : [[file, kept]]
    })
  )
}
