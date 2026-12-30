/** A rule with the time ESLint took for it over all files. */
export interface RankedLintRule {
  rule: string
  /** Milliseconds, to a tenth. */
  ms: number
  /** Its part of the time of all rules, from 0 to 1. */
  share: number
}
