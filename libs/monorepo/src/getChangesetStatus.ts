import { BuiltPackageFile } from './BuiltPackageFile'
import type { ChangesetStatus } from './types/ChangesetStatus'
import type { ChangesetStatusRow } from './types/ChangesetStatusRow'
import type { ChangesetVerdict } from './types/ChangesetVerdict'
import type { ConfigProblem } from './types/ConfigProblem'
import { NOT_PUBLISHED_PREFIXES } from './internal/NOT_PUBLISHED_PREFIXES'
import type { PackageJson } from '@bemoje/types/PackageJson'
import { RepoRootFile } from './RepoRootFile'
import type { UnreleasedChanges } from './types/UnreleasedChanges'
import type { Workspace } from './types/Workspace'
import { WorkspaceBuildFile } from './WorkspaceBuildFile'
import type { WorkspacePackageJson } from './types/WorkspacePackageJson'
import fs from 'fs-extra'
import { getAppBuildOptions } from './getAppBuildOptions'
import { getPackageJsonPublishedFields } from './getPackageJsonPublishedFields'
import { getWorkspaceDependencyClosure } from './getWorkspaceDependencyClosure'
import { getWorkspaceKind } from './getWorkspaceKind'
import { getWorkspacePackageJsonPath } from './getWorkspacePackageJsonPath'
import { getWorkspaceSrcDirpath } from './getWorkspaceSrcDirpath'
import { getWorkspaces } from './getWorkspaces'
import { hasExtnamePrefix } from './hasExtnamePrefix'
import { readChangesets } from './readChangesets'
import { runGitSync } from '@bemoje/node/runGitSync'
import upath from 'upath'

const ORDER: ChangesetVerdict[] = ['DOUBLE BUMP', 'NEEDS A CHANGESET', 'ok: bumped by hand', 'ok: changeset']
const EMPTY_TREE = '4b825dc642cb6eb9a060e54bf8d69288fbee4904'
// The line of a package.json that a release changes
const VERSION_LINE = String.raw`^\s*"version":`
// What a build reads of a workspace's folder besides src and package.json. An app's build settings can name more files,
// which are published as they are (devkit.build.copy).
const BUILD_FILES: string[] = Object.values(WorkspaceBuildFile)
// The fields of the root package.json that the builds read. The node range of `engines` goes into the published
// package.json of every lib.
const SHARED_ROOT_FIELDS = ['dependencies', 'devDependencies', 'repository', 'author', 'license', 'engines']

/**
 * Tells, for every published workspace of the repo (a lib or an app that is not private), whether it has
 * something unreleased and whether a changeset or a version bumped by hand accounts for it.
 *
 * Unreleased is what its build reads and that differs from the commit that last changed its version: the files of its
 * src folder that are published (not tests, example files, benchmarks and temp files), its README.md, tsconfig.json and
 * tsup.config.mjs (`WorkspaceBuildFile`), the files its build settings publish as they are (`devkit.build.copy`), the
 * fields of its package.json that reach the published one (`getPackageJsonPublishedFields`, the version apart) and its
 * build settings (`devkit.build`, `getAppBuildOptions`). And of an app, of every lib it carries in its bundle, the src
 * files and the dependencies. A lib carries no other lib: a change in a lib that other libs depend on reaches them
 * through the range of their dependency.
 *
 * It never throws for what the build settings say: what cannot be read of them is left out, as the build leaves it out,
 * and is among the `problems`.
 *
 * - `NEEDS A CHANGESET`: something unreleased, and no changeset names it.
 * - `ok: changeset`: a changeset names it.
 * - `ok: bumped by hand`: its version in package.json is not the committed one.
 * - `DOUBLE BUMP`: bumped by hand and still named in a changeset that was written before the bump, so that
 *   `changeset version` would bump it once more.
 *
 * @param root - The repo root.
 * @param options.sharedBuildFiles - What every build reads besides the workspaces, as paths from the repo root.
 */
