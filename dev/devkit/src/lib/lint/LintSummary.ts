import type { EslintReport } from './EslintReport'

/** What a lint of the repo did: how many files it chose of how many, and what ESLint reported. */
export interface LintSummary extends Pick<EslintReport, 'errors' | 'warnings' | 'errorCount'> {
  /** How many files the linter lints. */
  files: number
  /** How many of them were linted: those whose stamp changed. */
  linted: number
  /** Those chosen that were not linted, as they are a link or behind one: the fixes would be written through it. */
  skipped: readonly string[]
}
