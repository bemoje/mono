import type { Workspace } from '../../repo/workspaces/Workspace'
import { findCycle } from '@bemoje/queue/findCycle'
import { getWorkspaces } from '../../repo/workspaces/getWorkspaces'

/**
 * A cycle among the workspaces that a workspace depends on as a package does (its dependencies and peer dependencies,
 * and theirs): the names on it in order, with the first one again at the end (`a, b, a`). Undefined when there is
 * none. Such a package would install the same packages over and over, so a lib that is in one cannot be published.
 */
export function findWorkspaceDependencyCycle(workspace: Workspace): string[] | undefined {
  const byName = new Map(
    getWorkspaces().map((ws) => {
      return [ws.name, ws]
    })
  )
  return findCycle([workspace.name], (name) => {
    const { dependencies, peerDependencies } = byName.get(name)!.packageJson
    return Object.keys({ ...dependencies, ...peerDependencies }).filter((dependency) => {
      return byName.has(dependency)
    })
  })
}
