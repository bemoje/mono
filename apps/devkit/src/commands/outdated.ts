import type { DevkitCommands } from '../lib/DevkitCommands'
import type { OutdatedDependency } from '@bemoje/monorepo/OutdatedDependency'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { getOutdatedDependencies } from '@bemoje/monorepo/getOutdatedDependencies'

const HEADER = ['', 'installed', 'in range', 'latest', 'dependents', 'published dependency']
const MINUTES_OF_A_DAY = 1440

/**
 * Prints the outdated dependencies of every workspace (`getOutdatedDependencies`), one row a package, in two groups: in
 * range, and beyond the range, and a third, held: those with a version that is not offered, with why. A package with a
 * step of each kind is in both. Exits with 1 when npm cannot be asked.
 */
export async function outdatedAction({ logger }: RunContextOf<DevkitCommands['outdated']>) {
  let outdated
  try {
    outdated = await getOutdatedDependencies()
  } catch (error) {
    logger.error((error as Error).message)
    process.exitCode = 1
    return
  }
  const { ageGateMinutes, dependencies } = outdated
  logger.log(`No version younger than ${durationOf(ageGateMinutes)} is listed: the package manager installs none.`)
  printGroup(
    logger,
    'In range: raising it changes only the lock file.',
    dependencies.filter((dependency) => {
      return dependency.isInRange
    })
  )
  printGroup(
    logger,
    'Beyond the range: raising it rewrites a package.json.',
    dependencies.filter((dependency) => {
      return dependency.isBeyondRange
    })
  )
  printGroup(
    logger,
    'Held: a newer version is not offered, and is not touched.',
    dependencies.filter((dependency) => {
      return dependency.held !== undefined
    }),
    true
  )
}

function durationOf(minutes: number): string {
  return minutes % MINUTES_OF_A_DAY === 0 ? `${minutes / MINUTES_OF_A_DAY} days` : `${minutes} minutes`
}

function printGroup(
  logger: RunContextOf<DevkitCommands['outdated']>['logger'],
  title: string,
  dependencies: readonly OutdatedDependency[],
  isHeld = false
) {
  const header = isHeld ? [...HEADER, 'held'] : HEADER
  logger.log(`\n${title}`)
  if (!dependencies.length) {
    logger.log('  none')
    return
  }
  const rows = [
    header,
    ...dependencies.map((dependency) => {
      return [
        dependency.name,
        dependency.installed ?? 'missing',
        dependency.wanted,
        dependency.latest,
        String(dependency.dependents),
        dependency.isPublishedDependency ? 'yes' : '',
        ...(isHeld ? [dependency.held ?? ''] : []),
      ]
    }),
  ]
  const widths = header.map((_, column) => {
    return Math.max(
      ...rows.map((row) => {
        return row[column].length
      })
    )
  })
  for (const row of rows) {
    const line = row.map((cell, column) => {
      return cell.padEnd(widths[column])
    })
    logger.log(`  ${line.join('  ').trimEnd()}`)
  }
}
