import type { EslintReport } from './EslintReport'

/** What `lintRepo` did: how many files it chose of how many, and what ESLint reported. */
export interface LintSummary extends Pick<EslintReport, 'errors' | 'warnings' | 'errorCount'> {
  /** How many files the linter lints. */
  files: number
  /** How many of them were linted: those whose stamp changed. */
  linted: number
}
