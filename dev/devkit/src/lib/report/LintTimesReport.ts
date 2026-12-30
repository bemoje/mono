import type { RankedLintRule } from '../lint/RankedLintRule'

/** What `dk report lint-times` prints: the times of a lint of every file, in milliseconds. */
export interface LintTimesReport {
  files: number
  parseMs: number
  rulesMs: number
  /** Every rule, the slowest first. */
  rules: RankedLintRule[]
}
