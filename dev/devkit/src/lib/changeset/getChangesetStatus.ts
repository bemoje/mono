import { ExecaSyncError } from '@bemoje/run/ExecaSyncError'
import { toError } from '@bemoje/fn/toError'
import repo from '../../../../../repo.config.ts'
import type { ChangesetNaming } from './ChangesetNaming'
import type { ChangesetStatus } from './ChangesetStatus'
import type { ChangesetStatusRow } from './ChangesetStatusRow'
import type { ChangesetVerdict } from './ChangesetVerdict'
import type { ConfigProblem } from '../../repo/config/ConfigProblem'
import { NOT_PUBLISHED_PREFIXES } from '../../repo/exports/NOT_PUBLISHED_PREFIXES'
import type { PackageJson } from 'type-fest'
import type { SeenMark } from './SeenMark'
import type { UnreleasedChanges } from './UnreleasedChanges'
import type { Workspace } from '../../repo/workspaces/Workspace'
import type { WorkspacePackageJson } from '../../repo/workspaces/WorkspacePackageJson'
import { findReleaseCommit } from './findReleaseCommit'
import fs from 'fs-extra'
import { getChangesetVerdict } from './getChangesetVerdict'
import { getPackageJsonPublishedFields } from '../build/getPackageJsonPublishedFields'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { getSeenWhy } from './getSeenWhy'
import { getWorkspaceDependencyClosure } from '../../repo/workspaces/getWorkspaceDependencyClosure'
import { getWorkspaces } from '../../repo/workspaces/getWorkspaces'
import { hasExtnamePrefix } from '../../repo/files/hasExtnamePrefix'
import { hashOfFile } from '../../repo/files/hashOfFile'
import { isExampleFile } from '../../repo/files/isExampleFile'
import { isVersionRaised } from './isVersionRaised'
import { readChangesets } from './readChangesets'
import { readSeenMarks } from './readSeenMarks'
import { runProgramSync } from '@bemoje/run/runProgramSync'
import upath from 'upath'
import { sortKeys } from '@bemoje/iter/sortKeys'

const ORDER: readonly ChangesetVerdict[] = [
  'DOUBLE BUMP',
  'NEEDS A CHANGESET',
  'ok: bumped by hand',
  'ok: changeset',
  'ok: seen',
]
const EMPTY_TREE = '4b825dc642cb6eb9a060e54bf8d69288fbee4904'
// What a build reads of a workspace's directory besides its source and
// manifest.
// An app's build settings can name more files, which are published as they are.
const BUILD_FILES = [repo.workspace.readme, repo.workspace.tsconfig, repo.workspace.tsupConfig] as const
// The fields of the root package.json that the builds read. The node range of
// its engines goes into the published package.json of every lib.
const SHARED_ROOT_FIELDS = [
  'dependencies',
  'devDependencies',
  'repository',
  'author',
  'license',
  'engines',
] as const

/**
 * Tells, for every published workspace of the repo (a lib or an app that is not private), whether it has
 * something unreleased and whether a changeset or a version bumped by hand accounts for it.
 *
 * Unreleased is what its build reads and that differs from the commit of its last release (a commit that added it or
 * lowered its version is none), or all of it when it was never released: the files of its source directory that are
 * published (not temp files), the example files of a lib, which its build writes into its declaration,
 * its readme, compiler and bundler configs, the files its build settings publish as they are, the fields of its
 * package.json that reach the published one (the version apart) and its build settings. And of an app, of every lib it
 * carries in its bundle, the source files and the dependencies, less the files that a mark of the lib covers. A lib
 * carries no other lib: a change in a lib that other libs depend on reaches them through the range of their dependency.
 *
 * It never throws for what the build settings say: what cannot be read of them is left out, as the build leaves it out,
 * and is among the problems.
 *
 * - `NEEDS A CHANGESET`: something unreleased, and no changeset names it.
 * - `ok: changeset`: a changeset names it.
 * - `ok: bumped by hand`: its version in package.json is higher than the committed one. A lowered one is no bump, and
 *   neither is one where either of the two is missing or not valid semver.
 * - `ok: seen`: only files changed, and each is named in a mark of `changeset seen` with the content it has now, made
 *   against the release it is at. A mark never counts for a changeset or a bump by hand.
 * - `DOUBLE BUMP`: bumped by hand and still named in a changeset that was written before the bump, so that
 *   `changeset version` would bump it once more.
 *
 * A changeset that names a private workspace is never applied by `changeset version`, and one that names no
 * workspace makes it throw: the status lists both kinds of name.
 */
