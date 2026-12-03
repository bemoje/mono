import type { BuildContext } from './buildWorkspaces'
import type { BuildOutcome } from './buildWorkspaces'
import type { BuildRecord } from '@bemoje/monorepo/createBuildRecord'
import type { Workspace } from '@bemoje/monorepo/Workspace'
import type { WorkspaceKind } from '@bemoje/monorepo/WorkspaceKind'
import type { WorkspaceLog } from './workspaceLog'
import colors from 'ansi-colors'
import fs from 'fs-extra'
import { getPublishedVersion } from '@bemoje/monorepo/getPublishedVersion'
import { getWorkspaceBuildDirpath } from '@bemoje/monorepo/getWorkspaceBuildDirpath'
import { getWorkspaceDistDirpath } from '@bemoje/monorepo/getWorkspaceDistDirpath'
import { removeWorkspaceBuild } from '@bemoje/monorepo/removeWorkspaceBuild'
import upath from 'upath'

/**
 * The first step of a build of a lib and of an app alike: a workspace that is private is not published, so there is
 * nothing to build it for, and the build is skipped. A new lib starts out that way (`yarn dk create-libs-workspace`),
 * and the playground is.
 *
 * @returns The outcome when the build is skipped, or undefined when it goes on.
 */
export function skipPrivateBuild(workspace: Workspace, log: WorkspaceLog): BuildOutcome | undefined {
  if (!workspace.packageJson.private) {
    return undefined
  }
  log.log(
    `${workspace.name} is private: it is not published, so it is not built. To publish it, take "private" out of its package.json.`
  )
  return { status: 'skipped', reason: 'private' }
}

/**
 * Skips a build that would give what is there: when .dist holds a build of the files as they are now, and in CI when
 * the version is already on npm. npm is asked only in CI: elsewhere a build that is not current is made, also offline.
 * `force` builds anyway.
 *
 * @returns The outcome when the build is skipped, or undefined when it goes on.
 */
export async function skipUnneededBuild(
  kind: WorkspaceKind,
  workspace: Workspace,
  { rootDirpath, force }: Pick<BuildContext, 'rootDirpath' | 'force'>,
  buildRecord: BuildRecord,
  log: WorkspaceLog
): Promise<BuildOutcome | undefined> {
  const { name, packageJson: pkg } = workspace
  if (!force && buildRecord.isCurrent()) {
    log.log(
      `${upath.relative(rootDirpath, getWorkspaceDistDirpath(rootDirpath, workspace))} holds a build of the files as they are now. Skipping build. To build anyway: yarn dk build-${kind} ${upath.basename(workspace.path)} --force`
    )
    return { status: 'skipped', reason: 'dist is current' }
  }
  if (process.env.CI && !force && (await getPublishedVersion(name, pkg.version)) === pkg.version) {
    const message = `Package ${name}@${pkg.version} is already published. Skipping build.`
    // build-app has always printed this in green, build-lib not: kept as it was
    log.log(kind === 'app' ? colors.green(message) : message)
    return { status: 'skipped', reason: 'version already on npm' }
  }
  return undefined
}

/**
 * Clears the way for a build, before it writes anything: the build of the version before goes from .dist now, not when
 * this one has passed, since a build that fails must not leave it there, where publish would take it for this version
 * and find it on npm already. Then the workspace's own dist folder (`getWorkspaceBuildDirpath`) is emptied.
 *
 * @returns What `buildRecord.commitOfInputs()` gave before the build wrote anything, for `finishBuild`; or the outcome
 * of a build that failed, when the build in .dist cannot be removed.
 */
export async function clearForBuild(
  rootDirpath: string,
  workspace: Workspace,
  buildRecord: BuildRecord,
  log: WorkspaceLog
): Promise<{ commitBeforeBuild: string | undefined } | BuildOutcome> {
  const commitBeforeBuild = buildRecord.commitOfInputs()
  try {
    await removeWorkspaceBuild(rootDirpath, workspace)
  } catch (error) {
    log.error(colors.red((error as Error).message))
    return { status: 'failed' }
  }
  await fs.emptyDir(getWorkspaceBuildDirpath(workspace))
  return { commitBeforeBuild }
}
