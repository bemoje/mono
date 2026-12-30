import type { PackageJson } from 'type-fest'
import { getWorkspaces } from '../../repo/workspaces/getWorkspaces'

/**
 * The workspaces of the repo that a package.json has to have installed with it (its dependencies and its peer
 * dependencies) and that are private, by name, in the order of the workspaces. A workspace that is private is not
 * published, so npm does not have it: a package that is published with one of them cannot be installed. The publish command
 * refuses such a build. What is needed only to build (dev dependencies) and what may be missing (optional
 * dependencies) is left out.
 */
export function getPrivateWorkspaceDependencies(
  /** The one that is published: that of a build, or of a workspace. */
  packageJson: PackageJson
): string[] {
  const needed = new Set(Object.keys({ ...packageJson.dependencies, ...packageJson.peerDependencies }))
  return getWorkspaces()
    .filter((ws) => {
      return ws.isPrivate && needed.has(ws.name)
    })
    .map((ws) => {
      return ws.name
    })
}
