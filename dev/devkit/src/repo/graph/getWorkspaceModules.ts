import type { DependencyGraph } from './DependencyGraph'
import type { GraphModule } from './GraphModule'
import type { Workspace } from '../workspaces/Workspace'

/**
 * Returns the modules of the dependency graph that belong to the given workspace.
 */
export function getWorkspaceModules(workspace: Workspace, graph: DependencyGraph): GraphModule[] {
  return [...graph.modules.values()].filter((module) => {
    return module.workspace?.name === workspace.name
  })
}
