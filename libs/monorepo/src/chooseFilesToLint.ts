import type { LintStamps } from './types/LintStamps'

/**
 * The files to lint: those whose stamp is not the one they were stored with when they last came out clean, or that
 * have none stored.
 *
 * @param stored - The stamps of the last run (`LintCache`).
 */
export function chooseFilesToLint(stamps: LintStamps, stored: Readonly<Record<string, string>>): string[] {
  return [...stamps.files]
    .filter(([file, { stamp }]) => {
      return stored[file] !== stamp
    })
    .map(([file]) => {
      return file
    })
}
