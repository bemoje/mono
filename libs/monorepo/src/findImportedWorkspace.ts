import type { Workspace } from './Workspace'
import { getDependencyName } from './getDependencyName'
import { getWorkspaces } from './getWorkspaces'

/**
 * The workspace that an import of a package loads: the one with the package name of the specifier, which can go on
 * with a subpath. A package name alone is such a specifier too: a dependency of a package.json.
 *
 * @example
 * ```ts
 * findImportedWorkspace('@bemoje/string') // libs/string
 * findImportedWorkspace('@bemoje/string/camelCase') // libs/string
 * ```
 */
export function findImportedWorkspace(
  specifier: string,
  workspaces: Workspace[] = getWorkspaces()
): Workspace | undefined {
  const name = getDependencyName(specifier)
  return workspaces.find((ws) => {
    return ws.name === name
  })
}
