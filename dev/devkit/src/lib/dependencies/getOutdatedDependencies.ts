import repo from '../../../../../repo.config.ts'
import type { DependencyHold } from '../../repo/config/DependencyHold'
import type { LockedPeer } from '../../repo/packages/LockedPeer'
import type { OutdatedDependencies } from './OutdatedDependencies'
import type { OutdatedDependency } from './OutdatedDependency'
import { RUN_FUNCTION_OF_PACKAGE_MANAGER } from '../../repo/packages/RUN_FUNCTION_OF_PACKAGE_MANAGER'
import { getPackageManager } from '../../repo/packages/getPackageManager'
import { getPatchedPackages } from './getPatchedPackages'
import { getRootPackageJson } from '../../repo/workspaces/getRootPackageJson'
import { getWorkspaces } from '../../repo/workspaces/getWorkspaces'
import { readLockedPeers } from './readLockedPeers'
import { runProgram } from '@bemoje/run/runProgram'
import semver from 'semver'

// A row of `npm outdated --json`: one for each workspace that depends on the
// package
type NpmOutdatedRow = {
  readonly current?: string
  readonly wanted: string
  readonly latest: string
  readonly dependent: string
}

// What keeps a version from being offered: the holds of the repo, the packages
// a patch pins, and the locked peers
type Rules = {
  readonly holds: ReadonlyMap<string, DependencyHold>
  readonly patched: ReadonlyMap<string, string>
  readonly peers: readonly LockedPeer[]
}

const MS_OF_A_MINUTE = 60_000

/**
 * The packages that the workspaces depend on, the root included, with a newer version, by name: what `npm outdated`
 * finds in what is installed, one entry a package. A version younger than the age gate of the package manager of the
 * repo is passed over, as that package manager passes it over.
 *
 * A version is not offered when it is ruled out: by a hold of the repo config (the versions at or past its bound),
 * because the package is pinned by a `patch:` entry among the resolutions of the root package.json (every version), or
 * because an installed package declares a peer range that it is not in. A newer version that is not ruled out is still
 * offered. When the newest is ruled out by a hold or a peer range (not by a patch), the registry is asked for the
 * versions of that package, and the highest one beyond what the range wants that is no prerelease, not younger than the
 * age gate and not ruled out is the one to raise to. A package with a version that is ruled out has the reason with it.
 *
 * @throws If the age gate cannot be read, or npm cannot be asked (no network, npm down).
 */
export async function getOutdatedDependencies(
  holds: Readonly<Record<string, DependencyHold>> = repo.holds
): Promise<OutdatedDependencies> {
  const ageGateMinutes = await readAgeGateMinutes()
  const before = new Date(Date.now() - ageGateMinutes * MS_OF_A_MINUTE)
  const rowsByName = await readNpmOutdated(before)
  const publishedNames = getPublishedDependencyNames()
  const { resolutions } = await getRootPackageJson()
  const rules: Rules = {
    // Maps: a package can be named as a property of every object
    holds: new Map(Object.entries(holds)),
    // Yarn takes no resolution without a range
    patched: new Map(Object.entries(getPatchedPackages(resolutions as Record<string, string> | undefined))),
    peers: (await readLockedPeers()) ?? [],
  }
  const found = Object.keys(rowsByName)
    .sort()
    .flatMap((name) => {
      const rows = [rowsByName[name]].flat().filter(hasVersions)
      return rows.length ? [toDependency(name, rows, publishedNames, rules)] : []
    })
  const dependencies = (
    await Promise.all(
      found.map((dependency) => {
        return withHighestAllowed(dependency, before, rules)
      })
    )
  ).filter((dependency) => {
    return dependency.isInRange || dependency.isBeyondRange || dependency.held !== undefined
  })
  return { ageGateMinutes, dependencies }
}

async function readAgeGateMinutes(): Promise<number> {
  const packageManager = getPackageManager()
  const call = packageManager.ageGate()
  const result = await RUN_FUNCTION_OF_PACKAGE_MANAGER[call.packageManager](call.args, { reject: false })
  if (result.failed) {
    throw new Error(`Could not read the age gate of the package manager (${call.typed}).\n${result.stderr}`)
  }
  // A gate that is not set prints no number
  const value = Number(result.stdout.trim())
  return Number.isFinite(value) ? value * packageManager.ageGateUnitMinutes : 0
}

async function readNpmOutdated(before: Date): Promise<Record<string, NpmOutdatedRow | NpmOutdatedRow[]>> {
  const fail = (detail: string, cause?: unknown) => {
    return new Error(`Could not ask npm which dependencies are outdated.\n${detail}`, { cause })
  }
  // --before: npm gives no version published after it, as the newest and as
  // what the range wants alike
  const args = ['outdated', '--json', '--workspaces', '--include-workspace-root', '--before', before.toISOString()]
  const result = await runProgram('npm', args, { reject: false })
  let parsed: object
  try {
    parsed = JSON.parse(result.stdout || '{}') as object
  } catch (error) {
    throw fail(result.stderr || result.stdout, error)
  }
  // npm exits with 1 when something is outdated, and when it fails: then its
  // JSON is an error
  if (result.exitCode !== 0 && result.exitCode !== 1) {
    throw fail(result.stderr)
  }
  // The error of npm stands under a name that a package can have, whose rows
  // say what is wanted of it
  const [error] = 'error' in parsed ? [parsed.error].flat() : []
  if (error && !Object.hasOwn(error as object, 'wanted')) {
    throw fail(result.stderr || JSON.stringify(error))
  }
  return parsed as Record<string, NpmOutdatedRow | NpmOutdatedRow[]>
}