export function getChangesetStatus(root: string, options: { sharedBuildFiles: string[] }): ChangesetStatus {
  const git = (...args: string[]) => runGitSync(args, { cwd: root })
  // The last commit that changed a version line of the given files: '' when none did, or there is no commit at all
  const lastVersionCommit = (...files: string[]) => {
    try {
      return git('log', '-1', '--format=%H', '-G', VERSION_LINE, '--', ...files)
    } catch {
      return ''
    }
  }
  const lines = (text: string) => text.split('\n').filter(Boolean)
  const packageJsonAt = (commit: string, dir: string): WorkspacePackageJson | undefined => {
    try {
      return JSON.parse(git('show', `${commit}:${upath.join(dir, BuiltPackageFile.packageJson)}`))
    } catch {
      return undefined
    }
  }
  const isAncestor = (older: string, newer: string) => {
    try {
      git('merge-base', '--is-ancestor', older, newer)
      return true
    } catch {
      return false
    }
  }

  const workspaces = getWorkspaces(root).filter((ws) => getWorkspaceKind(ws))
  const published = workspaces.filter((ws) => !ws.packageJson.private)
  const changesets = readChangesets(root)
  const problems: ConfigProblem[] = []
  const untracked = lines(
    git('ls-files', '--others', '--exclude-standard', '--', ...workspaces.map((ws) => ws.relativePath))
  )

  const findUnreleased = (workspace: Workspace): UnreleasedChanges => {
    const dir = workspace.relativePath
    const pkg = workspace.packageJson
    const versionCommit = lastVersionCommit(getWorkspacePackageJsonPath(workspace, 'root'))
    const bundledLibs =
      getWorkspaceKind(workspace) === 'app' ? getWorkspaceDependencyClosure(workspace, workspaces) : []
    // Each with the slash that ends it, so that a path in it starts with it
    const srcDirOf = (ws: Workspace) => `${getWorkspaceSrcDirpath(ws, 'root')}/`
    const srcDirs = [workspace, ...bundledLibs].map(srcDirOf)
    const buildOptions = getAppBuildOptions(workspace)
    problems.push(...buildOptions.problems)
    const buildFiles = [...BUILD_FILES, ...buildOptions.options.copy].map((file) => `${dir}/${file}`)
    const bundledPackageJsons = bundledLibs.map((lib) => getWorkspacePackageJsonPath(lib, 'root'))

    const changed = [
      ...lines(
        git(
          'diff',
          '--name-only',
          versionCommit || EMPTY_TREE,
          '--',
          ...srcDirs,
          ...buildFiles,
          ...bundledPackageJsons
        )
      ),
      ...untracked,
    ]
    const changedSrc = changed.filter(
      (file) =>
        srcDirs.some((srcDir) => file.startsWith(srcDir)) && !hasExtnamePrefix(file, NOT_PUBLISHED_PREFIXES)
    )

    const bundled = bundledLibs.flatMap((lib) => {
      const files = changedSrc.filter((file) => file.startsWith(srcDirOf(lib))).length
      // A carried lib's dependencies become the app's own when it is published. A lib that was not there at the
      // release is new as a whole, and its src files already count.
      const before =
        versionCommit && changed.includes(getWorkspacePackageJsonPath(lib, 'root'))
          ? packageJsonAt(versionCommit, lib.relativePath)
          : undefined
      const dependencies =
        !!before &&
        comparable([before.dependencies ?? {}, before.peerDependencies ?? {}]) !==
          comparable([lib.packageJson.dependencies ?? {}, lib.packageJson.peerDependencies ?? {}])
      return files || dependencies ? [{ lib: lib.relativePath, files, dependencies }] : []
    })

    const released = versionCommit ? packageJsonAt(versionCommit, dir) : undefined
    return {
      versionCommit,
      ownSrc: changedSrc.filter((file) => file.startsWith(srcDirs[0])),
      ownFiles: changed.filter((file) => buildFiles.includes(file)).map((file) => file.slice(dir.length + 1)),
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
    const committed = packageJsonAt('HEAD', workspace.relativePath)
    const bumpedFrom = committed && committed.version !== pkg.version ? committed.version : undefined
    const { versionCommit } = unreleased
    const bumpedAfter = named.filter(
      (cs) =>
        bumpedFrom !== undefined ||
        (cs.added && versionCommit && cs.added !== versionCommit && isAncestor(cs.added, versionCommit))
    )
    const own = unreleased.ownSrc.length + unreleased.ownFiles.length + unreleased.packageFields.length
    const verdict: ChangesetVerdict | undefined = bumpedAfter.length
      ? 'DOUBLE BUMP'
      : named.length
        ? 'ok: changeset'
        : bumpedFrom === undefined
          ? own || unreleased.bundled.length
            ? 'NEEDS A CHANGESET'
            : undefined
          : 'ok: bumped by hand'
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
      bundleOnly: !own && unreleased.bundled.length > 0,
    })
  }
  rows.sort((a, b) => ORDER.indexOf(a.verdict) - ORDER.indexOf(b.verdict) || (a.name < b.name ? -1 : 1))

  // What every build reads: since the last release of any lib or app
  const commit = workspaces.length
    ? lastVersionCommit(...workspaces.map((ws) => getWorkspacePackageJsonPath(ws, 'root')))
    : ''
  let shared: ChangesetStatus['shared']
  if (commit) {
    const changed = options.sharedBuildFiles.length
      ? lines(git('diff', '--name-only', commit, '--', ...options.sharedBuildFiles))
      : []
    const before = packageJsonAt(commit, '.')
    const now = fs.readJsonSync(upath.join(root, RepoRootFile.packageJson)) as PackageJson
    const fields = SHARED_ROOT_FIELDS.filter((field) => comparable(before?.[field]) !== comparable(now[field]))
    if (fields.length) {
      changed.push(`${RepoRootFile.packageJson} (${fields.join(', ')})`)
    }
    shared = changed.length ? { commit, changed } : undefined
  }

  return { rows, unchanged, ...(shared ? { shared } : {}), problems }
}

/**
 * What the build of a workspace reads of its package.json: the fields that reach the published one, without the
 * version, and its build settings. The name is the one it was published under: a release made before each workspace had
 * that name gave a lib a scope of the repo's own, and put the scope it was published under in its publishConfig.
 */
function builtFields(origin: string, pkg: WorkspacePackageJson): Record<string, unknown> {
  const { version: _, ...fields } = getPackageJsonPublishedFields(pkg, origin)
  const scope = (pkg.publishConfig as { scope?: string } | undefined)?.scope
  const name = scope ? `${scope}/${pkg.name!.split('/').at(-1)}` : pkg.name
  return { ...fields, name, 'devkit.build': pkg.devkit?.build }
}

/** The names of the fields that differ between two sets of them, sorted. */
function changedFields(before: Record<string, unknown>, after: Record<string, unknown>): string[] {
  return [...new Set([...Object.keys(before), ...Object.keys(after)])]
    .filter((field) => comparable(before[field]) !== comparable(after[field]))
    .sort()
}

/**
 * A value of a package.json in a form that compares. The order of an object's keys does not count, and an empty
 * object or list is the same as none.
 */
function comparable(value: unknown): string | undefined {
  return JSON.stringify(value, (_key, part: unknown) => {
    if (!part || typeof part !== 'object') {
      return part
    }
    if (Array.isArray(part)) {
      return part.length ? part : undefined
    }
    const entries = Object.entries(part).sort(([a], [b]) => (a < b ? -1 : 1))
    return entries.length ? Object.fromEntries(entries) : undefined
  })
}
