import repo from '../../../../../repo.config.ts'
import type { PublishPlan } from './PublishPlan'
import type { Workspace } from '../../repo/workspaces/Workspace'
import fs from 'fs-extra'
import { getPrivateWorkspaceDependencies } from './getPrivateWorkspaceDependencies'
import { getPublishedVersion } from '../../repo/packages/getPublishedVersion'
import upath from 'upath'

/**
 * What publishing would do with the finished build of a workspace, in .dist: nothing for one that is private or whose
 * version npm already has, asked for by name and version, so also when the version on npm is not the latest.
 *
 * @throws {Error} When there is no build, or the build depends on a workspace that is private, which npm never has
 * (`getPrivateWorkspaceDependencies`), so the package could not be installed.
 */
export async function planPublishing(workspace: Workspace): Promise<PublishPlan> {
  // A workspace that is private is not published, and not built either: there is no build
  if (workspace.isPrivate) {
    return { status: 'private' }
  }
  const distPackageJson = upath.join(workspace.distDir, repo.workspace.packageJson)
  if (!fs.existsSync(workspace.absolute(distPackageJson))) {
    throw new Error(`${distPackageJson} is not there: build it first`)
  }
  const built = fs.readJsonSync(workspace.absolute(distPackageJson))
  const { name, version } = built
  if ((await getPublishedVersion(name, version)) === version) {
    return { status: 'already on npm' }
  }
  const held = getPrivateWorkspaceDependencies(built)
  if (held.length) {
    throw new Error(
      `${name}@${version} depends on what is private, and so not on npm: ${held.join(', ')}. ${name} could not be installed. Take "private" out of the package.json of each so that it is published too, or take the dependency out.`
    )
  }
  return { status: 'publish', name, version }
}