export function getChangesetStatus(options: {
  /** What every build reads besides the workspaces, as paths from the repo root. */
  sharedBuildFiles: string[]
}): ChangesetStatus {
  const root = getRepoRootDirpath()
  const git = (...args: string[]) => {
    return runProgramSync('git', args, { cwd: root }).stdout
  }
  const releaseCommitOf = (...released: Workspace[]) => {
    const versions = released.map((ws) => {
      return [ws.packageJsonPath, ws.packageJson.version]
    })
    return findReleaseCommit(Object.fromEntries(versions), git)
  }
  // None where it is not in that commit, or is no JSON there
  const packageJsonAt = (commit: string, dir: string): WorkspacePackageJson | undefined => {
    return unlessRefused(() => {
      return JSON.parse(git('show', `${commit}:${upath.join(dir, repo.workspace.packageJson)}`))
    }, undefined)
  }
  const isAncestor = (older: string, newer: string) => {
    return unlessRefused(() => {
      git('merge-base', '--is-ancestor', older, newer)
      return true
    }, false)
  }

  const workspaces = getWorkspaces().filter((ws) => {
    return ws.builtKind
  })
  const published = workspaces.filter((ws) => {
    return !ws.isPrivate
  })
  const changesets = readChangesets()
  // Maps: a workspace can be named as a property of every object
  const seenMarks = new Map(Object.entries(readSeenMarks()))
  const releasedAt = new Map(
    published.map((ws) => {
      return [ws.name, releaseCommitOf(ws)] as const
    })
  )
  const problems: ConfigProblem[] = []
  const untracked = lines(
    git(
      'ls-files',
      '--others',
      '--exclude-standard',
      '--',
      ...workspaces.map((ws) => {
        return ws.path
      })
    )
  )

  const findUnreleased = (workspace: Workspace): UnreleasedChanges => {
    const dir = workspace.path
    const pkg = workspace.packageJson
    // There is one: the workspace is a published one
    const versionCommit = releasedAt.get(workspace.name)!
    const bundledLibs = workspace.kind === 'app' ? getWorkspaceDependencyClosure(workspace) : []
    // Each with the slash that ends it, so that a path in it starts with it
    const srcDirOf = (ws: Workspace) => {
      return `${ws.srcDir}/`
    }
    const srcDirs = [workspace, ...bundledLibs].map(srcDirOf)
    const examplesDir = `${workspace.examplesDir}/`
    const buildOptions = workspace.buildOptions
    problems.push(...buildOptions.problems)
    const buildFiles = [...BUILD_FILES, ...buildOptions.options.copy].map((file) => {
      return upath.join(dir, file)
    })
    const bundledPackageJsons = bundledLibs.map((lib) => {
      return lib.packageJsonPath
    })

    const changed = [
      ...lines(
        git(
          'diff',
          '--name-only',
          versionCommit || EMPTY_TREE,
          '--',
          ...srcDirs,
          examplesDir,
          ...buildFiles,
          ...bundledPackageJsons
        )
      ),
      ...untracked,
    ]
    const changedSrc = changed.filter((file) => {
      return (
        srcDirs.some((srcDir) => {
          return file.startsWith(srcDir)
        }) && !hasExtnamePrefix(file, NOT_PUBLISHED_PREFIXES)
      )
    })

    const bundled = bundledLibs.flatMap((lib) => {
      const changedOfLib = changedSrc.filter((file) => {
        return file.startsWith(srcDirOf(lib))
      })
      const releases = { app: versionCommit, lib: releasedAt.get(lib.name) }
      const files = unseenFilesOf(changedOfLib, { marks: seenMarks.get(lib.name) ?? [], releases, git }).length
      // A carried lib's dependencies become the app's own when it is published.
      // A lib that was not there at the release is new as a whole, and its
      // source files already count.
      const before =
        versionCommit && changed.includes(lib.packageJsonPath) ? packageJsonAt(versionCommit, lib.path) : undefined
      const dependencies =
        !!before &&
        comparable([before.dependencies ?? {}, before.peerDependencies ?? {}]) !==
          comparable([lib.packageJson.dependencies ?? {}, lib.packageJson.peerDependencies ?? {}])
      return files || dependencies ? [{ lib: lib.path, files, dependencies }] : []
    })

    const released = versionCommit ? packageJsonAt(versionCommit, dir) : undefined
    const ownSrc = changedSrc.filter((file) => {
      return file.startsWith(srcDirs[0])
    })
    const ownExamples = changed.filter((file) => {
      return file.startsWith(examplesDir) && isExampleFile(file)
    })
    const ownFilesFromRoot = changed.filter((file) => {
      return buildFiles.includes(file)
    })
    return {
      versionCommit,
      ownSrc,
      ownExamples,
      ownFiles: ownFilesFromRoot.map((file) => {
        return file.slice(dir.length + 1)
      }),
      changedFiles: [...ownSrc, ...ownExamples, ...ownFilesFromRoot],
      packageFields: released
        ? changedFields(builtFields(workspace.origin, released), builtFields(workspace.origin, pkg))
        : [],
      bundled,
    }
  }

  const rows: ChangesetStatusRow[] = []
  let unchanged = 0
  for (const workspace of published) {
    const pkg = workspace.packageJson
    const unreleased = findUnreleased(workspace)
    const named = changesets.get(workspace.name) ?? []
    const committed = packageJsonAt('HEAD', workspace.path)
    const bumpedFrom = isVersionRaised(committed?.version, pkg.version) ? committed!.version : undefined
    const { versionCommit } = unreleased
    const bumpedAfter = named.filter((cs) => {
      return (
        bumpedFrom !== undefined ||
        (cs.added && versionCommit && cs.added !== versionCommit && isAncestor(cs.added, versionCommit))
      )
    })
    const own = unreleased.changedFiles.length + unreleased.packageFields.length
    const isBundledChanged = unreleased.bundled.length > 0
    const ownSeen = getOwnSeenWhy(unreleased, seenMarks.get(workspace.name) ?? [])
    const seen = isBundledChanged ? undefined : ownSeen
    const verdict = getChangesetVerdict({
      doubleBump: bumpedAfter.length > 0,
      named: named.length > 0,
      bumpedByHand: bumpedFrom !== undefined,
      unreleased: own > 0 || isBundledChanged,
      seen: seen !== undefined,
    })
    if (!verdict) {
      unchanged++
      continue
    }
    rows.push({
      name: workspace.name,
      version: pkg.version ?? '',
      verdict,
      unreleased,
      changesets: named,
      bumpedAfter,
      ...(bumpedFrom === undefined ? {} : { bumpedFrom }),
      ...(seen === undefined ? {} : { seen }),
      bundleOnly: isBundledChanged && (!own || ownSeen !== undefined),
    })
  }
  rows.sort(byVerdictThenName)

  // What every build reads: since the last release of any lib or app
  // Without a file, git would log the whole repo
  const commit = workspaces.length ? releaseCommitOf(...workspaces) : ''
  let shared: ChangesetStatus['shared']
  if (commit) {
    const changed = options.sharedBuildFiles.length
      ? lines(git('diff', '--name-only', commit, '--', ...options.sharedBuildFiles))
      : []
    const before = packageJsonAt(commit, '.')
    const now = fs.readJsonSync(upath.join(root, repo.root.packageJson)) as PackageJson
    const fields = SHARED_ROOT_FIELDS.filter((field) => {
      return comparable(before?.[field]) !== comparable(now[field])
    })
    if (fields.length) {
      changed.push(`${repo.root.packageJson} (${fields.join(', ')})`)
    }
    shared = changed.length ? { commit, changed } : undefined
  }

  return {
    rows,
    unchanged,
    releasedAt: Object.fromEntries(releasedAt),
    privateNamed: privateNamedIn(changesets),
    unknownNamed: unknownNamedIn(changesets),
    ...(shared ? { shared } : {}),
    problems,
  }
}

