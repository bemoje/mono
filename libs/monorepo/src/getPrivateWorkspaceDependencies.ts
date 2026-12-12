import type { PackageJson } from '@bemoje/types/PackageJson'
import type { Workspace } from './Workspace'

/**
 * The workspaces of the repo that a package.json has to have installed with it (its dependencies and its peer
 * dependencies) and that are private, by name, in the order of the workspaces. A workspace that is private is not
 * published, so npm does not have it: a package that is published with one of them cannot be installed. `publish`
 * refuses such a build. What is needed only to build (devDependencies) and what may be missing
 * (optionalDependencies) is left out.
 *
 * @param packageJson - The package.json that is published: that of a build, or of a workspace.
 * @param workspaces - The workspaces of the repo (`getWorkspaces`).
 */
export function getPrivateWorkspaceDependencies(
  packageJson: PackageJson,
  workspaces: Pick<Workspace, 'name' | 'isPrivate'>[]
): string[] {
  const needed = new Set(Object.keys({ ...packageJson.dependencies, ...packageJson.peerDependencies }))
  return workspaces
    .filter((ws) => {
      return ws.isPrivate && needed.has(ws.name)
    })
    .map((ws) => {
      return ws.name
    })
}
