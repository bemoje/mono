import type { DependencyRange } from '../lib/dependencies/DependencyRange'
import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import colors from 'ansi-colors'
import { getDependencyRanges } from '../lib/dependencies/getDependencyRanges'
import { printReport } from '../lib/report/printReport'

type Declarer = Pick<DependencyRange, 'workspace' | 'field'>
type RangesOfPackage = Record<string, Declarer[]>

/**
 * Prints each package that the repo depends on, or each of those named, with its ranges, and for each the workspaces
 * and the field that declare it. With `--mismatched`, only the packages with more than one range. With `--json`, by
 * package, then by range.
 */
export async function reportPackagesAction({
  args,
  opts,
  logger,
}: RunContextOf<DevkitCommands['report']['commands']['packages']>): Promise<void> {
  const [names] = args
  const byPackage = groupByPackage()
  const wanted = names?.length ? names : Object.keys(byPackage)
  for (const name of wanted.filter((name) => {
    return !byPackage[name]
  })) {
    logger.warn(`The repo does not depend on ${name}.`)
  }
  const selected = Object.fromEntries(
    wanted
      .filter((name) => {
        return byPackage[name] && (!opts.mismatched || Object.keys(byPackage[name]).length > 1)
      })
      .map((name) => {
        return [name, byPackage[name]]
      })
  )
  printReport(logger, { data: selected, isJson: opts.json, toText: render })
}

function groupByPackage(): Record<string, RangesOfPackage> {
  // No prototype: a package, and a tag as its range, can be named as a property
  // of every object
  const byPackage = Object.create(null) as Record<string, RangesOfPackage>
  for (const { name, range, workspace, field } of getDependencyRanges()) {
    const ranges = (byPackage[name] ??= Object.create(null) as RangesOfPackage)
    ;(ranges[range] ??= []).push({ workspace, field })
  }
  return byPackage
}

function render(byPackage: Readonly<Record<string, RangesOfPackage>>): string {
  return Object.entries(byPackage)
    .map(([name, ranges]) => {
      const lines = Object.entries(ranges).flatMap(([range, declarers]) => {
        return [
          `  ${colors.yellow(range)}`,
          ...declarers.map(({ workspace, field }) => {
            return `    ${workspace} ${colors.dim(`(${field})`)}`
          }),
        ]
      })
      return [colors.magenta(name), ...lines].join('\n')
    })
    .join('\n\n')
}
