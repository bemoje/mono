import type { LintTimesReport } from './LintTimesReport'
import { rankLintRules } from '../lint/rankLintRules'
import { timeLintRules } from '../lint/timeLintRules'

/** Lints every file with no cache and gives the time of every rule. */
export async function getLintTimesReport(): Promise<LintTimesReport> {
  const { files, parse, rules } = await timeLintRules()
  const ranked = rankLintRules(rules)
  const rulesMs = ranked.reduce((sum, { ms }) => {
    return sum + ms
  }, 0)
  return { files, parseMs: Math.round(parse), rulesMs: Math.round(rulesMs), rules: ranked }
}
