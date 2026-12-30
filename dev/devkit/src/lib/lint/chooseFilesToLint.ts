import type { LintStamps } from './LintStamps'

/**
 * The files to lint: those whose stamp is not the one they were stored with when they last came out clean, or that
 * have none stored.
 */
export function chooseFilesToLint(
  stamps: LintStamps,
  /** The stamps of the last run. */
  stored: Readonly<Record<string, string>>
): string[] {
  return [...stamps.files]
    .filter(([file, { stamp }]) => {
      return stored[file] !== stamp
    })
    .map(([file]) => {
      return file
    })
}
