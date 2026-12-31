import type { DependencyField } from './DependencyField'
import type { Workspace } from './Workspace'
import { getWorkspaces } from './getWorkspaces'

/**
 * The workspaces that a workspace depends on, however deep: the ones named in the given fields of its package.json,
 * then the ones named in the same fields of theirs, and so on. In the order they are found, each once. The workspace
 * itself is among them only when a cycle leads back to it.
 */
export function getWorkspaceDependencyClosure(
  workspace: Workspace,
  fields: readonly DependencyField[] = ['dependencies', 'devDependencies', 'peerDependencies']
): Workspace[] {
  const byName = new Map(
    getWorkspaces().map((ws) => {
      return [ws.name, ws]
    })
  )
  const found = new Map<string, Workspace>()
  const visit = ({ packageJson }: Workspace) => {
    for (const field of fields) {
      for (const name of Object.keys(packageJson[field] ?? {})) {
        const dependency = byName.get(name)
        if (dependency && !found.has(name)) {
          found.set(name, dependency)
          visit(dependency)
        }
      }
    }
  }
  visit(workspace)
  return [...found.values()]
}
