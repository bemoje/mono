import { ExecaSyncError } from '@bemoje/run/ExecaSyncError'
import { toError } from '@bemoje/fn/toError'
import { isVersionRaised } from './isVersionRaised'

// The line of a package.json that a release changes
const VERSION_LINE = String.raw`^\s*"version":`
// Each commit after a NUL: its hash, then what it did to the version lines, by
// file
const LOG_ARGS = [
  'log',
  '--format=%x00%H',
  '--patch',
  '--unified=0',
  '--no-color',
  '--no-ext-diff',
  '--no-textconv',
  '--src-prefix=a/',
  '--dst-prefix=b/',
  '-G',
  VERSION_LINE,
] as const

// The version of one package.json before and after a commit: undefined where it
// has none
type VersionChange = {
  file: string
  from?: string
  to?: string
}

/**
 * The commit of the last release of the given package.json files: the newest one that raised the version of one of them,
 * where the version was not lowered below that since: such a raise was never released. The commit that adds a file is no
 * release: a new package has its first version raised by the changeset of its first release. '' when there is none.
 *
 * It asks git for the newest commit that changed a version line, and for the whole history only when that one is no
 * release.
 */
export function findReleaseCommit(
  /** The version each file has now, by its path from the repo root. */
  versions: Readonly<Record<string, string | undefined>>,
  git: (...args: string[]) => string
): string {
  const logOf = (...limit: string[]) => {
    try {
      return git(...LOG_ARGS, ...limit, '--', ...Object.keys(versions))
    } catch (error) {
      // As of a repo with no commit
      if (!(error instanceof ExecaSyncError)) {
        throw toError(error)
      }
      return ''
    }
  }
  const newest = logOf('-1')
  return newest && (releaseIn(newest, versions) ?? releaseIn(logOf(), versions) ?? '')
}

// The newest release among the commits of a log, or undefined when none of them
// is one
function releaseIn(log: string, versions: Readonly<Record<string, string | undefined>>): string | undefined {
  // The lowest version each file has had from the commit at hand until now
  const lowest = { ...versions }
  for (const entry of log.split('\0').filter(Boolean)) {
    const [commit, ...patch] = entry.split('\n')
    const changes = readVersionChanges(patch)
    const isRelease = changes.some(({ file, from, to }) => {
      return isVersionRaised(from, to) && !isVersionRaised(lowest[file], to)
    })
    if (isRelease) {
      return commit.trim()
    }
    for (const { file, to } of changes) {
      if (isVersionRaised(to, lowest[file])) {
        lowest[file] = to
      }
    }
  }
  return undefined
}

function readVersionChanges(patch: readonly string[]): VersionChange[] {
  const changes: VersionChange[] = []
  for (const line of patch) {
    const file = line.match(/^diff --git a\/.+ b\/(.+)$/)?.[1]
    if (file) {
      changes.push({ file })
      continue
    }
    const [, sign, version] = line.match(/^([-+])\s*"version":\s*"([^"]*)"/) ?? []
    const change = changes.at(-1)
    if (change && sign) {
      // The first of each: the package's own version stands above any other
      change[sign === '-' ? 'from' : 'to'] ??= version
    }
  }
  return changes
}
