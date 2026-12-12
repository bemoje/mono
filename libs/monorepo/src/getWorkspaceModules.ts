import type { DependencyGraph } from './types/DependencyGraph'
import type { GraphModule } from './types/GraphModule'
import type { Workspace } from './Workspace'

/**
 * Returns the modules of the dependency graph that belong to the given workspace.
 */
export function getWorkspaceModules(workspace: Workspace, graph: DependencyGraph): GraphModule[] {
  return [...graph.modules.values()].filter((module) => {
    return module.workspace?.name === workspace.name
  })
}
