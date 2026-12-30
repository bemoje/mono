import type { LintRun } from './LintRun'

/** What ESLint reported of the files it linted (`lintFilesWithEslint`). */
export interface EslintReport extends Pick<LintRun, 'clean' | 'fixed'> {
  /** The errors left after the fixes, as the `eslint` command prints them. Empty when there are none. */
  errors: string
  /** The warnings, in the same form. */
  warnings: string
  /** How many errors were left after the fixes. */
  errorCount: number
}