// When the newest version is ruled out, but not by a patch: the highest one
// beyond what the range wants that is allowed, if any
async function withHighestAllowed(
  dependency: OutdatedDependency,
  before: Date,
  rules: Rules
): Promise<OutdatedDependency> {
  const { name, wanted, latest } = dependency
  if (rules.patched.has(name) || !semver.gt(latest, wanted) || !ruledOut(name, latest, rules)) {
    return dependency
  }
  const times = await readPublishTimes(name)
  const highestAllowed = Object.keys(times)
    .filter((version) => {
      return (
        !!semver.valid(version) &&
        !semver.prerelease(version) &&
        new Date(times[version]) <= before &&
        !ruledOut(name, version, rules)
      )
    })
    .sort(semver.rcompare)
    .find((version) => {
      return semver.gt(version, wanted)
    })
  return highestAllowed ? { ...dependency, highestAllowed, isBeyondRange: true } : dependency
}

async function readPublishTimes(name: string): Promise<Record<string, string>> {
  const fail = (detail: string, cause?: unknown) => {
    return new Error(`Could not ask npm for the versions of ${name}.\n${detail}`, { cause })
  }
  const result = await runProgram('npm', ['view', name, 'time', '--json'], { reject: false })
  if (result.failed) {
    throw fail(result.stderr || result.stdout)
  }
  try {
    return JSON.parse(result.stdout) as Record<string, string>
  } catch (error) {
    throw fail(result.stderr || result.stdout, error)
  }
}

// The packages that a user of a published workspace installs with it
function getPublishedDependencyNames(): ReadonlySet<string> {
  return new Set(
    getWorkspaces()
      .filter((workspace) => {
        return !workspace.isPrivate
      })
      .flatMap((workspace) => {
        return Object.keys(workspace.packageJson.dependencies ?? {})
      })
  )
}

// Not a row of a dependency from git or a directory, whose versions npm gives
// as words
function hasVersions(row: NpmOutdatedRow): boolean {
  const isInstalled = row.current !== undefined
  return !!semver.valid(row.wanted) && !!semver.valid(row.latest) && (!isInstalled || !!semver.valid(row.current))
}

function toDependency(
  name: string,
  rows: readonly NpmOutdatedRow[],
  publishedNames: ReadonlySet<string>,
  rules: Rules
): OutdatedDependency {
  const installed = rows
    .flatMap((row) => {
      return row.current ?? []
    })
    .sort(semver.compare)
  // Not installed: an install of what is wanted is a step within the range
  const inRangeSteps = rows.filter((row) => {
    return !row.current || semver.gt(row.wanted, row.current)
  })
  const beyondSteps = rows.filter((row) => {
    return semver.gt(row.latest, row.wanted)
  })
  const reasons = [
    ...inRangeSteps.map((row) => {
      return ruledOut(name, row.wanted, rules)
    }),
    ...beyondSteps.map((row) => {
      return ruledOut(name, row.latest, rules)
    }),
  ]
  return {
    name,
    installed: installed[0],
    wanted: highest(
      rows.map((row) => {
        return row.wanted
      })
    ),
    latest: highest(
      rows.map((row) => {
        return row.latest
      })
    ),
    dependents: new Set(
      rows.map((row) => {
        return row.dependent
      })
    ).size,
    isPublishedDependency: publishedNames.has(name),
    isInRange: inRangeSteps.some((row) => {
      return !ruledOut(name, row.wanted, rules)
    }),
    isBeyondRange: beyondSteps.some((row) => {
      return !ruledOut(name, row.latest, rules)
    }),
    highestAllowed: undefined,
    held: reasons.find(Boolean),
  }
}

// Why a version of a package is not offered, or undefined when it is
function ruledOut(name: string, version: string, rules: Rules): string | undefined {
  const patch = rules.patched.get(name)
  if (patch) {
    return `patched by ${patch}`
  }
  const hold = rules.holds.get(name)
  if (hold && semver.gte(version, semver.coerce(hold.below) ?? hold.below)) {
    return `held below ${hold.below}: ${hold.why}`
  }
  const forbidden = Map.groupBy(
    rules.peers.filter((peer) => {
      return peer.peer === name && semver.validRange(peer.range) && !semver.satisfies(version, peer.range)
    }),
    (peer) => {
      return peer.range
    }
  )
  return forbidden.size ? `forbidden by ${[...forbidden].map(describeForbidders).join(', ')}` : undefined
}

// The first package of a range, by name, and how many others have the same
// range: `a +2 (^1.0.0)`
function describeForbidders([range, peers]: [string, LockedPeer[]]): string {
  const [first, ...others] = [
    ...new Set(
      peers.map((peer) => {
        return peer.package
      })
    ),
  ].sort()
  return `${first}${others.length ? ` +${others.length}` : ''} (${range})`
}

function highest(versions: readonly string[]): string {
  return [...versions].sort(semver.rcompare)[0]
}
