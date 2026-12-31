import type { LintTimesReport } from './LintTimesReport'
import { formatTableForTerminal } from '@bemoje/node/formatTableForTerminal'

// A rule is slow from this share of the time of all rules
const SLOW_SHARE = 0.01

/** The text of the report: the totals, then the slow rules in a table, or every rule. */
export function renderLintTimes(
  { files, parseMs, rulesMs, rules }: LintTimesReport,
  { isEveryRule = false }: { isEveryRule?: boolean } = {}
): string {
  const listed = rules.filter(({ share }) => {
    return isEveryRule || share >= SLOW_SHARE
  })
  const rows = listed.map(({ rule, ms, share }) => {
    return [rule, ms.toFixed(1), `${(share * 100).toFixed(1)}%`]
  })
  const unlisted = rules.length - listed.length
  return [
    `\n${files} files linted. Parsing: ${seconds(parseMs)}. Rules: ${seconds(rulesMs)}.`,
    formatTableForTerminal(rows, ['rule', 'ms', 'share of rules']),
    ...(unlisted ? [`${unlisted} more rules take under ${SLOW_SHARE * 100}% each: --all lists them.`] : []),
  ].join('\n')
}

function seconds(ms: number): string {
  return `${(ms / 1000).toFixed(1)} s`
}
