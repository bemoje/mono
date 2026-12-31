import type { LintRun } from './LintRun'

/** What ESLint reported of the files it linted. */
export type EslintReport = {
  /** The files linted that came out with no message. */
  clean: LintRun['clean']
  /** The files whose content its fixes changed. */
  fixed: LintRun['fixed']
  /** The errors left after the fixes, as the lint command prints them. Empty when there are none. */
  errors: string
  /** The warnings, in the same form. */
  warnings: string
  /** How many errors were left after the fixes. */
  errorCount: number
}
