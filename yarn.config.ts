import type { Yarn } from '@yarnpkg/types'
import { findLinks } from './yarn.plugin.ts'
import path from 'node:path'
import repo from './repo.config.ts'
import semver from 'semver'

type Dependency = Yarn.Constraints.Dependency

// From the tag of the repo's config that says which files are tried out by hand
function playgroundFolder(): string {
  const { files } = repo.tags.playground
  if (!files.endsWith('/**')) {
    throw new Error(`yarn.config.ts: the tag playground of repo.config.ts is not one folder (${files}).`)
  }
  return files.slice(0, -'/**'.length)
}

// Undefined for what is no semver range (a URL, a tag, `patch:`)
function lowestVersion(range: string): semver.SemVer | undefined {
  return semver.validRange(range) ? (semver.minVersion(range) ?? undefined) : undefined
}

function namesOf(dependencies: readonly Dependency[]): string {
  return dependencies
    .map((dependency) => {
      return `${dependency.workspace.ident ?? dependency.workspace.cwd} (${dependency.range})`
    })
    .join(', ')
}

// The range that wins among those the sources declare: the one with the highest
// lowest version. Not guessed when two different ranges tie, or one is no
// semver range: the error names the workspaces, for a person to decide.
function winningRange(sources: readonly Dependency[]): string | { error: string } {
  const ranges = [
    ...new Set(
      sources.map((dependency) => {
        return dependency.range
      })
    ),
  ]
  if (ranges.length === 1) {
    return ranges[0]
  }
  const lowest = ranges.map((range) => {
    return { range, version: lowestVersion(range) }
  })
  const notSemver = lowest.filter(({ version }) => {
    return !version
  })
  if (notSemver.length) {
    return { error: `no semver range to compare: ${namesOf(sources)}` }
  }
  lowest.sort((a, b) => {
    return semver.rcompare(a.version!, b.version!)
  })
  if (semver.eq(lowest[0].version!, lowest[1].version!)) {
    return { error: `same lowest version, different ranges: ${namesOf(sources)}` }
  }
  return lowest[0].range
}

/**
 * The rules of `yarn constraints`: every workspace, the root included, declares
 * for a package the highest range that a workspace declares for it. The
 * playground follows and never leads: it is no source, and a package that only
 * it lists is left as it is. Peer ranges and `workspace:` ranges are left alone.
 */
export function raiseToHighestRange({ Yarn }: { Yarn: Yarn.Constraints.Yarn }) {
  const playground = playgroundFolder()
  const declared = Yarn.dependencies().filter((dependency) => {
    return dependency.type !== 'peerDependencies' && !dependency.range.startsWith('workspace:')
  })
  const idents = new Set(
    declared.map((dependency) => {
      return dependency.ident
    })
  )
  for (const ident of idents) {
    const all = declared.filter((dependency) => {
      return dependency.ident === ident
    })
    const sources = all.filter((dependency) => {
      return dependency.workspace.cwd !== playground
    })
    if (!sources.length) {
      continue
    }
    const wanted = winningRange(sources)
    if (typeof wanted !== 'string') {
      sources[0].error(`${ident}: ${wanted.error}`)
      continue
    }
    for (const dependency of all) {
      if (dependency.range !== wanted) {
        dependency.update(wanted)
      }
    }
  }
}

/**
 * Stops `yarn constraints` before `--fix` writes a package.json that a link leads to.
 *
 * @throws When a package.json is a link, or behind one. A rule that is only reported as broken does not stop the writes.
 */
export function checkPackageFiles({ Yarn }: { Yarn: Yarn.Constraints.Yarn }) {
  const files = Yarn.workspaces().map(({ cwd }) => {
    return path.join(cwd, repo.paths.packageJson)
  })
  const [link] = findLinks(import.meta.dirname, files)
  if (link) {
    throw new Error(
      `${link} is a link, and no package.json is written through one: remove the link, and run this again.`
    )
  }
}

export default {
  constraints(context: { Yarn: Yarn.Constraints.Yarn }) {
    checkPackageFiles(context)
    raiseToHighestRange(context)
  },
}
