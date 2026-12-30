import repo from '../../../../../repo.config.ts'
import type { OutdatedDependencies } from './OutdatedDependencies'
import type { OutdatedDependency } from './OutdatedDependency'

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
    title: `Beyond the range: raising it rewrites a ${repo.workspace.packageJson}.`,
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
 * The outdated dependencies of every workspace as lines to print, one row a package, in two groups: in range, and beyond
 * the range, and a third, held: those with a version that is not offered, with why. A package with a step of each kind
 * is in both. Beyond the range, the version to raise to is shown: the highest one allowed when the newest is held, with
 * why the newer ones are.
 */
export function renderOutdatedDependencies({ ageGateMinutes, dependencies }: OutdatedDependencies): string[] {
  return [
    `No version younger than ${durationOf(ageGateMinutes)} is listed: the package manager installs none.`,
    ...GROUPS.flatMap((group) => {
      return renderGroup(group, dependencies.filter(group.isListed))
    }),
  ]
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

function renderGroup({ title, header, toRow }: Group, dependencies: readonly OutdatedDependency[]): string[] {
  if (!dependencies.length) {
    return [`\n${title}`, '  none']
  }
  const rows = [header, ...dependencies.map(toRow)]
  const widths = header.map((_, column) => {
    return Math.max(
      ...rows.map((row) => {
        return row[column].length
      })
    )
  })
  return [
    `\n${title}`,
    ...rows.map((row) => {
      const line = row.map((cell, column) => {
        return cell.padEnd(widths[column])
      })
      return `  ${line.join('  ').trimEnd()}`
    }),
  ]
}
