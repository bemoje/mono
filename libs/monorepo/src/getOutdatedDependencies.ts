import type { OutdatedDependencies } from './types/OutdatedDependencies'
import type { OutdatedDependency } from './types/OutdatedDependency'
import { RUN_FUNCTION_OF_PACKAGE_MANAGER } from './RUN_FUNCTION_OF_PACKAGE_MANAGER'
import { getPackageManager } from './getPackageManager'
import { getWorkspaces } from './getWorkspaces'
import { runProgram } from '@bemoje/run/runProgram'
import semver from 'semver'

/** A row of `npm outdated --json`: one for each workspace that depends on the package. */
type NpmOutdatedRow = {
  readonly current?: string
  readonly wanted: string
  readonly latest: string
  readonly dependent: string
}

const MS_OF_A_MINUTE = 60_000

/**
 * The packages that the workspaces depend on, the root included, with a newer version, by name: what `npm outdated`
 * finds in what is installed, one entry a package. A version younger than the age gate of the package manager of the
 * repo is passed over, as that package manager passes it over.
 *
 * @throws {Error} If the age gate cannot be read, or npm cannot be asked (no network, npm down).
 */
export async function getOutdatedDependencies(): Promise<OutdatedDependencies> {
  const ageGateMinutes = await readAgeGateMinutes()
  const rowsByName = await readNpmOutdated(new Date(Date.now() - ageGateMinutes * MS_OF_A_MINUTE))
  const publishedNames = getPublishedDependencyNames()
  const dependencies = Object.keys(rowsByName)
    .sort()
    .flatMap((name) => {
      const rows = [rowsByName[name]].flat().filter(hasVersions)
      return rows.length ? [toDependency(name, rows, publishedNames)] : []
    })
    .filter((dependency) => {
      return dependency.isInRange || dependency.isBeyondRange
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
  // --before: npm gives no version published after it, for `wanted` and `latest` alike
  const args = ['outdated', '--json', '--workspaces', '--include-workspace-root', '--before', before.toISOString()]
  const result = await runProgram('npm', args, { reject: false })
  let parsed: object
  try {
    parsed = JSON.parse(result.stdout || '{}') as object
  } catch (error) {
    throw fail(result.stderr || result.stdout, error)
  }
  // npm exits with 1 when something is outdated, and when it fails: then its JSON is an error
  if (result.exitCode !== 0 && result.exitCode !== 1) {
    throw fail(result.stderr)
  }
  if ('error' in parsed) {
    throw fail(result.stderr || JSON.stringify(parsed.error))
  }
  return parsed as Record<string, NpmOutdatedRow | NpmOutdatedRow[]>
}

/** The packages that a user of a published workspace installs with it. */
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

/** Not a row of a dependency from git or a folder, whose versions npm gives as words. */
function hasVersions(row: NpmOutdatedRow): boolean {
  const isInstalled = row.current !== undefined
  return !!semver.valid(row.wanted) && !!semver.valid(row.latest) && (!isInstalled || !!semver.valid(row.current))
}

function toDependency(
  name: string,
  rows: readonly NpmOutdatedRow[],
  publishedNames: ReadonlySet<string>
): OutdatedDependency {
  const installed = rows
    .flatMap((row) => {
      return row.current ?? []
    })
    .sort(semver.compare)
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
    // Not installed: an install of what is wanted is a step within the range
    isInRange: rows.some((row) => {
      return !row.current || semver.gt(row.wanted, row.current)
    }),
    isBeyondRange: rows.some((row) => {
      return semver.gt(row.latest, row.wanted)
    }),
  }
}

function highest(versions: readonly string[]): string {
  return [...versions].sort(semver.rcompare)[0]
}