function byVerdictThenName(a: ChangesetStatusRow, b: ChangesetStatusRow): number {
  return ORDER.indexOf(a.verdict) - ORDER.indexOf(b.verdict) || (a.name < b.name ? -1 : 1)
}

// `otherwise` where git says no or what it printed is no JSON; any other error
// is thrown
function unlessRefused<T>(ask: () => T, otherwise: T): T {
  try {
    return ask()
  } catch (error) {
    if (!(error instanceof ExecaSyncError) && !(error instanceof SyntaxError)) {
      throw toError(error)
    }
    return otherwise
  }
}

function lines(text: string): string[] {
  return text.split('\n').filter(Boolean)
}

// The files of a carried lib, changed since the release of the app, that no
// mark of the lib covers. A mark compares with the release of the lib, so it
// says nothing of a file that changed between the two releases.
function unseenFilesOf(
  files: readonly string[],
  lib: {
    readonly marks: SeenMark[]
    // The commits of the last releases, '' or undefined where there is none.
    readonly releases: { readonly app: string; readonly lib: string | undefined }
    readonly git: (...args: string[]) => string
  }
): readonly string[] {
  const { marks, releases, git } = lib
  const since = releases.lib
  if (!files.length || !marks.length || !since || !releases.app) {
    return files
  }
  const changedBetween =
    since === releases.app
      ? []
      : lines(git('diff', '--name-only', '--no-renames', releases.app, since, '--', ...files))
  return files.filter((file) => {
    return changedBetween.includes(file) || getSeenWhy([file], marks, since, hashOfFile) === undefined
  })
}

