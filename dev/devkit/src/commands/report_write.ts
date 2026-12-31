import type { DevkitCommands } from '../lib/DevkitCommands'
import { REPORTS } from '../lib/report/REPORTS'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { failRun } from '../lib/failRun'
import { writeReports } from '../lib/report/writeReports'

/**
 * `dk report write [names...]`: makes the stored reports, or those named, and writes each as a JSON file. A slow one is
 * made only with `--slow` and its name. Exits with 1, with nothing written, for a name it cannot make, and after the
 * others are written for one that failed.
 */
export async function reportWriteAction({
  args,
  opts,
  logger,
}: RunContextOf<DevkitCommands['report']['commands']['write']>): Promise<void> {
  const [names] = args
  const wanted = names?.length ? names : namesMadeByThemselves()
  const refusals = wanted.flatMap((name) => {
    return whyRefused(name, { isSlowAllowed: opts.slow }) ?? []
  })
  if (refusals.length) {
    failRun(logger, ['No report is written.', ...refusals].join('\n'))
    return
  }
  const selected = REPORTS.filter(({ name }) => {
    return wanted.includes(name)
  })
  const failed = await writeReports(selected, logger)
  if (failed.length) {
    failRun(logger, `Failed, and stored with its error: ${failed.join(', ')}.`)
  }
}

function namesMadeByThemselves(): string[] {
  return REPORTS.filter(({ kind }) => {
    return kind === 'stored'
  }).map(({ name }) => {
    return name
  })
}

function whyRefused(name: string, { isSlowAllowed }: { isSlowAllowed: boolean | undefined }): string | undefined {
  const report = REPORTS.find((one) => {
    return one.name === name
  })
  if (!report) {
    return `${name}: there is no such report.`
  }
  if (report.kind === 'asked') {
    return `${name}: it is made with its input, and not stored: dk report ${name}.`
  }
  return report.kind === 'slow' && !isSlowAllowed ? `${name}: it is slow, and made with --slow.` : undefined
}
