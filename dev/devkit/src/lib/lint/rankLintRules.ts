import type { LintTimes } from './LintTimes'
import type { RankedLintRule } from './RankedLintRule'

/** The rules by the time they took, the slowest first, each with its share of the time of all rules. */
export function rankLintRules(rules: Readonly<LintTimes['rules']>): RankedLintRule[] {
  const total = Object.values(rules).reduce((sum, ms) => {
    return sum + ms
  }, 0)
  return Object.entries(rules)
    .map(([rule, ms]) => {
      return { rule, ms: Math.round(ms * 10) / 10, share: total ? Math.round((ms / total) * 10_000) / 10_000 : 0 }
    })
    .toSorted((slower, faster) => {
      return faster.ms - slower.ms
    })
}
