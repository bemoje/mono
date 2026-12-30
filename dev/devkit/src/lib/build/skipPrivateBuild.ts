import repo from '../../../../../repo.config.ts'
import type { BuildOutcome } from './BuildOutcome'
import type { Workspace } from '../../repo/workspaces/Workspace'
import type { WorkspaceLog } from '../WorkspaceLog'

/**
 * The first step of a build of a lib and of an app alike: a workspace that is private is not published, so there is
 * nothing to build it for, and the build is skipped. A new lib starts out that way (`yarn dk create-libs-workspace`),
 * and the playground is.
 *
 * @returns The outcome when the build is skipped, or undefined when it goes on.
 */
export function skipPrivateBuild(workspace: Workspace, log: WorkspaceLog): BuildOutcome | undefined {
  if (!workspace.isPrivate) {
    return undefined
  }
  log.log(
    `${workspace.name} is private: it is not published, so it is not built. To publish it, take "private" out of its ${repo.workspace.packageJson}.`
  )
  return { status: 'skipped', reason: 'private' }
}
