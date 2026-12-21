import type { BuildContext } from '@bemoje/monorepo/BuildContext'
import type { BuildOutcome } from '@bemoje/monorepo/BuildOutcome'
import type { BuildRecord } from '@bemoje/monorepo/BuildRecord'
import type { Workspace } from '@bemoje/monorepo/Workspace'
import type { WorkspaceLog } from './WorkspaceLog'
import colors from 'ansi-colors'
import { getPublishedVersion } from '@bemoje/monorepo/getPublishedVersion'
import upath from 'upath'

/**
 * Skips a build that would give what is there: when .dist holds a build of the files as they are now, and in CI when
 * the version is already on npm. npm is asked only in CI: elsewhere a build that is not current is made, also offline.
 * `force` builds anyway.
 *
 * @returns The outcome when the build is skipped, or undefined when it goes on.
 */
export async function skipUnneededBuild(
  workspace: Workspace,
  { force }: Pick<BuildContext, 'force'>,
  buildRecord: BuildRecord,
  log: WorkspaceLog
): Promise<BuildOutcome | undefined> {
  const { name, packageJson: pkg } = workspace
  if (!force && buildRecord.isCurrent()) {
    log.log(
      `${workspace.distDir} holds a build of the files as they are now. Skipping build. To build anyway: yarn dk build ${upath.basename(workspace.path)} --force`
    )
    return { status: 'skipped', reason: 'dist is current' }
  }
  if (process.env.CI && !force && (await getPublishedVersion(name, pkg.version)) === pkg.version) {
    log.log(colors.green(`Package ${name}@${pkg.version} is already published. Skipping build.`))
    return { status: 'skipped', reason: 'version already on npm' }
  }
  return undefined
}
