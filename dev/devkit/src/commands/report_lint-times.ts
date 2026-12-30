import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { printReport } from '../lib/report/printReport'
import { rankLintRules } from '../lib/lint/rankLintRules'
import { renderLintTimes } from '../lib/report/renderLintTimes'
import { timeLintRules } from '../lib/lint/timeLintRules'

/** `dk report lint-times`: lints every file with no cache and prints the rules that take the most time. */
export async function reportLintTimesAction({
  opts,
  logger,
}: RunContextOf<DevkitCommands['report']['commands']['lint-times']>): Promise<void> {
  const { files, parse, rules } = await timeLintRules()
  const ranked = rankLintRules(rules)
  const rulesMs = ranked.reduce((sum, { ms }) => {
    return sum + ms
  }, 0)
  printReport(logger, {
    data: { files, parseMs: Math.round(parse), rulesMs: Math.round(rulesMs), rules: ranked },
    isJson: opts.json,
    toText: (report) => {
      return renderLintTimes(report, opts.all)
    },
  })
}
