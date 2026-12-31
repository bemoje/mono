import type { RankedLintRule } from '../lint/RankedLintRule'

/** What the report of lint times prints: the times of a lint of every file, in milliseconds. */
export type LintTimesReport = {
  files: number
  parseMs: number
  rulesMs: number
  /** Every rule, the slowest first. */
  rules: RankedLintRule[]
}
