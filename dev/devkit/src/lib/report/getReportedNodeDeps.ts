import { createDependencyGraph } from '../../repo/graph/createDependencyGraph'
import { getWorkspaceDependencies } from './getWorkspaceDependencies'

/** The built-in modules of node that each workspace imports, by the name of the workspace. */
export async function getReportedNodeDeps(): Promise<Record<string, string[]>> {
  const graph = await createDependencyGraph()
  return Object.fromEntries(
    graph.workspaces.map((ws) => {
      return [ws.name, getWorkspaceDependencies(ws, graph).builtin]
    })
  )
}