// Why what changed of a workspace itself alters nothing, when its marks cover
// all of it: a mark holds files only
function getOwnSeenWhy(unreleased: UnreleasedChanges, marks: readonly SeenMark[]): string | undefined {
  const { changedFiles, packageFields, versionCommit } = unreleased
  return packageFields.length ? undefined : getSeenWhy(changedFiles, marks, versionCommit, hashOfFile)
}

// The private workspaces that the changesets name, by name
function privateNamedIn(changesets: ReadonlyMap<string, ChangesetNaming[]>): ChangesetStatus['privateNamed'] {
  const names = new Set(
    getWorkspaces()
      .filter((ws) => {
        return ws.isPrivate
      })
      .map((ws) => {
        return ws.name
      })
  )
  return namedBy(changesets, (name) => {
    return names.has(name)
  })
}

// The names in the changesets that no workspace has, by name
function unknownNamedIn(changesets: ReadonlyMap<string, ChangesetNaming[]>): ChangesetStatus['unknownNamed'] {
  const names = new Set(
    getWorkspaces().map((ws) => {
      return ws.name
    })
  )
  return namedBy(changesets, (name) => {
    return !names.has(name)
  })
}

function namedBy(changesets: ReadonlyMap<string, ChangesetNaming[]>, keep: (name: string) => boolean) {
  return [...changesets]
    .filter(([name]) => {
      return keep(name)
    })
    .map(([name, named]) => {
      return { name, changesets: named }
    })
    .sort((a, b) => {
      return a.name < b.name ? -1 : 1
    })
}

// What the build of a workspace reads of its package.json: the fields that
// reach the published one, without the version, and its build settings. The
// name is the one it was published under: a release made before each workspace
// had that name gave a lib a scope of the repo's own, and put the scope it was
// published under in its publish settings.
function builtFields(origin: string, pkg: WorkspacePackageJson): Record<string, unknown> {
  const { version: _, ...fields } = getPackageJsonPublishedFields(pkg, origin)
  const scope = (pkg.publishConfig as { scope?: string } | undefined)?.scope
  const name = scope ? `${scope}/${pkg.name!.split('/').at(-1)}` : pkg.name
  return { ...fields, name, 'devkit.build': pkg.devkit?.build }
}

// The names of the fields that differ between two sets of them, sorted
function changedFields(
  before: Readonly<Record<string, unknown>>,
  after: Readonly<Record<string, unknown>>
): string[] {
  return [...new Set([...Object.keys(before), ...Object.keys(after)])]
    .filter((field) => {
      return comparable(before[field]) !== comparable(after[field])
    })
    .sort()
}

// A value of a package.json in a form that compares. The order of an object's
// keys does not count, and an empty object or list is the same as none.
function comparable(value: unknown): string | undefined {
  return JSON.stringify(value, (_key, part: unknown) => {
    if (!part || typeof part !== 'object') {
      return part
    }
    if (Array.isArray(part)) {
      return part.length ? part : undefined
    }
    return Object.keys(part).length ? sortKeys(part as Record<string, unknown>) : undefined
  })
}
