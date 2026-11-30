import type { DependencyGraph } from './DependencyGraph'
import type { GraphModule } from './DependencyGraph'
import type { Workspace } from '../workspace/Workspace'

/**
 * Returns the modules of the dependency graph that belong to the given workspace.
 */
export function getWorkspaceModules(workspace: Workspace, graph: DependencyGraph): GraphModule[] {
  return [...graph.modules.values()].filter((module) => module.workspace?.name === workspace.name)
}
