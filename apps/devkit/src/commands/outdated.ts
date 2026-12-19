import type { DevkitCommands } from '../lib/DevkitCommands'
import type { OutdatedDependency } from '@bemoje/monorepo/OutdatedDependency'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { getOutdatedDependencies } from '@bemoje/monorepo/getOutdatedDependencies'

const HEADER = ['', 'installed', 'in range', 'latest', 'dependents', 'published dependency']
const BEYOND_HEADER = [
  '',
  'installed',
  'in range',
  'raise to',
  'latest',
  'dependents',
  'published dependency',
  'newer held',
]
const HELD_HEADER = [...HEADER, 'held']
const MINUTES_OF_A_DAY = 1440

type Group = {
  readonly title: string
  readonly header: readonly string[]
  readonly isListed: (dependency: OutdatedDependency) => boolean
  readonly toRow: (dependency: OutdatedDependency) => string[]
}

const GROUPS: readonly Group[] = [
  {
    title: 'In range: raising it changes only the lock file.',
    header: HEADER,
    isListed: (dependency) => {
      return dependency.isInRange
    },
    toRow: (dependency) => {
      return [dependency.name, installedOf(dependency), dependency.wanted, dependency.latest, ...tail(dependency)]
    },
  },
  {
    title: 'Beyond the range: raising it rewrites a package.json.',
    header: BEYOND_HEADER,
    isListed: (dependency) => {
      return dependency.isBeyondRange
    },
    toRow: (dependency) => {
      return [
        dependency.name,
        installedOf(dependency),
        dependency.wanted,
        dependency.highestAllowed ?? dependency.latest,
        dependency.latest,
        ...tail(dependency),
        dependency.highestAllowed ? (dependency.held ?? '') : '',
      ]
    },
  },
  {
    title: 'Held: a newer version is not offered, and is not touched.',
    header: HELD_HEADER,
    isListed: (dependency) => {
      return dependency.held !== undefined
    },
    toRow: (dependency) => {
      return [
        dependency.name,
        installedOf(dependency),
        dependency.wanted,
        dependency.latest,
        ...tail(dependency),
        dependency.held ?? '',
      ]
    },
  },
]

/**
 * Prints the outdated dependencies of every workspace (`getOutdatedDependencies`), one row a package, in two groups: in
 * range, and beyond the range, and a third, held: those with a version that is not offered, with why. A package with a
 * step of each kind is in both. Beyond the range, the version to raise to is shown: `highestAllowed` when `latest` is
 * held, with why the newer ones are. Exits with 1 when npm cannot be asked.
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
  for (const group of GROUPS) {
    printGroup(logger, group, dependencies.filter(group.isListed))
  }
}

function installedOf(dependency: OutdatedDependency): string {
  return dependency.installed ?? 'missing'
}

function tail(dependency: OutdatedDependency): string[] {
  return [String(dependency.dependents), dependency.isPublishedDependency ? 'yes' : '']
}

function durationOf(minutes: number): string {
  return minutes % MINUTES_OF_A_DAY === 0 ? `${minutes / MINUTES_OF_A_DAY} days` : `${minutes} minutes`
}

function printGroup(
  logger: RunContextOf<DevkitCommands['outdated']>['logger'],
  { title, header, toRow }: Group,
  dependencies: readonly OutdatedDependency[]
) {
  logger.log(`\n${title}`)
  if (!dependencies.length) {
    logger.log('  none')
    return
  }
  const rows = [header, ...dependencies.map(toRow)]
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
